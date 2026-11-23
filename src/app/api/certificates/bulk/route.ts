import { NextResponse, after } from 'next/server';
import { Pool } from 'pg';
import { ethers } from 'ethers';
import { sendCertificateEmail } from '../../../lib/email';
import { getServerSession } from 'next-auth';
import { computeCertHash, generateHashSalt } from '../../../lib/certHash';
import { dupKey, findExistingCertificates } from '../../../lib/duplicates';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

const CONTRACT_ABI = [
  "function registerBatch(string[] memory certHashes) public"
];

const MAX_BATCH_SIZE = 100; // Ograničenje zbog gas limita na mreži

// Slanje mailova ide u pozadini, nakon odgovora korisniku (vidi after() niže)
export const maxDuration = 60;
const MAIL_CHUNK_SIZE = 2; // mailova istovremeno
const MAIL_CHUNK_PAUSE_MS = 1100; // pauza između serija, da ne udarimo u limit brzine slanja
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function POST(request: Request) {
  let client;
  try {
    const session = await getServerSession();
    if (!session || !session.user?.email) {
      return NextResponse.json({ error: 'Neautorizovan pristup. Prijavite se.' }, { status: 401 });
    }

    const institutionEmail = session.user.email;
    client = await pool.connect();

    const instCheck = await client.query(
      'SELECT id, is_approved, name FROM institutions WHERE email = $1',
      [institutionEmail]
    );

    if (instCheck.rows.length === 0 || !instCheck.rows[0].is_approved) {
      client.release();
      return NextResponse.json(
        { error: 'Vaš nalog još uvijek nije odobren od strane administratora.' },
        { status: 403 }
      );
    }

    const institutionId = instCheck.rows[0].id;
    const verifiedInstitutionName = instCheck.rows[0].name;

    const body = await request.json();
    // DODANO: Izvlačimo i expiresAt iz tijela zahtjeva (može biti zajednički za cijeli batch ili po primatelju, ovdje uzimamo globalni ili opcionalni iz root-a, prilagodi ako ide po primatelju)
    const { certificateType, recipients, metadata, expiresAt } = body;
    const allowDuplicates = body.allowDuplicates === true;
    // Slanje mailova je opcionalno; kod masovnog izdavanja je po defaultu ISKLJUČENO
    const sendEmails = body.sendEmails === true;

    if (!certificateType || !recipients || !Array.isArray(recipients) || recipients.length === 0) {
      client.release();
      return NextResponse.json(
        { error: 'Nedostaju obavezni podaci ili je lista primatelja prazna.' },
        { status: 400 }
      );
    }

    if (recipients.length > MAX_BATCH_SIZE) {
      client.release();
      return NextResponse.json(
        { error: `Maksimalan broj certifikata po jednom batch-u je ${MAX_BATCH_SIZE}.` },
        { status: 400 }
      );
    }

    const finalCertType = certificateType || 'Diploma o završenom studiju';
    const validMetadata = metadata && typeof metadata === 'object' ? metadata : {};
    const metadataString = JSON.stringify(validMetadata);
    
    // Obrada datuma isteka za cijeli batch (ili možeš mapirati unutar recipienta ako svaki ima svoj)
    const finalExpiresAt = expiresAt ? new Date(expiresAt) : null;

    const processedRecipients = recipients
      .filter((r: any) => r.name && r.email)
      .map((r: any) => {
        const studentName = r.name.trim();
        const studentEmail = r.email.trim();
        const identifier = r.identifier ? r.identifier.trim() : '';

        const hashSalt = generateHashSalt();
        const certificateHash = computeCertHash({
          institutionId,
          studentName,
          studentEmail,
          certificateType: finalCertType,
          identifier,
          metadata: validMetadata,
          salt: hashSalt,
        });

        return {
          name: studentName,
          email: studentEmail,
          identifier: identifier || null,
          metadata: metadataString,
          certificateHash: certificateHash,
          hashSalt,
          // Ako želiš da svaki primatelj u batchu može imati svoj expiresAt, stavi r.expiresAt ovdje:
          expiresAt: r.expiresAt ? new Date(r.expiresAt) : finalExpiresAt,
        };
      });

    if (processedRecipients.length === 0) {
      client.release();
      return NextResponse.json({ error: 'Nema validnih primatelja sa imenom i emailom.' }, { status: 400 });
    }

    // 1. PROVJERA DUPLIKATA U BAZI (Prije upisa na blockchain)
    // Duplikat = potpuno isti podaci (ime, e-mail, vrsta, identifikator, metapodaci) kao aktivan certifikat,
    // ili isti red dvaput u listi. Hash se ne može koristiti jer je zbog salta svaki put drugačiji.
    if (!allowDuplicates) {
      const items = processedRecipients.map((r) => ({ name: r.name, email: r.email, identifier: r.identifier, metadata: validMetadata }));
      const inDb = await findExistingCertificates(client, institutionId, finalCertType, items);
      const seenKeys = new Set<string>();
      const inList = new Set<number>();
      items.forEach((it, idx) => {
        const k = dupKey(it.name, it.email, it.identifier, it.metadata);
        if (seenKeys.has(k)) inList.add(idx);
        else seenKeys.add(k);
      });
      const rows = Array.from(new Set([...inDb.keys(), ...inList])).sort((a, b) => a - b);
      if (rows.length > 0) {
        client.release();
        const names = rows.slice(0, 5).map((i) => processedRecipients[i].name).join(', ');
        return NextResponse.json(
          {
            error: `Već postoje ovakvi aktivni certifikati (${rows.length}): ${names}${rows.length > 5 ? ', ...' : ''}. Ništa nije izdato. Uklonite ih iz liste ili potvrdite izdavanje.`,
            code: 'DUPLICATE',
            duplicateCount: rows.length,
          },
          { status: 409 }
        );
      }
    }

    // 2. PROVERA BLOKČEJN VARIJABLI
    const rpcUrl = process.env.BLOCKCHAIN_RPC_URL;
    const contractAddress = process.env.CONTRACT_ADDRESS;
    const adminPrivateKey = process.env.ADMIN_PRIVATE_KEY;

    if (!rpcUrl || !contractAddress || !adminPrivateKey) {
      client.release();
      return NextResponse.json(
        { error: 'Sistemska greška: Nedostaju blockchain parametri.' },
        { status: 500 }
      );
    }

    let txHash: string;
    try {
      const provider = new ethers.JsonRpcProvider(rpcUrl);
      const wallet = new ethers.Wallet(adminPrivateKey, provider);
      const contract = new ethers.Contract(contractAddress, CONTRACT_ABI, wallet);

      const allHashes = processedRecipients.map((r) => r.certificateHash);
      const tx = await contract.registerBatch(allHashes);
      const receipt = await tx.wait();
      txHash = receipt?.hash || tx.hash;
    } catch (bcErr: any) {
      client.release();
      console.error('Blockchain greška pri batch izdavanju:', bcErr);
      return NextResponse.json({ error: 'Blockchain greška pri izdavanju.' }, { status: 500 });
    }

    // 3. UPIS U BAZU
    try {
      await client.query('BEGIN');
      const insertedCertificates = [];

      for (const recipient of processedRecipients) {
        const query = `
          INSERT INTO certificates (
            institution_id, certificate_type, student_name, student_email, 
            identifier, metadata, certificate_hash, tx_hash, expires_at, hash_salt, status, created_at
          )
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 'active', NOW())
          RETURNING id, student_name, student_email, identifier, metadata, certificate_hash, tx_hash, expires_at;
        `;

        const values = [
          institutionId, 
          finalCertType, 
          recipient.name, 
          recipient.email, 
          recipient.identifier, 
          recipient.metadata, 
          recipient.certificateHash, 
          txHash,
          recipient.expiresAt, // Vrijednost za expires_at ($9)
          recipient.hashSalt
        ];
        
        const res = await client.query(query, values);
        insertedCertificates.push(res.rows[0]);
      }

      await client.query('COMMIT');
      client.release();

      // Mailovi se šalju NAKON commita i izvan transakcije: greška u slanju ne utiče na certifikate.
      // Šalje se u malim serijama u pozadini, nakon što je odgovor već vraćen korisniku.
      if (sendEmails) {
        const mailJobs = insertedCertificates.map((c: any) => ({
          studentEmail: c.student_email as string,
          studentName: c.student_name as string,
          institutionName: verifiedInstitutionName as string,
          certificateTitle: finalCertType as string,
          verifyToken: c.certificate_hash as string,
          certificateId: c.id as number,
        }));
        after(async () => {
          let failed = 0;
          for (let i = 0; i < mailJobs.length; i += MAIL_CHUNK_SIZE) {
            const chunk = mailJobs.slice(i, i + MAIL_CHUNK_SIZE);
            const results = await Promise.all(
              chunk.map((job) => sendCertificateEmail(job).catch(() => ({ success: false })))
            );
            failed += results.filter((r) => !r.success).length;
            if (i + MAIL_CHUNK_SIZE < mailJobs.length) await sleep(MAIL_CHUNK_PAUSE_MS);
          }
          if (failed > 0) console.error(`Masovno izdavanje: ${failed}/${mailJobs.length} mailova nije poslano.`);
        });
      }

      return NextResponse.json({
        success: true,
        message: `Uspješno batch izdato ${insertedCertificates.length} certifikata kroz 1 transakciju!`,
        certificates: insertedCertificates,
        txHash,
        emailsQueued: sendEmails ? insertedCertificates.length : 0,
      });

    } catch (dbError) {
      await client.query('ROLLBACK');
      throw dbError;
    }

  } catch (error: unknown) {
    if (client) client.release();
    console.error('Greška pri masovnom izdavanju:', error);
    return NextResponse.json({ error: 'Interna greška na serveru.' }, { status: 500 });
  }
}
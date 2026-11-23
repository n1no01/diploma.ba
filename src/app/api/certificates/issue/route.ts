import { NextResponse } from 'next/server';
import { Pool } from 'pg';
import { ethers } from 'ethers';
import { sendCertificateEmail } from '../../../lib/email';
import { getServerSession } from 'next-auth';
import { computeCertHash, generateHashSalt } from '../../../lib/certHash';
import { findExistingCertificates } from '../../../lib/duplicates';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

const CONTRACT_ABI = [
  "function registerCertificate(string memory certHash) public"
];

export async function POST(req: Request) {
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
    const institutionName = instCheck.rows[0].name;

    const body = await req.json();
    // DODANO: Izvlačimo i expiresAt iz tijela zahtjeva
    const { studentName, studentEmail, certificateType, identifier, metadata, expiresAt } = body;
    const allowDuplicates = body.allowDuplicates === true;
    // Slanje maila je opcionalno; kod pojedinačnog izdavanja je po defaultu uključeno
    const sendEmail = body.sendEmail !== false;

    if (!studentEmail || !studentName) {
      client.release();
      return NextResponse.json(
        { error: 'Email studenta i ime su obavezni.' },
        { status: 400 }
      );
    }

    const finalCertType = certificateType || 'Diploma o završenom studiju';
    const validMetadata = metadata && typeof metadata === 'object' ? metadata : {};
    const metadataString = JSON.stringify(validMetadata);
    const cleanIdentifier = identifier ? identifier.trim() : '';
    
    // Obrada datuma isteka (ako je proslijeđen, pretvaramo ga u format za bazu, inače je null)
    const finalExpiresAt = expiresAt ? new Date(expiresAt) : null;

    // Upozorenje ako je potpuno isti certifikat (isti podaci) već izdat i aktivan.
    // Hash se ne može koristiti za to jer je zbog salta svaki put drugačiji.
    if (!allowDuplicates) {
      const dups = await findExistingCertificates(client, institutionId, finalCertType, [
        { name: studentName, email: studentEmail, identifier: cleanIdentifier, metadata: validMetadata },
      ]);
      if (dups.size > 0) {
        client.release();
        return NextResponse.json(
          {
            error: 'Već ste izdali ovakav certifikat (isto ime, e-mail, vrsta, identifikator i podaci) i on je još aktivan. Ako ga želite izdati ponovo, potvrdite izdavanje.',
            code: 'DUPLICATE',
          },
          { status: 409 }
        );
      }
    }

    // Računanje hasha preko centralne funkcije (sa nasumičnim saltom)
    const hashSalt = generateHashSalt();
    const certificateHash = computeCertHash({
      institutionId,
      studentName,
      studentEmail,
      certificateType: finalCertType,
      identifier: cleanIdentifier,
      metadata: validMetadata,
      salt: hashSalt,
    });

    const rpcUrl = process.env.BLOCKCHAIN_RPC_URL;
    const contractAddress = process.env.CONTRACT_ADDRESS;
    const adminPrivateKey = process.env.ADMIN_PRIVATE_KEY;

    if (!rpcUrl || !contractAddress || !adminPrivateKey) {
      client.release();
      return NextResponse.json(
        { error: 'Sistemska greška: Nedostaju konfiguracioni parametri za blockchain.' },
        { status: 500 }
      );
    }

    let txHash: string;
    try {
      const provider = new ethers.JsonRpcProvider(rpcUrl);
      const wallet = new ethers.Wallet(adminPrivateKey, provider);
      const contract = new ethers.Contract(contractAddress, CONTRACT_ABI, wallet);

      const tx = await contract.registerCertificate(certificateHash);
      const receipt = await tx.wait();
      txHash = receipt?.hash || tx.hash;
    } catch (bcError: any) {
      client.release();
      console.error('Blockchain greška:', bcError);
      return NextResponse.json(
        { error: 'Greška pri upisu na blockchain.' },
        { status: 500 }
      );
    }

    // DODANO: Uključena kolona expires_at u INSERT upit ($9)
    const queryText = `
      INSERT INTO certificates (
        student_name, student_email, identifier, certificate_type, 
        institution_id, metadata, certificate_hash, tx_hash, expires_at, hash_salt, status, created_at
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 'active', NOW())
      RETURNING id;
    `;
    
    const values = [
      studentName.trim(), 
      studentEmail.trim(), 
      cleanIdentifier || null,
      finalCertType, 
      institutionId, 
      metadataString, 
      certificateHash, 
      txHash,
      finalExpiresAt, // Vrijednost za expires_at ($9)
      hashSalt
    ];

    const result = await client.query(queryText, values);
    client.release();

    // Mail se šalje nakon što je certifikat već sačuvan; greška u slanju ne utiče na certifikat
    let emailSent = false;
    if (sendEmail) try {
      const mail = await sendCertificateEmail({
        studentEmail: studentEmail.trim(), 
        studentName: studentName.trim(), 
        institutionName,
        certificateTitle: finalCertType,
        verifyToken: certificateHash,
        certificateId: result.rows[0].id,
      });
      emailSent = mail.success;
    } catch (emailErr) {
      console.error('Greška pri slanju emaila:', emailErr);
    }

    return NextResponse.json({
      success: true,
      message: 'Certifikat uspješno izdat i zaveden na blockchain!',
      certificateId: result.rows[0].id,
      txHash,
      certificateHash,
      emailSent,
    });

  } catch (error: any) {
    if (client) client.release();
    console.error('Greška:', error);
    return NextResponse.json({ error: 'Interna greška na serveru.' }, { status: 500 });
  }
}
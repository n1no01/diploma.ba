import { NextResponse } from 'next/server';
import { Pool } from 'pg';
import { renderCertificatePdf } from '@/app/lib/certificatePdf';
import { pickDesign } from '@/app/lib/certificateDesign.server';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> } 
) {
  try {
    const resolvedParams = await params; 
    const certHash = resolvedParams.id;   

    const result = await pool.query(
      `SELECT c.id, c.student_name, c.certificate_type, c.identifier, c.certificate_hash, c.tx_hash, c.status, c.expires_at, c.created_at, 
              i.name as institution_name, i.logo_url, i.certificate_design 
       FROM certificates c
       JOIN institutions i ON c.institution_id = i.id
       WHERE LOWER(c.certificate_hash) = LOWER($1)`,
      [certHash]
    );

    if (result.rows.length === 0) {
      return NextResponse.json({ error: 'Certifikat nije pronađen.' }, { status: 404 });
    }

    const cert = result.rows[0];

    if (cert.status === 'revoked') {
      return NextResponse.json({ error: 'Ovaj certifikat je poništen od strane izdavača.' }, { status: 400 });
    }

    const verifyUrl = `${process.env.APP_URL || 'https://diploma.ba'}/verifikuj?hash=${cert.certificate_hash}`;
    const pdfBuffer = await renderCertificatePdf(
      {
        institutionName: cert.institution_name,
        logoUrl: cert.logo_url,
        certificateType: cert.certificate_type,
        studentName: cert.student_name,
        createdAt: cert.created_at,
        expiresAt: cert.expires_at,
        certificateHash: cert.certificate_hash,
        txHash: cert.tx_hash,
        verifyUrl,
      },
      // Poseban dizajn za program (vrstu certifikata) ako postoji, inače zadani dizajn ustanove
      pickDesign(cert.certificate_design, cert.certificate_type)
    );

    return new NextResponse(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `inline; filename="Certifikat-${certHash.substring(0, 8)}.pdf"`,
      },
    });

  } catch (error) {
    console.error("Greška pri generisanju PDF certifikata:", error);
    return NextResponse.json({ error: 'Greška pri generisanju PDF-a.' }, { status: 500 });
  }
}
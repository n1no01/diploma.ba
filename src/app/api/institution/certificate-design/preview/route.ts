import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { Pool } from 'pg';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { sanitizeDesign } from '@/app/lib/certificateDesign.server';
import { renderCertificatePdf } from '@/app/lib/certificatePdf';
import { consumeRateLimit } from '@/app/lib/rateLimit';

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

// Pregled (PDF s probnim podacima) za dizajn koji još nije snimljen
export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    const email = session?.user?.email;
    if (!email) return NextResponse.json({ error: 'Neautorizovan pristup.' }, { status: 401 });

    if (!(await consumeRateLimit(`design-preview:${email.toLowerCase()}`, 120, 600))) {
      return NextResponse.json({ error: 'Previše zahtjeva za pregled. Pričekajte nekoliko minuta.' }, { status: 429 });
    }

    let body: { design?: unknown; program?: unknown };
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: 'Neispravan zahtjev.' }, { status: 400 });
    }
    const design = sanitizeDesign(body.design);
    const programName = typeof body.program === 'string' ? body.program.replace(/\s+/g, ' ').trim().slice(0, 120) : '';

    const inst = await pool.query('SELECT name, logo_url FROM institutions WHERE LOWER(email) = LOWER($1)', [email]);
    if (inst.rows.length === 0) return NextResponse.json({ error: 'Institucija nije pronađena.' }, { status: 404 });

    const sampleHash = 'a1b2c3d4e5f60718293a4b5c6d7e8f90a1b2c3d4e5f60718293a4b5c6d7e8f90';
    const pdf = await renderCertificatePdf(
      {
        institutionName: inst.rows[0].name,
        logoUrl: inst.rows[0].logo_url,
        certificateType: programName || 'Naziv certifikata',
        studentName: 'Ime i Prezime',
        createdAt: new Date(),
        expiresAt: null,
        certificateHash: sampleHash,
        txHash: '0x' + sampleHash,
        verifyUrl: `${process.env.APP_URL || 'https://diploma.ba'}/verifikuj`,
      },
      design
    );

    return new NextResponse(new Uint8Array(pdf), {
      status: 200,
      headers: { 'Content-Type': 'application/pdf', 'Cache-Control': 'no-store' },
    });
  } catch (error) {
    console.error('Greška pri pregledu dizajna:', error);
    return NextResponse.json({ error: 'Greška pri generisanju pregleda.' }, { status: 500 });
  }
}

import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { Pool } from 'pg';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { sanitizeDesign } from '@/app/lib/certificateDesign.server';
import { consumeRateLimit } from '@/app/lib/rateLimit';

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function getEmail(): Promise<string | null> {
  const session = await getServerSession(authOptions);
  return session?.user?.email ?? null;
}

// Trenutni dizajn ustanove (potpun, sa zadanim vrijednostima gdje ništa nije podešeno)
export async function GET() {
  const email = await getEmail();
  if (!email) return NextResponse.json({ error: 'Neautorizovan pristup.' }, { status: 401 });

  const result = await pool.query(
    'SELECT certificate_design FROM institutions WHERE LOWER(email) = LOWER($1)',
    [email]
  );
  if (result.rows.length === 0) return NextResponse.json({ error: 'Institucija nije pronađena.' }, { status: 404 });

  const raw = result.rows[0].certificate_design;
  return NextResponse.json({ design: sanitizeDesign(raw), isCustom: !!raw }, { headers: { 'Cache-Control': 'no-store' } });
}

// Snimanje dizajna
export async function PUT(req: Request) {
  const email = await getEmail();
  if (!email) return NextResponse.json({ error: 'Neautorizovan pristup.' }, { status: 401 });
  if (!(await consumeRateLimit(`design-save:${email.toLowerCase()}`, 60, 3600))) {
    return NextResponse.json({ error: 'Previše pokušaja. Pokušajte kasnije.' }, { status: 429 });
  }

  let body: { design?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Neispravan zahtjev.' }, { status: 400 });
  }

  const design = sanitizeDesign(body.design);
  const result = await pool.query(
    'UPDATE institutions SET certificate_design = $1 WHERE LOWER(email) = LOWER($2) RETURNING id',
    [JSON.stringify(design), email]
  );
  if (result.rowCount === 0) return NextResponse.json({ error: 'Institucija nije pronađena.' }, { status: 404 });

  return NextResponse.json({ success: true, design });
}

// Povratak na zadani izgled
export async function DELETE() {
  const email = await getEmail();
  if (!email) return NextResponse.json({ error: 'Neautorizovan pristup.' }, { status: 401 });

  await pool.query('UPDATE institutions SET certificate_design = NULL WHERE LOWER(email) = LOWER($1)', [email]);
  return NextResponse.json({ success: true });
}

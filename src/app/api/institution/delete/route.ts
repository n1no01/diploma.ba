import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { Pool } from 'pg';
import bcrypt from 'bcryptjs';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { consumeRateLimit } from '@/app/lib/rateLimit';
import { sendAccountDeletedEmail } from '@/app/lib/institutionMail';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

// POST: trajno brisanje naloga ustanove i svih podataka polaznika iz baze.
// Hash na blockchainu ostaje (ne može se obrisati), ali se bez podataka iz baze više ne može povezati s certifikatom.
export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Neautorizovan pristup.' }, { status: 401 });
    }
    const sessionEmail = session.user.email.toLowerCase();

    if (!(await consumeRateLimit(`delete-account:${sessionEmail}`, 5, 3600))) {
      return NextResponse.json({ error: 'Previše pokušaja. Pokušajte ponovo za sat vremena.' }, { status: 429 });
    }

    let body: { password?: string; confirmEmail?: string } = {};
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: 'Neispravan zahtjev.' }, { status: 400 });
    }

    const found = await pool.query(
      'SELECT id, name, email, role, password_hash FROM institutions WHERE LOWER(email) = LOWER($1)',
      [sessionEmail]
    );
    if (found.rows.length === 0) {
      return NextResponse.json({ error: 'Institucija nije pronađena.' }, { status: 404 });
    }
    const inst = found.rows[0];

    if (inst.role === 'ADMIN') {
      return NextResponse.json({ error: 'Administratorski nalog se ne može obrisati ovdje.' }, { status: 403 });
    }

    // Potvrda: upisana e-mail adresa naloga (+ lozinka za naloge s lozinkom)
    if (String(body.confirmEmail || '').trim().toLowerCase() !== String(inst.email).toLowerCase()) {
      return NextResponse.json({ error: 'Upisana e-mail adresa se ne poklapa s adresom naloga.' }, { status: 400 });
    }
    if (inst.password_hash !== 'GOOGLE_OAUTH_ACCOUNT') {
      if (!body.password) {
        return NextResponse.json({ error: 'Unesite lozinku za potvrdu.' }, { status: 400 });
      }
      if (!(await bcrypt.compare(body.password, inst.password_hash))) {
        return NextResponse.json({ error: 'Pogrešna lozinka.' }, { status: 403 });
      }
    }

    // Sve ili ništa: prvo certifikati (podaci polaznika), zatim sama ustanova
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query('DELETE FROM certificates WHERE institution_id = $1', [inst.id]);
      await client.query('DELETE FROM institutions WHERE id = $1', [inst.id]);
      await client.query('COMMIT');
    } catch (dbError) {
      await client.query('ROLLBACK');
      throw dbError;
    } finally {
      client.release();
    }

    // Potvrda e-mailom; neuspjeh slanja ne poništava brisanje
    try {
      await sendAccountDeletedEmail(inst.name, inst.email);
    } catch (mailError) {
      console.error('Slanje potvrde o brisanju nije uspjelo:', mailError);
    }

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Greška na serveru';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

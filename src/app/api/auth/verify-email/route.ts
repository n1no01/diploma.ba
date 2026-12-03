import { NextResponse } from 'next/server';
import { Pool } from 'pg';
import { autoApproveEnabled, emailMatchesWebsite } from '@/app/lib/domainMatch';
import { notifyAdminPending, sendApprovedEmail } from '@/app/lib/institutionMail';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { email, code } = body;

    if (!email || !code) {
      return NextResponse.json(
        { error: 'Email i verifikacioni kod su obavezni.' },
        { status: 400 }
      );
    }

    const client = await pool.connect();

    // Pronalazimo korisnika po emailu i provjeravamo kod
    const result = await client.query(
      'SELECT id, name, website, is_approved, verification_token, email_verified, verification_locked_until FROM institutions WHERE email = $1',
      [email]
    );

    if (result.rows.length === 0) {
      client.release();
      return NextResponse.json(
        { error: 'Ustanova s ovim emailom nije pronađena.' },
        { status: 404 }
      );
    }

    const institution = result.rows[0];

    // Provjera da li je već verifikovan
    if (institution.email_verified) {
      client.release();
      return NextResponse.json(
        { error: 'Email je već verifikovan.' },
        { status: 400 }
      );
    }

    // Zaključano nakon previše pogrešnih pokušaja
    if (institution.verification_locked_until && new Date(institution.verification_locked_until) > new Date()) {
      client.release();
      return NextResponse.json(
        { error: 'Previše pogrešnih pokušaja. Pokušajte ponovo za 15 minuta.' },
        { status: 429 }
      );
    }

    // Provjera da li se kod poklapa
    if (institution.verification_token !== String(code).trim()) {
      // Brojimo pogrešne pokušaje; nakon 5 zaključavamo na 15 minuta
      await client.query(
        `UPDATE institutions
         SET verification_locked_until = CASE WHEN verification_attempts + 1 >= 5 THEN NOW() + INTERVAL '15 minutes' ELSE verification_locked_until END,
             verification_attempts = CASE WHEN verification_attempts + 1 >= 5 THEN 0 ELSE verification_attempts + 1 END
         WHERE id = $1`,
        [institution.id]
      );
      client.release();
      return NextResponse.json(
        { error: 'Neispravan verifikacioni kod. Pokušajte ponovo.' },
        { status: 400 }
      );
    }

    // Ažuriramo bazu: email_verified postaje TRUE, a brišemo token da se ne može ponovo iskoristiti
    await client.query(
      'UPDATE institutions SET email_verified = TRUE, verification_token = NULL, verification_attempts = 0, verification_locked_until = NULL WHERE email = $1',
      [email]
    );

    // Automatska verifikacija: e-mail je na domeni web stranice ustanove (i nije besplatni e-mail servis).
    // Sve ostale ustanove ostaju neodobrene dok ih admin ručno ne verifikuje.
    const autoApproved =
      !institution.is_approved && autoApproveEnabled() && emailMatchesWebsite(email, institution.website);

    if (autoApproved) {
      await client.query('UPDATE institutions SET is_approved = TRUE WHERE id = $1', [institution.id]);
    }

    client.release();

    // Slanje maila ne smije srušiti odgovor: verifikacija je već upisana
    if (autoApproved) {
      try {
        await sendApprovedEmail(institution.name, email);
      } catch (mailError) {
        console.error('Slanje maila o odobrenju nije uspjelo:', mailError);
      }
    } else if (!institution.is_approved) {
      const reason = institution.website
        ? 'E-mail nije na domeni web stranice ili je besplatni e-mail servis.'
        : 'Web stranica nije unesena.';
      try {
        await notifyAdminPending(institution.name, email, institution.website, reason);
      } catch (mailError) {
        console.error('Obavijest adminu nije poslana:', mailError);
      }
    }

    return NextResponse.json({
      success: true,
      autoApproved,
      message: autoApproved
        ? 'Email je potvrđen, a ustanova je verifikovana. Možete se prijaviti i izdavati certifikate.'
        : 'Email uspješno verifikovan! Račun čeka ručnu verifikaciju administratora.',
    });

  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Greška pri verifikaciji koda';
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}
import { Resend } from 'resend';

const resend = new Resend(process.env.RESEND_API_KEY);

const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export async function sendApprovedEmail(name: string, email: string) {
  await resend.emails.send({
    from: 'Diploma.ba <noreply@diploma.ba>',
    to: email,
    subject: 'Vaš račun je odobren - Diploma.ba',
    html: `
      <div style="font-family: Arial, sans-serif; padding: 20px; max-width: 600px; margin: 0 auto; background-color: #f9fafb; border-radius: 8px;">
        <h2 style="color: #111827;">Dobrodošli, ${escapeHtml(name)}!</h2>
        <p style="color: #374151; font-size: 16px;">Vaša ustanova je verifikovana jer je e-mail adresa na domeni vaše web stranice. Nalog je spreman za izdavanje certifikata.</p>
        <div style="margin: 25px 0;">
          <a href="https://diploma.ba/login" style="background-color: #2563eb; color: #ffffff; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">Prijavite se na portal</a>
        </div>
      </div>
    `,
  });
}

// Obavijest adminu samo kad je potrebna ručna verifikacija. Ništa se ne šalje ako ADMIN_NOTIFY_EMAIL nije postavljen.
export async function notifyAdminPending(name: string, email: string, website: string | null, reason: string) {
  const to = process.env.ADMIN_NOTIFY_EMAIL;
  if (!to) return;
  await resend.emails.send({
    from: 'Diploma.ba <noreply@diploma.ba>',
    to,
    subject: `Nova ustanova čeka ručnu verifikaciju: ${name}`,
    html: `
      <div style="font-family: Arial, sans-serif; padding: 20px; max-width: 600px;">
        <h3>Ustanova čeka ručnu verifikaciju</h3>
        <p><b>Naziv:</b> ${escapeHtml(name)}<br><b>E-mail:</b> ${escapeHtml(email)}<br><b>Web:</b> ${escapeHtml(website || 'nije unesena')}</p>
        <p><b>Razlog:</b> ${escapeHtml(reason)}</p>
        <p><a href="https://diploma.ba/admin">Otvori admin panel</a></p>
      </div>
    `,
  });
}

export async function sendAccountDeletedEmail(name: string, email: string) {
  await resend.emails.send({
    from: 'Diploma.ba <noreply@diploma.ba>',
    to: email,
    subject: 'Vaš nalog je obrisan - Diploma.ba',
    html: `
      <div style="font-family: Arial, sans-serif; padding: 20px; max-width: 600px; margin: 0 auto; background-color: #f9fafb; border-radius: 8px;">
        <h2 style="color: #111827;">Nalog je obrisan</h2>
        <p style="color: #374151; font-size: 16px;">Nalog ustanove ${escapeHtml(name)} i svi podaci polaznika obrisani su iz naše baze. Kriptografski otisci certifikata na javnom blockchainu ostaju, ali se bez podataka iz baze više ne mogu povezati s certifikatima.</p>
        <p style="color: #6b7280; font-size: 14px;">Ako niste vi zatražili brisanje, odmah nam se javite na info@diploma.ba.</p>
      </div>
    `,
  });
}

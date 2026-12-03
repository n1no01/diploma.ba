// Automatska verifikacija ustanove: e-mail adresa mora biti na istoj domeni kao web stranica ustanove.
// Dokazuje da ustanova kontroliše sandučić na toj domeni, ne da je pravno ovlaštena (vidi stranicu Povjerenje).

const FREE_MAIL = new Set([
  'gmail.com', 'googlemail.com', 'yahoo.com', 'ymail.com', 'outlook.com', 'hotmail.com', 'live.com', 'msn.com',
  'icloud.com', 'me.com', 'aol.com', 'proton.me', 'protonmail.com', 'pm.me', 'gmx.com', 'gmx.net', 'mail.com',
  'zoho.com', 'yandex.com', 'bih.net.ba', 'hotmail.rs', 'outlook.rs', 'yahoo.rs',
]);

function stripWww(host: string): string {
  return host.toLowerCase().replace(/^www\./, '');
}

// Domena e-maila (bez "www."), ili null ako adresa nije ispravna.
export function emailDomain(email: string): string | null {
  const at = email.lastIndexOf('@');
  if (at < 1 || at === email.length - 1) return null;
  return stripWww(email.slice(at + 1).trim());
}

// true ako je e-mail na domeni web stranice (ili njenoj poddomeni) i nije besplatni e-mail servis.
export function emailMatchesWebsite(email: string, website: string | null | undefined): boolean {
  if (!website) return false;
  const mailHost = emailDomain(email);
  if (!mailHost || !mailHost.includes('.')) return false;

  let siteHost: string;
  try {
    siteHost = stripWww(new URL(website).hostname);
  } catch {
    return false;
  }
  if (!siteHost.includes('.')) return false;
  if (FREE_MAIL.has(mailHost) || FREE_MAIL.has(siteHost)) return false;

  return mailHost === siteHost || mailHost.endsWith(`.${siteHost}`);
}

// Automatsko odobravanje se može isključiti postavljanjem AUTO_APPROVE_DOMAIN=off.
export function autoApproveEnabled(): boolean {
  return (process.env.AUTO_APPROVE_DOMAIN || '').toLowerCase() !== 'off';
}

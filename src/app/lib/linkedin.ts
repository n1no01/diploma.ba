// Linkovi za LinkedIn: dodavanje u sekciju "Licenses & Certifications" i dijeljenje objave.
// Ne šalju se lični podaci vlasnika; LinkedIn dobija samo naziv, izdavaoca, datume i link za provjeru.

interface LinkedInCert {
  name: string;
  organizationName: string;
  issuedAt?: string | Date | null;
  expiresAt?: string | Date | null;
  certUrl: string;
  certId?: string;
}

export function linkedInAddToProfileUrl(c: LinkedInCert): string {
  const params = new URLSearchParams({
    startTask: 'CERTIFICATION_NAME',
    name: c.name.slice(0, 100),
    organizationName: c.organizationName.slice(0, 100),
    certUrl: c.certUrl,
  });
  const issued = c.issuedAt ? new Date(c.issuedAt) : null;
  if (issued && !Number.isNaN(issued.getTime())) {
    params.set('issueYear', String(issued.getFullYear()));
    params.set('issueMonth', String(issued.getMonth() + 1));
  }
  const expires = c.expiresAt ? new Date(c.expiresAt) : null;
  if (expires && !Number.isNaN(expires.getTime())) {
    params.set('expirationYear', String(expires.getFullYear()));
    params.set('expirationMonth', String(expires.getMonth() + 1));
  }
  if (c.certId) params.set('certId', c.certId.slice(0, 80));
  return `https://www.linkedin.com/profile/add?${params.toString()}`;
}

export function linkedInShareUrl(url: string): string {
  return `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`;
}

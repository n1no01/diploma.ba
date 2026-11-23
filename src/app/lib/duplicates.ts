import type { PoolClient } from 'pg';
import { canonicalizeJson } from './certHash';

export interface DupItem {
  name: string;
  email: string;
  identifier?: string | null;
  metadata?: unknown;
}

export interface ExistingCert {
  id: number;
  certificate_hash: string;
  tx_hash: string | null;
  status: string;
}

function norm(v: unknown): string {
  return typeof v === 'string' ? v.trim().toLowerCase() : '';
}

function canonMeta(m: unknown): string {
  let v = m;
  if (typeof v === 'string') {
    try { v = JSON.parse(v); } catch { v = {}; }
  }
  return canonicalizeJson(v || {});
}

export function dupKey(name: string, email: string, identifier: string | null | undefined, metadata: unknown): string {
  return `${norm(name)}|${norm(email)}|${(identifier || '').trim()}|${canonMeta(metadata)}`;
}

/**
 * Nalazi AKTIVNE certifikate iste ustanove koji su potpuno isti kao novi:
 * isto ime, e-mail, vrsta, identifikator i metapodaci. Vraća Map: indeks stavke -> postojeći certifikat.
 * Hash se ne može koristiti jer je zbog salta svaki put drugačiji.
 */
export async function findExistingCertificates(
  client: PoolClient,
  institutionId: number | string,
  certType: string,
  items: DupItem[]
): Promise<Map<number, ExistingCert>> {
  const result = new Map<number, ExistingCert>();
  if (items.length === 0) return result;

  const emails = Array.from(new Set(items.map((i) => norm(i.email))));
  const res = await client.query(
    `SELECT id, certificate_hash, tx_hash, status, student_name, student_email, identifier, metadata
       FROM certificates
      WHERE institution_id = $1
        AND LOWER(TRIM(certificate_type)) = $2
        AND status IS DISTINCT FROM 'revoked'
        AND LOWER(TRIM(student_email)) = ANY($3)`,
    [institutionId, norm(certType), emails]
  );

  const byKey = new Map<string, ExistingCert>();
  for (const r of res.rows) {
    const k = dupKey(r.student_name, r.student_email, r.identifier, r.metadata);
    if (!byKey.has(k)) {
      byKey.set(k, { id: r.id, certificate_hash: r.certificate_hash, tx_hash: r.tx_hash, status: r.status });
    }
  }

  items.forEach((it, idx) => {
    const found = byKey.get(dupKey(it.name, it.email, it.identifier, it.metadata));
    if (found) result.set(idx, found);
  });
  return result;
}

/** Indeksi stavki koje se u istoj listi ponavljaju (prva pojava se ne računa). */
export function findDuplicatesWithin(items: DupItem[]): Set<number> {
  const seen = new Set<string>();
  const dups = new Set<number>();
  items.forEach((it, idx) => {
    const k = dupKey(it.name, it.email, it.identifier, it.metadata);
    if (seen.has(k)) dups.add(idx);
    else seen.add(k);
  });
  return dups;
}

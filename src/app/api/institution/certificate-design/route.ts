import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { Pool } from 'pg';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import {
  DEFAULT_DESIGN,
  MAX_PROGRAM_DESIGNS,
  MAX_PROGRAM_NAME,
  normalizeProgramName,
} from '@/app/lib/certificateDesign';
import {
  findProgramKey,
  parseDesignSet,
  sanitizeDesign,
  serializeDesignSet,
} from '@/app/lib/certificateDesign.server';
import { consumeRateLimit } from '@/app/lib/rateLimit';

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function getEmail(): Promise<string | null> {
  const session = await getServerSession(authOptions);
  return session?.user?.email ?? null;
}

function programFrom(value: unknown): string {
  return typeof value === 'string' ? normalizeProgramName(value) : '';
}

// GET                  -> zadani dizajn + popis programa s posebnim dizajnom + prijedlozi (programi koje je ustanova već izdavala)
// GET ?program=Naziv   -> dizajn za taj program (ako ga nema, zadani dizajn kao polazište, isCustom = false)
export async function GET(req: Request) {
  const email = await getEmail();
  if (!email) return NextResponse.json({ error: 'Neautorizovan pristup.' }, { status: 401 });

  const result = await pool.query(
    'SELECT id, certificate_design FROM institutions WHERE LOWER(email) = LOWER($1)',
    [email]
  );
  if (result.rows.length === 0) return NextResponse.json({ error: 'Institucija nije pronađena.' }, { status: 404 });

  const raw = result.rows[0].certificate_design;
  const set = parseDesignSet(raw);
  const headers = { 'Cache-Control': 'no-store' };

  const program = programFrom(new URL(req.url).searchParams.get('program'));
  if (program) {
    const key = findProgramKey(set, program);
    return NextResponse.json(
      { design: key ? set.programs[key] : set.default, isCustom: !!key, program: key ?? program },
      { headers }
    );
  }

  const issued = await pool.query(
    `SELECT DISTINCT certificate_type FROM certificates
     WHERE institution_id = $1 AND certificate_type IS NOT NULL AND certificate_type <> ''
     ORDER BY certificate_type LIMIT 100`,
    [result.rows[0].id]
  );
  const programs = Object.keys(set.programs).sort((a, b) => a.localeCompare(b, 'bs'));
  const suggested = issued.rows
    .map((r) => String(r.certificate_type))
    .filter((t) => !findProgramKey(set, t));

  return NextResponse.json(
    { design: set.default, isCustom: !!raw, programs, suggested, maxPrograms: MAX_PROGRAM_DESIGNS },
    { headers }
  );
}

// Snimanje dizajna: { design } za zadani dizajn ili { program, design } za poseban dizajn programa
export async function PUT(req: Request) {
  const email = await getEmail();
  if (!email) return NextResponse.json({ error: 'Neautorizovan pristup.' }, { status: 401 });
  if (!(await consumeRateLimit(`design-save:${email.toLowerCase()}`, 60, 3600))) {
    return NextResponse.json({ error: 'Previše pokušaja. Pokušajte kasnije.' }, { status: 429 });
  }

  let body: { design?: unknown; program?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Neispravan zahtjev.' }, { status: 400 });
  }

  const design = sanitizeDesign(body.design);
  const program = programFrom(body.program);
  if (body.program !== undefined && body.program !== null && body.program !== '' && !program) {
    return NextResponse.json({ error: `Naziv programa je obavezan (do ${MAX_PROGRAM_NAME} znakova).` }, { status: 400 });
  }

  const current = await pool.query(
    'SELECT id, certificate_design FROM institutions WHERE LOWER(email) = LOWER($1)',
    [email]
  );
  if (current.rows.length === 0) return NextResponse.json({ error: 'Institucija nije pronađena.' }, { status: 404 });

  const raw = current.rows[0].certificate_design;
  const set = parseDesignSet(raw);
  let hasDefault = !!raw;

  if (program) {
    const key = findProgramKey(set, program);
    if (!key && Object.keys(set.programs).length >= MAX_PROGRAM_DESIGNS) {
      return NextResponse.json(
        { error: `Najviše ${MAX_PROGRAM_DESIGNS} posebnih dizajna po programu. Uklonite neki da dodate novi.` },
        { status: 400 }
      );
    }
    set.programs[key ?? program] = design;
  } else {
    set.default = design;
    hasDefault = true;
  }

  await pool.query('UPDATE institutions SET certificate_design = $1 WHERE id = $2', [
    serializeDesignSet(set, hasDefault),
    current.rows[0].id,
  ]);

  return NextResponse.json({ success: true, design, program: program || null });
}

// DELETE ?program=Naziv -> program se vraća na zadani dizajn; bez parametra -> briše se zadani dizajn
// (posebni dizajni po programu ostaju).
export async function DELETE(req: Request) {
  const email = await getEmail();
  if (!email) return NextResponse.json({ error: 'Neautorizovan pristup.' }, { status: 401 });

  const current = await pool.query(
    'SELECT id, certificate_design FROM institutions WHERE LOWER(email) = LOWER($1)',
    [email]
  );
  if (current.rows.length === 0) return NextResponse.json({ error: 'Institucija nije pronađena.' }, { status: 404 });

  const raw = current.rows[0].certificate_design;
  const set = parseDesignSet(raw);
  const program = programFrom(new URL(req.url).searchParams.get('program'));
  let hasDefault = !!raw;

  if (program) {
    const key = findProgramKey(set, program);
    if (key) delete set.programs[key];
  } else {
    set.default = { ...DEFAULT_DESIGN };
    hasDefault = false;
  }

  await pool.query('UPDATE institutions SET certificate_design = $1 WHERE id = $2', [
    serializeDesignSet(set, hasDefault),
    current.rows[0].id,
  ]);
  return NextResponse.json({ success: true });
}

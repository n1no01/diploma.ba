import {
  BORDER_STYLES,
  CertificateDesign,
  DEFAULT_DESIGN,
  MAX_BACKGROUND_CHARS,
  MAX_BACKGROUND_FADE,
  MAX_PROGRAM_DESIGNS,
  MAX_SHAPES,
  ORIENTATIONS,
  SHAPES,
  normalizeProgramName,
  sameProgram,
  type BorderStyle,
  type DesignSet,
  type Orientation,
  type Shape,
} from './certificateDesign';

const HEX = /^#[0-9a-fA-F]{6}$/;
const DATA_URL = /^data:image\/(png|jpeg);base64,[A-Za-z0-9+/]+={0,2}$/;
export const MAX_SIGNATURE_CHARS = 450_000; // ~330 KB slike

function cleanText(v: unknown, max: number): string {
  if (typeof v !== 'string') return '';
  // eslint-disable-next-line no-control-regex
  return v.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
}

function color(v: unknown, fallback: string): string {
  return typeof v === 'string' && HEX.test(v) ? v.toLowerCase() : fallback;
}

function validImage(v: unknown, maxChars: number): string {
  if (typeof v !== 'string' || !v) return '';
  if (v.length > maxChars || !DATA_URL.test(v)) return '';
  try {
    const bytes = Buffer.from(v.slice(v.indexOf(',') + 1), 'base64');
    const isPng = bytes.length > 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
    const isJpg = bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
    return isPng || isJpg ? v : '';
  } catch {
    return '';
  }
}

/** Prima bilo šta (npr. tijelo zahtjeva ili sadržaj iz baze) i vraća ispravan, potpun dizajn. */
export function sanitizeDesign(input: unknown): CertificateDesign {
  let raw: Record<string, unknown> = {};
  if (typeof input === 'string') {
    try { raw = JSON.parse(input); } catch { raw = {}; }
  } else if (input && typeof input === 'object') {
    raw = input as Record<string, unknown>;
  }

  const border = (BORDER_STYLES as readonly string[]).includes(raw.border as string)
    ? (raw.border as BorderStyle)
    : DEFAULT_DESIGN.border;

  const shapes: Shape[] = [];
  if (Array.isArray(raw.shapes)) {
    for (const s of raw.shapes) {
      if ((SHAPES as readonly string[]).includes(s) && !shapes.includes(s as Shape)) shapes.push(s as Shape);
      if (shapes.length >= MAX_SHAPES) break;
    }
  }

  return {
    primaryColor: color(raw.primaryColor, DEFAULT_DESIGN.primaryColor),
    accentColor: color(raw.accentColor, DEFAULT_DESIGN.accentColor),
    paperColor: color(raw.paperColor, DEFAULT_DESIGN.paperColor),
    border,
    shapes,
    introText: cleanText(raw.introText, 90),
    signerName: cleanText(raw.signerName, 36),
    signerTitle: cleanText(raw.signerTitle, 48),
    signatureImage: validImage(raw.signatureImage, MAX_SIGNATURE_CHARS),
    orientation: (ORIENTATIONS as readonly string[]).includes(raw.orientation as string)
      ? (raw.orientation as Orientation)
      : DEFAULT_DESIGN.orientation,
    backgroundImage: validImage(raw.backgroundImage, MAX_BACKGROUND_CHARS),
    backgroundFade: Math.min(MAX_BACKGROUND_FADE, Math.max(0, Math.round(Number(raw.backgroundFade) || 0))),
  };
}

function parseRaw(input: unknown): Record<string, unknown> {
  if (typeof input === 'string') {
    try { return JSON.parse(input) ?? {}; } catch { return {}; }
  }
  return input && typeof input === 'object' ? (input as Record<string, unknown>) : {};
}

/**
 * Čita sadržaj kolone certificate_design. Podržava stari oblik (jedan dizajn) i novi
 * ({ default, programs }), pa postojeće ustanove rade bez ikakve migracije.
 */
export function parseDesignSet(input: unknown): DesignSet {
  const raw = parseRaw(input);
  const isSet = 'default' in raw || 'programs' in raw;
  if (!isSet) return { default: sanitizeDesign(raw), programs: {} };

  const programs: Record<string, CertificateDesign> = {};
  const rawPrograms = raw.programs && typeof raw.programs === 'object' ? (raw.programs as Record<string, unknown>) : {};
  for (const [name, d] of Object.entries(rawPrograms)) {
    const clean = normalizeProgramName(name);
    if (!clean || Object.keys(programs).length >= MAX_PROGRAM_DESIGNS) continue;
    programs[clean] = sanitizeDesign(d);
  }
  return { default: sanitizeDesign(raw.default), programs };
}

/** Sadržaj za kolonu: null ako ustanova nema nikakvu prilagodbu. */
export function serializeDesignSet(set: DesignSet, hasDefault: boolean): string | null {
  const hasPrograms = Object.keys(set.programs).length > 0;
  if (!hasDefault && !hasPrograms) return null;
  // Samo zadani dizajn: čuvamo ga u starom (ravnom) obliku, kao prije.
  if (!hasPrograms) return JSON.stringify(set.default);
  return JSON.stringify({ default: set.default, programs: set.programs });
}

export function findProgramKey(set: DesignSet, program: string): string | null {
  for (const key of Object.keys(set.programs)) if (sameProgram(key, program)) return key;
  return null;
}

/** Dizajn za konkretan certifikat: poseban za njegov program ako postoji, inače zadani. */
export function pickDesign(input: unknown, certificateType: string | null | undefined): CertificateDesign {
  const set = parseDesignSet(input);
  if (certificateType) {
    const key = findProgramKey(set, certificateType);
    if (key) return set.programs[key];
  }
  return set.default;
}

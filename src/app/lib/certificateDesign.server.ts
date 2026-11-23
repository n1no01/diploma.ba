import {
  BORDER_STYLES,
  CertificateDesign,
  DEFAULT_DESIGN,
  MAX_SHAPES,
  SHAPES,
  type BorderStyle,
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

function validSignature(v: unknown): string {
  if (typeof v !== 'string' || !v) return '';
  if (v.length > MAX_SIGNATURE_CHARS || !DATA_URL.test(v)) return '';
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
    signatureImage: validSignature(raw.signatureImage),
  };
}

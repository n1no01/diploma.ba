// Dizajn certifikata po ustanovi. Ovaj fajl je bez server-only koda (koristi se i u pregledu na klijentu).

export const BORDER_STYLES = ['double', 'single', 'frame', 'none'] as const;
export type BorderStyle = (typeof BORDER_STYLES)[number];

export const SHAPES = ['circles', 'lines', 'dots', 'waves', 'corners', 'stripe'] as const;
export type Shape = (typeof SHAPES)[number];

export const MAX_SHAPES = 3;

export interface CertificateDesign {
  primaryColor: string; // naslovi, ime polaznika, vanjski okvir
  accentColor: string; // naziv ustanove, unutrašnji okvir, oblici
  paperColor: string; // boja pozadine papira
  border: BorderStyle;
  shapes: Shape[];
  introText: string; // zamjena za "Ovaj dokument je izdat na ime"
  signerName: string;
  signerTitle: string;
  signatureImage: string; // data URL (PNG/JPG) ili ''
}

// Zadani izgled: ISTI kao prije uvođenja prilagodbe
export const DEFAULT_DESIGN: CertificateDesign = {
  primaryColor: '#0f172a',
  accentColor: '#2563eb',
  paperColor: '#ffffff',
  border: 'double',
  shapes: [],
  introText: '',
  signerName: '',
  signerTitle: '',
  signatureImage: '',
};

export const DEFAULT_INTRO_TEXT = 'Ovaj dokument je izdat na ime';

export const BORDER_LABELS: Record<BorderStyle, string> = {
  double: 'Dvostruki okvir',
  single: 'Jednostruki okvir',
  frame: 'Debeli okvir s uglovima',
  none: 'Bez okvira',
};

export const SHAPE_LABELS: Record<Shape, string> = {
  circles: 'Krugovi',
  lines: 'Dijagonalne linije',
  dots: 'Tačkice',
  waves: 'Valovi',
  corners: 'Trouglovi u uglovima',
  stripe: 'Trake gore i dolje',
};

export const PALETTES: { name: string; primary: string; accent: string; paper: string }[] = [
  { name: 'Klasična plava', primary: '#0f172a', accent: '#2563eb', paper: '#ffffff' },
  { name: 'Zelena', primary: '#14352a', accent: '#15803d', paper: '#f7fdf9' },
  { name: 'Bordo', primary: '#3b0d1c', accent: '#9f1239', paper: '#fffafa' },
  { name: 'Zlatna', primary: '#2b2110', accent: '#b45309', paper: '#fffbeb' },
  { name: 'Ljubičasta', primary: '#2e1065', accent: '#7c3aed', paper: '#faf8ff' },
  { name: 'Grafit', primary: '#111827', accent: '#475569', paper: '#ffffff' },
];

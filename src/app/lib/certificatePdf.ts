import PDFDocument from 'pdfkit';
import path from 'path';
import QRCode from 'qrcode';
import { CertificateDesign, DEFAULT_INTRO_TEXT } from './certificateDesign';

export interface CertificatePdfData {
  institutionName: string | null;
  logoUrl: string | null;
  certificateType: string | null;
  studentName: string | null;
  createdAt: Date | string;
  expiresAt: Date | string | null;
  certificateHash: string | null;
  txHash: string | null;
  verifyUrl: string;
}

export async function loadLogo(logoUrl: string | null): Promise<Buffer | null> {
  if (!logoUrl) return null;
  try {
    const m = /^data:image\/(?:png|jpeg);base64,(.+)$/.exec(logoUrl);
    if (m) return Buffer.from(m[1], 'base64');
    const res = await fetch(logoUrl);
    if (res.ok) return Buffer.from(await res.arrayBuffer());
  } catch (err) {
    console.error('Greška pri učitavanju logotipa institucije:', err);
  }
  return null;
}

function drawBorder(doc: PDFKit.PDFDocument, d: CertificateDesign, w: number, h: number) {
  if (d.border === 'none') return;
  if (d.border === 'double') {
    doc.rect(20, 20, w - 40, h - 40).lineWidth(3).strokeColor(d.primaryColor).stroke();
    doc.rect(28, 28, w - 56, h - 56).lineWidth(1).strokeColor(d.accentColor).stroke();
  } else if (d.border === 'single') {
    doc.rect(20, 20, w - 40, h - 40).lineWidth(2.5).strokeColor(d.primaryColor).stroke();
  } else if (d.border === 'frame') {
    doc.rect(20, 20, w - 40, h - 40).lineWidth(5).strokeColor(d.primaryColor).stroke();
    doc.rect(32, 32, w - 64, h - 64).lineWidth(1).strokeColor(d.accentColor).stroke();
    const s = 10;
    for (const [x, y] of [[26, 26], [w - 26 - s, 26], [26, h - 26 - s], [w - 26 - s, h - 26 - s]]) {
      doc.rect(x - 1, y - 1, s + 2, s + 2).fillColor(d.paperColor).fill();
      doc.rect(x, y, s, s).fillColor(d.accentColor).fill();
    }
  }
}

function drawShapes(doc: PDFKit.PDFDocument, d: CertificateDesign, w: number, h: number) {
  if (d.shapes.length === 0) return;
  doc.save();
  // Oblici ostaju unutar okvira
  doc.rect(20, 20, w - 40, h - 40).clip();

  for (const shape of d.shapes) {
    doc.save();
    if (shape === 'circles') {
      doc.fillColor(d.accentColor).fillOpacity(0.1);
      doc.circle(60, 60, 130).fill();
      doc.circle(w - 40, h - 30, 150).fill();
      doc.circle(w - 120, 95, 28).fill();
      doc.strokeColor(d.primaryColor).strokeOpacity(0.12).lineWidth(1.5);
      doc.circle(60, 60, 95).stroke();
      doc.circle(w - 40, h - 30, 115).stroke();
    } else if (shape === 'lines') {
      doc.strokeColor(d.accentColor).strokeOpacity(0.28).lineWidth(1);
      for (let i = 1; i <= 14; i++) {
        const o = i * 16;
        doc.moveTo(20 + o, 20).lineTo(20, 20 + o).stroke();
        doc.moveTo(w - 20 - o, h - 20).lineTo(w - 20, h - 20 - o).stroke();
      }
    } else if (shape === 'dots') {
      doc.fillColor(d.accentColor).fillOpacity(0.28);
      for (let r = 0; r < 6; r++) {
        for (let c = 0; c < 9; c++) {
          doc.circle(w - 60 - c * 14, 55 + r * 14, 2).fill();
          if (r < 3) doc.circle(60 + c * 14, h - 55 - r * 14, 2).fill();
        }
      }
    } else if (shape === 'waves') {
      doc.fillColor(d.accentColor).fillOpacity(0.12);
      doc.moveTo(20, h - 70)
        .bezierCurveTo(w * 0.25, h - 110, w * 0.5, h - 40, w * 0.75, h - 80)
        .bezierCurveTo(w * 0.85, h - 95, w * 0.93, h - 90, w - 20, h - 78)
        .lineTo(w - 20, h - 20).lineTo(20, h - 20).closePath().fill();
      doc.fillColor(d.primaryColor).fillOpacity(0.07);
      doc.moveTo(20, h - 52)
        .bezierCurveTo(w * 0.3, h - 85, w * 0.55, h - 25, w * 0.8, h - 62)
        .bezierCurveTo(w * 0.9, h - 75, w * 0.95, h - 66, w - 20, h - 58)
        .lineTo(w - 20, h - 20).lineTo(20, h - 20).closePath().fill();
    } else if (shape === 'corners') {
      const s = 60;
      doc.fillColor(d.accentColor).fillOpacity(0.9);
      doc.moveTo(20, 20).lineTo(20 + s, 20).lineTo(20, 20 + s).closePath().fill();
      doc.moveTo(w - 20, h - 20).lineTo(w - 20 - s, h - 20).lineTo(w - 20, h - 20 - s).closePath().fill();
      doc.fillColor(d.primaryColor).fillOpacity(0.9);
      doc.moveTo(w - 20, 20).lineTo(w - 20 - s, 20).lineTo(w - 20, 20 + s).closePath().fill();
      doc.moveTo(20, h - 20).lineTo(20 + s, h - 20).lineTo(20, h - 20 - s).closePath().fill();
    } else if (shape === 'stripe') {
      doc.fillColor(d.accentColor).fillOpacity(1);
      doc.rect(20, 20, w - 40, 12).fill();
      doc.fillColor(d.primaryColor).fillOpacity(1);
      doc.rect(20, h - 32, w - 40, 12).fill();
    }
    doc.restore();
  }
  doc.restore();
}

/**
 * Crta certifikat. Sa zadanim dizajnom (DEFAULT_DESIGN) izgled je isti kao prije uvođenja prilagodbe.
 */
export async function renderCertificatePdf(data: CertificatePdfData, design: CertificateDesign): Promise<Buffer> {
  const logoBuffer = await loadLogo(data.logoUrl);

  const qrCodeBuffer = await QRCode.toBuffer(data.verifyUrl, {
    type: 'png',
    margin: 1,
    width: 300,
    color: { dark: '#0f172a', light: '#ffffff' },
  });

  const doc = new PDFDocument({ size: 'A4', layout: 'landscape', margin: 40 });
  const chunks: Uint8Array[] = [];
  doc.on('data', (chunk) => chunks.push(chunk));
  const pdfPromise = new Promise<Buffer>((resolve, reject) => {
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', (err) => reject(err));
  });

  doc.registerFont('Roboto-Regular', path.join(process.cwd(), 'public/fonts/Roboto-Regular.ttf'));
  doc.registerFont('Roboto-Bold', path.join(process.cwd(), 'public/fonts/Roboto-Bold.ttf'));

  const pageWidth = doc.page.width;
  const pageHeight = doc.page.height;
  const contentWidth = pageWidth - 120;

  // --- POZADINA I OKVIR ---
  if (design.paperColor.toLowerCase() !== '#ffffff') {
    doc.rect(0, 0, pageWidth, pageHeight).fillColor(design.paperColor).fill();
  }
  drawShapes(doc, design, pageWidth, pageHeight);
  drawBorder(doc, design, pageWidth, pageHeight);

  let currentY = 55;

  if (logoBuffer) {
    try {
      doc.image(logoBuffer, pageWidth / 2 - 30, currentY, { width: 60, height: 60, fit: [60, 60] });
      currentY += 70;
    } catch (err) {
      console.error('Neuspješno renderovanje logotipa u PDF-u:', err);
      currentY += 15;
    }
  } else {
    currentY += 25;
  }

  // 1. Izdavalac
  doc
    .font('Roboto-Bold')
    .fontSize(14)
    .fillColor(design.accentColor)
    .text(data.institutionName ? data.institutionName.toUpperCase() : 'USTANOVA', 60, currentY, {
      align: 'center',
      width: contentWidth,
    });
  currentY += 45;

  // 2. Naziv dokumenta
  let certTitleSize = 28;
  const rawCertTitle = data.certificateType ? data.certificateType.toUpperCase() : 'CERTIFIKAT';
  doc.font('Roboto-Bold').fontSize(certTitleSize);
  while (doc.widthOfString(rawCertTitle) > contentWidth && certTitleSize > 18) {
    certTitleSize -= 1;
    doc.fontSize(certTitleSize);
  }
  doc.fillColor(design.primaryColor).text(rawCertTitle, 60, currentY, { align: 'center', width: contentWidth });
  currentY += 65;

  // 3. Uvodna rečenica
  doc
    .font('Roboto-Regular')
    .fontSize(11)
    .fillColor('#64748b')
    .text(design.introText || DEFAULT_INTRO_TEXT, 60, currentY, { align: 'center', width: contentWidth });
  currentY += 28;

  // 4. Ime polaznika
  let nameSize = 28;
  const rawStudentName = data.studentName || '';
  doc.font('Roboto-Bold').fontSize(nameSize);
  while (doc.widthOfString(rawStudentName) > contentWidth && nameSize > 16) {
    nameSize -= 1;
    doc.fontSize(nameSize);
  }
  doc.fillColor(design.primaryColor).text(rawStudentName, 60, currentY, { align: 'center', width: contentWidth });


  // --- DONJI DIO ---
  const bottomY = 410;
  let datesText = `Datum izdavanja: ${new Date(data.createdAt).toLocaleDateString('bs-BA')}`;
  if (data.expiresAt) {
    datesText += `  |  Rok važenja (Vrijedi do): ${new Date(data.expiresAt).toLocaleDateString('bs-BA')}`;
  }
  doc.font('Roboto-Regular').fontSize(9).fillColor('#64748b').text(datesText, 60, bottomY);
  doc
    .font('Roboto-Regular')
    .fontSize(8)
    .fillColor('#475569')
    .text(`Kod za provjeru: ${data.certificateHash || 'N/A'}`, 60, bottomY + 22);
  doc
    .font('Roboto-Regular')
    .fontSize(8)
    .fillColor('#94a3b8')
    .text(`Zapis na mreži (Base TX): ${data.txHash || 'N/A'}`, 60, bottomY + 38);
  doc.font('Roboto-Bold').fontSize(10).fillColor(design.primaryColor).text('diploma.ba', 60, bottomY + 70);

  // Potpis nadležne osobe (samo ako je podešen)
  if (design.signatureImage || design.signerName || design.signerTitle) {
    const sx = 480;
    const sw = 210;
    const lineY = 452;
    if (design.signatureImage) {
      try {
        const sig = Buffer.from(design.signatureImage.slice(design.signatureImage.indexOf(',') + 1), 'base64');
        doc.image(sig, sx + 15, lineY - 58, { fit: [sw - 30, 52], align: 'center', valign: 'bottom' });
      } catch (err) {
        console.error('Neuspješno renderovanje potpisa u PDF-u:', err);
      }
    }
    doc.save();
    doc.strokeColor(design.primaryColor).strokeOpacity(0.6).lineWidth(0.8);
    doc.moveTo(sx, lineY).lineTo(sx + sw, lineY).stroke();
    doc.restore();
    let ty = lineY + 5;
    if (design.signerName) {
      doc.font('Roboto-Bold').fontSize(10).fillColor(design.primaryColor)
        .text(design.signerName, sx, ty, { width: sw, align: 'center', lineBreak: false });
      ty += 14;
    }
    if (design.signerTitle) {
      doc.font('Roboto-Regular').fontSize(8.5).fillColor('#64748b')
        .text(design.signerTitle, sx, ty, { width: sw, align: 'center', lineBreak: false });
    }
  }

  doc.image(qrCodeBuffer, pageWidth - 140, bottomY - 5, { width: 75, height: 75 });
  doc
    .font('Roboto-Regular')
    .fontSize(7)
    .fillColor('#94a3b8')
    .text('Skenirajte za provjeru', pageWidth - 170, bottomY + 73, { align: 'center', width: 135 });

  doc.end();
  return pdfPromise;
}

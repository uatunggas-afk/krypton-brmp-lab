/**
 * Pure TypeScript lightweight PDF 1.4 generator for official seeded/auto-generated BRMP documents
 * (Billing SIMPONI, Surat Permohonan, Laporan Hasil Uji LHU) so every download is a real valid PDF.
 */
function escapePdfText(text: string): string {
  return text
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

export function generateSimpleOfficialPdfDataUrl(title: string, subtitle: string, lines: string[]): string {
  const contentCommands: string[] = [];

  // Header Banner Rectangle (Teal #0f766e -> RGB 0.059 0.463 0.431)
  contentCommands.push('0.059 0.463 0.431 rg');
  contentCommands.push('40 755 515 55 re f');

  // White Header Title
  contentCommands.push('BT');
  contentCommands.push('1 1 1 rg');
  contentCommands.push('/F2 13 Tf');
  contentCommands.push(`52 787 Td (${escapePdfText(title)}) Tj`);
  contentCommands.push('/F1 9.5 Tf');
  contentCommands.push(`0 -16 Td (${escapePdfText(subtitle)}) Tj`);
  contentCommands.push('ET');

  // Body Lines
  contentCommands.push('BT');
  contentCommands.push('0.1 0.14 0.2 rg');
  let y = 728;
  for (const rawLine of lines) {
    if (y < 60) break;
    const isHeading = rawLine.startsWith('## ');
    const text = isHeading ? rawLine.slice(3) : rawLine;
    if (isHeading) {
      contentCommands.push('/F2 11 Tf');
      contentCommands.push('0.059 0.463 0.431 rg');
    } else {
      contentCommands.push('/F1 10 Tf');
      contentCommands.push('0.12 0.16 0.22 rg');
    }
    contentCommands.push(`1 0 0 1 48 ${y} Tm (${escapePdfText(text)}) Tj`);
    y -= isHeading ? 18 : 15;
  }
  contentCommands.push('ET');

  // Footer
  contentCommands.push('0.82 0.86 0.9 RG 0.7 w 40 48 m 555 48 l S');
  contentCommands.push('BT 0.45 0.5 0.56 rg /F1 8.5 Tf 48 34 Td (KRYPTON BRMP Unggas - Balai Perakitan dan Pengujian Unggas dan Aneka Ternak, Ciawi - Bogor | ISO/IEC 17025:2017 LP-347-IDN) Tj ET');

  const stream = contentCommands.join('\n');

  const objects: string[] = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>\nendobj\n',
    '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n',
    `6 0 obj\n<< /Length ${stream.length} >>\nstream\n${stream}\nendstream\nendobj\n`,
  ];

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += obj;
  }

  const xrefPos = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i < offsets.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF`;

  const base64 = btoa(pdf);
  return `data:application/pdf;base64,${base64}`;
}

export function generateDemoSignatureDataUrl(signerName: string): string {
  const clean = signerName.replace(/[^A-Za-z .]/g, '').slice(0, 22);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="100" viewBox="0 0 320 100">
    <path d="M24 68 C 52 18, 80 82, 108 42 C 126 16, 144 74, 174 48 C 198 28, 220 65, 286 46" fill="none" stroke="#0f172a" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M44 78 Q 155 64 268 74" fill="none" stroke="#0f766e" stroke-width="1.6" stroke-linecap="round" opacity="0.75"/>
    <text x="160" y="93" font-family="Georgia, serif" font-size="11" font-style="italic" fill="#475569" text-anchor="middle">${clean}</text>
  </svg>`;
  return `data:image/svg+xml;base64,${btoa(svg)}`;
}

/**
 * Pure-JS Zero-Dependency PDF 1.4 Generator
 * Builds valid multi-page A4 submission summary PDFs entirely in memory.
 * Zero Node-only imports — runs identically on Cloudflare Workers and Node 22+.
 */

import { bytesToBase64 } from './crypto.js';

const encoder = new TextEncoder();

function toPdfAscii(str) {
  return String(str ?? '')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2022/g, '*')
    .replace(/[^\x20-\x7E\n]/g, ' ');
}

function escapePdfLiteral(str) {
  return toPdfAscii(str)
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

function wrapText(text, maxChars = 76) {
  const clean = toPdfAscii(text);
  const paragraphs = clean.split(/\r?\n/);
  const lines = [];
  for (const para of paragraphs) {
    const trimmed = para.trimEnd();
    if (!trimmed) {
      lines.push('');
      continue;
    }
    const words = trimmed.split(/\s+/);
    let current = '';
    for (const word of words) {
      if (word.length > maxChars) {
        if (current) {
          lines.push(current);
          current = '';
        }
        for (let i = 0; i < word.length; i += maxChars) {
          lines.push(word.slice(i, i + maxChars));
        }
        continue;
      }
      const next = current ? `${current} ${word}` : word;
      if (next.length > maxChars) {
        lines.push(current);
        current = word;
      } else {
        current = next;
      }
    }
    if (current) lines.push(current);
  }
  return lines.length > 0 ? lines : [''];
}

function formatFieldDisplay(field, values) {
  const val = values[field.name];
  if (Array.isArray(val)) return val.join(', ');
  if (field.type === 'signature' && typeof val === 'string' && val.startsWith('data:image/')) {
    return '[Electronic signature captured]';
  }
  return String(val ?? '').trim();
}

export function generateSubmissionPdf({
  formName = 'Form Submission',
  brandName = 'AskForms',
  submittedAt = new Date().toISOString(),
  fields = [],
  values = {},
  hideEmpty = true,
}) {
  const PAGE_W = 595;
  const PAGE_H = 842;
  const MARGIN = 44;
  const CONTENT_W = PAGE_W - MARGIN * 2;
  const LABEL_W = 152;
  const VALUE_X = MARGIN + LABEL_W + 14;

  // Build ordered display pairs from schema fields, then any extra keys
  const pairs = [];
  const seen = new Set();
  for (const f of fields) {
    if (['heading', 'paragraph', 'divider', 'page_break'].includes(f.type)) continue;
    seen.add(f.name);
    const display = formatFieldDisplay(f, values);
    if (hideEmpty && !display) continue;
    pairs.push({ label: f.label || f.name, value: display || '-' });
  }
  for (const [k, v] of Object.entries(values)) {
    if (seen.has(k) || k.startsWith('_') || k.includes('__')) continue;
    const display = Array.isArray(v) ? v.join(', ') : String(v ?? '').trim();
    if (hideEmpty && !display) continue;
    pairs.push({
      label: k.replace(/[_-]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
      value: display || '-',
    });
  }
  if (pairs.length === 0) {
    pairs.push({ label: 'Submission', value: 'No field values submitted.' });
  }

  const pageStreams = [];
  let ops = [];
  let y = PAGE_H;

  const startNewPage = (isFirst) => {
    ops = [];
    // Header banner in Deep Petrol (#14383E -> rgb 0.078 0.220 0.243)
    const headerH = isFirst ? 76 : 44;
    ops.push('0.078 0.220 0.243 rg');
    ops.push(`0 ${PAGE_H - headerH} ${PAGE_W} ${headerH} re f`);

    if (isFirst) {
      ops.push('0.310 0.820 0.773 rg'); // Mint accent bar
      ops.push(`0 ${PAGE_H - headerH} ${PAGE_W} 3 re f`);
      ops.push('1 1 1 rg');
      ops.push(`BT /F2 17 Tf ${MARGIN} ${PAGE_H - 36} Td (${escapePdfLiteral(formName)}) Tj ET`);
      ops.push('0.80 0.94 0.93 rg');
      ops.push(
        `BT /F1 9.5 Tf ${MARGIN} ${PAGE_H - 56} Td (${escapePdfLiteral(`${brandName} | Submitted ${submittedAt}`)}) Tj ET`
      );
      y = PAGE_H - headerH - 28;
    } else {
      ops.push('1 1 1 rg');
      ops.push(`BT /F2 11 Tf ${MARGIN} ${PAGE_H - 28} Td (${escapePdfLiteral(`${formName} (continued)`)}) Tj ET`);
      y = PAGE_H - headerH - 24;
    }
  };

  startNewPage(true);

  for (const pair of pairs) {
    const labelLines = wrapText(pair.label, 24);
    const valLines = wrapText(pair.value, 54);
    const lineCount = Math.max(labelLines.length, valLines.length);
    const rowHeight = lineCount * 14 + 16;

    if (y - rowHeight < 58) {
      // Footer on completed page
      ops.push('0.45 0.52 0.56 rg');
      ops.push(`BT /F1 8.5 Tf ${MARGIN} 26 Td (${escapePdfLiteral(brandName)}) Tj ET`);
      pageStreams.push(ops.join('\n'));
      startNewPage(false);
    }

    // Label lines
    ops.push('0.24 0.32 0.36 rg');
    for (let li = 0; li < labelLines.length; li += 1) {
      ops.push(`BT /F2 9.5 Tf ${MARGIN} ${y - li * 14} Td (${escapePdfLiteral(labelLines[li])}) Tj ET`);
    }

    // Value lines
    ops.push('0.08 0.16 0.18 rg');
    for (let vi = 0; vi < valLines.length; vi += 1) {
      ops.push(`BT /F1 10 Tf ${VALUE_X} ${y - vi * 14} Td (${escapePdfLiteral(valLines[vi])}) Tj ET`);
    }

    const dividerY = y - lineCount * 14 - 4;
    ops.push('0.87 0.90 0.92 RG');
    ops.push('0.6 w');
    ops.push(`${MARGIN} ${dividerY} m ${MARGIN + CONTENT_W} ${dividerY} l S`);
    y = dividerY - 14;
  }

  // Final page footer
  ops.push('0.45 0.52 0.56 rg');
  ops.push(`BT /F1 8.5 Tf ${MARGIN} 26 Td (${escapePdfLiteral(`${brandName} submission record`)}) Tj ET`);
  pageStreams.push(ops.join('\n'));

  // Assemble PDF objects:
  // 1: Catalog, 2: Pages, 3: Font F1 (Helvetica), 4: Font F2 (Helvetica-Bold)
  // Then for each page i: (5 + 2*i) = Page, (6 + 2*i) = Content stream
  const objects = [];
  const pageObjectIds = [];

  for (let i = 0; i < pageStreams.length; i += 1) {
    const pageObjId = 5 + i * 2;
    pageObjectIds.push(pageObjId);
  }

  objects.push(`1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n`);
  objects.push(`2 0 obj\n<< /Type /Pages /Kids [${pageObjectIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageObjectIds.length} >>\nendobj\n`);
  objects.push(`3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n`);
  objects.push(`4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n`);

  for (let i = 0; i < pageStreams.length; i += 1) {
    const pageObjId = 5 + i * 2;
    const contentObjId = 6 + i * 2;
    const streamStr = pageStreams[i];
    const streamLen = encoder.encode(streamStr).byteLength;
    objects.push(
      `${pageObjId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentObjId} 0 R >>\nendobj\n`
    );
    objects.push(
      `${contentObjId} 0 obj\n<< /Length ${streamLen} >>\nstream\n${streamStr}\nendstream\nendobj\n`
    );
  }

  const header = '%PDF-1.4\n%\xE2\xE3\xCF\xD3\n';
  const headerBytes = encoder.encode(header);
  const chunks = [headerBytes];
  const offsets = [0];
  let byteOffset = headerBytes.byteLength;

  for (const objStr of objects) {
    offsets.push(byteOffset);
    const objBytes = encoder.encode(objStr);
    chunks.push(objBytes);
    byteOffset += objBytes.byteLength;
  }

  const xrefStart = byteOffset;
  const xrefLines = [`xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`];
  for (let i = 1; i <= objects.length; i += 1) {
    xrefLines.push(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
  }
  const trailer = `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;
  const tailBytes = encoder.encode(xrefLines.join('') + trailer);
  chunks.push(tailBytes);

  const totalLen = byteOffset + tailBytes.byteLength;
  const pdfBytes = new Uint8Array(totalLen);
  let pos = 0;
  for (const c of chunks) {
    pdfBytes.set(c, pos);
    pos += c.byteLength;
  }
  return pdfBytes;
}

export function pdfBytesToBase64(pdfBytes) {
  return bytesToBase64(pdfBytes);
}

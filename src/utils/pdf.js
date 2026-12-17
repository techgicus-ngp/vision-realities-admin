import { BRAND_NAVY, PLOT_STATUSES, STATUS_COLORS, STATUS_INK_OVERRIDES } from '@/config/constants';
import { formatDate, formatNumber } from '@/utils/format';

const PAGE_W = 595.28; // A4 width (pt)
const PAGE_H = 841.89; // A4 height (pt)
const MARGIN_X = 36;
const MARGIN_TOP = 36;
const MARGIN_BOTTOM = 44;
const CONTENT_W = PAGE_W - MARGIN_X * 2;

const NAVY_900 = '#141C3A';
const BRASS = '#B8923F';
const BRASS_INK = '#7A5C1C';
const TEXT_DARK = '#121A33';
const TEXT_MUTED = '#5F6781';
const ROW_ALT = '#F8FAFC';
const SUMMARY_BG = '#F4F6FB';
const BORDER_LIGHT = '#E2E6F0';

// WinAnsiEncoding (Windows-1252) mapping for characters > 0xFF that appear in UI copy.
const WIN_ANSI_EXTRA = {
  0x20AC: 0x80, // €
  0x201A: 0x82, // ‚
  0x201E: 0x84, // „
  0x2026: 0x85, // …
  0x2020: 0x86, // †
  0x2021: 0x87, // ‡
  0x2030: 0x89, // ‰
  0x2018: 0x91, // ‘
  0x2019: 0x92, // ’
  0x201C: 0x93, // “
  0x201D: 0x94, // ”
  0x2022: 0x95, // •
  0x2013: 0x96, // –
  0x2014: 0x97, // —
  0x2122: 0x99, // ™
};

function sanitizeText(str) {
  return String(str ?? '')
    .replace(/\u20B9/g, 'Rs.')
    .replace(/\u2192/g, '->')
    .replace(/[\r\n\t]+/g, ' ');
}

/** Encode string as a PDF literal string in WinAnsiEncoding (pure ASCII output). */
function pdfString(str) {
  const s = sanitizeText(str);
  let out = '(';
  for (let i = 0; i < s.length; i += 1) {
    const code = s.charCodeAt(i);
    if (code === 0x28 || code === 0x29 || code === 0x5C) {
      out += `\\${s[i]}`;
    } else if (code >= 0x20 && code <= 0x7E) {
      out += s[i];
    } else {
      const byte = code >= 0xA0 && code <= 0xFF ? code : (WIN_ANSI_EXTRA[code] ?? 0x3F);
      out += `\\${byte.toString(8).padStart(3, '0')}`;
    }
  }
  return `${out})`;
}

// Compact Helvetica width metrics (per 1000 em units) for accurate wrapping and alignment.
const NARROW = new Set(" !',.:;IJijlrt|·");
const SEMI_NARROW = new Set('"-/\\()[]{}f');
const WIDE = new Set('MWmw@#%&QGOD');

function charWidthUnits(ch, bold) {
  const code = ch.charCodeAt(0);
  if (ch === ' ') return 278;
  if (code >= 48 && code <= 57) return 556;
  if (NARROW.has(ch)) return bold ? 310 : 278;
  if (SEMI_NARROW.has(ch)) return bold ? 370 : 340;
  if (WIDE.has(ch)) return bold ? 830 : 778;
  if (code >= 65 && code <= 90) return bold ? 710 : 667;
  if (code >= 97 && code <= 122) return bold ? 575 : 535;
  if (ch === '²') return 333;
  if (ch === '×') return 584;
  return bold ? 580 : 540;
}

function measureText(str, fontSize, bold = false) {
  const s = sanitizeText(str);
  let units = 0;
  for (let i = 0; i < s.length; i += 1) units += charWidthUnits(s[i], bold);
  return (units * fontSize) / 1000;
}

function wrapText(str, maxWidth, fontSize, bold = false) {
  const s = sanitizeText(str).trim();
  if (!s) return ['—'];
  if (measureText(s, fontSize, bold) <= maxWidth) return [s];

  const words = s.split(/\s+/);
  const lines = [];
  let line = '';

  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (measureText(candidate, fontSize, bold) <= maxWidth) {
      line = candidate;
      continue;
    }
    if (line) {
      lines.push(line);
      line = '';
    }
    if (measureText(word, fontSize, bold) <= maxWidth) {
      line = word;
    } else {
      // Break an oversized unbroken token (e.g. a very long dimension string).
      let chunk = '';
      for (const ch of word) {
        if (measureText(chunk + ch, fontSize, bold) > maxWidth && chunk) {
          lines.push(chunk);
          chunk = ch;
        } else {
          chunk += ch;
        }
      }
      line = chunk;
    }
  }
  if (line) lines.push(line);
  return lines.length ? lines : ['—'];
}

function hexRgb(hex) {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
  return [
    ((n >> 16) & 255) / 255,
    ((n >> 8) & 255) / 255,
    (n & 255) / 255,
  ].map((v) => v.toFixed(3)).join(' ');
}

const fmtNum = (n) => Number(n).toFixed(2);
const pdfY = (topY) => PAGE_H - topY;

function createPageOps() {
  const ops = [];
  return {
    ops,
    rect(x, topY, w, h, fillHex, strokeHex = null, lineWidth = 0.6) {
      const y = pdfY(topY + h);
      if (fillHex) ops.push(`${hexRgb(fillHex)} rg`);
      if (strokeHex) ops.push(`${fmtNum(lineWidth)} w ${hexRgb(strokeHex)} RG`);
      const op = fillHex && strokeHex ? 'B' : fillHex ? 'f' : 'S';
      ops.push(`${fmtNum(x)} ${fmtNum(y)} ${fmtNum(w)} ${fmtNum(h)} re ${op}`);
    },
    line(x1, topY1, x2, topY2, strokeHex, lineWidth = 0.6) {
      ops.push(`${fmtNum(lineWidth)} w ${hexRgb(strokeHex)} RG`);
      ops.push(`${fmtNum(x1)} ${fmtNum(pdfY(topY1))} m ${fmtNum(x2)} ${fmtNum(pdfY(topY2))} l S`);
    },
    circle(cx, topCy, r, fillHex, strokeHex = null) {
      const cy = pdfY(topCy);
      const k = r * 0.55228475;
      ops.push(`${hexRgb(fillHex)} rg`);
      if (strokeHex) ops.push(`0.5 w ${hexRgb(strokeHex)} RG`);
      ops.push(
        `${fmtNum(cx + r)} ${fmtNum(cy)} m`,
        `${fmtNum(cx + r)} ${fmtNum(cy + k)} ${fmtNum(cx + k)} ${fmtNum(cy + r)} ${fmtNum(cx)} ${fmtNum(cy + r)} c`,
        `${fmtNum(cx - k)} ${fmtNum(cy + r)} ${fmtNum(cx - r)} ${fmtNum(cy + k)} ${fmtNum(cx - r)} ${fmtNum(cy)} c`,
        `${fmtNum(cx - r)} ${fmtNum(cy - k)} ${fmtNum(cx - k)} ${fmtNum(cy - r)} ${fmtNum(cx)} ${fmtNum(cy - r)} c`,
        `${fmtNum(cx + k)} ${fmtNum(cy - r)} ${fmtNum(cx + r)} ${fmtNum(cy - k)} ${fmtNum(cx + r)} ${fmtNum(cy)} c`,
        strokeHex ? 'B' : 'f',
      );
    },
    text(str, x, baselineTopY, fontSize, { bold = false, color = TEXT_DARK } = {}) {
      const font = bold ? 'F2' : 'F1';
      ops.push(`BT /${font} ${fmtNum(fontSize)} Tf ${hexRgb(color)} rg 1 0 0 1 ${fmtNum(x)} ${fmtNum(pdfY(baselineTopY))} Tm ${pdfString(str)} Tj ET`);
    },
  };
}

function formatPlotArea(plot) {
  const hasSqFt = plot.areaSqFt > 0;
  const hasSqM = plot.area > 0;
  if (hasSqFt && hasSqM) return `${formatNumber(plot.areaSqFt, 2)} ft² (${formatNumber(plot.area, 2)} m²)`;
  if (hasSqFt) return `${formatNumber(plot.areaSqFt, 2)} ft²`;
  if (hasSqM) return `${formatNumber(plot.area, 2)} m²`;
  return '—';
}

const COLUMNS = [
  { key: 'plotNo', label: 'PLOT NO.', x: MARGIN_X, w: 85 },
  { key: 'dimensions', label: 'PLOT DIMENSIONS (FT.)', x: MARGIN_X + 85, w: 158 },
  { key: 'area', label: 'PLOT AREA', x: MARGIN_X + 243, w: 160 },
  { key: 'status', label: 'PLOT STATUS', x: MARGIN_X + 403, w: CONTENT_W - 403 },
];

function drawTableHeader(page, topY) {
  const headerH = 24;
  page.rect(MARGIN_X, topY, CONTENT_W, headerH, NAVY_900);
  page.rect(MARGIN_X, topY + headerH - 2, CONTENT_W, 2, BRASS);
  for (const col of COLUMNS) {
    page.text(col.label, col.x + 10, topY + 15, 8.5, { bold: true, color: '#FFFFFF' });
  }
  return topY + headerH;
}

function drawSummaryBox(page, topY, summary) {
  const padX = 12;
  const padY = 10;
  const items = PLOT_STATUSES.map((st) => ({
    label: st,
    count: summary.byStatus?.[st] ?? 0,
    color: STATUS_COLORS[st] ?? BRAND_NAVY,
    stroke: STATUS_INK_OVERRIDES[st]?.border ?? null,
  }));

  // Arrange status chips into rows that fit inside the summary box.
  const rows = [[]];
  let curW = 0;
  const maxRowW = CONTENT_W - padX * 2;
  for (const item of items) {
    const labelStr = `${item.label}: ${item.count}`;
    const itemW = 12 + measureText(labelStr, 8.5, false) + 14;
    if (rows[rows.length - 1].length > 0 && curW + itemW > maxRowW) {
      rows.push([]);
      curW = 0;
    }
    rows[rows.length - 1].push({ ...item, labelStr, itemW });
    curW += itemW;
  }

  const boxH = padY * 2 + rows.length * 16 - 4;
  page.rect(MARGIN_X, topY, CONTENT_W, boxH, SUMMARY_BG, BORDER_LIGHT, 0.7);

  rows.forEach((row, rIdx) => {
    let x = MARGIN_X + padX;
    const baselineY = topY + padY + 9 + rIdx * 16;
    for (const item of row) {
      page.circle(x + 3.5, baselineY - 3, 3.2, item.color, item.stroke);
      page.text(`${item.label}:`, x + 10, baselineY, 8.5, { color: TEXT_MUTED });
      const labelW = measureText(`${item.label}:`, 8.5, false);
      page.text(String(item.count), x + 10 + labelW + 3, baselineY, 8.5, { bold: true, color: TEXT_DARK });
      x += item.itemW;
    }
  });

  return topY + boxH;
}

function drawDocumentHeader(page, { mapName, companyName, totalPlots, summary }) {
  let y = MARGIN_TOP;
  page.rect(MARGIN_X, y, CONTENT_W, 4, NAVY_900);
  page.rect(MARGIN_X, y + 4, 90, 2, BRASS);
  y += 20;

  page.text((companyName || 'Vision Realty Group').toUpperCase(), MARGIN_X, y, 8.5, { bold: true, color: BRASS_INK });
  y += 20;

  page.text(mapName || 'Layout Plots', MARGIN_X, y, 18, { bold: true, color: NAVY_900 });
  y += 16;

  const meta = `All Plots Report  ·  ${totalPlots} ${totalPlots === 1 ? 'Plot' : 'Plots'}  ·  Generated ${formatDate(new Date())}`;
  page.text(meta, MARGIN_X, y, 9.5, { color: TEXT_MUTED });
  y += 14;

  y = drawSummaryBox(page, y, summary);
  return y + 14;
}

/** Serialize pages into a standards-compliant PDF 1.4 byte buffer. */
function compilePdf(pages) {
  const objects = [];
  const addObj = (body) => {
    objects.push(body);
    return objects.length;
  };

  addObj('<< /Type /Catalog /Pages 2 0 R >>');
  const pagesObjId = addObj(''); // filled after page objects are created
  const fontRegularId = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
  const fontBoldId = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');

  const encoder = new TextEncoder();
  const pageIds = [];
  for (const p of pages) {
    const stream = p.ops.join('\n');
    const streamBytes = encoder.encode(stream).length;
    const contentId = addObj(`<< /Length ${streamBytes} >>\nstream\n${stream}\nendstream`);
    const pageId = addObj(
      `<< /Type /Page /Parent ${pagesObjId} 0 R /MediaBox [0 0 ${fmtNum(PAGE_W)} ${fmtNum(PAGE_H)}] ` +
      `/Resources << /Font << /F1 ${fontRegularId} 0 R /F2 ${fontBoldId} 0 R >> >> /Contents ${contentId} 0 R >>`,
    );
    pageIds.push(pageId);
  }

  objects[pagesObjId - 1] = `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageIds.length} >>`;

  const chunks = [];
  let offset = 0;

  const pushBytes = (bytes) => {
    chunks.push(bytes);
    offset += bytes.length;
  };
  const pushAscii = (str) => pushBytes(encoder.encode(str));

  // PDF 1.4 binary header comment
  pushBytes(new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2D, 0x31, 0x2E, 0x34, 0x0A, 0x25, 0xE2, 0xE3, 0xCF, 0xD3, 0x0A]));

  const xrefOffsets = [0];
  for (let i = 0; i < objects.length; i += 1) {
    xrefOffsets.push(offset);
    pushAscii(`${i + 1} 0 obj\n${objects[i]}\nendobj\n`);
  }

  const xrefStart = offset;
  pushAscii(`xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`);
  for (let i = 1; i < xrefOffsets.length; i += 1) {
    pushAscii(`${String(xrefOffsets[i]).padStart(10, '0')} 00000 n \n`);
  }
  pushAscii(`trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`);

  const totalBytes = chunks.reduce((sum, c) => sum + c.length, 0);
  const out = new Uint8Array(totalBytes);
  let pos = 0;
  for (const c of chunks) {
    out.set(c, pos);
    pos += c.length;
  }
  return out;
}

/**
 * Build a multi-page A4 PDF containing Plot No., Plot Dimension, Plot Area, and
 * Plot Status for every plot in a layout.
 */
export function buildLayoutPlotsPdf({ mapName, companyName, plots, summary }) {
  const pages = [];
  let page = createPageOps();
  pages.push(page);

  let y = drawDocumentHeader(page, {
    mapName,
    companyName,
    totalPlots: plots.length,
    summary,
  });
  y = drawTableHeader(page, y);

  const fontSize = 9;
  const lineH = 12;
  const padX = 10;

  plots.forEach((plot, idx) => {
    const plotNoLines = wrapText(plot.plotNo || '—', COLUMNS[0].w - padX * 2, fontSize, true);
    const dimLines = wrapText(plot.dimensions?.trim() || '—', COLUMNS[1].w - padX * 2, fontSize, false);
    const areaLines = wrapText(formatPlotArea(plot), COLUMNS[2].w - padX * 2, fontSize, false);
    const statusText = (plot.status || 'Available').toUpperCase();
    const statusLines = wrapText(statusText, COLUMNS[3].w - padX * 2 - 11, 8, true);

    const maxLines = Math.max(plotNoLines.length, dimLines.length, areaLines.length, statusLines.length);
    const rowH = Math.max(22, maxLines * lineH + 10);

    if (y + rowH > PAGE_H - MARGIN_BOTTOM) {
      page = createPageOps();
      pages.push(page);
      y = drawTableHeader(page, MARGIN_TOP);
    }

    if (idx % 2 === 1) page.rect(MARGIN_X, y, CONTENT_W, rowH, ROW_ALT);
    page.line(MARGIN_X, y + rowH, MARGIN_X + CONTENT_W, y + rowH, BORDER_LIGHT, 0.5);

    const firstBaseline = y + 14;
    plotNoLines.forEach((ln, li) => page.text(ln, COLUMNS[0].x + padX, firstBaseline + li * lineH, fontSize, { bold: true, color: TEXT_DARK }));
    dimLines.forEach((ln, li) => page.text(ln, COLUMNS[1].x + padX, firstBaseline + li * lineH, fontSize, { color: TEXT_DARK }));
    areaLines.forEach((ln, li) => page.text(ln, COLUMNS[2].x + padX, firstBaseline + li * lineH, fontSize, { color: TEXT_DARK }));

    const statusKey = plot.status || 'Available';
    const dotColor = STATUS_COLORS[statusKey] ?? BRAND_NAVY;
    const dotStroke = STATUS_INK_OVERRIDES[statusKey]?.border ?? null;
    const statusInk = STATUS_INK_OVERRIDES[statusKey]?.ink ?? STATUS_COLORS[statusKey] ?? TEXT_DARK;

    page.circle(COLUMNS[3].x + padX + 3, firstBaseline - 3, 3, dotColor, dotStroke);
    statusLines.forEach((ln, li) => page.text(ln, COLUMNS[3].x + padX + 11, firstBaseline + li * lineH, 8, { bold: true, color: statusInk }));

    y += rowH;
  });

  // Footer with page numbers on every page.
  const totalPages = pages.length;
  const footerLeft = `${companyName || 'Vision Realty Group'}  ·  ${mapName || 'Layout'}`;
  pages.forEach((p, idx) => {
    const footerLineY = PAGE_H - 34;
    p.line(MARGIN_X, footerLineY, MARGIN_X + CONTENT_W, footerLineY, BORDER_LIGHT, 0.6);
    p.text(footerLeft, MARGIN_X, PAGE_H - 20, 8, { color: TEXT_MUTED });

    const pageLabel = `Page ${idx + 1} of ${totalPages}`;
    const labelW = measureText(pageLabel, 8, false);
    p.text(pageLabel, MARGIN_X + CONTENT_W - labelW, PAGE_H - 20, 8, { color: TEXT_MUTED });
  });

  return compilePdf(pages);
}

/** Generate and trigger a browser download of the layout plots PDF. */
export function downloadLayoutPlotsPdf({ mapName, companyName, plots, summary }) {
  const bytes = buildLayoutPlotsPdf({ mapName, companyName, plots, summary });
  const safeName = (mapName || 'layout')
    .trim()
    .replace(/[^a-z0-9-_]+/gi, '-')
    .replace(/^-+|-+$/g, '') || 'layout';

  const blob = new Blob([bytes], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${safeName}-plots.pdf`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

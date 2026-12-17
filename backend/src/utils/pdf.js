import PDFDocument from 'pdfkit';

export const COLORS = {
  primary: '#1D4ED8',
  text: '#111827',
  muted: '#6B7280',
  line: '#E5E7EB',
  soft: '#F3F4F6',
  pass: '#15803D',
  fail: '#B91C1C',
};

const MARGIN = 40;
const ROW_HEIGHT = 22;

export const contentWidth = (doc) => doc.page.width - MARGIN * 2;

export const resultColor = (result) =>
  result === 'Pass' ? COLORS.pass : result === 'Fail' ? COLORS.fail : COLORS.muted;

// Cuts text with "..." so it never wraps outside its cell.
function fit(doc, text, width) {
  let value = String(text ?? '');
  if (doc.widthOfString(value) <= width) return value;
  while (value.length > 1 && doc.widthOfString(`${value}...`) > width) value = value.slice(0, -1);
  return `${value}...`;
}

// Runs build(doc) and resolves with the finished PDF as a Buffer.
export function renderPdf(build, title) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'A4',
      margin: MARGIN,
      bufferPages: true,
      compress: process.env.NODE_ENV !== 'test',
      info: { Title: title, Author: 'ResultIQ' },
    });
    const chunks = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    try {
      build(doc);
      addFooters(doc);
      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}

function addFooters(doc) {
  const { count } = doc.bufferedPageRange();
  const stamp = new Date().toISOString().slice(0, 10);
  for (let i = 0; i < count; i += 1) {
    doc.switchToPage(i);
    // The footer sits inside the bottom margin, so turn the margin off while writing it.
    doc.page.margins.bottom = 0;
    doc.font('Helvetica').fontSize(8).fillColor(COLORS.muted);
    doc.text(`Generated on ${stamp} - ResultIQ`, MARGIN, doc.page.height - 30, {
      width: contentWidth(doc) / 2,
      lineBreak: false,
    });
    doc.text(`Page ${i + 1} of ${count}`, MARGIN + contentWidth(doc) / 2, doc.page.height - 30, {
      width: contentWidth(doc) / 2,
      align: 'right',
      lineBreak: false,
    });
  }
}

export function drawHeader(doc, title, subtitle) {
  doc.font('Helvetica-Bold').fontSize(10).fillColor(COLORS.primary).text('ResultIQ', MARGIN, MARGIN);
  doc.font('Helvetica-Bold').fontSize(20).fillColor(COLORS.text).text(title, MARGIN, doc.y + 4);
  if (subtitle) doc.font('Helvetica').fontSize(10).fillColor(COLORS.muted).text(subtitle, MARGIN, doc.y + 2);
  const y = doc.y + 8;
  doc.moveTo(MARGIN, y).lineTo(MARGIN + contentWidth(doc), y).strokeColor(COLORS.line).stroke();
  doc.y = y + 12;
}

export function drawHeading(doc, text) {
  ensureSpace(doc, 60);
  doc.font('Helvetica-Bold').fontSize(12).fillColor(COLORS.text).text(text, MARGIN, doc.y + 6);
  doc.y += 6;
}

export function drawNote(doc, text, color = COLORS.muted) {
  doc.font('Helvetica').fontSize(9).fillColor(color).text(text, MARGIN, doc.y + 4, { width: contentWidth(doc) });
  doc.y += 4;
}

// Two-column list of "Label: value" lines.
export function drawDetails(doc, left, right) {
  const top = doc.y;
  const leftWidth = contentWidth(doc) * 0.58;
  const column = (items, x, width) => {
    let y = top;
    for (const [label, value] of items) {
      doc.font('Helvetica').fontSize(9).fillColor(COLORS.muted).text(label, x, y, { width: 80, lineBreak: false });
      doc
        .font('Helvetica-Bold')
        .fontSize(10)
        .fillColor(COLORS.text)
        .text(fit(doc, value, width - 90), x + 80, y - 1, { width: width - 90, lineBreak: false });
      y += 18;
    }
    return y;
  };
  const bottom = Math.max(column(left, MARGIN, leftWidth), column(right, MARGIN + leftWidth, contentWidth(doc) - leftWidth));
  doc.y = bottom + 6;
}

// A row of equal boxes, each with a small label and a large value.
export function drawStatBoxes(doc, items) {
  ensureSpace(doc, 70);
  const gap = 10;
  const width = (contentWidth(doc) - gap * (items.length - 1)) / items.length;
  const top = doc.y;
  items.forEach((item, index) => {
    const x = MARGIN + index * (width + gap);
    doc.roundedRect(x, top, width, 52, 4).fillAndStroke(COLORS.soft, COLORS.line);
    doc.font('Helvetica').fontSize(8).fillColor(COLORS.muted).text(fit(doc, item.label, width - 16), x + 8, top + 8, {
      width: width - 16,
      lineBreak: false,
    });
    doc
      .font('Helvetica-Bold')
      .fontSize(15)
      .fillColor(item.color ?? COLORS.text)
      .text(fit(doc, item.value, width - 16), x + 8, top + 24, { width: width - 16, lineBreak: false });
  });
  doc.y = top + 52 + 14;
}

function ensureSpace(doc, needed) {
  if (doc.y + needed > doc.page.height - 60) doc.addPage();
}

// columns: [{ label, width (share of the table), align }]
// rows: arrays of text, or { text, color } for a coloured cell.
export function drawTable(doc, columns, rows) {
  const total = columns.reduce((sum, col) => sum + col.width, 0);
  const widths = columns.map((col) => (col.width / total) * contentWidth(doc));

  const drawRow = (cells, { head = false, shaded = false } = {}) => {
    const top = doc.y;
    if (head || shaded) doc.rect(MARGIN, top, contentWidth(doc), ROW_HEIGHT).fill(head ? COLORS.primary : COLORS.soft);
    let x = MARGIN;
    cells.forEach((cell, i) => {
      const text = typeof cell === 'object' ? cell.text : cell;
      const color = head ? '#FFFFFF' : (typeof cell === 'object' && cell.color) || COLORS.text;
      doc.font(head ? 'Helvetica-Bold' : 'Helvetica').fontSize(9).fillColor(color);
      doc.text(fit(doc, text, widths[i] - 10), x + 5, top + 6, {
        width: widths[i] - 10,
        align: columns[i].align ?? 'left',
        lineBreak: false,
      });
      x += widths[i];
    });
    doc.y = top + ROW_HEIGHT;
  };

  const drawHead = () => drawRow(columns.map((col) => col.label), { head: true });

  ensureSpace(doc, ROW_HEIGHT * 2 + 10);
  drawHead();
  rows.forEach((row, index) => {
    if (doc.y + ROW_HEIGHT > doc.page.height - 60) {
      doc.addPage();
      drawHead();
    }
    drawRow(row, { shaded: index % 2 === 1 });
  });
  doc.y += 10;
}

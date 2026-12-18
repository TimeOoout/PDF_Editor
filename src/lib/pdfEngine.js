import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { PDFDocument, rgb, degrees, LineCapStyle } from 'pdf-lib';
import * as fontkit from 'fontkit';
import {
  TEXT_PAD_X,
  TEXT_PAD_Y,
  TEXT_LINE_HEIGHT,
  REWRITE_PAD_X,
  REWRITE_PAD_Y,
  REWRITE_LINE_HEIGHT,
  uid,
  hexToRgb01,
  wrapText,
  getTotalRotation,
} from './annotations.js';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

// fontkit 3 returns subset buffers from encode(), while pdf-lib 1.x still asks
// for the old encodeStream() event interface. This tiny adapter keeps pdf-lib's
// subsetting flow intact and gives us working CJK glyphs (the older
// @pdf-lib/fontkit dropped glyphs for large Noto CJK fonts).
const compatFontkit = {
  ...fontkit,
  create(buffer, postscriptName) {
    const font = fontkit.create(buffer, postscriptName);
    const originalCreateSubset = font.createSubset?.bind(font);
    if (originalCreateSubset) {
      font.createSubset = () => {
        const subset = originalCreateSubset();
        subset.encodeStream = () => {
          const bytes = subset.encode();
          const stream = {
            on(event, handler) {
              if (event === 'data') handler(bytes);
              if (event === 'end') queueMicrotask(handler);
              return stream;
            },
          };
          return stream;
        };
        return subset;
      };
    }
    return font;
  },
};

export function openPdfDocument(bytes) {
  const task = pdfjsLib.getDocument({
    data: bytes.slice(0),
    isEvalSupported: false,
    useWorkerFetch: true,
  });
  return task.promise;
}

export async function getDocumentTitle(pdf, fallbackName, language = 'zh') {
  let title = '';
  try {
    const meta = await pdf.getMetadata();
    title = meta?.info?.Title || '';
  } catch {
    title = '';
  }
  if (!title || /^untitled$/i.test(title.trim())) {
    title = String(fallbackName || (language === 'en' ? 'Untitled document' : '未命名文档')).replace(/\.pdf$/i, '');
  }
  return title.trim();
}

export async function buildPageStates(pdf) {
  const pages = [];
  for (let i = 1; i <= pdf.numPages; i += 1) {
    const pdfPage = await pdf.getPage(i);
    const viewport = pdfPage.getViewport({ scale: 1 });
    pages.push({
      id: uid('page'),
      sourceIndex: i - 1,
      isBlank: false,
      baseWidth: viewport.width,
      baseHeight: viewport.height,
      baseRotation: ((pdfPage.rotate % 360) + 360) % 360,
      rotationDelta: 0,
    });
  }
  return pages;
}

function multiplyTransform(m1, m2) {
  const [a1, b1, c1, d1, e1, f1] = m1;
  const [a2, b2, c2, d2, e2, f2] = m2;
  return [
    a1 * a2 + c1 * b2,
    b1 * a2 + d1 * b2,
    a1 * c2 + c1 * d2,
    b1 * c2 + d1 * d2,
    a1 * e2 + c1 * f2 + e1,
    b1 * e2 + d1 * f2 + f1,
  ];
}

// Chromium-exported PDFs often map ordinary Chinese characters to Kangxi
// radicals (e.g. ⼈ instead of 人) in their ToUnicode tables. Normalise only
// those compatibility blocks so punctuation remains untouched.
function normalizeExtractedText(text) {
  let out = '';
  for (const ch of String(text || '')) {
    const code = ch.codePointAt(0);
    if ((code >= 0x2e80 && code <= 0x2fdf) || (code >= 0xf900 && code <= 0xfaff)) {
      out += ch.normalize('NFKC');
    } else if (code === 0x00a0) {
      out += ' ';
    } else {
      out += ch;
    }
  }
  return out;
}

/**
 * Extract visual text lines in the page's original (unrotated) display space.
 * These blocks power the "改写原文" tool: the editor overlays a sampled
 * background patch and replacement text on top of the chosen line.
 */
export async function extractTextBlocks(pdfDoc, page) {
  if (!pdfDoc || page.isBlank || page.sourceIndex == null) return [];
  const pdfPage = await pdfDoc.getPage(page.sourceIndex + 1);
  const viewport = pdfPage.getViewport({ scale: 1, rotation: 0 });
  const content = await pdfPage.getTextContent();
  const glyphs = [];
  let itemIndex = 0;
  for (const item of content.items) {
    itemIndex += 1;
    const raw = item.str || '';
    if (!raw.trim() || !item.transform) continue;
    const m = multiplyTransform(viewport.transform, item.transform);
    const fontSize = Math.max(4, item.height || Math.hypot(m[2], m[3]) || 10);
    const x = m[4];
    const baseline = m[5];
    const width = Math.max(0, item.width || 0);
    const text = normalizeExtractedText(raw);
    if (!text.trim() || baseline < -20 || baseline > viewport.height + 20) continue;
    glyphs.push({
      text,
      x,
      y: baseline,
      w: width,
      right: x + width,
      fontSize,
      order: itemIndex,
    });
  }

  // Same baseline → same visual line (within half a point).
  const rowMap = new Map();
  for (const glyph of glyphs) {
    const key = Math.round(glyph.y * 2) / 2;
    if (!rowMap.has(key)) {
      rowMap.set(key, { baselines: [], glyphs: [], fontSize: 0 });
    }
    const row = rowMap.get(key);
    row.baselines.push(glyph.y);
    row.glyphs.push(glyph);
    row.fontSize = Math.max(row.fontSize, glyph.fontSize);
  }

  const blocks = [];
  const sortedRows = [...rowMap.entries()].sort((a, b) => a[0] - b[0]);
  for (const [, row] of sortedRows) {
    const baseline = row.baselines.reduce((sum, value) => sum + value, 0) / row.baselines.length;
    row.glyphs.sort((a, b) => a.x - b.x || a.order - b.order);
    const segments = [];
    let current = null;
    const flush = () => {
      if (current && current.text.trim()) segments.push(current);
      current = null;
    };
    for (const glyph of row.glyphs) {
      if (!current) {
        current = {
          text: glyph.text,
          left: glyph.x,
          right: glyph.right,
          fontSize: glyph.fontSize,
        };
        continue;
      }
      const gap = glyph.x - current.right;
      const allowedGap = Math.max(14, Math.max(current.fontSize, glyph.fontSize) * 1.45);
      if (gap > allowedGap) {
        flush();
        current = {
          text: glyph.text,
          left: glyph.x,
          right: glyph.right,
          fontSize: glyph.fontSize,
        };
      } else {
        // A normal word gap should survive in the editable string for body
        // copy such as "记录 5 个正在发生的变化".
        if (
          gap > Math.max(1.2, glyph.fontSize * 0.18) &&
          !current.text.endsWith(' ') &&
          !glyph.text.startsWith(' ')
        ) {
          current.text += ' ';
        }
        current.text += glyph.text;
        current.right = Math.max(current.right, glyph.right);
        current.fontSize = Math.max(current.fontSize, glyph.fontSize);
      }
    }
    flush();

    for (const segment of segments) {
      const fontSize = Math.max(6, segment.fontSize);
      const padX = REWRITE_PAD_X;
      const padY = REWRITE_PAD_Y;
      const lineHeight = REWRITE_LINE_HEIGHT;
      const x = Math.max(0, segment.left - padX);
      const w = Math.max(18, Math.min(viewport.width - x, segment.right - segment.left + padX * 2));
      const top = Math.max(
        0,
        baseline - fontSize * 0.86 - ((lineHeight - 1) * 0.5) * fontSize - padY,
      );
      const h = fontSize * lineHeight + padY * 2;
      blocks.push({
        id: `textblock-${page.id}-${blocks.length}`,
        text: segment.text.replace(/\s+/g, (match) => (match.includes('\n') ? '\n' : ' ')).trim(),
        x,
        y: top,
        w,
        h,
        fontSize,
        baseline,
        lineHeight,
      });
    }
  }
  return blocks;
}

function toPdfPoint(x, y, pageWidth, pageHeight, rotation) {
  switch (rotation) {
    case 90:
      return { x: y, y: x };
    case 180:
      return { x: pageWidth - x, y };
    case 270:
      return { x: pageWidth - y, y: pageHeight - x };
    default:
      return { x, y: pageHeight - y };
  }
}

function colorFromHex(hex) {
  const c = hexToRgb01(hex);
  return rgb(c.r, c.g, c.b);
}

function rectangleAnchor(annotation, W, H, rotation) {
  // PDF rectangles are anchored at their lower-left corner and rotate CCW
  // around that anchor. Mapping the display lower-left point and rotating by
  // the page /Rotate yields an upright rectangle in the final display view.
  return toPdfPoint(annotation.x, annotation.y + annotation.h, W, H, rotation);
}

const FONT_FILES = {
  'sans:400': 'fonts/NotoSansSC-Regular.ttf',
  'sans:700': 'fonts/NotoSansSC-Bold.ttf',
  'serif:400': 'fonts/NotoSerifSC-Regular.ttf',
  'serif:700': 'fonts/NotoSerifSC-Bold.ttf',
};

const fontBytesCache = new Map();

async function fetchFontBytes(family, weight) {
  const key = `${family}:${weight}`;
  if (!fontBytesCache.has(key)) {
    const rel = FONT_FILES[key] || FONT_FILES['sans:400'];
    const url = new URL(rel, document.baseURI).href;
    const response = await fetch(url);
    if (!response.ok) throw new Error(`无法加载导出字体：${rel}`);
    fontBytesCache.set(key, new Uint8Array(await response.arrayBuffer()));
  }
  return fontBytesCache.get(key);
}

function neededFontKeys(pages, annotations) {
  const keys = new Set();
  for (const page of pages) {
    for (const a of annotations[page.id] || []) {
      if ((a.type === 'text' || a.type === 'textEdit') && (a.text || '').trim()) {
        keys.add(`${a.fontFamily || 'sans'}:${a.bold ? 700 : 400}`);
      }
      if (a.type === 'note') {
        keys.add('sans:400');
        keys.add('sans:700');
      }
    }
  }
  return keys;
}

function noteTextLayout(annotation, font, boldFont) {
  const fontSize = 10.5;
  const headerSize = 6.5;
  const bodyTop = 24.5;
  const innerWidth = annotation.w - 22;
  const lines = wrapText(
    annotation.text || '',
    innerWidth,
    (s) => font.widthOfTextAtSize(s, fontSize),
  );
  return { fontSize, headerSize, bodyTop, innerWidth, lines, boldFont };
}

function drawNote(page, a, W, H, rotation, fonts, language = 'zh') {
  const anchor = rectangleAnchor(a, W, H, rotation);
  const rotate = degrees(rotation);
  page.drawRectangle({
    x: anchor.x,
    y: anchor.y,
    width: a.w,
    height: a.h,
    rotate,
    color: colorFromHex(a.color),
    borderColor: colorFromHex(a.accent),
    borderWidth: 0.6,
    borderOpacity: 0.38,
  });
  const stripAnchor = toPdfPoint(a.x, a.y + 4.5, W, H, rotation);
  page.drawRectangle({
    x: stripAnchor.x,
    y: stripAnchor.y,
    width: a.w,
    height: 4.5,
    rotate,
    color: colorFromHex(a.accent),
  });
  const boldFont = fonts.get('sans:700');
  const bodyFont = fonts.get('sans:400');

  const headerPoint = toPdfPoint(a.x + 11, a.y + 15.7, W, H, rotation);
  page.drawText(language === 'en' ? 'NOTE' : '批注', {
    x: headerPoint.x,
    y: headerPoint.y,
    size: 6.5,
    font: boldFont,
    color: colorFromHex(a.accent),
    rotate,
  });

  const layout = noteTextLayout(a, bodyFont, boldFont);
  const lineHeight = layout.fontSize * 1.55;
  let baseline =
    a.y +
    layout.bodyTop +
    (1.55 - 1) * 0.5 * layout.fontSize +
    layout.fontSize * 0.86;
  for (const line of layout.lines) {
    if (baseline > a.y + a.h - 6) break;
    const point = toPdfPoint(a.x + 11, baseline, W, H, rotation);
    page.drawText(line, {
      x: point.x,
      y: point.y,
      size: layout.fontSize,
      font: bodyFont,
      color: colorFromHex('#22231F'),
      rotate,
    });
    baseline += lineHeight;
  }
}

function drawText(page, a, W, H, rotation, fonts) {
  const text = a.text || '';
  if (!text.trim()) return;
  const font = fonts.get(`${a.fontFamily || 'sans'}:${a.bold ? 700 : 400}`);
  const innerWidth = Math.max(8, a.w - TEXT_PAD_X * 2);
  const lines = wrapText(
    text,
    innerWidth,
    (s) => font.widthOfTextAtSize(s, a.fontSize),
  );
  const lineAdvance = a.fontSize * TEXT_LINE_HEIGHT;
  let baseline =
    a.y +
    TEXT_PAD_Y +
    (TEXT_LINE_HEIGHT - 1) * 0.5 * a.fontSize +
    a.fontSize * 0.86;
  for (const line of lines) {
    const lineWidth = font.widthOfTextAtSize(line, a.fontSize);
    let offset = 0;
    if (a.align === 'center') offset = (innerWidth - lineWidth) / 2;
    if (a.align === 'right') offset = innerWidth - lineWidth;
    const point = toPdfPoint(
      a.x + TEXT_PAD_X + offset,
      baseline,
      W,
      H,
      rotation,
    );
    page.drawText(line, {
      x: point.x,
      y: point.y,
      size: a.fontSize,
      font,
      color: colorFromHex(a.color),
      rotate: degrees(rotation),
    });
    baseline += lineAdvance;
  }
}

function drawTextEdit(page, a, W, H, rotation, fonts) {
  const anchor = rectangleAnchor(a, W, H, rotation);
  const rotate = degrees(rotation);
  page.drawRectangle({
    x: anchor.x,
    y: anchor.y,
    width: a.w,
    height: a.h,
    rotate,
    color: colorFromHex(a.background || '#FFFFFF'),
  });
  const text = a.text || '';
  if (!text.trim()) return;
  const font = fonts.get(`${a.fontFamily || 'sans'}:${a.bold ? 700 : 400}`);
  const innerWidth = Math.max(8, a.w - REWRITE_PAD_X * 2);
  const lineHeight = a.lineHeight || REWRITE_LINE_HEIGHT;
  const lines = wrapText(text, innerWidth, (value) => font.widthOfTextAtSize(value, a.fontSize));
  let baseline =
    a.y +
    REWRITE_PAD_Y +
    ((lineHeight - 1) * 0.5) * a.fontSize +
    a.fontSize * 0.86;
  for (const line of lines) {
    const lineWidth = font.widthOfTextAtSize(line, a.fontSize);
    let offset = 0;
    if (a.align === 'center') offset = (innerWidth - lineWidth) / 2;
    if (a.align === 'right') offset = innerWidth - lineWidth;
    const point = toPdfPoint(a.x + REWRITE_PAD_X + offset, baseline, W, H, rotation);
    page.drawText(line, {
      x: point.x,
      y: point.y,
      size: a.fontSize,
      font,
      color: colorFromHex(a.color),
      rotate,
    });
    baseline += a.fontSize * lineHeight;
  }
}

/**
 * Write replacement text into the source PDF after the old line has been
 * removed by MuPDF's redaction engine. The replacement is ordinary PDF text
 * (font subset embedded), so it can be searched, selected and copied after
 * export. It is positioned on the original baseline rather than on a sampled
 * background patch.
 */
export async function writeBakedReplacement(bytes, pageIndex, block, spec) {
  if (!spec?.text?.trim()) return bytes;
  const doc = await PDFDocument.load(bytes.slice(0), { ignoreEncryption: true });
  doc.registerFontkit(compatFontkit);
  const fontBytes = await fetchFontBytes(spec.fontFamily || 'sans', spec.bold ? 700 : 400);
  const font = await doc.embedFont(fontBytes, { subset: true });
  const page = doc.getPage(pageIndex);
  const innerWidth = Math.max(8, block.w - REWRITE_PAD_X * 2);
  const lineHeight = spec.lineHeight || REWRITE_LINE_HEIGHT;
  const lines = wrapText(spec.text, innerWidth, (line) => font.widthOfTextAtSize(line, spec.fontSize));
  const startX = block.x + REWRITE_PAD_X;
  let baselineY = page.getHeight() - block.baseline;
  for (const line of lines) {
    const lineWidth = font.widthOfTextAtSize(line, spec.fontSize);
    let offset = 0;
    if (spec.align === 'center') offset = (innerWidth - lineWidth) / 2;
    if (spec.align === 'right') offset = innerWidth - lineWidth;
    page.drawText(line, {
      x: startX + offset,
      y: baselineY,
      size: spec.fontSize,
      font,
      color: colorFromHex(spec.color),
    });
    baselineY -= spec.fontSize * lineHeight;
  }
  const output = await doc.save({ useObjectStreams: true });
  return new Uint8Array(output);
}

/**
 * Give a duplicated page its own immutable source slot. Pages initially map
 * one-to-one to the source document; when a page with true content edits is
 * duplicated we append a real copy to the source so later rewrites on one
 * copy can never alter its twin.
 */
export async function appendSourcePageCopy(bytes, sourceIndex) {
  const doc = await PDFDocument.load(bytes.slice(0), { ignoreEncryption: true });
  const sourcePageCount = doc.getPageCount();
  if (sourceIndex == null || sourceIndex < 0 || sourceIndex >= sourcePageCount) {
    throw new Error('无法复制：找不到源页面。');
  }
  const [copy] = await doc.copyPages(doc, [sourceIndex]);
  doc.addPage(copy);
  const output = await doc.save({ useObjectStreams: true });
  return { bytes: new Uint8Array(output), sourceIndex: sourcePageCount };
}

function dataUrlToBytes(dataUrl) {
  const comma = String(dataUrl).indexOf(',');
  if (comma < 0) throw new Error('图片数据格式无效');
  const binary = atob(String(dataUrl).slice(comma + 1));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function drawAnnotation(page, a, W, H, rotation, fonts, images, language = 'zh') {
  if (a.type === 'image') {
    const embedded = images.get(a.id);
    if (!embedded) return;
    const imageRotation = (((a.rotation || 0) % 360) + 360) % 360;
    const sideways = imageRotation === 90 || imageRotation === 270;
    const unrotatedWidth = sideways ? a.h : a.w;
    const unrotatedHeight = sideways ? a.w : a.h;
    const centerX = a.x + a.w / 2;
    const centerY = a.y + a.h / 2;
    const radians = (imageRotation * Math.PI) / 180;
    const localX = -unrotatedWidth / 2;
    const localY = unrotatedHeight / 2;
    const anchorDisplayX = centerX + localX * Math.cos(radians) - localY * Math.sin(radians);
    const anchorDisplayY = centerY + localX * Math.sin(radians) + localY * Math.cos(radians);
    const anchor = toPdfPoint(anchorDisplayX, anchorDisplayY, W, H, rotation);
    const pdfRotation = (((rotation - imageRotation) % 360) + 360) % 360;
    page.drawImage(embedded, {
      x: anchor.x,
      y: anchor.y,
      width: unrotatedWidth,
      height: unrotatedHeight,
      rotate: degrees(pdfRotation),
      opacity: a.opacity ?? 1,
    });
    return;
  }
  if (a.type === 'textEdit') {
    drawTextEdit(page, a, W, H, rotation, fonts);
    return;
  }
  if (a.type === 'highlight') {
    const anchor = rectangleAnchor(a, W, H, rotation);
    page.drawRectangle({
      x: anchor.x,
      y: anchor.y,
      width: a.w,
      height: a.h,
      rotate: degrees(rotation),
      color: colorFromHex(a.color),
      opacity: a.opacity ?? 0.55,
    });
    return;
  }
  if (a.type === 'shape') {
    if (a.shape === 'ellipse') {
      const center = toPdfPoint(a.x + a.w / 2, a.y + a.h / 2, W, H, rotation);
      page.drawEllipse({
        x: center.x,
        y: center.y,
        xScale: a.w / 2,
        yScale: a.h / 2,
        rotate: degrees(rotation),
        color: a.fill ? colorFromHex(a.fill) : undefined,
        borderColor: colorFromHex(a.stroke),
        borderWidth: a.strokeWidth,
        opacity: a.opacity ?? 1,
      });
    } else {
      const anchor = rectangleAnchor(a, W, H, rotation);
      page.drawRectangle({
        x: anchor.x,
        y: anchor.y,
        width: a.w,
        height: a.h,
        rotate: degrees(rotation),
        color: a.fill ? colorFromHex(a.fill) : undefined,
        borderColor: colorFromHex(a.stroke),
        borderWidth: a.strokeWidth,
        opacity: a.opacity ?? 1,
      });
    }
    return;
  }
  if (a.type === 'draw') {
    if (!a.points || a.points.length < 2) return;
    const mapped = a.points.map((p) =>
      toPdfPoint(a.x + p.x * a.w, a.y + p.y * a.h, W, H, rotation),
    );
    for (let i = 1; i < mapped.length; i += 1) {
      page.drawLine({
        start: mapped[i - 1],
        end: mapped[i],
        thickness: a.strokeWidth,
        color: colorFromHex(a.color),
        opacity: a.opacity ?? 1,
        lineCap: LineCapStyle.Round,
      });
    }
    return;
  }
  if (a.type === 'note') {
    drawNote(page, a, W, H, rotation, fonts, language);
    return;
  }
  if (a.type === 'text') {
    drawText(page, a, W, H, rotation, fonts);
  }
}

/**
 * Build a fresh PDF from the original bytes, applying page order, duplication,
 * deletion, rotation, blank pages, and every editable annotation (as vectors).
 */
export async function exportEditedPdf({ bytes, pages, annotations, title, language = 'zh' }) {
  const srcDoc = await PDFDocument.load(bytes.slice(0), { ignoreEncryption: true });
  const outDoc = await PDFDocument.create();
  outDoc.registerFontkit(compatFontkit);

  const fontKeys = neededFontKeys(pages, annotations);
  const fonts = new Map();
  for (const key of fontKeys) {
    const [family, weight] = key.split(':');
    const fontBytes = await fetchFontBytes(family, Number(weight));
    const embedded = await outDoc.embedFont(fontBytes, { subset: true });
    fonts.set(key, embedded);
  }

  const images = new Map();
  for (const page of pages) {
    for (const a of annotations[page.id] || []) {
      if (a.type !== 'image' || !a.src) continue;
      const imageBytes = dataUrlToBytes(a.src);
      const embedded =
        a.mime === 'image/jpeg'
          ? await outDoc.embedJpg(imageBytes)
          : await outDoc.embedPng(imageBytes);
      images.set(a.id, embedded);
    }
  }

  let annotationCount = 0;
  for (const statePage of pages) {
    let outPage;
    if (statePage.isBlank) {
      outPage = outDoc.addPage([statePage.baseWidth, statePage.baseHeight]);
    } else {
      const copied = await outDoc.copyPages(srcDoc, [statePage.sourceIndex]);
      outPage = outDoc.addPage(copied[0]);
    }
    const totalRotation = getTotalRotation(statePage);
    outPage.setRotation(degrees(totalRotation));
    const W = outPage.getWidth();
    const H = outPage.getHeight();
    const list = annotations[statePage.id] || [];
    for (const a of list) {
      drawAnnotation(outPage, a, W, H, totalRotation, fonts, images, language);
      annotationCount += 1;
    }
  }

  const safeTitle = (title || '未命名文档').replace(/\.pdf$/i, '');
  outDoc.setTitle(safeTitle);
  outDoc.setProducer('页间 PDF Studio');
  outDoc.setCreator('页间 PDF Studio');
  outDoc.setSubject(language === 'en' ? 'Created with Yejian PDF Studio' : '使用页间 PDF 编辑器创建');
  outDoc.setCreationDate(new Date());
  outDoc.setModificationDate(new Date());

  const output = await outDoc.save({ useObjectStreams: true });
  return {
    bytes: output,
    pageCount: pages.length,
    annotationCount,
  };
}

export function downloadPdfBytes(bytes, fileName) {
  const safeName = /\.pdf$/i.test(fileName) ? fileName : `${fileName}.pdf`;
  const blob = new Blob([bytes], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = safeName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
  return blob.size;
}

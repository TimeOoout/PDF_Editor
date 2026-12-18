// MuPDF.js is loaded on demand: its WASM engine is ~10 MB and is only needed
// when the user performs a real content-stream edit (rewrite a text line or
// delete an image that already belongs to the source PDF).
//
// MuPDF.js is licensed under AGPL-3.0-or-later (or a commercial Artifex
// licence). This project as a whole is distributed under AGPL-3.0-or-later.

let mupdfPromise = null;

function loadMuPdf() {
  if (!mupdfPromise) {
    mupdfPromise = import('mupdf').catch((error) => {
      mupdfPromise = null;
      throw new Error(`无法加载真文流编辑引擎：${error?.message || error}`);
    });
  }
  return mupdfPromise;
}

function rectFrom(value) {
  if (!value) return [0, 0, 0, 0];
  if (typeof value[0] === 'number') {
    return [value[0], value[1], value[2], value[3]];
  }
  return [value.x || 0, value.y || 0, (value.x || 0) + (value.w || 0), (value.y || 0) + (value.h || 0)];
}

function normalizeMatchText(value) {
  return String(value || '')
    .normalize('NFKC')
    .replace(/\s+/g, '')
    .toLowerCase();
}

function diceSimilarity(a, b) {
  if (a === b) return 1;
  if (!a || !b) return 0;
  const grams = (value) => {
    const map = new Map();
    if (value.length === 1) return new Map([[value, 1]]);
    for (let i = 0; i < value.length - 1; i += 1) {
      const gram = value.slice(i, i + 2);
      map.set(gram, (map.get(gram) || 0) + 1);
    }
    return map;
  };
  const left = grams(a);
  const right = grams(b);
  let overlap = 0;
  for (const [gram, count] of left) overlap += Math.min(count, right.get(gram) || 0);
  const total = Math.max(1, a.length - 1) + Math.max(1, b.length - 1);
  return (2 * overlap) / total;
}

function findTargetLine(json, block, targetRect) {
  const [tx0, ty0, tx1, ty1] = targetRect;
  const targetText = normalizeMatchText(block.text);
  let best = null;
  let bestScore = -Infinity;
  for (const blockJson of json.blocks || []) {
    if (blockJson.type !== 'text' || !Array.isArray(blockJson.lines)) continue;
    for (const line of blockJson.lines) {
      if (!line.bbox) continue;
      const [x0, y0, x1, y1] = rectFrom(line.bbox);
      const ix = Math.max(0, Math.min(tx1, x1) - Math.max(tx0, x0));
      const iy = Math.max(0, Math.min(ty1, y1) - Math.max(ty0, y0));
      const overlap = ix * iy;
      const union = Math.max(0.01, (tx1 - tx0) * (ty1 - ty0) + (x1 - x0) * (y1 - y0) - overlap);
      const overlapRatio = overlap / union;
      const similarity = diceSimilarity(targetText, normalizeMatchText(line.text));
      const exact = targetText && normalizeMatchText(line.text) === targetText;
      const score = overlapRatio * 2 + similarity * 4 + (exact ? 3 : 0);
      if (score > bestScore) {
        bestScore = score;
        best = { rect: [x0, y0, x1, y1], exact, similarity, overlapRatio };
      }
    }
  }
  if (!best) return targetRect;
  // A page can contain several identical labels (headers, captions…). The
  // line with the strongest geometric overlap wins; a textual match alone is
  // never enough. If both signals are weak, fall back to the exact line area
  // extracted by pdf.js instead of guessing on unrelated text.
  if (!best.exact && best.overlapRatio < 0.08 && best.similarity < 0.5) return targetRect;
  return best.rect;
}

function saveWithBuffer(doc) {
  const saved = doc.saveToBuffer('garbage=3,compress=yes');
  return Uint8Array.from(saved.asUint8Array());
}

/**
 * Remove one original text line from the page content stream. The visible
 * glyphs, their text-layer entries and any clipping text runs in that line
 * disappear for good. No covering rectangle is painted.
 *
 * `block` is the line rectangle produced by extractTextBlocks() (display
 * coordinates, top-left origin, no rotation). This function locates the
 * matching MuPDF structured-text line from the same area so the redaction
 * rectangle follows the real glyph bounds instead of our padded UI target.
 */
export async function redactTextBlock(bytes, pageIndex, block, displaySize) {
  const mupdf = await loadMuPdf();
  let doc = null;
  try {
    doc = mupdf.Document.openDocument(bytes, 'application/pdf');
    const page = doc.loadPage(pageIndex);
    const [bx0, by0, bx1, by1] = rectFrom(page.getBounds());
    const sx = (bx1 - bx0) / Math.max(1, displaySize.width);
    const sy = (by1 - by0) / Math.max(1, displaySize.height);
    const targetRect = [
      bx0 + block.x * sx,
      by0 + block.y * sy,
      bx0 + (block.x + block.w) * sx,
      by0 + (block.y + block.h) * sy,
    ];
    const structured = page.toStructuredText('preserve-images');
    const json = JSON.parse(structured.asJSON());
    const [lx0, ly0, lx1, ly1] = findTargetLine(json, block, targetRect);
    const pad = 0.6;
    const annot = page.createAnnotation('Redact');
    annot.setRect([lx0 - pad, ly0 - pad, lx1 + pad, ly1 + pad]);
    annot.update();
    page.applyRedactions(
      false, // no black box: the old text should simply vanish
      mupdf.PDFPage.REDACT_IMAGE_NONE,
      mupdf.PDFPage.REDACT_LINE_ART_NONE,
      mupdf.PDFPage.REDACT_TEXT_REMOVE,
    );
    return saveWithBuffer(doc);
  } finally {
    try {
      doc?.destroy?.();
    } catch {
      // no-op
    }
  }
}

/**
 * List real embedded image blocks on a page. Vector shapes (for example the
 * circles and lines in the bundled sample) are intentionally not listed:
 * they are not raster images and cannot be removed as a single bitmap.
 */
export async function listOriginalImages(bytes, pageIndex) {
  if (!bytes) return { width: 0, height: 0, x0: 0, y0: 0, images: [] };
  const mupdf = await loadMuPdf();
  let doc = null;
  try {
    doc = mupdf.Document.openDocument(bytes, 'application/pdf');
    const page = doc.loadPage(pageIndex);
    const [bx0, by0, bx1, by1] = rectFrom(page.getBounds());
    const structured = page.toStructuredText('preserve-images');
    const json = JSON.parse(structured.asJSON());
    const images = (json.blocks || [])
      .filter((block) => block.type === 'image' && block.bbox)
      .map((block, index) => ({
        id: `original-image-${pageIndex}-${index}`,
        x: block.bbox.x,
        y: block.bbox.y,
        w: block.bbox.w,
        h: block.bbox.h,
      }))
      .filter((image) => image.w > 1 && image.h > 1);
    return { width: bx1 - bx0, height: by1 - by0, x0: bx0, y0: by0, images };
  } finally {
    try {
      doc?.destroy?.();
    } catch {
      // no-op
    }
  }
}

/**
 * Permanently remove one or more original embedded images. `targets` use
 * MuPDF page coordinates as returned by listOriginalImages(). Text and vector
 * line art inside the rectangle are left untouched on purpose.
 */
export async function removeOriginalImages(bytes, pageIndex, targets) {
  const mupdf = await loadMuPdf();
  let doc = null;
  try {
    doc = mupdf.Document.openDocument(bytes, 'application/pdf');
    const page = doc.loadPage(pageIndex);
    for (const target of targets) {
      const annot = page.createAnnotation('Redact');
      annot.setRect([target.x, target.y, target.x + target.w, target.y + target.h]);
      annot.update();
    }
    page.applyRedactions(
      false,
      mupdf.PDFPage.REDACT_IMAGE_REMOVE,
      mupdf.PDFPage.REDACT_LINE_ART_NONE,
      mupdf.PDFPage.REDACT_TEXT_NONE,
    );
    return saveWithBuffer(doc);
  } finally {
    try {
      doc?.destroy?.();
    } catch {
      // no-op
    }
  }
}

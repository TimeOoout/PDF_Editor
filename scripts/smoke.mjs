import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PDFDocument, StandardFonts } from 'pdf-lib';
import {
  ANNOTATION_LABELS,
  FONT_OPTIONS,
  HIGHLIGHT_COLORS,
  NOTE_COLORS,
  PEN_COLORS,
  SHAPE_FILLS,
  SHAPE_STROKES,
  TEXT_COLORS,
  TOOL_DEFS,
  createAnnotation,
  duplicateAnnotation,
  getPageDisplaySize,
  getTotalRotation,
  hexToRgb01,
  rotateAnnotation,
  wrapText,
} from '../src/lib/annotations.js';
import { EN, translate } from '../src/lib/i18n.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let passed = 0;
const test = (name, fn) => {
  fn();
  passed += 1;
  console.log(`  ✓ ${name}`);
};

console.log('页间 PDF Studio · smoke checks');

test('CJK text wraps by width and preserves explicit paragraphs', () => {
  const measure = (text) => [...text].length * 10;
  assert.deepEqual(wrapText('设计，回到具体的人。', 50, measure), ['设计，回到', '具体的人。']);
  assert.deepEqual(wrapText('第一段\n\n第二段', 100, measure), ['第一段', '', '第二段']);
});

test('long Latin tokens break instead of overflowing', () => {
  const measure = (text) => text.length * 10;
  assert.deepEqual(wrapText('abcdefghij', 30, measure), ['abc', 'def', 'ghi', 'j']);
  assert.deepEqual(wrapText('a b c d', 30, measure), ['a b', 'c d']);
});

test('annotation factories and duplication behave as expected', () => {
  const highlight = createAnnotation('highlight', 12, 18);
  assert.equal(highlight.type, 'highlight');
  assert.equal(highlight.color, '#FFD45F');
  assert.equal(highlight.opacity, 0.55);
  const copy = duplicateAnnotation(highlight);
  assert.notEqual(copy.id, highlight.id);
  assert.equal(copy.x, highlight.x);
  copy.x = 99;
  assert.equal(highlight.x, 12);
});

test('rigid shapes and strokes follow a 90° clockwise page turn', () => {
  const W = 300;
  const H = 400;
  const shape = { id: 's', type: 'shape', x: 10, y: 20, w: 100, h: 30 };
  const turned = rotateAnnotation(shape, 90, W, H);
  assert.deepEqual(
    { x: turned.x, y: turned.y, w: turned.w, h: turned.h },
    { x: 350, y: 10, w: 30, h: 100 },
  );
  const back = rotateAnnotation(turned, 270, H, W);
  assert.ok(Math.abs(back.x - shape.x) < 1e-9 && Math.abs(back.y - shape.y) < 1e-9);
  const stroke = {
    id: 'p',
    type: 'draw',
    x: 0,
    y: 0,
    w: 20,
    h: 40,
    points: [{ x: 0.2, y: 0.3 }],
  };
  const turnedStroke = rotateAnnotation(stroke, 90, W, H);
  assert.ok(Math.abs(turnedStroke.points[0].x - 0.7) < 1e-9);
  assert.ok(Math.abs(turnedStroke.points[0].y - 0.2) < 1e-9);
});

test('text boxes and notes stay upright and readable after rotation', () => {
  const text = {
    id: 't',
    type: 'text',
    x: 180,
    y: 300,
    w: 230,
    h: 60,
    text: '把体验做小，把感受做大。',
    fontSize: 18,
    bold: false,
    fontFamily: 'sans',
  };
  const turned = rotateAnnotation(text, 90, 595, 842);
  assert.equal(turned.w, 230);
  assert.ok(turned.h > 0);
  assert.ok(turned.x >= 0 && turned.x + turned.w <= 842);
  assert.ok(turned.y >= 0 && turned.y + turned.h <= 595);
  // Centre follows the page rotation: (295, 330) → (842 - 330, 295).
  assert.ok(Math.abs(turned.x + turned.w / 2 - 512) < 1e-9);
  assert.ok(Math.abs(turned.y + turned.h / 2 - 295) < 1e-9);
});

test('page geometry accounts for source /Rotate and editor turns', () => {
  const plain = { baseWidth: 595, baseHeight: 842, baseRotation: 0, rotationDelta: 90 };
  assert.deepEqual(getPageDisplaySize(plain), { width: 842, height: 595 });
  assert.equal(getTotalRotation(plain), 90);
  const sourceRotated = { baseWidth: 842, baseHeight: 595, baseRotation: 90, rotationDelta: 90 };
  assert.deepEqual(getPageDisplaySize(sourceRotated), { width: 595, height: 842 });
  assert.equal(getTotalRotation(sourceRotated), 180);
});

test('images keep a rotation angle as their bounding box turns', () => {
  const image = createAnnotation('image', 10, 20, { w: 100, h: 50, rotation: 0 });
  const once = rotateAnnotation(image, 90, 300, 400);
  assert.deepEqual({ x: once.x, y: once.y, w: once.w, h: once.h, rotation: once.rotation }, { x: 330, y: 10, w: 50, h: 100, rotation: 90 });
  const twice = rotateAnnotation(once, 90, 400, 300);
  assert.equal(twice.rotation, 180);
  const thrice = rotateAnnotation(twice, 90, 300, 400);
  assert.equal(thrice.rotation, 270);
  const full = rotateAnnotation(thrice, 90, 400, 300);
  assert.ok(Math.abs(full.x - 10) < 1e-9 && Math.abs(full.y - 20) < 1e-9);
  assert.equal(full.rotation, 0);
});

test('original-text rewrites grow their cover when replacement lines wrap', () => {
  const single = createAnnotation('textEdit', 50, 100, {
    w: 200,
    minH: 20,
    h: 20,
    text: '一行原文',
    fontSize: 12,
  });
  const multi = createAnnotation('textEdit', 50, 100, {
    w: 200,
    minH: 20,
    text: '第一行\n第二行\n第三行',
    fontSize: 12,
  });
  assert.equal(single.type, 'textEdit');
  assert.equal(single.minH, 20);
  assert.ok(multi.h > single.h);
  assert.ok(multi.h >= 3 * 12 * 1.3);
});

test('the toolset advertises rewrite and image workflows', () => {
  const tools = TOOL_DEFS.map((tool) => tool.id);
  for (const id of ['rewrite', 'image', 'text', 'highlight', 'note']) {
    assert.ok(tools.includes(id), `missing tool ${id}`);
  }
  assert.equal(ANNOTATION_LABELS.textEdit, '原文改写');
  assert.equal(ANNOTATION_LABELS.image, '图片');
});

test('the English UI catalogue covers tools, labels, and interpolation', () => {
  for (const tool of TOOL_DEFS) {
    assert.ok(EN[tool.label], `missing tool label: ${tool.label}`);
    assert.ok(EN[tool.hint], `missing tool hint: ${tool.hint}`);
  }
  for (const label of Object.values(ANNOTATION_LABELS)) {
    assert.ok(EN[label], `missing annotation label: ${label}`);
  }
  for (const option of FONT_OPTIONS) assert.ok(EN[option.label], `missing font label: ${option.label}`);
  for (const list of [TEXT_COLORS, HIGHLIGHT_COLORS, SHAPE_STROKES, SHAPE_FILLS, PEN_COLORS, NOTE_COLORS]) {
    for (const color of list) assert.ok(EN[color.name], `missing color name: ${color.name}`);
  }
  assert.equal(translate('en', '选择'), 'Select');
  assert.equal(translate('en', '第 {{page}} 页', { page: 3 }), 'Page 3');
  assert.equal(translate('zh', '第 {{page}} 页', { page: 3 }), '第 3 页');
  assert.equal(translate('en', 'not-a-key'), 'not-a-key');
});

test('hex colours convert into pdf-lib RGB space', () => {
  const color = hexToRgb01('#E85736');
  assert.ok(Math.abs(color.r - 232 / 255) < 1e-9);
  assert.ok(Math.abs(color.g - 87 / 255) < 1e-9);
  assert.ok(Math.abs(color.b - 54 / 255) < 1e-9);
});

const samplePath = path.join(root, 'public', 'field-notes-2025.pdf');
const sampleBytes = await fs.readFile(samplePath);
const sample = await PDFDocument.load(sampleBytes);
assert.equal(sample.getPageCount(), 6);
assert.match(sample.getTitle() || '', /Field Notes/);
console.log('  ✓ bundled editorial sample PDF has six pages');
passed += 1;

for (const font of [
  'NotoSansSC-Regular.ttf',
  'NotoSansSC-Bold.ttf',
  'NotoSerifSC-Regular.ttf',
  'NotoSerifSC-Bold.ttf',
]) {
  const stat = await fs.stat(path.join(root, 'public', 'fonts', font));
  assert.ok(stat.size > 1_000_000);
}
console.log('  ✓ export fonts are present');
passed += 1;

// ── True content-stream edits (MuPDF.js WASM, also used by the browser) ──
const { redactTextBlock, listOriginalImages, removeOriginalImages } = await import(
  '../src/lib/mupdfEngine.js'
);
const mupdf = await import('mupdf');

{
  const doc = mupdf.Document.openDocument(new Uint8Array(sampleBytes), 'application/pdf');
  const page = doc.loadPage(0);
  const bounds = Array.from(page.getBounds());
  const json = JSON.parse(page.toStructuredText('preserve-images').asJSON());
  let line = null;
  for (const block of json.blocks) {
    if (block.type !== 'text') continue;
    line = (block.lines || []).find((item) => item.text?.includes('当技术不再稀缺')) || line;
  }
  assert.ok(line, 'sample text line should be discoverable by MuPDF');
  const block = {
    id: 'smoke-original-line',
    text: line.text,
    x: line.bbox.x - 3,
    y: line.bbox.y - 2,
    w: line.bbox.w + 6,
    h: line.bbox.h + 4,
  };
  const redacted = await redactTextBlock(new Uint8Array(sampleBytes), 0, block, {
    width: bounds[2] - bounds[0],
    height: bounds[3] - bounds[1],
  });
  const check = mupdf.Document.openDocument(redacted, 'application/pdf');
  const text = check.loadPage(0).toStructuredText('preserve-images').asText();
  assert.ok(!text.includes('是那些被认真对待'), 'old glyphs should be gone from the text layer');
  assert.ok(text.includes('的细节。本期我们记录'), 'neighbouring text must be preserved');
  check.destroy();
  doc.destroy();
  console.log('  ✓ true text redaction removes the old line from the content stream');
  passed += 1;
}

{
  const png = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
    'base64',
  );
  const doc = await PDFDocument.create();
  const page = doc.addPage([300, 300]);
  const image = await doc.embedPng(png);
  page.drawImage(image, { x: 50, y: 80, width: 100, height: 80 });
  page.drawText('keep this text', {
    x: 50,
    y: 220,
    size: 14,
    font: await doc.embedFont(StandardFonts.Helvetica),
  });
  const bytes = await doc.save();
  const found = await listOriginalImages(new Uint8Array(bytes), 0);
  assert.equal(found.images.length, 1);
  const removed = await removeOriginalImages(new Uint8Array(bytes), 0, [found.images[0]]);
  assert.equal((await listOriginalImages(removed, 0)).images.length, 0);
  const check = mupdf.Document.openDocument(removed, 'application/pdf');
  assert.ok(check.loadPage(0).toStructuredText('preserve-images').asText().includes('keep this text'));
  check.destroy();
  console.log('  ✓ original image deletion removes the bitmap and keeps text');
  passed += 1;
}
console.log(`\n${passed} checks passed.`);

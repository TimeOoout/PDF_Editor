export const TEXT_COLORS = [
  { name: '墨黑', value: '#1D1E1C' },
  { name: '朱砂', value: '#D94928' },
  { name: '靛蓝', value: '#2E5BCC' },
  { name: '松绿', value: '#2E7D5B' },
  { name: '赭石', value: '#A56B12' },
  { name: '纸白', value: '#FFFFFF' },
];

export const HIGHLIGHT_COLORS = [
  { name: '琥珀', value: '#FFD45F' },
  { name: '蜜桃', value: '#FF8E78' },
  { name: '薄荷', value: '#7DD7B2' },
  { name: '晴空', value: '#78B5FF' },
  { name: '紫藤', value: '#B79AF5' },
];

export const SHAPE_STROKES = [
  { name: '墨黑', value: '#1D1E1C' },
  { name: '朱砂', value: '#E85736' },
  { name: '靛蓝', value: '#2E5BCC' },
  { name: '松绿', value: '#2E7D5B' },
  { name: '赭石', value: '#B07A12' },
  { name: '纸白', value: '#FFFFFF' },
];

export const SHAPE_FILLS = [
  { name: '无填充', value: null },
  { name: '暖黄', value: '#FFE7A0' },
  { name: '杏橙', value: '#FBC5B3' },
  { name: '薄荷', value: '#BDE4CF' },
  { name: '雾蓝', value: '#C4D6F7' },
  { name: '墨黑', value: '#1D1E1C' },
];

export const PEN_COLORS = [
  { name: '朱砂', value: '#E85736' },
  { name: '墨黑', value: '#1D1E1C' },
  { name: '靛蓝', value: '#2E5BCC' },
  { name: '松绿', value: '#2E7D5B' },
  { name: '明黄', value: '#F0B429' },
  { name: '纸白', value: '#FFFFFF' },
];

export const NOTE_COLORS = [
  { name: '奶油黄', value: '#FFE7A3', accent: '#B88A17' },
  { name: '蜜桃', value: '#FFD7C9', accent: '#C45A3F' },
  { name: '薄荷', value: '#D1EDDC', accent: '#3B8061' },
  { name: '雾蓝', value: '#D8E4FD', accent: '#4266AD' },
];

export const FONT_OPTIONS = [
  {
    value: 'sans',
    label: '思源黑体',
    css: '"Noto Sans SC Variable", "Noto Sans SC", "Microsoft YaHei UI", "PingFang SC", sans-serif',
  },
  {
    value: 'serif',
    label: '思源宋体',
    css: '"Noto Serif SC Variable", "Noto Serif SC", "Songti SC", "SimSun", serif',
  },
];

export const HIGHLIGHT_OPACITIES = [0.35, 0.5, 0.65];

export const TOOL_DEFS = [
  { id: 'select', label: '选择', shortcut: 'V', hint: '点击标注进行选择，拖动移动，拖动控制点缩放' },
  { id: 'hand', label: '抓手', shortcut: 'H', hint: '按住页面拖动，自由浏览文档' },
  { id: 'text', label: '文字', shortcut: 'T', hint: '点击页面任意位置，开始输入文字' },
  { id: 'image', label: '插入图片', shortcut: 'I', hint: '选择 PNG、JPG 或 WebP 图片，自动插入当前页中央' },
  { id: 'highlight', label: '高亮', shortcut: 'M', hint: '在页面上拖拽，划出需要强调的内容' },
  { id: 'rewrite', label: '改写原文', shortcut: 'W', hint: '点击正向页面的文字行：从 PDF 内容流删除原字，再写入可搜索的新文字' },
  { id: 'removeImage', label: '删除原图', shortcut: 'D', hint: '点击页面上标出的 PDF 原有图片，将图片从内容流中真正删除；可撤销' },
  { id: 'pen', label: '画笔', shortcut: 'P', hint: '按住鼠标自由绘制，松开完成' },
  { id: 'shape', label: '图形', shortcut: 'R', hint: '拖拽绘制图形，可在右侧切换矩形或椭圆' },
  { id: 'note', label: '便签', shortcut: 'N', hint: '点击页面放置便签，在右侧写下批注' },
];

export const ANNOTATION_LABELS = {
  text: '文本框',
  textEdit: '原文改写',
  image: '图片',
  highlight: '高亮标记',
  shape: '图形',
  draw: '手绘笔迹',
  note: '便签批注',
};

export function uid(prefix = 'id') {
  const rand = typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID().slice(0, 8)
    : Math.random().toString(36).slice(2, 10);
  return `${prefix}-${rand}`;
}

export function getTotalRotation(page) {
  return (((page?.baseRotation || 0) + (page?.rotationDelta || 0)) % 360 + 360) % 360;
}

/** Display dimensions at scale 1, in PDF points, after all page rotations. */
export function getPageDisplaySize(page) {
  // baseWidth/baseHeight already describe the source page at its original /Rotate.
  // Each additional 90° turn in the editor swaps the displayed dimensions.
  if ((((page?.rotationDelta || 0) % 180) + 180) % 180 === 90) {
    return { width: page.baseHeight, height: page.baseWidth };
  }
  return { width: page.baseWidth, height: page.baseHeight };
}

export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export function fontCss(fontFamily = 'sans') {
  return (FONT_OPTIONS.find((f) => f.value === fontFamily) || FONT_OPTIONS[0]).css;
}

export function canvasFont(fontSize, bold = false, fontFamily = 'sans') {
  return `${bold ? '700' : '400'} ${fontSize}px ${fontCss(fontFamily)}`;
}

let measureContext = null;
function getMeasureContext() {
  if (typeof document === 'undefined') return null;
  if (!measureContext) {
    const canvas = document.createElement('canvas');
    measureContext = canvas.getContext('2d');
  }
  return measureContext;
}

function isFullWidth(code) {
  return (
    (code >= 0x2e80 && code <= 0x9fff) ||
    (code >= 0xf900 && code <= 0xfaff) ||
    (code >= 0xff00 && code <= 0xffef)
  );
}

function tokenize(paragraph) {
  const tokens = [];
  let buffer = '';
  const flush = () => {
    if (buffer) {
      tokens.push(buffer);
      buffer = '';
    }
  };
  for (const ch of paragraph) {
    if (/\s/.test(ch)) {
      flush();
      let last = tokens[tokens.length - 1];
      if (last && /^\s+$/.test(last)) tokens[tokens.length - 1] = last + ch;
      else tokens.push(ch);
    } else if (isFullWidth(ch.codePointAt(0))) {
      flush();
      tokens.push(ch);
    } else {
      buffer += ch;
    }
  }
  flush();
  return tokens;
}

/**
 * Word-aware wrapping shared by the text measurer and PDF exporter.
 * CJK characters break individually; Latin words stay together unless too wide.
 */
export function wrapText(text, maxWidth, measure) {
  const safeWidth = Math.max(4, maxWidth);
  const paragraphs = String(text ?? '').split('\n');
  const lines = [];
  for (const paragraph of paragraphs) {
    if (paragraph === '') {
      lines.push('');
      continue;
    }
    const tokens = tokenize(paragraph);
    let line = '';
    for (const token of tokens) {
      const isSpace = /^\s+$/.test(token);
      if (!line && isSpace) continue;
      if (measure(line + token) <= safeWidth) {
        line += token;
        continue;
      }
      if (line) {
        lines.push(line.replace(/\s+$/, ''));
        line = '';
        if (isSpace) continue;
      }
      let rest = token;
      while (rest && measure(rest) > safeWidth) {
        let take = '';
        let index = 0;
        for (const ch of rest) {
          if (take && measure(take + ch) > safeWidth) break;
          take += ch;
          index += ch.length;
        }
        if (!take) break;
        lines.push(take);
        rest = rest.slice(index);
      }
      line = rest;
    }
    if (line || !lines.length) lines.push(line.replace(/\s+$/, ''));
    else if (line.trim()) lines.push(line.replace(/\s+$/, ''));
  }
  return lines.length ? lines : [''];
}

export const TEXT_PAD_X = 4;
export const TEXT_PAD_Y = 2;
export const TEXT_LINE_HEIGHT = 1.45;

export function estimateTextHeight(text, width, fontSize = 18, bold = false, fontFamily = 'sans') {
  const inner = Math.max(8, width - TEXT_PAD_X * 2);
  const ctx = getMeasureContext();
  let lines;
  if (ctx) {
    ctx.font = canvasFont(fontSize, bold, fontFamily);
    lines = wrapText(text || ' ', inner, (s) => ctx.measureText(s).width);
  } else {
    lines = String(text || ' ').split('\n').flatMap((p) => {
      const count = Math.max(1, Math.ceil((p.length * fontSize) / inner));
      return Array(count).fill('');
    });
  }
  return Math.max(1, lines.length) * fontSize * TEXT_LINE_HEIGHT + TEXT_PAD_Y * 2;
}

/** Minimum height that lets a sticky note show all of its wrapped text. */
export function estimateNoteHeight(text, width = 190) {
  const inner = Math.max(20, width - 22);
  const ctx = getMeasureContext();
  let lines;
  if (ctx) {
    ctx.font = canvasFont(10.5, false, 'sans');
    lines = wrapText(text || ' ', inner, (s) => ctx.measureText(s).width);
  } else {
    lines = String(text || ' ').split('\n');
  }
  return Math.max(84, Math.ceil(24.5 + Math.max(1, lines.length) * 10.5 * 1.55 + 8));
}

export const REWRITE_PAD_X = 3;
export const REWRITE_PAD_Y = 2;
export const REWRITE_LINE_HEIGHT = 1.3;

export function measureTextWidth(text, fontSize, bold = false, fontFamily = 'sans') {
  const ctx = getMeasureContext();
  if (!ctx) return [...String(text || '')].length * fontSize;
  ctx.font = canvasFont(fontSize, bold, fontFamily);
  return ctx.measureText(String(text || '')).width;
}

/** Height needed by a replacement text block after wrapping at its current width. */
export function estimateTextEditHeight(
  text,
  width,
  fontSize,
  bold = false,
  fontFamily = 'sans',
  lineHeight = REWRITE_LINE_HEIGHT,
) {
  const inner = Math.max(8, width - REWRITE_PAD_X * 2);
  const ctx = getMeasureContext();
  let lines;
  if (ctx) {
    ctx.font = canvasFont(fontSize, bold, fontFamily);
    lines = wrapText(text || ' ', inner, (value) => ctx.measureText(value).width);
  } else {
    lines = String(text || ' ').split('\n').flatMap((paragraph) => {
      const count = Math.max(1, Math.ceil((paragraph.length * fontSize) / inner));
      return Array(count).fill('');
    });
  }
  return Math.max(1, lines.length) * fontSize * lineHeight + REWRITE_PAD_Y * 2;
}

export function createAnnotation(type, x, y, overrides = {}) {
  const base = { id: uid(type), type, x, y };
  switch (type) {
    case 'text':
      return {
        ...base,
        w: 230,
        h: estimateTextHeight('', 230, 18),
        text: '',
        fontSize: 18,
        color: '#1D1E1C',
        fontFamily: 'sans',
        bold: false,
        align: 'left',
        ...overrides,
      };
    case 'textEdit': {
      const width = overrides.w ?? 200;
      const fontSize = overrides.fontSize ?? 12;
      const height =
        overrides.h ??
        estimateTextEditHeight(
          overrides.text ?? '',
          width,
          fontSize,
          overrides.bold ?? false,
          overrides.fontFamily ?? 'sans',
          overrides.lineHeight ?? REWRITE_LINE_HEIGHT,
        );
      return {
        ...base,
        w: width,
        h: height,
        minH: height,
        text: '',
        originalText: '',
        blockId: null,
        fontSize,
        lineHeight: REWRITE_LINE_HEIGHT,
        color: '#1D1E1C',
        background: '#FFFFFF',
        fontFamily: 'sans',
        bold: false,
        align: 'left',
        ...overrides,
        h: overrides.h ?? height,
      };
    }
    case 'image':
      return {
        ...base,
        w: 160,
        h: 120,
        src: '',
        mime: 'image/png',
        name: '图片',
        naturalWidth: 0,
        naturalHeight: 0,
        opacity: 1,
        rotation: 0,
        ...overrides,
      };
    case 'highlight':
      return {
        ...base,
        w: 120,
        h: 22,
        color: '#FFD45F',
        opacity: 0.55,
        ...overrides,
      };
    case 'shape':
      return {
        ...base,
        w: 140,
        h: 90,
        shape: 'rect',
        stroke: '#E85736',
        fill: null,
        strokeWidth: 2,
        opacity: 1,
        ...overrides,
      };
    case 'draw':
      return {
        ...base,
        w: 20,
        h: 20,
        points: [],
        color: '#E85736',
        strokeWidth: 3,
        opacity: 1,
        ...overrides,
      };
    case 'note':
      return {
        ...base,
        w: 190,
        h: 84,
        text: '在这里写下你的想法…',
        color: '#FFE7A3',
        accent: '#B88A17',
        ...overrides,
      };
    default:
      return { ...base, w: 100, h: 40, ...overrides };
  }
}

export function duplicateAnnotation(annotation) {
  const copy = structuredCloneSafe(annotation);
  copy.id = uid(annotation.type);
  return copy;
}

export function structuredCloneSafe(value) {
  if (typeof structuredClone === 'function') return structuredClone(value);
  return JSON.parse(JSON.stringify(value));
}

/**
 * Rotate an annotation together with its page by `delta` degrees clockwise.
 * x/y/w/h all live in current display coordinates (PDF points, top-left origin).
 */
export function rotateAnnotation(annotation, delta, pageWidth, pageHeight) {
  const d = ((delta % 360) + 360) % 360;
  if (!d) return annotation;
  const { x, y, w, h } = annotation;

  // Text boxes and sticky notes are reflowable cards, not shapes locked into
  // the artwork. Follow the rotated centre point but keep them upright and
  // readable instead of turning them into narrow vertical strips.
  if (annotation.type === 'text' || annotation.type === 'note') {
    const oldCenterX = x + w / 2;
    const oldCenterY = y + h / 2;
    const swapped = d === 90 || d === 270;
    const newPageW = swapped ? pageHeight : pageWidth;
    const newPageH = swapped ? pageWidth : pageHeight;
    let centerX;
    let centerY;
    if (d === 90) {
      centerX = pageHeight - oldCenterY;
      centerY = oldCenterX;
    } else if (d === 180) {
      centerX = pageWidth - oldCenterX;
      centerY = pageHeight - oldCenterY;
    } else {
      centerX = oldCenterY;
      centerY = pageWidth - oldCenterX;
    }
    const nextW = Math.min(w, Math.max(80, newPageW - 12));
    const nextH =
      annotation.type === 'text'
        ? estimateTextHeight(
            annotation.text || ' ',
            nextW,
            annotation.fontSize,
            annotation.bold,
            annotation.fontFamily,
          )
        : Math.min(h, Math.max(56, newPageH - 12));
    return {
      ...annotation,
      x: clamp(centerX - nextW / 2, 4, Math.max(4, newPageW - nextW - 4)),
      y: clamp(centerY - nextH / 2, 4, Math.max(4, newPageH - nextH - 4)),
      w: nextW,
      h: nextH,
    };
  }

  let next;
  if (d === 90) {
    next = { ...annotation, x: pageHeight - (y + h), y: x, w: h, h: w };
    if (annotation.type === 'draw') {
      next.points = annotation.points.map((p) => ({ x: 1 - p.y, y: p.x }));
    }
  } else if (d === 180) {
    next = { ...annotation, x: pageWidth - (x + w), y: pageHeight - (y + h), w, h };
    if (annotation.type === 'draw') {
      next.points = annotation.points.map((p) => ({ x: 1 - p.x, y: 1 - p.y }));
    }
  } else {
    next = { ...annotation, x: y, y: pageWidth - (x + w), w: h, h: w };
    if (annotation.type === 'draw') {
      next.points = annotation.points.map((p) => ({ x: p.y, y: 1 - p.x }));
    }
  }
  if (annotation.type === 'image') {
    next.rotation = (((annotation.rotation || 0) + d) % 360 + 360) % 360;
  }
  return next;
}

export function rotatePageData(page, annotations) {
  const { width, height } = getPageDisplaySize(page);
  const nextPage = { ...page, rotationDelta: (((page.rotationDelta || 0) + 90) % 360) };
  const nextAnnotations = (annotations || []).map((a) => rotateAnnotation(a, 90, width, height));
  return { page: nextPage, annotations: nextAnnotations };
}

export function annotationSummary(annotation) {
  switch (annotation.type) {
    case 'text':
      return annotation.text?.trim() || '空文本框';
    case 'textEdit':
      return annotation.text?.trim() || '已清除原文';
    case 'image':
      return annotation.name || '插入的图片';
    case 'note':
      return annotation.text?.trim() || '空白便签';
    case 'highlight':
      return '高亮标记';
    case 'shape':
      return annotation.shape === 'ellipse' ? '椭圆图形' : '矩形图形';
    case 'draw':
      return '自由手绘';
    default:
      return '';
  }
}

export function hexToRgb01(hex) {
  const value = String(hex || '#000000').replace('#', '');
  const full = value.length === 3 ? value.split('').map((c) => c + c).join('') : value.padEnd(6, '0');
  return {
    r: parseInt(full.slice(0, 2), 16) / 255,
    g: parseInt(full.slice(2, 4), 16) / 255,
    b: parseInt(full.slice(4, 6), 16) / 255,
  };
}

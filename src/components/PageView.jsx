import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { FilePlus2 } from 'lucide-react';
import {
  TEXT_LINE_HEIGHT,
  TEXT_PAD_X,
  TEXT_PAD_Y,
  REWRITE_PAD_X,
  REWRITE_PAD_Y,
  REWRITE_LINE_HEIGHT,
  clamp,
  createAnnotation,
  fontCss,
  getPageDisplaySize,
  getTotalRotation,
} from '../lib/annotations.js';
import { extractTextBlocks } from '../lib/pdfEngine.js';
import { listOriginalImages } from '../lib/mupdfEngine.js';
import { useI18n } from './I18nProvider.jsx';

function InlineTextEditor({ annotation, zoom, pageId, onTextChange, onFinishEditing }) {
  const ref = useRef(null);
  const { t } = useI18n();

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }, [annotation.text, annotation.w, annotation.fontSize, annotation.bold, annotation.fontFamily, zoom]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.focus({ preventScroll: true });
    const end = el.value.length;
    try {
      el.setSelectionRange(end, end);
    } catch {
      // no-op
    }
  }, []);

  return (
    <textarea
      ref={ref}
      className="text-editor"
      value={annotation.text}
      onChange={(event) =>
        onTextChange(pageId, annotation.id, event.target.value, {
          coalesceKey: `text:${annotation.id}`,
        })
      }
      onBlur={() => onFinishEditing(pageId, annotation.id)}
      onPointerDown={(event) => event.stopPropagation()}
      onDoubleClick={(event) => event.stopPropagation()}
      onKeyDown={(event) => {
        event.stopPropagation();
        if (
          event.key === 'Escape' ||
          (event.key === 'Enter' && (event.ctrlKey || event.metaKey))
        ) {
          event.preventDefault();
          event.currentTarget.blur();
        }
      }}
      style={{
        fontFamily: fontCss(annotation.fontFamily),
        fontSize: `${annotation.fontSize * zoom}px`,
        fontWeight: annotation.bold ? 700 : 400,
        lineHeight: TEXT_LINE_HEIGHT,
        color: annotation.color,
        padding: `${TEXT_PAD_Y * zoom}px ${TEXT_PAD_X * zoom}px`,
        textAlign: annotation.align,
      }}
      spellCheck={false}
      placeholder={t('输入文字…')}
      aria-label={t('在页面上编辑文本')}
    />
  );
}

function AnnotationVisual({ annotation, zoom, editing, pageId, onTextChange, onFinishEditing }) {
  const a = annotation;
  const { t } = useI18n();
  if (a.type === 'highlight') {
    return (
      <span
        className="highlight-fill"
        style={{ backgroundColor: a.color, opacity: a.opacity ?? 0.55 }}
      />
    );
  }

  if (a.type === 'text') {
    if (editing) {
      return (
        <InlineTextEditor
          annotation={a}
          zoom={zoom}
          pageId={pageId}
          onTextChange={onTextChange}
          onFinishEditing={onFinishEditing}
        />
      );
    }
    const empty = !a.text;
    return (
      <div
        className={`text-content ${empty ? 'is-placeholder' : ''}`}
        style={{
          fontFamily: fontCss(a.fontFamily),
          fontSize: `${a.fontSize * zoom}px`,
          fontWeight: a.bold ? 700 : 400,
          color: a.color,
          lineHeight: TEXT_LINE_HEIGHT,
          padding: `${TEXT_PAD_Y * zoom}px ${TEXT_PAD_X * zoom}px`,
          textAlign: a.align,
        }}
      >
        {empty ? t('输入文字…') : a.text}
      </div>
    );
  }

  if (a.type === 'textEdit') {
    return (
      <div className="text-edit-box" style={{ backgroundColor: a.background }}>
        <div
          className="text-edit-content"
          style={{
            fontFamily: fontCss(a.fontFamily),
            fontSize: `${a.fontSize * zoom}px`,
            fontWeight: a.bold ? 700 : 400,
            color: a.color,
            lineHeight: a.lineHeight || REWRITE_LINE_HEIGHT,
            padding: `${REWRITE_PAD_Y * zoom}px ${REWRITE_PAD_X * zoom}px`,
            textAlign: a.align,
          }}
        >
          {a.text}
        </div>
      </div>
    );
  }

  if (a.type === 'image') {
    const rotation = (((a.rotation || 0) % 360) + 360) % 360;
    const sideways = rotation === 90 || rotation === 270;
    return (
      <div className="image-content" style={{ opacity: a.opacity ?? 1 }}>
        <div
          className="image-rotator"
          style={{
            width: (sideways ? a.h : a.w) * zoom,
            height: (sideways ? a.w : a.h) * zoom,
            transform: `translate(-50%, -50%) rotate(${rotation}deg)`,
          }}
        >
          <img src={a.src} alt={a.name || t('插入的图片')} draggable={false} />
        </div>
      </div>
    );
  }

  if (a.type === 'shape') {
    const sw = a.strokeWidth;
    return (
      <svg
        className="shape-svg"
        viewBox={`0 0 ${a.w} ${a.h}`}
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        {a.shape === 'ellipse' ? (
          <ellipse
            cx={a.w / 2}
            cy={a.h / 2}
            rx={Math.max(0.1, a.w / 2 - sw / 2)}
            ry={Math.max(0.1, a.h / 2 - sw / 2)}
            fill={a.fill || 'none'}
            stroke={a.stroke}
            strokeWidth={sw}
            opacity={a.opacity ?? 1}
          />
        ) : (
          <rect
            x={sw / 2}
            y={sw / 2}
            width={Math.max(0.1, a.w - sw)}
            height={Math.max(0.1, a.h - sw)}
            fill={a.fill || 'none'}
            stroke={a.stroke}
            strokeWidth={sw}
            opacity={a.opacity ?? 1}
          />
        )}
      </svg>
    );
  }

  if (a.type === 'draw') {
    const points = (a.points || [])
      .map((point) => `${(point.x * a.w).toFixed(2)},${(point.y * a.h).toFixed(2)}`)
      .join(' ');
    return (
      <svg
        className="draw-svg"
        viewBox={`0 0 ${a.w} ${a.h}`}
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <polyline
          points={points}
          fill="none"
          stroke={a.color}
          strokeWidth={a.strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={a.opacity ?? 1}
        />
      </svg>
    );
  }

  if (a.type === 'note') {
    return (
      <div className="note-card" style={{ backgroundColor: a.color }}>
        <span className="note-strip" style={{ backgroundColor: a.accent, height: 4.5 * zoom }} />
        <span
          className="note-label"
          style={{
            color: a.accent,
            fontSize: 6.5 * zoom,
            top: 10 * zoom,
            left: 11 * zoom,
          }}
        >
          {t('批注')}
        </span>
        <div
          className="note-body"
          style={{
            fontSize: 10.5 * zoom,
            lineHeight: 1.55,
            top: 24.5 * zoom,
            left: 11 * zoom,
            right: 11 * zoom,
          }}
        >
          {a.text || t('写下你的想法…')}
        </div>
      </div>
    );
  }

  return null;
}

export default function PageView({
  pdfDoc,
  sourceBytes,
  page,
  pageNumber,
  zoom,
  annotations,
  active,
  selectedId,
  tool,
  editingId,
  onPageRef,
  onActivate,
  onSelectAnnotation,
  onClearSelection,
  onBeginChange,
  onAnnotationPatch,
  onCreateAnnotation,
  onTextChange,
  onFinishEditing,
  onEditingChange,
  onRequestRewrite,
  onRequestRemoveImage,
}) {
  const { t } = useI18n();
  const pageSize = getPageDisplaySize(page);
  const totalRotation = getTotalRotation(page);
  const trueEditPage = !page.isBlank && page.baseRotation === 0 && totalRotation === 0;
  const shellRef = useRef(null);
  const layerRef = useRef(null);
  const canvasRef = useRef(null);
  const [near, setNear] = useState(false);
  const [fresh, setFresh] = useState(false);
  const hasRenderedRef = useRef(false);
  const renderQueueRef = useRef(Promise.resolve());
  const renderTaskRef = useRef(null);
  const [draft, setDraft] = useState(null);
  const draftRef = useRef(null);
  const [textBlocks, setTextBlocks] = useState([]);
  const [originalImages, setOriginalImages] = useState(null);
  const [imageScanState, setImageScanState] = useState('idle');

  // Lazily render pages that are near the viewport.
  useEffect(() => {
    const node = shellRef.current;
    if (!node || page.isBlank) return undefined;
    if (typeof IntersectionObserver === 'undefined') {
      setNear(true);
      return undefined;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setNear(true);
          observer.disconnect();
        }
      },
      { rootMargin: '900px 0px' },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [page.id, page.isBlank]);

  // Render the PDF page onto its canvas. Renders are queued so a canvas never
  // has two pdf.js render tasks at once while zooming quickly.
  useEffect(() => {
    if (!near || !pdfDoc || page.isBlank) return undefined;
    let cancelled = false;
    setFresh(false);
    renderQueueRef.current = renderQueueRef.current
      .catch(() => {})
      .then(async () => {
        if (cancelled) return;
        try {
          const pdfPage = await pdfDoc.getPage(page.sourceIndex + 1);
          if (cancelled) return;
          const canvas = canvasRef.current;
          if (!canvas) return;
          const dpr = Math.min(window.devicePixelRatio || 1, 2);
          const dims = getPageDisplaySize(page);
          const desiredScale = zoom * dpr;
          const clampedScale = Math.min(
            desiredScale,
            4096 / Math.max(dims.width, dims.height),
          );
          const viewport = pdfPage.getViewport({
            scale: clampedScale,
            rotation: totalRotation,
          });
          canvas.width = Math.max(1, Math.round(viewport.width));
          canvas.height = Math.max(1, Math.round(viewport.height));
          const ctx = canvas.getContext('2d', { alpha: false });
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          const task = pdfPage.render({
            canvasContext: ctx,
            viewport,
            background: '#ffffff',
          });
          renderTaskRef.current = task;
          await task.promise;
          if (!cancelled) {
            hasRenderedRef.current = true;
            setFresh(true);
          }
        } catch (err) {
          if (err?.name !== 'RenderingCancelledException' && !cancelled) {
            console.warn('页面渲染失败：', err);
          }
        }
      });
    return () => {
      cancelled = true;
      try {
        renderTaskRef.current?.cancel();
      } catch {
        // no-op
      }
    };
  }, [near, pdfDoc, page.id, page.sourceIndex, page.rotationDelta, page.baseRotation, zoom, totalRotation, page]);

  // The "改写原文" tool works on pages that are displayed upright. Extract
  // accessible visual lines only when that tool is active and the page is
  // near the viewport, so ordinary PDF reading pays no extraction cost.
  useEffect(() => {
    if (page.isBlank || totalRotation !== 0 || page.baseRotation !== 0) {
      setTextBlocks([]);
      return undefined;
    }
    if (tool !== 'rewrite' || !near || !pdfDoc) return undefined;
    let cancelled = false;
    (async () => {
      try {
        const blocks = await extractTextBlocks(pdfDoc, page);
        if (!cancelled) setTextBlocks(blocks);
      } catch (error) {
        if (!cancelled) {
          console.warn('提取原文文字失败：', error);
          setTextBlocks([]);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [tool, near, pdfDoc, page, page.id, page.sourceIndex, page.rotationDelta, page.baseRotation, page.isBlank, totalRotation]);

  // Scan the real embedded images only while the "删除原图" tool is active.
  // The source bytes change after a true redaction, so the list is refreshed
  // from the latest PDF revision and deleted images disappear automatically.
  useEffect(() => {
    if (tool !== 'removeImage' || !near || !trueEditPage || !sourceBytes || page.sourceIndex == null) {
      setOriginalImages(null);
      setImageScanState('idle');
      return undefined;
    }
    let cancelled = false;
    setImageScanState('loading');
    (async () => {
      try {
        const result = await listOriginalImages(sourceBytes, page.sourceIndex);
        if (cancelled) return;
        setOriginalImages(result);
        setImageScanState('ready');
      } catch (error) {
        if (cancelled) return;
        console.warn('扫描 PDF 原图失败：', error);
        setOriginalImages(null);
        setImageScanState('error');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [tool, near, trueEditPage, sourceBytes, page.sourceIndex]);

  // Register the page DOM node for scroll navigation.
  useEffect(() => {
    const node = shellRef.current;
    onPageRef(page.id, node);
    return () => onPageRef(page.id, null);
  }, [page.id, onPageRef]);

  const pointFromEvent = (event) => {
    const layer = layerRef.current;
    if (!layer) return { x: 0, y: 0 };
    const rect = layer.getBoundingClientRect();
    return {
      x: clamp((event.clientX - rect.left) / zoom, 0, pageSize.width),
      y: clamp((event.clientY - rect.top) / zoom, 0, pageSize.height),
    };
  };

  const handleLayerPointerDown = (event) => {
    if (event.button !== undefined && event.button !== 0) return;
    if (tool === 'hand') return; // let the scroll container pan
    event.preventDefault();
    onActivate(page.id);
    const p = pointFromEvent(event);

    if (tool === 'rewrite' || tool === 'image' || tool === 'removeImage') return;

    if (tool === 'select') {
      onClearSelection();
      return;
    }

    if (tool === 'text') {
      const width = Math.min(230, pageSize.width - 16);
      const x = clamp(p.x, 8, Math.max(8, pageSize.width - width - 6));
      const y = clamp(p.y, 6, Math.max(6, pageSize.height - 40));
      const annotation = createAnnotation('text', x, y, { w: width });
      onCreateAnnotation(page.id, annotation);
      return;
    }

    if (tool === 'note') {
      const width = Math.min(190, pageSize.width - 20);
      const x = clamp(p.x - width / 2, 8, Math.max(8, pageSize.width - width - 8));
      const y = clamp(p.y - 44, 8, Math.max(8, pageSize.height - 100));
      const annotation = createAnnotation('note', x, y, { text: t('在这里写下你的想法…') });
      onCreateAnnotation(page.id, annotation);
      return;
    }

    if (tool === 'highlight' || tool === 'shape') {
      const nextDraft = { tool, start: p, current: p };
      draftRef.current = nextDraft;
      setDraft(nextDraft);
      try {
        event.currentTarget.setPointerCapture(event.pointerId);
      } catch {
        // no-op
      }
      return;
    }

    if (tool === 'pen') {
      const nextDraft = { tool: 'pen', points: [p] };
      draftRef.current = nextDraft;
      setDraft(nextDraft);
      try {
        event.currentTarget.setPointerCapture(event.pointerId);
      } catch {
        // no-op
      }
    }
  };

  const handleLayerPointerMove = (event) => {
    const current = draftRef.current;
    if (!current) return;
    const p = pointFromEvent(event);
    if (current.tool === 'highlight' || current.tool === 'shape') {
      const next = { ...current, current: p };
      draftRef.current = next;
      setDraft(next);
    } else if (current.tool === 'pen') {
      const last = current.points[current.points.length - 1];
      const distance = Math.hypot(p.x - last.x, p.y - last.y);
      if (distance * zoom < 1.4) return;
      const next = { ...current, points: [...current.points, p] };
      draftRef.current = next;
      setDraft(next);
    }
  };

  const clearDraft = (event) => {
    if (!event) {
      draftRef.current = null;
      setDraft(null);
      return;
    }
    try {
      event.currentTarget.releasePointerCapture?.(event.pointerId);
    } catch {
      // no-op
    }
  };

  const handleLayerPointerUp = (event) => {
    const current = draftRef.current;
    if (!current) return;
    draftRef.current = null;
    setDraft(null);
    clearDraft(event);
    const p = pointFromEvent(event);

    if (current.tool === 'highlight' || current.tool === 'shape') {
      const x = Math.min(current.start.x, p.x);
      const y = Math.min(current.start.y, p.y);
      const w = Math.abs(p.x - current.start.x);
      const h = Math.abs(p.y - current.start.y);
      if (current.tool === 'highlight') {
        if (w < 6 || h < 5) return;
        onCreateAnnotation(
          page.id,
          createAnnotation('highlight', x, y, { w, h }),
        );
      } else {
        if (w < 8 || h < 8) return;
        onCreateAnnotation(page.id, createAnnotation('shape', x, y, { w, h }));
      }
      return;
    }

    if (current.tool === 'pen') {
      const points = [...current.points, p];
      if (points.length < 2) return;
      let minX = Infinity;
      let minY = Infinity;
      let maxX = -Infinity;
      let maxY = -Infinity;
      for (const point of points) {
        minX = Math.min(minX, point.x);
        minY = Math.min(minY, point.y);
        maxX = Math.max(maxX, point.x);
        maxY = Math.max(maxY, point.y);
      }
      if (maxX - minX < 2 && maxY - minY < 2) return;
      const w = Math.max(2, maxX - minX);
      const h = Math.max(2, maxY - minY);
      const normalized = points.map((point) => ({
        x: clamp((point.x - minX) / w, 0, 1),
        y: clamp((point.y - minY) / h, 0, 1),
      }));
      onCreateAnnotation(
        page.id,
        createAnnotation('draw', minX, minY, {
          w,
          h,
          points: normalized,
          color: '#E85736',
          strokeWidth: 3,
        }),
      );
    }
  };

  const handleLayerPointerCancel = (event) => {
    draftRef.current = null;
    setDraft(null);
    clearDraft(event);
  };

  const beginDrag = (event, annotation) => {
    if (tool !== 'select' || event.button !== 0) return;
    if (editingId === annotation.id) return;
    event.stopPropagation();
    event.preventDefault();
    onActivate(page.id);
    onSelectAnnotation(annotation.id);
    const startClient = { x: event.clientX, y: event.clientY };
    const origin = {
      x: annotation.x,
      y: annotation.y,
      w: annotation.w,
      h: annotation.h,
    };
    let moved = false;
    const onMove = (moveEvent) => {
      const dx = (moveEvent.clientX - startClient.x) / zoom;
      const dy = (moveEvent.clientY - startClient.y) / zoom;
      if (!moved) {
        if (Math.hypot(moveEvent.clientX - startClient.x, moveEvent.clientY - startClient.y) < 3) {
          return;
        }
        moved = true;
        onBeginChange();
      }
      const nx = clamp(origin.x + dx, 0, Math.max(0, pageSize.width - origin.w));
      const ny = clamp(origin.y + dy, 0, Math.max(0, pageSize.height - origin.h));
      onAnnotationPatch(page.id, annotation.id, { x: nx, y: ny }, { silent: true });
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  const beginResize = (event, annotation, handle) => {
    if (tool !== 'select' || event.button !== 0) return;
    event.stopPropagation();
    event.preventDefault();
    onActivate(page.id);
    onSelectAnnotation(annotation.id);
    const startClient = { x: event.clientX, y: event.clientY };
    const origin = {
      x: annotation.x,
      y: annotation.y,
      w: annotation.w,
      h: annotation.h,
    };
    const isText = annotation.type === 'text' || annotation.type === 'textEdit';
    const isImage = annotation.type === 'image';
    const minW = isText ? 90 : annotation.type === 'note' ? 120 : isImage ? 28 : 12;
    const minH = annotation.type === 'highlight' ? 6 : annotation.type === 'note' ? 56 : 12;
    let moved = false;
    const onMove = (moveEvent) => {
      const dx = (moveEvent.clientX - startClient.x) / zoom;
      const dy = (moveEvent.clientY - startClient.y) / zoom;
      if (!moved) {
        if (Math.hypot(moveEvent.clientX - startClient.x, moveEvent.clientY - startClient.y) < 2) {
          return;
        }
        moved = true;
        onBeginChange();
      }
      if (isImage) {
        const ratio = origin.w / origin.h;
        const proposedW = origin.w + (handle.includes('e') ? dx : -dx);
        const proposedH = origin.h + (handle.includes('s') ? dy : -dy);
        const rw = proposedW / origin.w;
        const rh = proposedH / origin.h;
        let scale = Math.abs(rw - 1) >= Math.abs(rh - 1) ? rw : rh;
        const anchorX = handle.includes('w') ? origin.x + origin.w : origin.x;
        const anchorY = handle.includes('n') ? origin.y + origin.h : origin.y;
        const maxW = handle.includes('w') ? anchorX : pageSize.width - anchorX;
        const maxH = handle.includes('n') ? anchorY : pageSize.height - anchorY;
        scale = clamp(
          scale,
          Math.max(minW / origin.w, 1 / ratio / origin.h),
          Math.min(maxW / origin.w, maxH / origin.h),
        );
        const w = origin.w * scale;
        const h = origin.h * scale;
        onAnnotationPatch(
          page.id,
          annotation.id,
          {
            x: handle.includes('w') ? anchorX - w : anchorX,
            y: handle.includes('n') ? anchorY - h : anchorY,
            w,
            h,
          },
          { silent: true },
        );
        return;
      }
      let { x, y, w, h } = origin;
      if (isText) {
        if (handle === 'e') {
          w = clamp(origin.w + dx, minW, pageSize.width - origin.x);
        } else {
          const nextX = clamp(origin.x + dx, 0, origin.x + origin.w - minW);
          w = origin.w + (origin.x - nextX);
          x = nextX;
        }
      } else {
        if (handle.includes('e')) {
          w = clamp(origin.w + dx, minW, pageSize.width - origin.x);
        }
        if (handle.includes('s')) {
          h = clamp(origin.h + dy, minH, pageSize.height - origin.y);
        }
        if (handle.includes('w')) {
          const nextX = clamp(origin.x + dx, 0, origin.x + origin.w - minW);
          w = origin.w + (origin.x - nextX);
          x = nextX;
        }
        if (handle.includes('n')) {
          const nextY = clamp(origin.y + dy, 0, origin.y + origin.h - minH);
          h = origin.h + (origin.y - nextY);
          y = nextY;
        }
      }
      onAnnotationPatch(page.id, annotation.id, { x, y, w, h }, { silent: true });
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  const sampleBlockColors = (block) => {
    const fallback = { background: '#FFFFFF', textColor: '#1D1E1C' };
    const canvas = canvasRef.current;
    if (!canvas || !canvas.width || !canvas.height) return fallback;
    try {
      const ctx = canvas.getContext('2d');
      const sx = canvas.width / pageSize.width;
      const sy = canvas.height / pageSize.height;
      const px = Math.max(0, Math.floor(block.x * sx));
      const py = Math.max(0, Math.floor(block.y * sy));
      const pw = Math.max(1, Math.min(canvas.width - px, Math.ceil(block.w * sx)));
      const ph = Math.max(1, Math.min(canvas.height - py, Math.ceil(block.h * sy)));
      if (pw < 2 || ph < 2) return fallback;
      const data = ctx.getImageData(px, py, pw, ph).data;
      const step = Math.max(1, Math.floor(Math.sqrt((pw * ph) / 5000)));
      const colors = [];
      const buckets = new Map();
      for (let y = 0; y < ph; y += step) {
        for (let x = 0; x < pw; x += step) {
          const index = (y * pw + x) * 4;
          if (data[index + 3] < 200) continue;
          const r = data[index];
          const g = data[index + 1];
          const b = data[index + 2];
          colors.push([r, g, b]);
          const key = `${r >> 3},${g >> 3},${b >> 3}`;
          buckets.set(key, (buckets.get(key) || 0) + 1);
        }
      }
      if (!colors.length) return fallback;
      let modeKey = '';
      let modeCount = -1;
      for (const [key, count] of buckets.entries()) {
        if (count > modeCount) {
          modeCount = count;
          modeKey = key;
        }
      }
      let bg = [255, 255, 255];
      let bgCount = 0;
      for (const [r, g, b] of colors) {
        if (`${r >> 3},${g >> 3},${b >> 3}` === modeKey) {
          bg = [bg[0] + r, bg[1] + g, bg[2] + b];
          bgCount += 1;
        }
      }
      bg = bg.map((value) => Math.round(value / bgCount));
      // Judge ink by luminance, not RGB distance: Chromium's canvas text
      // antialiasing adds cyan/orange sub-pixel fringes that are far from the
      // paper colour in RGB space but are not the actual ink. Find the
      // highest-contrast 3% by luminance, then take each channel's median —
      // an average would still be pulled toward a colour-fringed hue.
      const bgLuminance = 0.2126 * bg[0] + 0.7152 * bg[1] + 0.0722 * bg[2];
      const direction = bgLuminance > 128 ? -1 : 1;
      const ranked = colors
        .map((rgb) => {
          const luminance = 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
          return { rgb, score: direction * (luminance - bgLuminance) };
        })
        .sort((a, b) => b.score - a.score);
      const take = Math.max(1, Math.floor(ranked.length * 0.03));
      const ink = [0, 1, 2].map((channel) => {
        const values = ranked
          .slice(0, take)
          .map((item) => item.rgb[channel])
          .sort((a, b) => a - b);
        return values[Math.floor(values.length / 2)];
      });
      const farthest = ink;
      const toHex = (rgb) =>
        `#${rgb.map((value) => Math.round(value).toString(16).padStart(2, '0')).join('').toUpperCase()}`;
      return { background: toHex(bg), textColor: toHex(farthest) };
    } catch (error) {
      console.warn('读取原文字颜色失败：', error);
      return fallback;
    }
  };

  const handleTextBlockClick = (event, block) => {
    event.stopPropagation();
    event.preventDefault();
    onActivate(page.id);
    onRequestRewrite(page.id, block, sampleBlockColors(block));
  };

  const handleOriginalImageClick = (event, image) => {
    event.stopPropagation();
    event.preventDefault();
    onActivate(page.id);
    onRequestRemoveImage(page.id, image);
  };

  const layerWidth = pageSize.width * zoom;
  const layerHeight = pageSize.height * zoom;
  const renderState = page.isBlank || fresh ? 'ready' : 'loading';
  const pageLabel = String(pageNumber).padStart(2, '0');
  const coveredBlockIds = new Set(
    annotations
      .filter((annotation) => annotation.type === 'textEdit' && annotation.blockId)
      .map((annotation) => annotation.blockId),
  );

  const previewRect = (() => {
    if (!draft || (draft.tool !== 'highlight' && draft.tool !== 'shape')) return null;
    const s = draft.start;
    const c = draft.current;
    return {
      x: Math.min(s.x, c.x) * zoom,
      y: Math.min(s.y, c.y) * zoom,
      width: Math.abs(c.x - s.x) * zoom,
      height: Math.abs(c.y - s.y) * zoom,
    };
  })();

  return (
    <section
      ref={shellRef}
      className={`page-shell ${active ? 'is-active' : ''}`}
      style={{ width: layerWidth, height: layerHeight }}
      data-page-id={page.id}
      data-page-index={pageNumber - 1}
      data-render-state={renderState}
      aria-label={t('第 {{page}} 页', { page: pageNumber })}
    >
      <div className="page-label" aria-hidden="true">
        <span>PAGE</span> {pageLabel}
      </div>
      <div className="page-paper">
        <div className="page-canvas">
          {page.isBlank ? (
            annotations.length === 0 && (
              <div className="blank-page-hint">
                <span className="blank-icon">
                  <FilePlus2 size={22} strokeWidth={1.6} />
                </span>
                <strong>{t('一张空白页')}</strong>
                <span>{t('从上方选择文字、图形或便签，开始创作')}</span>
              </div>
            )
          ) : (
            <>
              {!fresh && !hasRenderedRef.current && (
                <div className="page-loading">
                  <span className="mini-spinner" />
                  {t('正在展开页面…')}
                </div>
              )}
              <canvas ref={canvasRef} style={{ opacity: fresh ? 1 : 0.2 }} />
            </>
          )}
        </div>

        <div
          ref={layerRef}
          className="annotation-layer"
          data-tool={tool}
          onPointerDown={handleLayerPointerDown}
          onPointerMove={handleLayerPointerMove}
          onPointerUp={handleLayerPointerUp}
          onPointerCancel={handleLayerPointerCancel}
        >
          {tool === 'rewrite' &&
            textBlocks
              .filter((block) => !coveredBlockIds.has(block.id))
              .map((block) => (
                <button
                  type="button"
                  key={block.id}
                  className="text-block-target"
                  style={{
                    left: block.x * zoom,
                    top: block.y * zoom,
                    width: block.w * zoom,
                    height: block.h * zoom,
                  }}
                  data-text-block={block.id}
                  title={t('点击改写这行原文')}
                  aria-label={t('改写原文：{{text}}', { text: block.text })}
                  onPointerDown={(event) => handleTextBlockClick(event, block)}
                />
              ))}

          {tool === 'removeImage' &&
            trueEditPage &&
            originalImages?.images.map((image) => {
              const sx = pageSize.width / Math.max(1, originalImages.width);
              const sy = pageSize.height / Math.max(1, originalImages.height);
              return (
                <button
                  type="button"
                  key={image.id}
                  className="original-image-target"
                  style={{
                    left: (image.x - originalImages.x0) * sx * zoom,
                    top: (image.y - originalImages.y0) * sy * zoom,
                    width: image.w * sx * zoom,
                    height: image.h * sy * zoom,
                  }}
                  title={t('点击从 PDF 中真正删除这张图片')}
                  aria-label={t('删除 PDF 原图（{{width}} × {{height}} pt）', { width: Math.round(image.w * sx), height: Math.round(image.h * sy) })}
                  onPointerDown={(event) => handleOriginalImageClick(event, image)}
                >
                  <span>{t('删除原图')}</span>
                </button>
              );
            })}

          {tool === 'rewrite' && active && !trueEditPage && (
            <div className="true-edit-hint" role="status">
              {t('改写原文仅支持未旋转的正向页面')}
            </div>
          )}
          {tool === 'removeImage' && active && (
            <>
              {!trueEditPage && !page.isBlank && (
                <div className="true-edit-hint" role="status">
                  {t('删除原图仅支持未旋转的正向页面')}
                </div>
              )}
              {page.isBlank && (
                <div className="true-edit-hint" role="status">
                  {t('空白页没有可删除的原图')}
                </div>
              )}
              {trueEditPage && imageScanState === 'loading' && (
                <div className="true-edit-hint" role="status">
                  {t('正在扫描 PDF 中的原始图片…')}
                </div>
              )}
              {trueEditPage && imageScanState === 'error' && (
                <div className="true-edit-hint" role="status">
                  {t('这一页的图片未能扫描，请稍后重试')}
                </div>
              )}
              {trueEditPage && imageScanState === 'ready' && originalImages?.images.length === 0 && (
                <div className="true-edit-hint" role="status">
                  {t('这一页没有可单独删除的位图（矢量图形、整页扫描无法拆分）')}
                </div>
              )}
            </>
          )}

          {annotations.map((annotation) => {
            const selected = annotation.id === selectedId && tool === 'select';
            const editing = annotation.id === editingId;
            const style = {
              left: annotation.x * zoom,
              top: annotation.y * zoom,
              width: annotation.w * zoom,
              ...(annotation.type === 'text'
                ? { minHeight: Math.max(22, annotation.h * zoom) }
                : { height: annotation.h * zoom }),
              pointerEvents: tool === 'select' ? 'auto' : 'none',
            };
            return (
              <div
                key={annotation.id}
                className={[
                  'annotation',
                  `annotation-${annotation.type}`,
                  selected ? 'is-selected' : '',
                  editing ? 'is-editing' : '',
                ].join(' ')}
                style={style}
                data-annotation-id={annotation.id}
                data-annotation-type={annotation.type}
                onPointerDown={(event) => beginDrag(event, annotation)}
                onDoubleClick={(event) => {
                  if (tool === 'select' && annotation.type === 'text') {
                    event.stopPropagation();
                    onSelectAnnotation(annotation.id);
                    onEditingChange(annotation.id);
                  }
                }}
              >
                <AnnotationVisual
                  annotation={annotation}
                  zoom={zoom}
                  editing={editing}
                  pageId={page.id}
                  onTextChange={onTextChange}
                  onFinishEditing={onFinishEditing}
                />
                {selected && !editing && (annotation.type === 'text' || annotation.type === 'textEdit') && (
                  <>
                    <span
                      className="resize-handle handle-w"
                      onPointerDown={(event) => beginResize(event, annotation, 'w')}
                      aria-hidden="true"
                    />
                    <span
                      className="resize-handle handle-e"
                      onPointerDown={(event) => beginResize(event, annotation, 'e')}
                      aria-hidden="true"
                    />
                  </>
                )}
                {selected && !editing && annotation.type !== 'text' && annotation.type !== 'textEdit' &&
                  ['nw', 'ne', 'se', 'sw'].map((handle) => (
                    <span
                      key={handle}
                      className={`resize-handle handle-${handle}`}
                      onPointerDown={(event) => beginResize(event, annotation, handle)}
                      aria-hidden="true"
                    />
                  ))}
              </div>
            );
          })}

          {previewRect && (
            <div
              className={`draft-rect draft-${draft.tool}`}
              style={previewRect}
              aria-hidden="true"
            />
          )}
          {draft?.tool === 'pen' && (
            <svg
              className="draft-pen"
              viewBox={`0 0 ${pageSize.width} ${pageSize.height}`}
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <polyline
                points={draft.points.map((p) => `${p.x},${p.y}`).join(' ')}
                fill="none"
                stroke="#E85736"
                strokeWidth={3}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          )}
        </div>
      </div>
    </section>
  );
}

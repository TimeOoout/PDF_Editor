import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Maximize2,
  Minus,
  Plus,
} from 'lucide-react';
import PageView from './PageView.jsx';
import Toolbar from './Toolbar.jsx';
import { useI18n } from './I18nProvider.jsx';

export default function DocumentView({
  pdfDoc,
  sourceBytes,
  pages,
  annotations,
  zoom,
  zoomMode,
  activePageId,
  currentIndex,
  selected,
  tool,
  editingId,
  scrollRequest,
  onViewportResize,
  onVisiblePage,
  onToolChange,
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
  onNavigatePage,
  onZoomIn,
  onZoomOut,
  onFitPage,
  onActualSize,
}) {
  const { t } = useI18n();
  const scrollRef = useRef(null);
  const pageNodes = useRef(new Map());
  const suppressRef = useRef(null);
  const lastReportedRef = useRef(null);
  const pendingScrollRef = useRef(null);
  const scrollClearTimerRef = useRef(null);
  const prevZoomRef = useRef(zoom);
  const panRef = useRef(null);
  const [panning, setPanning] = useState(false);
  const [scrollNode, setScrollNode] = useState(null);

  const setScrollRef = useCallback((node) => {
    scrollRef.current = node;
    setScrollNode(node);
  }, []);

  const registerPage = useCallback((id, node) => {
    if (node) pageNodes.current.set(id, node);
    else pageNodes.current.delete(id);
  }, []);

  // Report the available viewport size so the app can compute a comfortable
  // "fit page" zoom, and keep the active page pinned while resizing.
  useEffect(() => {
    const node = scrollRef.current;
    if (!node) return undefined;
    const report = () => {
      onViewportResize({
        width: Math.round(node.clientWidth),
        height: Math.round(node.clientHeight),
      });
    };
    report();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', report);
      return () => window.removeEventListener('resize', report);
    }
    const observer = new ResizeObserver(report);
    observer.observe(node);
    return () => observer.disconnect();
  }, [onViewportResize, scrollNode]);

  const scrollToPage = useCallback((pageId, smooth = true, topOffset = 0) => {
    const container = scrollRef.current;
    const el = pageNodes.current.get(pageId);
    if (!container || !el) return;
    const containerRect = container.getBoundingClientRect();
    const pageRect = el.getBoundingClientRect();
    const top =
      container.scrollTop + (pageRect.top - containerRect.top) - 88 + topOffset;
    const left =
      container.scrollLeft +
      (pageRect.left + pageRect.width / 2) -
      (containerRect.left + containerRect.width / 2);
    suppressRef.current = {
      id: pageId,
      until: Date.now() + (smooth ? 1200 : 250),
    };
    lastReportedRef.current = pageId;
    container.scrollTo({
      top: Math.max(0, top),
      left: Math.max(0, left),
      behavior: smooth ? 'smooth' : 'auto',
    });
  }, []);

  // A navigation request may also trigger a "fit page" zoom change when the
  // destination has a different orientation. Wait two frames for that layout
  // to settle, and re-align if zoom changes in the meantime.
  useEffect(() => {
    if (scrollRequest?.pageId) pendingScrollRef.current = scrollRequest;
  }, [scrollRequest]);

  useEffect(() => {
    const pending = pendingScrollRef.current;
    if (!pending?.pageId) return undefined;
    let cancelled = false;
    let frame = 0;
    frame = requestAnimationFrame(() => {
      if (cancelled) return;
      frame = requestAnimationFrame(() => {
        if (cancelled || pendingScrollRef.current !== pending) return;
        scrollToPage(
          pending.pageId,
          pending.smooth !== false,
          pending.topOffset || 0,
        );
        window.clearTimeout(scrollClearTimerRef.current);
        scrollClearTimerRef.current = window.setTimeout(() => {
          if (pendingScrollRef.current === pending) pendingScrollRef.current = null;
        }, 650);
      });
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
    };
  }, [scrollRequest, zoom, scrollToPage]);

  useEffect(
    () => () => {
      window.clearTimeout(scrollClearTimerRef.current);
    },
    [],
  );

  // Keep the reading position when the document zoom changes.
  useLayoutEffect(() => {
    const container = scrollRef.current;
    const previous = prevZoomRef.current;
    if (container && previous && Math.abs(previous - zoom) > 0.0005) {
      const ratio = zoom / previous;
      container.scrollTop *= ratio;
      container.scrollLeft *= ratio;
    }
    prevZoomRef.current = zoom;
  }, [zoom]);

  const handleScroll = useCallback(() => {
    const container = scrollRef.current;
    if (!container) return;
    const containerRect = container.getBoundingClientRect();
    const centerY = containerRect.top + containerRect.height * 0.44;
    let bestId = null;
    let bestDistance = Infinity;
    for (const [id, node] of pageNodes.current.entries()) {
      const rect = node.getBoundingClientRect();
      const pageCenter = rect.top + rect.height * 0.44;
      const distance = Math.abs(pageCenter - centerY);
      if (distance < bestDistance) {
        bestDistance = distance;
        bestId = id;
      }
    }
    if (!bestId) return;
    const suppress = suppressRef.current;
    if (suppress) {
      if (bestId === suppress.id || Date.now() > suppress.until) {
        suppressRef.current = null;
      } else {
        return;
      }
    }
    if (lastReportedRef.current !== bestId) {
      lastReportedRef.current = bestId;
      onVisiblePage(bestId);
    }
  }, [onVisiblePage]);

  const handlePanDown = (event) => {
    if (tool !== 'hand' || event.button !== 0) return;
    const container = scrollRef.current;
    if (!container) return;
    event.preventDefault();
    try {
      container.setPointerCapture(event.pointerId);
    } catch {
      // no-op
    }
    panRef.current = {
      x: event.clientX,
      y: event.clientY,
      scrollLeft: container.scrollLeft,
      scrollTop: container.scrollTop,
      pointerId: event.pointerId,
    };
    setPanning(true);
  };

  const handlePanMove = (event) => {
    const pan = panRef.current;
    const container = scrollRef.current;
    if (!pan || !container) return;
    container.scrollLeft = pan.scrollLeft - (event.clientX - pan.x);
    container.scrollTop = pan.scrollTop - (event.clientY - pan.y);
  };

  const handlePanUp = (event) => {
    if (!panRef.current) return;
    const container = scrollRef.current;
    try {
      container?.releasePointerCapture(event.pointerId);
    } catch {
      // no-op
    }
    panRef.current = null;
    setPanning(false);
  };

  return (
    <main className="workspace" aria-label={t('PDF 编辑区')}>
      <Toolbar activeTool={tool} onToolChange={onToolChange} />

      <div
        ref={setScrollRef}
        className={`document-scroll ${panning ? 'is-panning' : ''}`}
        data-tool={tool}
        onScroll={handleScroll}
        onPointerDown={handlePanDown}
        onPointerMove={handlePanMove}
        onPointerUp={handlePanUp}
        onPointerCancel={handlePanUp}
      >
        <div className="pages-stack">
          {pages.map((page, index) => (
            <PageView
              key={page.id}
              pdfDoc={pdfDoc}
              sourceBytes={sourceBytes}
              page={page}
              pageNumber={index + 1}
              zoom={zoom}
              annotations={annotations[page.id] || []}
              active={page.id === activePageId}
              selectedId={selected?.pageId === page.id ? selected.id : null}
              tool={tool}
              editingId={editingId}
              onPageRef={registerPage}
              onActivate={(pageId) => {
                if (pageId !== activePageId) {
                  lastReportedRef.current = pageId;
                  suppressRef.current = null;
                  onVisiblePage(pageId);
                }
              }}
              onSelectAnnotation={(id) => onSelectAnnotation(page.id, id)}
              onClearSelection={onClearSelection}
              onBeginChange={onBeginChange}
              onAnnotationPatch={onAnnotationPatch}
              onCreateAnnotation={onCreateAnnotation}
              onTextChange={onTextChange}
              onFinishEditing={onFinishEditing}
              onEditingChange={onEditingChange}
              onRequestRewrite={onRequestRewrite}
              onRequestRemoveImage={onRequestRemoveImage}
            />
          ))}
        </div>
      </div>

      <div className="zoom-dock" role="group" aria-label={t('页面翻页与缩放')}>
        <button
          type="button"
          className="dock-btn"
          onClick={() => onNavigatePage(currentIndex - 1)}
          disabled={currentIndex <= 0}
          title={t('上一页')}
          aria-label={t('上一页')}
        >
          <ChevronUp size={17} strokeWidth={2} />
        </button>
        <span className="dock-page" aria-live="polite">
          <strong>{currentIndex + 1}</strong>
          <span className="dock-slash">/</span>
          {pages.length}
        </span>
        <button
          type="button"
          className="dock-btn"
          onClick={() => onNavigatePage(currentIndex + 1)}
          disabled={currentIndex >= pages.length - 1}
          title={t('下一页')}
          aria-label={t('下一页')}
        >
          <ChevronDown size={17} strokeWidth={2} />
        </button>
        <span className="dock-sep" aria-hidden="true" />
        <button
          type="button"
          className="dock-btn"
          onClick={onZoomOut}
          title={t('缩小（-）')}
          aria-label={t('缩小')}
        >
          <Minus size={16} strokeWidth={2} />
        </button>
        <button
          type="button"
          className="dock-zoom"
          onClick={onFitPage}
          title={t('适合页面（0）')}
          aria-label={t('当前缩放 {{percent}}%，点击适合页面', { percent: Math.round(zoom * 100) })}
        >
          {Math.round(zoom * 100)}%
        </button>
        <button
          type="button"
          className="dock-btn"
          onClick={onZoomIn}
          title={t('放大（+）')}
          aria-label={t('放大')}
        >
          <Plus size={16} strokeWidth={2} />
        </button>
        <span className="dock-sep" aria-hidden="true" />
        <button
          type="button"
          className={`dock-fit ${zoomMode === 'fit' ? 'is-active' : ''}`}
          onClick={onFitPage}
          title={t('适合页面（0）')}
        >
          <Maximize2 size={14} strokeWidth={1.9} />
          {t('适合页面')}
        </button>
        <button
          type="button"
          className={`dock-actual ${zoomMode === 'custom' && Math.abs(zoom - 1) < 0.005 ? 'is-active' : ''}`}
          onClick={onActualSize}
          title={t('实际大小（1）')}
        >
          1:1
        </button>
      </div>
    </main>
  );
}

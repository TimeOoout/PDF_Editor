import { useEffect, useRef, useState } from 'react';
import { Plus, ShieldCheck } from 'lucide-react';
import { getPageDisplaySize, getTotalRotation } from '../lib/annotations.js';
import { useI18n } from './I18nProvider.jsx';

function ThumbCanvas({ pdfDoc, page, width = 144 }) {
  const { t } = useI18n();
  const holderRef = useRef(null);
  const canvasRef = useRef(null);
  const [near, setNear] = useState(false);
  const [ready, setReady] = useState(false);
  const display = getPageDisplaySize(page);

  useEffect(() => {
    setReady(false);
    const node = holderRef.current;
    if (!node || !pdfDoc || page.isBlank) return undefined;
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
      { rootMargin: '500px 0px' },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [pdfDoc, page.id, page.isBlank]);

  useEffect(() => {
    if (!near || !pdfDoc || page.isBlank) return undefined;
    let cancelled = false;
    let renderTask = null;
    (async () => {
      try {
        const pdfPage = await pdfDoc.getPage(page.sourceIndex + 1);
        if (cancelled) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const dims = getPageDisplaySize(page);
        const viewport = pdfPage.getViewport({
          scale: (width / dims.width) * dpr,
          rotation: getTotalRotation(page),
        });
        const canvas = canvasRef.current;
        if (!canvas) return;
        canvas.width = Math.max(1, Math.round(viewport.width));
        canvas.height = Math.max(1, Math.round(viewport.height));
        const ctx = canvas.getContext('2d', { alpha: false });
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        renderTask = pdfPage.render({ canvasContext: ctx, viewport });
        await renderTask.promise;
        if (!cancelled) setReady(true);
      } catch (err) {
        if (err?.name !== 'RenderingCancelledException' && !cancelled) {
          console.warn('缩略图渲染失败：', err);
        }
      }
    })();
    return () => {
      cancelled = true;
      try {
        renderTask?.cancel();
      } catch {
        // no-op
      }
    };
  }, [near, pdfDoc, page, width]);

  if (page.isBlank) {
    return (
      <div
        className="thumb-holder thumb-blank"
        style={{ aspectRatio: `${display.width} / ${display.height}` }}
      >
        <span>{t('空白页')}</span>
      </div>
    );
  }

  return (
    <div
      className={`thumb-holder ${ready ? 'is-ready' : ''}`}
      ref={holderRef}
      style={{ aspectRatio: `${display.width} / ${display.height}` }}
    >
      <canvas ref={canvasRef} aria-hidden="true" />
    </div>
  );
}

export default function Sidebar({
  pdfDoc,
  pages,
  annotations,
  activePageId,
  onSelectPage,
  onAddPage,
}) {
  const { t } = useI18n();
  const listRef = useRef(null);

  useEffect(() => {
    const container = listRef.current;
    if (!container || !activePageId) return;
    const item = container.querySelector(`[data-page-id="${activePageId}"]`);
    if (!item) return;
    const itemTop = item.offsetTop;
    const itemBottom = itemTop + item.offsetHeight;
    if (itemTop < container.scrollTop + 8) {
      container.scrollTo({ top: Math.max(0, itemTop - 12), behavior: 'smooth' });
    } else if (itemBottom > container.scrollTop + container.clientHeight - 8) {
      container.scrollTo({
        top: itemBottom - container.clientHeight + 12,
        behavior: 'smooth',
      });
    }
  }, [activePageId]);

  return (
    <aside className="sidebar" aria-label={t('页面导航')}>
      <div className="sidebar-head">
        <div>
          <span className="sidebar-eyebrow">PAGES</span>
          <div className="sidebar-title-row">
            <h2>{t('页面')}</h2>
            <span className="sidebar-count">{pages.length}</span>
          </div>
        </div>
        <button
          type="button"
          className="sidebar-add"
          onClick={onAddPage}
          title={t('在当前页后添加空白页')}
          aria-label={t('在当前页后添加空白页')}
        >
          <Plus size={18} strokeWidth={2} />
        </button>
      </div>

      <div className="thumb-list" ref={listRef}>
        {pages.map((page, index) => {
          const active = page.id === activePageId;
          const editCount = (annotations[page.id] || []).length;
          return (
            <button
              type="button"
              key={page.id}
              className={`thumb-item ${active ? 'is-active' : ''}`}
              data-page-id={page.id}
              onClick={() => onSelectPage(page.id)}
              aria-label={`${t('第 {{page}} 页', { page: index + 1 })}${editCount ? t('，有 {{count}} 处标注', { count: editCount }) : ''}`}
              aria-current={active ? 'page' : undefined}
            >
              <span className="thumb-number">{String(index + 1).padStart(2, '0')}</span>
              <span className="thumb-frame">
                <ThumbCanvas pdfDoc={pdfDoc} page={page} />
                {editCount > 0 && (
                  <span className="thumb-edit-count" title={t('{{count}} 处标注', { count: editCount })}>
                    {editCount}
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </div>

      <div className="sidebar-foot">
        <div className="sidebar-foot-privacy">
          <ShieldCheck size={14} strokeWidth={1.8} />
          <span>{t('文件仅在本机处理')}</span>
        </div>
        <a
          className="sidebar-source"
          href="https://github.com/TimeOoout/PDF_Editor"
          target="_blank"
          rel="noreferrer"
        >
          {t('源代码 · AGPL-3.0-or-later')}
        </a>
      </div>
    </aside>
  );
}

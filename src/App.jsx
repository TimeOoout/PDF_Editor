import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import {
  BookOpenText,
  Check,
  FolderOpen,
  Info,
  TriangleAlert,
  UploadCloud,
  X,
} from 'lucide-react';
import DocumentView from './components/DocumentView.jsx';
import Inspector from './components/Inspector.jsx';
import {
  ConfirmModal,
  ExportModal,
  RewriteTextModal,
  ShortcutsModal,
} from './components/Modals.jsx';
import Sidebar from './components/Sidebar.jsx';
import TopBar from './components/TopBar.jsx';
import { useI18n } from './components/I18nProvider.jsx';
import {
  TOOL_DEFS,
  REWRITE_PAD_X,
  REWRITE_LINE_HEIGHT,
  clamp,
  createAnnotation,
  duplicateAnnotation,
  estimateNoteHeight,
  estimateTextEditHeight,
  estimateTextHeight,
  getPageDisplaySize,
  getTotalRotation,
  measureTextWidth,
  rotatePageData,
  uid,
} from './lib/annotations.js';
import {
  editorReducer,
  initialHistory,
  removeAnnotation,
  replaceAnnotation,
} from './lib/editorState.js';
import {
  appendSourcePageCopy,
  buildPageStates,
  downloadPdfBytes,
  exportEditedPdf,
  getDocumentTitle,
  openPdfDocument,
  writeBakedReplacement,
} from './lib/pdfEngine.js';
import { redactTextBlock, removeOriginalImages } from './lib/mupdfEngine.js';

const SAMPLE_FILE = 'field-notes-2025.pdf';
const SAMPLE_NAME = '2025 设计趋势观察.pdf';
const MAX_FILE_BYTES = 150 * 1024 * 1024;

function sampleFileUrl() {
  return new URL(SAMPLE_FILE, document.baseURI).href;
}

function createSampleAnnotations(pages) {
  const first = pages[0];
  if (!first) return {};
  const size = getPageDisplaySize(first);
  const points = Array.from({ length: 36 }, (_, index) => {
    const t = index / 35;
    return {
      x: t,
      y: clamp(0.52 + 0.3 * Math.sin(t * Math.PI * 5.1) - 0.16 * t, 0.03, 0.97),
    };
  });
  const underline = createAnnotation('draw', size.width * 0.096, size.height * 0.356, {
    w: size.width * 0.445,
    h: 11,
    points,
    color: '#E85736',
    strokeWidth: 3.2,
  });
  const note = createAnnotation('note', size.width * 0.185, size.height * 0.421, {
    w: Math.min(198, size.width * 0.385),
    h: 84,
    text: '好设计，是被看见的体贴。\n—— 读《从效率，到情绪》',
    color: '#FFE7A3',
    accent: '#B88A17',
  });
  return { [first.id]: [underline, note] };
}

function normalizeAfterPatch(prev, pageId, id, patch) {
  let state = replaceAnnotation(prev, pageId, id, patch);
  const annotation = (state.annotations[pageId] || []).find((item) => item.id === id);
  if (!annotation) return state;
  if (annotation.type === 'text') {
    const height = estimateTextHeight(
      annotation.text || ' ',
      annotation.w,
      annotation.fontSize,
      annotation.bold,
      annotation.fontFamily,
    );
    if (Math.abs((annotation.h || 0) - height) > 0.01) {
      state = replaceAnnotation(state, pageId, id, { h: height });
    }
  } else if (
    annotation.type === 'note' &&
    Object.prototype.hasOwnProperty.call(patch, 'text')
  ) {
    const height = estimateNoteHeight(annotation.text || ' ', annotation.w);
    if (Math.abs((annotation.h || 0) - height) > 0.01) {
      state = replaceAnnotation(state, pageId, id, { h: height });
    }
  } else if (annotation.type === 'textEdit') {
    const height = Math.max(
      annotation.minH || 0,
      estimateTextEditHeight(
        annotation.text || ' ',
        annotation.w,
        annotation.fontSize,
        annotation.bold,
        annotation.fontFamily,
        annotation.lineHeight || REWRITE_LINE_HEIGHT,
      ),
    );
    if (Math.abs((annotation.h || 0) - height) > 0.01) {
      state = replaceAnnotation(state, pageId, id, { h: height });
    }
  }
  return state;
}

function readFileAsDataUrl(file, t) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error(t('读取图片文件失败')));
    reader.readAsDataURL(file);
  });
}

function loadImageElement(src, t) {
  return new Promise((resolve, reject) => {
    const image = new window.Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(t('这张图片无法解码')));
    image.src = src;
  });
}

function looksLikeImage(file) {
  return Boolean(
    file &&
      (String(file.type || '').startsWith('image/') ||
        /\.(png|jpe?g|webp|gif|bmp|avif|svg)$/i.test(file.name || '')),
  );
}

async function prepareImageFile(file, t) {
  if (!looksLikeImage(file)) {
    throw new Error(t('请选择 PNG、JPG、WebP 等常见图片格式。'));
  }
  if (file.size > 25 * 1024 * 1024) {
    throw new Error(t('图片超过 25 MB，请先压缩后再插入。'));
  }
  const sourceDataUrl = await readFileAsDataUrl(file, t);
  const image = await loadImageElement(sourceDataUrl, t);
  let width = image.naturalWidth || image.width || 0;
  let height = image.naturalHeight || image.height || 0;
  if (!width || !height) throw new Error(t('无法读取这张图片的尺寸。'));
  if (file.type === 'image/png' || file.type === 'image/jpeg') {
    return {
      src: sourceDataUrl,
      mime: file.type,
      name: file.name || t('插入的图片'),
      naturalWidth: width,
      naturalHeight: height,
    };
  }
  // WebP / GIF / BMP / SVG etc. are rasterised once in the browser so pdf-lib
  // can embed them reliably as PNG.
  const maxSide = 2400;
  const scale = Math.min(1, maxSide / Math.max(width, height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const ctx = canvas.getContext('2d');
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  return {
    src: canvas.toDataURL('image/png'),
    mime: 'image/png',
    name: file.name || t('插入的图片'),
    naturalWidth: canvas.width,
    naturalHeight: canvas.height,
  };
}

export default function App() {
  const { t, language } = useI18n();
  const [history, dispatch] = useReducer(editorReducer, initialHistory);
  const { pages, annotations } = history.present;
  const [docInfo, setDocInfo] = useState(null);
  const [cleanPresent, setCleanPresent] = useState(null);
  const [activePageId, setActivePageId] = useState(null);
  const [selected, setSelected] = useState(null);
  const [tool, setTool] = useState('select');
  const [editingId, setEditingId] = useState(null);
  const [zoomMode, setZoomMode] = useState('fit');
  const [zoom, setZoomValue] = useState(0.86);
  const [viewport, setViewport] = useState({ width: 0, height: 0 });
  const [scrollRequest, setScrollRequest] = useState(null);
  const [modal, setModal] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [rewriteDraft, setRewriteDraft] = useState(null);
  const [rewriteApplying, setRewriteApplying] = useState(false);
  const [busy, setBusy] = useState({ label: t('正在摊开示例文档…') });
  const [fatalError, setFatalError] = useState(null);
  const [toast, setToast] = useState(null);
  const [dragging, setDragging] = useState(false);
  const fileInputRef = useRef(null);
  const imageInputRef = useRef(null);
  const dragDepthRef = useRef(0);
  const toastTimerRef = useRef(null);

  const isDirty = Boolean(docInfo) && history.present !== cleanPresent;

  const historyRef = useRef(history);
  historyRef.current = history;
  const docInfoRef = useRef(docInfo);
  docInfoRef.current = docInfo;
  const activePageIdRef = useRef(activePageId);
  activePageIdRef.current = activePageId;
  const selectedRef = useRef(selected);
  selectedRef.current = selected;
  const editingIdRef = useRef(editingId);
  editingIdRef.current = editingId;
  const zoomRef = useRef(zoom);
  zoomRef.current = zoom;
  const pagesRef = useRef(pages);
  pagesRef.current = pages;
  const annotationsRef = useRef(annotations);
  annotationsRef.current = annotations;
  const isDirtyRef = useRef(isDirty);
  isDirtyRef.current = isDirty;
  const handleFileRef = useRef(null);
  const handleImageFileRef = useRef(null);
  const appliedSourceRef = useRef(null);

  const notify = useCallback((message, tone = 'success') => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ id: Date.now(), message, tone });
    toastTimerRef.current = setTimeout(() => setToast(null), 3800);
  }, []);

  useEffect(
    () => () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    },
    [],
  );

  const loadDocument = useCallback(
    async (bytes, name, { isSample = false } = {}) => {
      setBusy({ label: isSample ? t('正在摊开示例文档…') : t('正在打开 PDF…') });
      try {
        const pdf = await openPdfDocument(bytes);
        const nextPages = await buildPageStates(pdf);
        const title = await getDocumentTitle(pdf, name, language);
        const initialAnnotations = isSample ? createSampleAnnotations(nextPages) : {};
        const sourceBytes = bytes.slice();
        appliedSourceRef.current = sourceBytes;
        const present = { pages: nextPages, annotations: initialAnnotations, sourceBytes };
        dispatch({ type: 'init', present });
        setCleanPresent(present);
        setDocInfo({
          pdf,
          name,
          title,
          isSample,
          pageCount: nextPages.length,
        });
        setActivePageId(nextPages[0].id);
        setSelected(null);
        setEditingId(null);
        setRewriteDraft(null);
        setTool('select');
        setZoomMode('fit');
        setScrollRequest({ pageId: nextPages[0].id, nonce: Date.now(), smooth: false });
        setFatalError(null);
        return true;
      } catch (error) {
        console.error('加载 PDF 失败：', error);
        const protectedPdf =
          error?.name === 'PasswordException' || /password/i.test(error?.message || '');
        const message = protectedPdf
          ? t('这份 PDF 受密码保护，暂时无法打开。请先移除密码后再试。')
          : t('无法读取这份 PDF。它可能已损坏，或不是有效的 PDF 文件。');
        if (!docInfoRef.current) setFatalError(message);
        else notify(message, 'error');
        return false;
      } finally {
        setBusy(null);
      }
    },
    [notify, language],
  );

  // Load the editorial demo document on first paint.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const response = await fetch(sampleFileUrl());
        if (!response.ok) throw new Error(t('示例文档加载失败（{{status}}）', { status: response.status }));
        const bytes = new Uint8Array(await response.arrayBuffer());
        if (cancelled) return;
        await loadDocument(bytes, SAMPLE_NAME, { isSample: true });
      } catch (error) {
        if (cancelled) return;
        console.error(error);
        setFatalError(t('示例文档没有加载成功。请确认资源文件完整，或直接打开一份本地 PDF。'));
        setBusy(null);
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // True content-stream edits (and undo/redo of them) replace the effective
  // source PDF. Re-open a pdf.js view of that revision so the canvas and
  // thumbnails actually show the removed old text/image instead of a patch.
  useEffect(() => {
    const nextSourceBytes = history.present.sourceBytes;
    if (
      !nextSourceBytes ||
      !docInfoRef.current ||
      appliedSourceRef.current === nextSourceBytes
    ) {
      return undefined;
    }
    let cancelled = false;
    (async () => {
      try {
        const nextPdf = await openPdfDocument(nextSourceBytes);
        if (cancelled) {
          try {
            await nextPdf.destroy();
          } catch {
            // no-op
          }
          return;
        }
        appliedSourceRef.current = nextSourceBytes;
        setDocInfo((prev) => (prev ? { ...prev, pdf: nextPdf } : prev));
      } catch (error) {
        if (!cancelled) {
          console.error('更新 PDF 预览失败：', error);
          notify(t('PDF 预览更新失败，请撤销刚才的修改后再试。'), 'error');
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [history.present.sourceBytes, notify]);

  const checkpoint = useCallback(() => {
    dispatch({ type: 'checkpoint' });
  }, []);

  const patchAnnotation = useCallback((pageId, id, patch, options = {}) => {
    dispatch({
      type: 'set',
      updater: (prev) => normalizeAfterPatch(prev, pageId, id, patch),
      history: !options.silent,
      coalesceKey: options.coalesceKey ?? null,
      now: Date.now(),
    });
  }, []);

  const finalizeEditingBeforeChange = useCallback(() => {
    const id = editingIdRef.current;
    if (!id) return;
    const present = historyRef.current.present;
    let found = null;
    for (const [pageId, list] of Object.entries(present.annotations)) {
      const annotation = list.find((item) => item.id === id);
      if (annotation) {
        found = { pageId, annotation };
        break;
      }
    }
    if (found && found.annotation.type === 'text' && !found.annotation.text.trim()) {
      dispatch({
        type: 'set',
        updater: (prev) => removeAnnotation(prev, found.pageId, id),
        now: Date.now(),
      });
      setSelected((current) => (current?.id === id ? null : current));
    }
    setEditingId(null);
  }, []);

  const finishEditing = useCallback((pageId, id) => {
    // Wait for React to flush the latest input event before deciding whether
    // a freshly-typed text box is empty. This keeps a fast type → Escape
    // sequence from reading an older snapshot.
    queueMicrotask(() => {
      const present = historyRef.current.present;
      const annotation = (present.annotations[pageId] || []).find((item) => item.id === id);
      let removed = false;
      if (annotation && annotation.type === 'text' && !annotation.text.trim()) {
        removed = true;
        dispatch({
          type: 'set',
          updater: (prev) => removeAnnotation(prev, pageId, id),
          now: Date.now(),
        });
      }
      setEditingId((current) => (current === id ? null : current));
      if (removed) {
        setSelected((current) => (current?.id === id ? null : current));
      }
    });
  }, []);

  const handleTextChange = useCallback(
    (pageId, id, value, options = {}) => {
      patchAnnotation(pageId, id, { text: value }, options);
    },
    [patchAnnotation],
  );

  const clearSelection = useCallback(() => {
    finalizeEditingBeforeChange();
    setSelected(null);
  }, [finalizeEditingBeforeChange]);

  const selectAnnotation = useCallback(
    (pageId, id) => {
      finalizeEditingBeforeChange();
      setSelected({ pageId, id });
      if (activePageIdRef.current !== pageId) setActivePageId(pageId);
    },
    [finalizeEditingBeforeChange],
  );

  const changeTool = useCallback(
    (nextTool) => {
      if (nextTool === 'image') {
        imageInputRef.current?.click();
        return;
      }
      finalizeEditingBeforeChange();
      setTool(nextTool);
      if (nextTool !== 'select') setSelected(null);
    },
    [finalizeEditingBeforeChange],
  );

  const addAnnotation = useCallback((pageId, annotation) => {
    dispatch({
      type: 'set',
      updater: (prev) => ({
        ...prev,
        annotations: {
          ...prev.annotations,
          [pageId]: [...(prev.annotations[pageId] || []), annotation],
        },
      }),
      now: Date.now(),
    });
    setSelected({ pageId, id: annotation.id });
    setTool('select');
    setEditingId(annotation.type === 'text' ? annotation.id : null);
    setActivePageId(pageId);
  }, []);

  const insertPreparedImage = useCallback(
    (prepared) => {
      const page =
        pagesRef.current.find((item) => item.id === activePageIdRef.current) ||
        pagesRef.current[0];
      if (!page) {
        notify(t('请先打开一份 PDF，再插入图片。'), 'error');
        return;
      }
      finalizeEditingBeforeChange();
      const size = getPageDisplaySize(page);
      const ratio = prepared.naturalWidth / prepared.naturalHeight || 1.33;
      let w = Math.min(size.width * 0.56, 260);
      let h = w / ratio;
      const maxH = Math.min(size.height * 0.55, 360);
      if (h > maxH) {
        h = maxH;
        w = h * ratio;
      }
      if (w > size.width - 16) {
        w = size.width - 16;
        h = w / ratio;
      }
      const imageCount = (annotationsRef.current[page.id] || []).filter(
        (annotation) => annotation.type === 'image',
      ).length;
      const offset = (imageCount % 4) * 12;
      const x = clamp((size.width - w) / 2 + offset, 0, Math.max(0, size.width - w));
      const y = clamp((size.height - h) / 2 + offset, 0, Math.max(0, size.height - h));
      const annotation = createAnnotation('image', x, y, { w, h, ...prepared });
      addAnnotation(page.id, annotation);
      notify(t('图片已插入，可拖动位置，或拖动四角等比缩放。'), 'success');
    },
    [addAnnotation, finalizeEditingBeforeChange, notify],
  );

  const handleImageFile = useCallback(
    async (file) => {
      if (!file) return;
      try {
        const prepared = await prepareImageFile(file, t);
        insertPreparedImage(prepared);
      } catch (error) {
        console.warn('插入图片失败：', error);
        notify(error?.message || t('插入图片失败，请换一张图片重试。'), 'error');
      }
    },
    [insertPreparedImage, notify],
  );
  handleImageFileRef.current = handleImageFile;

  const handleRequestRewrite = useCallback(
    (pageId, block, colors) => {
      finalizeEditingBeforeChange();
      setSelected(null);
      setRewriteDraft({
        pageId,
        block,
        background: colors?.background || '#FFFFFF',
        textColor: colors?.textColor || '#1D1E1C',
      });
    },
    [finalizeEditingBeforeChange],
  );

  const applyRewrite = useCallback(
    async (values) => {
      if (!rewriteDraft || rewriteApplying) return false;
      const { pageId, block } = rewriteDraft;
      const info = docInfoRef.current;
      const present = historyRef.current.present;
      const page = present.pages.find((item) => item.id === pageId);
      if (
        !info ||
        !page ||
        page.sourceIndex == null ||
        page.baseRotation !== 0 ||
        getTotalRotation(page) !== 0
      ) {
        notify(t('这页暂时无法真文流编辑；请使用未旋转的正向页面。'), 'info');
        return false;
      }
      const text = String(values.text ?? '');
      const innerWidth = Math.max(8, block.w - REWRITE_PAD_X * 2);
      let fontSize = block.fontSize;
      if (values.autoFit) {
        const fits = () =>
          text
            .split('\n')
            .every(
              (line) =>
                measureTextWidth(line, fontSize, values.bold, values.fontFamily) <=
                innerWidth + 0.25,
            );
        const minFont = Math.max(7, block.fontSize * 0.68);
        let guard = 0;
        while (!fits() && fontSize > minFont && guard < 140) {
          fontSize = Math.max(minFont, Math.round((fontSize - 0.5) * 10) / 10);
          guard += 1;
        }
      }
      const displaySize = getPageDisplaySize(page);
      const bytesBefore = present.sourceBytes;
      setRewriteApplying(true);
      try {
        const redacted = await redactTextBlock(
          bytesBefore,
          page.sourceIndex,
          block,
          displaySize,
        );
        const nextBytes = text.trim()
          ? await writeBakedReplacement(redacted, page.sourceIndex, block, {
              text,
              fontFamily: values.fontFamily,
              bold: values.bold,
              color: values.color,
              fontSize,
              lineHeight: REWRITE_LINE_HEIGHT,
              align: 'left',
            })
          : redacted;
        if (historyRef.current.present.sourceBytes !== bytesBefore) {
          notify(t('文档状态刚刚发生了变化，请重新打开这行文字再试。'), 'info');
          return false;
        }
        dispatch({
          type: 'set',
          updater: (prev) => ({ ...prev, sourceBytes: nextBytes }),
          now: Date.now(),
        });
        setRewriteDraft(null);
        setSelected(null);
        setEditingId(null);
        setTool('select');
        notify(
          text.trim()
            ? t('原文已改写：旧字已从内容流移除，新字已写入 PDF。可 Ctrl+Z 撤销。')
            : t('这行原文已从 PDF 内容流中删除。可 Ctrl+Z 撤销。'),
          'success',
        );
        return true;
      } catch (error) {
        console.error('真文流改写失败：', error);
        notify(t('改写没有完成，请稍后重试。'), 'error');
        return false;
      } finally {
        setRewriteApplying(false);
      }
    },
    [rewriteDraft, rewriteApplying, notify],
  );

  const handleRequestRemoveImage = useCallback(
    async (pageId, imageBlock) => {
      const present = historyRef.current.present;
      const page = present.pages.find((item) => item.id === pageId);
      if (
        !page ||
        page.sourceIndex == null ||
        page.baseRotation !== 0 ||
        getTotalRotation(page) !== 0
      ) {
        notify(t('删除原图仅支持未旋转的正向页面。'), 'info');
        return;
      }
      const bytesBefore = present.sourceBytes;
      setBusy({ label: t('正在从 PDF 中删除原图…') });
      try {
        const nextBytes = await removeOriginalImages(bytesBefore, page.sourceIndex, [imageBlock]);
        if (historyRef.current.present.sourceBytes !== bytesBefore) {
          notify(t('文档状态刚刚发生了变化，请重新点击要删除的图片。'), 'info');
          return;
        }
        dispatch({
          type: 'set',
          updater: (prev) => ({ ...prev, sourceBytes: nextBytes }),
          now: Date.now(),
        });
        notify(t('原图已从 PDF 内容流中真正删除。可 Ctrl+Z 撤销。'), 'success');
      } catch (error) {
        console.error('删除原图失败：', error);
        notify(t('删除原图没有完成，请稍后重试。'), 'error');
      } finally {
        setBusy(null);
      }
    },
    [notify],
  );

  const deleteSelected = useCallback(() => {
    const current = selectedRef.current;
    if (!current) return;
    dispatch({
      type: 'set',
      updater: (prev) => removeAnnotation(prev, current.pageId, current.id),
      now: Date.now(),
    });
    setSelected(null);
    setEditingId(null);
  }, []);

  const selectedAnnotation = useMemo(() => {
    if (!selected) return null;
    const list = annotations[selected.pageId] || [];
    const annotation = list.find((item) => item.id === selected.id);
    return annotation ? { annotation, pageId: selected.pageId } : null;
  }, [selected, annotations]);
  const selectedAnnotationRef = useRef(selectedAnnotation);
  selectedAnnotationRef.current = selectedAnnotation;

  const duplicateSelected = useCallback(() => {
    const current = selectedAnnotationRef.current;
    if (!current) return;
    const page = pagesRef.current.find((item) => item.id === current.pageId);
    if (!page) return;
    const size = getPageDisplaySize(page);
    const copy = duplicateAnnotation(current.annotation);
    copy.x = clamp(current.annotation.x + 14, 0, Math.max(0, size.width - copy.w));
    copy.y = clamp(current.annotation.y + 14, 0, Math.max(0, size.height - copy.h));
    dispatch({
      type: 'set',
      updater: (prev) => ({
        ...prev,
        annotations: {
          ...prev.annotations,
          [current.pageId]: [...(prev.annotations[current.pageId] || []), copy],
        },
      }),
      now: Date.now(),
    });
    setSelected({ pageId: current.pageId, id: copy.id });
    setEditingId(null);
  }, []);

  const patchSelected = useCallback(
    (patch, options = {}) => {
      const current = selectedRef.current;
      if (!current) return;
      patchAnnotation(current.pageId, current.id, patch, options);
    },
    [patchAnnotation],
  );

  const handleViewportResize = useCallback((size) => {
    setViewport((prev) =>
      prev.width === size.width && prev.height === size.height ? prev : size,
    );
  }, []);

  const currentIndex = Math.max(
    0,
    pages.findIndex((page) => page.id === activePageId),
  );
  const currentPage = pages[currentIndex] || null;

  const handleSelectPage = useCallback(
    (pageId) => {
      if (!pagesRef.current.some((page) => page.id === pageId)) return;
      finalizeEditingBeforeChange();
      setActivePageId(pageId);
      setSelected(null);
      setEditingId(null);
      setScrollRequest({ pageId, nonce: Date.now(), smooth: true });
    },
    [finalizeEditingBeforeChange],
  );

  const handleVisiblePage = useCallback(
    (pageId) => {
      if (activePageIdRef.current === pageId) return;
      if (!pagesRef.current.some((page) => page.id === pageId)) return;
      const currentSelection = selectedRef.current;
      if (currentSelection && currentSelection.pageId !== pageId) {
        finalizeEditingBeforeChange();
        setSelected(null);
      }
      setActivePageId(pageId);
    },
    [finalizeEditingBeforeChange],
  );

  const navigateToIndex = useCallback(
    (index) => {
      const page = pagesRef.current[index];
      if (page) handleSelectPage(page.id);
    },
    [handleSelectPage],
  );

  const selectRecord = useCallback(
    (pageId, annotationId) => {
      const page = pagesRef.current.find((item) => item.id === pageId);
      const annotation = (annotationsRef.current[pageId] || []).find(
        (item) => item.id === annotationId,
      );
      if (!page || !annotation) return;
      finalizeEditingBeforeChange();
      setTool('select');
      setActivePageId(pageId);
      setSelected({ pageId, id: annotationId });
      setEditingId(null);
      setScrollRequest({
        pageId,
        nonce: Date.now(),
        smooth: true,
        topOffset: Math.max(0, annotation.y * zoomRef.current - 110),
      });
    },
    [finalizeEditingBeforeChange],
  );

  const handlePageAction = useCallback(
    async (action) => {
      finalizeEditingBeforeChange();
      const present = historyRef.current.present;
      const list = present.pages;
      const index = list.findIndex((page) => page.id === activePageIdRef.current);
      if (index < 0) return;
      const page = list[index];
      const now = Date.now();

      if (action === 'move-up' || action === 'move-down') {
        const delta = action === 'move-up' ? -1 : 1;
        if (index + delta < 0 || index + delta >= list.length) return;
        dispatch({
          type: 'set',
          updater: (prev) => {
            const i = prev.pages.findIndex((item) => item.id === page.id);
            const j = i + delta;
            if (i < 0 || j < 0 || j >= prev.pages.length) return prev;
            const next = [...prev.pages];
            [next[i], next[j]] = [next[j], next[i]];
            return { ...prev, pages: next };
          },
          now,
        });
        setScrollRequest({ pageId: page.id, nonce: now, smooth: true });
        return;
      }

      if (action === 'rotate') {
        if (
          (present.annotations[page.id] || []).some(
            (annotation) => annotation.type === 'textEdit',
          )
        ) {
          notify(
            t('该页包含原文改写，暂不支持旋转。请先撤销或删除这些原文改写，再旋转页面。'),
            'info',
          );
          return;
        }
        dispatch({
          type: 'set',
          updater: (prev) => {
            const rotated = rotatePageData(
              page,
              prev.annotations[page.id] || [],
            );
            return {
              ...prev,
              pages: prev.pages.map((item) =>
                item.id === page.id ? rotated.page : item,
              ),
              annotations: {
                ...prev.annotations,
                [page.id]: rotated.annotations,
              },
            };
          },
          now,
        });
        setScrollRequest({ pageId: page.id, nonce: now, smooth: true });
        return;
      }

      if (action === 'duplicate') {
        const duplicateBlankPage = () => {
          const newPage = { ...page, id: uid('page') };
          dispatch({
            type: 'set',
            updater: (prev) => {
              const i = prev.pages.findIndex((item) => item.id === page.id);
              if (i < 0) return prev;
              const nextPages = [...prev.pages];
              nextPages.splice(i + 1, 0, newPage);
              const copies = (prev.annotations[page.id] || []).map((annotation) =>
                duplicateAnnotation(annotation),
              );
              return {
                ...prev,
                pages: nextPages,
                annotations: { ...prev.annotations, [newPage.id]: copies },
              };
            },
            now,
          });
          setSelected(null);
          setEditingId(null);
          setActivePageId(newPage.id);
          setScrollRequest({ pageId: newPage.id, nonce: now, smooth: true });
        };
        if (page.isBlank) {
          duplicateBlankPage();
          return;
        }
        // A source page may contain real redactions. Give the copy its own
        // source slot (append a real page) so future true edits on either
        // copy stay independent.
        const sourceBytes = present.sourceBytes;
        if (!sourceBytes) {
          notify(t('当前页面无法复制：缺少源文档。'), 'error');
          return;
        }
        setBusy({ label: t('正在复制页面…') });
        try {
          const result = await appendSourcePageCopy(sourceBytes, page.sourceIndex);
          if (
            historyRef.current.present.sourceBytes !== sourceBytes ||
            !historyRef.current.present.pages.some((item) => item.id === page.id)
          ) {
            notify(t('文档状态刚刚发生了变化，请重新复制页面。'), 'info');
            return;
          }
          const newPage = { ...page, id: uid('page'), sourceIndex: result.sourceIndex };
          dispatch({
            type: 'set',
            updater: (prev) => {
              const i = prev.pages.findIndex((item) => item.id === page.id);
              if (i < 0) return prev;
              const nextPages = [...prev.pages];
              nextPages.splice(i + 1, 0, newPage);
              const copies = (prev.annotations[page.id] || []).map((annotation) =>
                duplicateAnnotation(annotation),
              );
              return {
                ...prev,
                pages: nextPages,
                annotations: { ...prev.annotations, [newPage.id]: copies },
                sourceBytes: result.bytes,
              };
            },
            now,
          });
          setSelected(null);
          setEditingId(null);
          setActivePageId(newPage.id);
          setScrollRequest({ pageId: newPage.id, nonce: now, smooth: true });
        } catch (error) {
          console.error('复制页面失败：', error);
          notify(t('复制页面没有完成，请稍后重试。'), 'error');
        } finally {
          setBusy(null);
        }
        return;
      }

      if (action === 'add-blank') {
        const size = getPageDisplaySize(page);
        const newPage = {
          id: uid('page'),
          sourceIndex: null,
          isBlank: true,
          baseWidth: size.width,
          baseHeight: size.height,
          baseRotation: 0,
          rotationDelta: 0,
        };
        dispatch({
          type: 'set',
          updater: (prev) => {
            const i = prev.pages.findIndex((item) => item.id === page.id);
            if (i < 0) return prev;
            const nextPages = [...prev.pages];
            nextPages.splice(i + 1, 0, newPage);
            return {
              ...prev,
              pages: nextPages,
              annotations: { ...prev.annotations, [newPage.id]: [] },
            };
          },
          now,
        });
        setSelected(null);
        setEditingId(null);
        setActivePageId(newPage.id);
        setScrollRequest({ pageId: newPage.id, nonce: now, smooth: true });
        return;
      }

      if (action === 'delete') {
        if (list.length <= 1) {
          notify(t('至少保留一页，不能删除最后一页。'), 'info');
          return;
        }
        const remaining = list.filter((item) => item.id !== page.id);
        const nextActive =
          page.id === activePageIdRef.current
            ? remaining[Math.min(index, remaining.length - 1)].id
            : activePageIdRef.current;
        dispatch({
          type: 'set',
          updater: (prev) => {
            const nextAnnotations = { ...prev.annotations };
            delete nextAnnotations[page.id];
            return {
              ...prev,
              pages: prev.pages.filter((item) => item.id !== page.id),
              annotations: nextAnnotations,
            };
          },
          now,
        });
        setSelected(null);
        setEditingId(null);
        if (nextActive !== activePageIdRef.current) {
          setActivePageId(nextActive);
          setScrollRequest({ pageId: nextActive, nonce: now, smooth: true });
        }
      }
    },
    [finalizeEditingBeforeChange, notify],
  );

  const zoomBy = useCallback((factor) => {
    setZoomMode('custom');
    setZoomValue((value) =>
      clamp(Number((value * factor).toFixed(3)), 0.35, 3),
    );
  }, []);
  const zoomIn = useCallback(() => zoomBy(1.12), [zoomBy]);
  const zoomOut = useCallback(() => zoomBy(1 / 1.12), [zoomBy]);
  const fitPage = useCallback(() => setZoomMode('fit'), []);
  const actualSize = useCallback(() => {
    setZoomMode('custom');
    setZoomValue(1);
  }, []);

  // Recompute "fit page" when the document viewport, current page, or its
  // orientation changes.
  useEffect(() => {
    if (zoomMode !== 'fit' || !currentPage || viewport.width < 80 || viewport.height < 80) {
      return;
    }
    const size = getPageDisplaySize(currentPage);
    const fitWidth = (viewport.width - 136) / size.width;
    const fitHeight = (viewport.height - 176) / size.height;
    const next = clamp(
      Number(Math.min(fitWidth, fitHeight, 1.45).toFixed(3)),
      0.35,
      2.4,
    );
    setZoomValue((prev) => (Math.abs(prev - next) < 0.0005 ? prev : next));
  }, [zoomMode, currentPage, viewport.width, viewport.height]);

  // Keep selection / active page valid after undo, redo, or page deletion.
  useEffect(() => {
    if (pages.length && !pages.some((page) => page.id === activePageId)) {
      setActivePageId(pages[0].id);
    }
  }, [pages, activePageId]);

  useEffect(() => {
    if (selected && !selectedAnnotation) setSelected(null);
  }, [selected, selectedAnnotation]);

  useEffect(() => {
    if (
      editingId &&
      !(selectedAnnotation && selectedAnnotation.annotation.id === editingId)
    ) {
      setEditingId(null);
    }
  }, [editingId, selectedAnnotation]);

  const performOpenFile = useCallback(
    async (file) => {
      try {
        const buffer = await file.arrayBuffer();
        await loadDocument(new Uint8Array(buffer), file.name, { isSample: false });
      } catch (error) {
        console.error(error);
        notify(t('读取文件失败，请检查文件后重试。'), 'error');
      }
    },
    [loadDocument, notify],
  );

  const handleFile = useCallback(
    (file) => {
      if (!file) return;
      const isPdf = /\.pdf$/i.test(file.name) || file.type === 'application/pdf';
      if (!isPdf) {
        notify(t('请选择 PDF 文件（.pdf）。'), 'error');
        return;
      }
      if (file.size > MAX_FILE_BYTES) {
        notify(t('文件超过 150 MB，请压缩后再试。'), 'error');
        return;
      }
      if (docInfoRef.current && isDirtyRef.current) {
        setConfirm({
          title: t('打开新的 PDF？'),
          message: t('当前文档还有尚未导出的修改，打开新文件后这些修改将无法恢复。'),
          confirmLabel: t('打开新文件'),
          onConfirm: () => {
            setConfirm(null);
            performOpenFile(file);
          },
        });
      } else {
        performOpenFile(file);
      }
    },
    [notify, performOpenFile],
  );
  handleFileRef.current = handleFile;

  const loadSample = useCallback(async () => {
    if (docInfoRef.current?.isSample) {
      notify(t('示例文档已经在编辑台中，可以直接开始编辑。'), 'info');
      return;
    }
    const run = async () => {
      setBusy({ label: t('正在摊开示例文档…') });
      try {
        const response = await fetch(sampleFileUrl());
        if (!response.ok) throw new Error(t('示例文档加载失败（{{status}}）', { status: response.status }));
        const bytes = new Uint8Array(await response.arrayBuffer());
        await loadDocument(bytes, SAMPLE_NAME, { isSample: true });
      } catch (error) {
        console.error(error);
        notify(t('示例文档加载失败，请稍后重试。'), 'error');
        setBusy(null);
      }
    };
    if (docInfoRef.current && isDirtyRef.current) {
      setConfirm({
        title: t('切换到示例文档？'),
        message: t('当前文档还有尚未导出的修改，切换后这些修改将无法恢复。'),
        confirmLabel: t('切换到示例'),
        onConfirm: () => {
          setConfirm(null);
          run();
        },
      });
    } else {
      await run();
    }
  }, [loadDocument, notify]);

  const openFilePicker = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const handleExport = useCallback(
    async (fileName) => {
      const info = docInfoRef.current;
      if (!info) return { ok: false, error: t('当前没有可导出的文档。') };
      const snapshot = historyRef.current.present;
      try {
        const result = await exportEditedPdf({
          bytes: snapshot.sourceBytes,
          pages: snapshot.pages,
          annotations: snapshot.annotations,
          title: fileName.replace(/\.pdf$/i, ''),
          language,
        });
        downloadPdfBytes(result.bytes, fileName);
        setCleanPresent(snapshot);
        notify(
          t('已导出「{{fileName}}」 · {{pages}} 页、{{annotations}} 处标注', {
            fileName,
            pages: result.pageCount,
            annotations: result.annotationCount,
          }),
          'success',
        );
        return { ok: true };
      } catch (error) {
        console.error('导出 PDF 失败：', error);
        const protectedPdf = /encrypt|password/i.test(error?.message || '');
        return {
          ok: false,
          error: protectedPdf
            ? t('这份 PDF 受保护，无法写入编辑。请先移除限制后再导出。')
            : t('导出没有完成，请稍后重试。'),
        };
      }
    },
    [notify, t, language],
  );

  // Warn before leaving with edits that have not been exported.
  useEffect(() => {
    if (!isDirty) return undefined;
    const handleBeforeUnload = (event) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty]);

  // Drag a PDF or an image from the desktop into the window.
  useEffect(() => {
    const hasFiles = (event) => Array.from(event.dataTransfer?.types || []).includes('Files');
    const handleEnter = (event) => {
      if (!hasFiles(event)) return;
      event.preventDefault();
      dragDepthRef.current += 1;
      setDragging(true);
    };
    const handleOver = (event) => {
      if (!hasFiles(event)) return;
      event.preventDefault();
      event.dataTransfer.dropEffect = 'copy';
    };
    const handleLeave = (event) => {
      if (!hasFiles(event)) return;
      dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
      if (dragDepthRef.current === 0) setDragging(false);
    };
    const handleDrop = (event) => {
      if (!hasFiles(event)) return;
      event.preventDefault();
      dragDepthRef.current = 0;
      setDragging(false);
      const file = event.dataTransfer.files?.[0];
      if (!file) return;
      if (looksLikeImage(file)) handleImageFileRef.current?.(file);
      else handleFileRef.current?.(file);
    };
    window.addEventListener('dragenter', handleEnter);
    window.addEventListener('dragover', handleOver);
    window.addEventListener('dragleave', handleLeave);
    window.addEventListener('drop', handleDrop);
    return () => {
      window.removeEventListener('dragenter', handleEnter);
      window.removeEventListener('dragover', handleOver);
      window.removeEventListener('dragleave', handleLeave);
      window.removeEventListener('drop', handleDrop);
    };
  }, []);

  // Global keyboard shortcuts.
  useEffect(() => {
    const handleKeyDown = (event) => {
      const target = event.target;
      const tagName = target?.tagName;
      const typing =
        tagName === 'INPUT' ||
        tagName === 'TEXTAREA' ||
        tagName === 'SELECT' ||
        Boolean(target?.isContentEditable);
      const mod = event.ctrlKey || event.metaKey;
      const key = event.key;
      const lower = key.toLowerCase();

      if (rewriteDraft) {
        if (key === 'Escape') {
          event.preventDefault();
          if (!rewriteApplying) setRewriteDraft(null);
        }
        return;
      }

      if (key === 'Escape') {
        if (modal) {
          event.preventDefault();
          setModal(null);
          return;
        }
        if (confirm) {
          event.preventDefault();
          setConfirm(null);
          return;
        }
        if (typing) {
          target.blur?.();
          return;
        }
        if (editingIdRef.current) {
          finalizeEditingBeforeChange();
          return;
        }
        if (tool !== 'select') {
          changeTool('select');
          return;
        }
        if (selectedRef.current) {
          clearSelection();
          return;
        }
        return;
      }

      if (modal || confirm) return;

      if (mod && lower === 's') {
        if (docInfoRef.current) {
          event.preventDefault();
          setModal('export');
        }
        return;
      }

      if (typing) return;
      if (!docInfoRef.current) return;

      if (mod && lower === 'z') {
        event.preventDefault();
        dispatch({ type: event.shiftKey ? 'redo' : 'undo' });
        return;
      }
      if (mod && lower === 'y') {
        event.preventDefault();
        dispatch({ type: 'redo' });
        return;
      }
      if (mod && (key === '=' || key === '+')) {
        event.preventDefault();
        zoomIn();
        return;
      }
      if (mod && key === '-') {
        event.preventDefault();
        zoomOut();
        return;
      }
      if (mod || event.altKey) return;

      const toolShortcut = TOOL_DEFS.find(
        (item) => item.shortcut.toLowerCase() === lower,
      );
      if (toolShortcut) {
        changeTool(toolShortcut.id);
        return;
      }
      if (key === 'Delete' || key === 'Backspace') {
        if (selectedRef.current) {
          event.preventDefault();
          deleteSelected();
        }
        return;
      }
      if (key === '+' || key === '=') {
        event.preventDefault();
        zoomIn();
        return;
      }
      if (key === '-' || key === '_') {
        event.preventDefault();
        zoomOut();
        return;
      }
      if (key === '0') {
        event.preventDefault();
        fitPage();
        return;
      }
      if (key === '1') {
        event.preventDefault();
        actualSize();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    modal,
    confirm,
    rewriteDraft,
    rewriteApplying,
    tool,
    changeTool,
    clearSelection,
    deleteSelected,
    finalizeEditingBeforeChange,
    fitPage,
    actualSize,
    zoomIn,
    zoomOut,
  ]);

  const activeToolDef =
    TOOL_DEFS.find((item) => item.id === tool) || TOOL_DEFS[0];
  const totalAnnotations = useMemo(
    () =>
      pages.reduce(
        (total, page) => total + (annotations[page.id] || []).length,
        0,
      ),
    [pages, annotations],
  );

  const handleFileInput = (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (file) handleFile(file);
  };
  const handleImageInput = (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (file) handleImageFile(file);
  };

  return (
    <div className={`app ${docInfo ? 'has-document' : ''}`}>
      <TopBar
        docInfo={docInfo}
        currentIndex={currentPage ? currentIndex : 0}
        totalPages={pages.length}
        canUndo={history.past.length > 0}
        canRedo={history.future.length > 0}
        onUndo={() => dispatch({ type: 'undo' })}
        onRedo={() => dispatch({ type: 'redo' })}
        onOpen={openFilePicker}
        onExport={() => setModal('export')}
        onHelp={() => setModal('shortcuts')}
        onOpenSample={loadSample}
        busy={busy}
      />

      <div className="app-body">
        {docInfo && currentPage ? (
          <>
            <Sidebar
              pdfDoc={docInfo.pdf}
              pages={pages}
              annotations={annotations}
              activePageId={activePageId}
              onSelectPage={handleSelectPage}
              onAddPage={() => handlePageAction('add-blank')}
            />
            <DocumentView
              pdfDoc={docInfo.pdf}
              sourceBytes={history.present.sourceBytes}
              pages={pages}
              annotations={annotations}
              zoom={zoom}
              zoomMode={zoomMode}
              activePageId={activePageId}
              currentIndex={currentIndex}
              selected={selected}
              tool={tool}
              editingId={editingId}
              scrollRequest={scrollRequest}
              onViewportResize={handleViewportResize}
              onVisiblePage={handleVisiblePage}
              onToolChange={changeTool}
              onSelectAnnotation={selectAnnotation}
              onClearSelection={clearSelection}
              onBeginChange={checkpoint}
              onAnnotationPatch={patchAnnotation}
              onCreateAnnotation={addAnnotation}
              onTextChange={handleTextChange}
              onFinishEditing={finishEditing}
              onEditingChange={(id) => setEditingId(id)}
              onRequestRewrite={handleRequestRewrite}
              onRequestRemoveImage={handleRequestRemoveImage}
              onNavigatePage={navigateToIndex}
              onZoomIn={zoomIn}
              onZoomOut={zoomOut}
              onFitPage={fitPage}
              onActualSize={actualSize}
            />
            <Inspector
              docInfo={docInfo}
              pages={pages}
              annotations={annotations}
              currentPage={currentPage}
              currentPageIndex={currentIndex}
              activeToolDef={activeToolDef}
              selectedAnnotation={selectedAnnotation}
              onDeselect={clearSelection}
              onPatchSelected={patchSelected}
              onDeleteSelected={deleteSelected}
              onDuplicateSelected={duplicateSelected}
              onPageAction={handlePageAction}
              onSelectRecord={selectRecord}
              onStartRewrite={() => changeTool('rewrite')}
              onInsertImage={() => imageInputRef.current?.click()}
            />
          </>
        ) : fatalError && !busy ? (
          <div className="fatal-screen">
            <span className="fatal-icon">
              <BookOpenText size={28} strokeWidth={1.7} />
            </span>
            <span className="modal-eyebrow">SOMETHING WENT WRONG</span>
            <h2>{t('文档没能打开')}</h2>
            <p>{fatalError}</p>
            <div className="fatal-actions">
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => window.location.reload()}
              >
                {t('重新加载')}
              </button>
              <button type="button" className="btn btn-outline" onClick={openFilePicker}>
                <FolderOpen size={15} strokeWidth={1.9} />
                {t('选择本地 PDF')}
              </button>
            </div>
          </div>
        ) : null}
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf,application/pdf"
        className="visually-hidden"
        onChange={handleFileInput}
        aria-label={t('选择 PDF 文件')}
        tabIndex={-1}
      />
      <input
        ref={imageInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif,image/bmp,image/svg+xml,image/avif"
        className="visually-hidden"
        onChange={handleImageInput}
        aria-label={t('选择要插入的图片')}
        tabIndex={-1}
      />

      {busy && (
        <div
          className={`busy-cover ${docInfo ? 'is-overlay' : ''}`}
          role="status"
          aria-live="polite"
        >
          <div className="busy-card">
            <span className="busy-mark">
              <BookOpenText size={25} strokeWidth={2} />
            </span>
            <strong className="busy-name">{t('页间')}</strong>
            <div className="busy-progress">
              <span className="spinner" aria-hidden="true" />
              {busy.label}
            </div>
          </div>
        </div>
      )}

      {dragging && (
        <div className="drop-overlay">
          <div className="drop-card">
            <span className="drop-icon">
              <UploadCloud size={30} strokeWidth={1.7} />
            </span>
            <h2>{t('松开鼠标，添加到编辑器')}</h2>
            <p>{t('PDF 会作为新文档打开，图片会插入当前页 · 文件仅在本机处理')}</p>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast toast-${toast.tone}`} role="status" key={toast.id}>
          <span className="toast-icon">
            {toast.tone === 'error' ? (
              <TriangleAlert size={16} strokeWidth={2} />
            ) : toast.tone === 'info' ? (
              <Info size={16} strokeWidth={2} />
            ) : (
              <Check size={16} strokeWidth={2.4} />
            )}
          </span>
          <span className="toast-message">{toast.message}</span>
          <button
            type="button"
            className="toast-close"
            onClick={() => setToast(null)}
            aria-label={t('关闭提示')}
          >
            <X size={14} />
          </button>
        </div>
      )}

      {modal === 'export' && docInfo && (
        <ExportModal
          docInfo={docInfo}
          pagesCount={pages.length}
          annotationCount={totalAnnotations}
          onClose={() => setModal(null)}
          onExport={handleExport}
        />
      )}
      {modal === 'shortcuts' && <ShortcutsModal onClose={() => setModal(null)} />}
      {rewriteDraft && (
        <RewriteTextModal
          draft={rewriteDraft}
          pageNumber={
            pages.findIndex((page) => page.id === rewriteDraft.pageId) + 1
          }
          onClose={() => setRewriteDraft(null)}
          onApply={applyRewrite}
          applying={rewriteApplying}
        />
      )}
      {confirm && (
        <ConfirmModal
          title={confirm.title}
          message={confirm.message}
          confirmLabel={confirm.confirmLabel}
          onConfirm={confirm.onConfirm}
          onCancel={() => setConfirm(null)}
        />
      )}
    </div>
  );
}

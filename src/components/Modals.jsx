import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bold,
  Check,
  Download,
  FileText,
  Keyboard,
  LoaderCircle,
  ShieldCheck,
  TextCursorInput,
  TriangleAlert,
  X,
} from 'lucide-react';
import {
  FONT_OPTIONS,
  TEXT_COLORS,
  TOOL_DEFS,
  fontCss,
} from '../lib/annotations.js';

function ModalShell({ children, onClose, locked = false, width = 460, labelId }) {
  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !locked) onClose();
      }}
    >
      <div
        className="modal"
        style={{ width }}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelId}
      >
        {children}
      </div>
    </div>
  );
}

export function ExportModal({
  docInfo,
  pagesCount,
  annotationCount,
  onClose,
  onExport,
}) {
  const initialName = useMemo(() => {
    const base = String(docInfo?.name || docInfo?.title || '未命名文档').replace(/\.pdf$/i, '');
    return `${base}-已编辑`;
  }, [docInfo]);
  const [name, setName] = useState(initialName);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState('');
  const inputRef = useRef(null);

  useEffect(() => {
    const input = inputRef.current;
    if (!input) return;
    input.focus();
    input.select();
  }, []);

  const handleExport = async () => {
    if (exporting) return;
    const clean = name.trim().replace(/\.pdf$/i, '') || initialName;
    setError('');
    setExporting(true);
    try {
      const result = await onExport(`${clean}.pdf`);
      if (result?.ok) {
        onClose();
      } else {
        setError(result?.error || '导出没有完成，请稍后重试。');
        setExporting(false);
      }
    } catch (err) {
      setError(err?.message || '导出没有完成，请稍后重试。');
      setExporting(false);
    }
  };

  return (
    <ModalShell onClose={onClose} locked={exporting} width={484} labelId="export-modal-title">
      <button
        type="button"
        className="modal-close"
        onClick={onClose}
        disabled={exporting}
        aria-label="关闭导出窗口"
      >
        <X size={18} />
      </button>

      <div className="export-hero">
        <div className="export-art" aria-hidden="true">
          <span className="export-sheet export-sheet-back" />
          <span className="export-sheet export-sheet-mid" />
          <span className="export-sheet export-sheet-front">
            <span className="export-sheet-band" />
            <FileText size={25} strokeWidth={1.7} />
            <span className="export-sheet-lines">
              <i />
              <i />
              <i />
            </span>
          </span>
          <span className="export-check">
            <Check size={14} strokeWidth={2.8} />
          </span>
        </div>
        <span className="modal-eyebrow">READY TO EXPORT</span>
        <h2 id="export-modal-title">导出一份完整的 PDF</h2>
        <p>保留原文档的全部页面，并将你的修改以矢量方式合入其中。</p>
      </div>

      <div className="export-summary">
        <div>
          <strong>{pagesCount}</strong>
          <span>页文档</span>
        </div>
        <i aria-hidden="true" />
        <div>
          <strong>{annotationCount}</strong>
          <span>处标注</span>
        </div>
        <i aria-hidden="true" />
        <div>
          <strong>本机</strong>
          <span>直接生成</span>
        </div>
      </div>

      <label className="field-label" htmlFor="export-filename">
        文件名
      </label>
      <div className="filename-field">
        <FileText size={16} strokeWidth={1.8} aria-hidden="true" />
        <input
          ref={inputRef}
          id="export-filename"
          value={name}
          onChange={(event) => setName(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault();
              handleExport();
            }
          }}
          disabled={exporting}
          spellCheck={false}
          aria-label="导出文件名"
        />
        <span className="filename-ext">.pdf</span>
      </div>

      <ul className="export-checks">
        <li>
          <Check size={14} strokeWidth={2.4} />
          页面顺序、旋转与增删都会保留
        </li>
        <li>
          <Check size={14} strokeWidth={2.4} />
          文字、高亮、图形与手绘全部合入 PDF
        </li>
        <li>
          <Check size={14} strokeWidth={2.4} />
          导出后仍可继续编辑，文件不会离开本机
        </li>
      </ul>

      {error && (
        <div className="modal-error" role="alert">
          <TriangleAlert size={15} strokeWidth={2} />
          <span>{error}</span>
        </div>
      )}

      <div className="modal-actions">
        <button
          type="button"
          className="btn btn-outline"
          onClick={onClose}
          disabled={exporting}
        >
          取消
        </button>
        <button
          type="button"
          className="btn btn-primary modal-primary"
          onClick={handleExport}
          disabled={exporting || !name.trim()}
        >
          {exporting ? (
            <>
              <LoaderCircle className="spin" size={16} />
              正在生成…
            </>
          ) : (
            <>
              <Download size={16} strokeWidth={2.1} />
              导出并下载
            </>
          )}
        </button>
      </div>
      {exporting && (
        <p className="export-progress" role="status">
          正在准备字体并写入页面，较大文档可能需要几秒…
        </p>
      )}
    </ModalShell>
  );
}

const SHORTCUT_GROUPS = [
  {
    title: '工具',
    items: TOOL_DEFS.map((tool) => ({ label: tool.label, keys: [tool.shortcut] })),
  },
  {
    title: '常用操作',
    items: [
      { label: '撤销', keys: ['Ctrl', 'Z'] },
      { label: '重做', keys: ['Ctrl', 'Shift', 'Z'] },
      { label: '删除所选标注', keys: ['Delete'] },
      { label: '取消选择 / 退出工具', keys: ['Esc'] },
      { label: '导出 PDF', keys: ['Ctrl', 'S'] },
    ],
  },
  {
    title: '缩放与阅读',
    items: [
      { label: '放大', keys: ['+'] },
      { label: '缩小', keys: ['−'] },
      { label: '适合页面', keys: ['0'] },
      { label: '实际大小 100%', keys: ['1'] },
    ],
  },
];

export function ShortcutsModal({ onClose }) {
  return (
    <ModalShell onClose={onClose} width={650} labelId="shortcuts-modal-title">
      <button type="button" className="modal-close" onClick={onClose} aria-label="关闭快捷键窗口">
        <X size={18} />
      </button>
      <div className="shortcuts-head">
        <span className="shortcuts-icon">
          <Keyboard size={22} strokeWidth={1.8} />
        </span>
        <div>
          <span className="modal-eyebrow">SHORTCUTS</span>
          <h2 id="shortcuts-modal-title">让双手留在键盘上</h2>
          <p>这些快捷键可以帮你更快地完成日常编辑。</p>
        </div>
      </div>

      <div className="shortcut-grid">
        {SHORTCUT_GROUPS.map((group) => (
          <div className="shortcut-group" key={group.title}>
            <h3>{group.title}</h3>
            {group.items.map((item) => (
              <div className="shortcut-row" key={item.label}>
                <span>{item.label}</span>
                <span className="keys">
                  {item.keys.map((key) => (
                    <kbd key={key}>{key}</kbd>
                  ))}
                </span>
              </div>
            ))}
          </div>
        ))}
        <div className="shortcut-tips">
          <span className="shortcut-tips-icon">
            <ShieldCheck size={17} strokeWidth={1.8} />
          </span>
          <div>
            <strong>几个顺手的操作</strong>
            <p>双击文字可直接修改内容；选中标注后拖动可移动，拖动边缘控制点可缩放。</p>
          </div>
        </div>
      </div>
    </ModalShell>
  );
}

export function ConfirmModal({
  title,
  message,
  confirmLabel = '继续',
  cancelLabel = '取消',
  tone = 'warning',
  onConfirm,
  onCancel,
}) {
  return (
    <ModalShell onClose={onCancel} width={430} labelId="confirm-modal-title">
      <div className={`confirm-icon confirm-icon-${tone}`}>
        <TriangleAlert size={21} strokeWidth={1.9} />
      </div>
      <h2 id="confirm-modal-title" className="confirm-title">
        {title}
      </h2>
      <p className="confirm-message">{message}</p>
      <div className="modal-actions">
        <button type="button" className="btn btn-outline" onClick={onCancel}>
          {cancelLabel}
        </button>
        <button type="button" className="btn btn-primary modal-primary" onClick={onConfirm}>
          {confirmLabel}
        </button>
      </div>
    </ModalShell>
  );
}

export function RewriteTextModal({ draft, pageNumber, onClose, onApply, applying = false }) {
  const { block, background, textColor } = draft;
  const [text, setText] = useState(block.text);
  const [fontFamily, setFontFamily] = useState('sans');
  const [bold, setBold] = useState(block.fontSize >= 16);
  const [color, setColor] = useState(textColor || '#1D1E1C');
  const [autoFit, setAutoFit] = useState(true);
  const areaRef = useRef(null);
  const customColor = !TEXT_COLORS.some(
    (option) => option.value.toLowerCase() === String(color).toLowerCase(),
  );

  useEffect(() => {
    const area = areaRef.current;
    if (!area) return;
    area.focus();
    area.select();
  }, []);

  const submit = async () => {
    if (applying) return;
    await onApply({ text, fontFamily, bold, color, autoFit });
  };
  const close = () => {
    if (!applying) onClose();
  };

  return (
    <ModalShell onClose={close} locked={applying} width={566} labelId="rewrite-modal-title">
      <button
        type="button"
        className="modal-close"
        onClick={close}
        disabled={applying}
        aria-label="关闭改写窗口"
      >
        <X size={18} />
      </button>
      <div className="rewrite-head">
        <span className="rewrite-head-icon">
          <TextCursorInput size={22} strokeWidth={1.8} />
        </span>
        <div>
          <span className="modal-eyebrow">EDIT ORIGINAL TEXT</span>
          <h2 id="rewrite-modal-title">改写原文</h2>
          <p>从 PDF 内容流里删除这行原字，再写入真正可搜索的新文字。</p>
        </div>
      </div>

      <div className="rewrite-original">
        <span>原文</span>
        <p>{block.text}</p>
      </div>

      <label className="field-label" htmlFor="rewrite-text">
        替换为
      </label>
      <textarea
        id="rewrite-text"
        ref={areaRef}
        className="rewrite-textarea"
        value={text}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
            event.preventDefault();
            submit();
          }
        }}
        placeholder="输入新的文字；留空可移除这行文字"
        rows={3}
        spellCheck={false}
      />
      <p className="rewrite-meta">
        第 {pageNumber} 页 · 原字号约 {block.fontSize.toFixed(1)} pt · 文字颜色取自原位置
      </p>

      <div className="property-row rewrite-font-row">
        <span className="property-label">字体</span>
        <div className="property-control rewrite-font-controls">
          <div className="select-wrap">
            <select
              className="select-control"
              value={fontFamily}
              onChange={(event) => setFontFamily(event.target.value)}
              aria-label="替换文字字体"
            >
              {FONT_OPTIONS.map((font) => (
                <option key={font.value} value={font.value}>
                  {font.label}
                </option>
              ))}
            </select>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="m6 9 6 6 6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <button
            type="button"
            className={`format-btn ${bold ? 'is-active' : ''}`}
            onClick={() => setBold((value) => !value)}
            aria-label="加粗替换文字"
            aria-pressed={bold}
            title="加粗"
          >
            <Bold size={15} strokeWidth={2.2} />
          </button>
        </div>
      </div>
      <div className="property-row rewrite-color-row">
        <span className="property-label">文字颜色</span>
        <div className="property-control">
          <div className="swatch-row">
            {customColor && (
              <button
                type="button"
                className="swatch is-active"
                style={{ backgroundColor: color }}
                onClick={() => setColor(textColor || color)}
                title={`原稿色 ${color}`}
                aria-label="使用原稿文字颜色"
                aria-pressed="true"
              />
            )}
            {TEXT_COLORS.map((option) => (
              <button
                type="button"
                key={option.name}
                className={`swatch ${option.value.toLowerCase() === String(color).toLowerCase() ? 'is-active' : ''}`}
                style={{ backgroundColor: option.value }}
                onClick={() => setColor(option.value)}
                title={option.name}
                aria-label={option.name}
                aria-pressed={option.value.toLowerCase() === String(color).toLowerCase()}
              />
            ))}
          </div>
        </div>
      </div>

      <label className="rewrite-autofit">
        <input
          type="checkbox"
          checked={autoFit}
          onChange={(event) => setAutoFit(event.target.checked)}
        />
        <span>
          <strong>自动适配原位置</strong>
          <small>新文字更长时自动缩小字号，必要时向下换行</small>
        </span>
      </label>

      <div className="rewrite-preview" style={{ backgroundColor: background }}>
        <span className="rewrite-preview-label">预览</span>
        <p
          style={{
            fontFamily: fontCss(fontFamily),
            fontWeight: bold ? 700 : 400,
            color,
            fontSize: Math.min(22, Math.max(12, block.fontSize * 1.1)),
          }}
        >
          {text || '（留空则只移除原文）'}
        </p>
      </div>

      <p className="rewrite-note">
        应用后，旧文字会从内容流与文本层中真正移除，旧字不再可搜索或复制；新文字会写入 PDF 并嵌入字体。
        操作可撤销，导出后仍然是可搜索、可复制的文字。留空则只删除原文。扫描图片或受保护文件无法提取文字。
      </p>

      <div className="modal-actions">
        <button type="button" className="btn btn-outline" onClick={close} disabled={applying}>
          取消
        </button>
        <button type="button" className="btn btn-primary modal-primary" onClick={submit} disabled={applying}>
          {applying ? (
            <LoaderCircle className="spin" size={16} />
          ) : (
            <Check size={16} strokeWidth={2.3} />
          )}
          {applying ? '正在改写…' : '应用修改'}
        </button>
      </div>
    </ModalShell>
  );
}

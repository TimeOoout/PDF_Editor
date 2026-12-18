import { useLayoutEffect, useRef } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowUp,
  Bold,
  ChevronDown,
  Circle,
  Copy,
  FilePlus2,
  Hand,
  Highlighter,
  Image as ImageIcon,
  ImageMinus,
  ImagePlus,
  Minus,
  MousePointer2,
  PenLine,
  Plus,
  RotateCw,
  ShieldCheck,
  Sparkles,
  Square,
  StickyNote,
  TextCursorInput,
  Trash2,
  Type,
  X,
} from 'lucide-react';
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
  annotationSummary,
  getPageDisplaySize,
} from '../lib/annotations.js';

const TYPE_ICONS = {
  text: Type,
  textEdit: TextCursorInput,
  image: ImageIcon,
  highlight: Highlighter,
  shape: Square,
  draw: PenLine,
  note: StickyNote,
};

const TOOL_ICONS = {
  select: MousePointer2,
  hand: Hand,
  text: Type,
  image: ImagePlus,
  highlight: Highlighter,
  rewrite: TextCursorInput,
  removeImage: ImageMinus,
  pen: PenLine,
  shape: Square,
  note: StickyNote,
};

function AutoTextarea({ value, onChange, placeholder, label, maxHeight = 190 }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, maxHeight)}px`;
    el.style.overflowY = el.scrollHeight > maxHeight ? 'auto' : 'hidden';
  }, [value, maxHeight]);
  return (
    <textarea
      ref={ref}
      className="inspector-textarea"
      value={value}
      onChange={(event) => onChange(event.target.value)}
      placeholder={placeholder}
      aria-label={label}
      spellCheck={false}
      rows={1}
    />
  );
}

function ColorSwatches({ colors, value, onChange, allowNone = false }) {
  return (
    <div className="swatch-row">
      {colors.map((color) => {
        const active = color.value === value;
        const isNone = allowNone && color.value === null;
        return (
          <button
            type="button"
            key={color.name}
            className={`swatch ${active ? 'is-active' : ''} ${isNone ? 'is-none' : ''}`}
            style={!isNone ? { backgroundColor: color.value } : undefined}
            onClick={() => onChange(color.value)}
            title={color.name}
            aria-label={color.name}
            aria-pressed={active}
          >
            {isNone && <span className="swatch-slash" aria-hidden="true" />}
          </button>
        );
      })}
    </div>
  );
}

function Segmented({ children, label }) {
  return (
    <div className="segmented" role="group" aria-label={label}>
      {children}
    </div>
  );
}

function PropertyRow({ label, children }) {
  return (
    <div className="property-row">
      <span className="property-label">{label}</span>
      <div className="property-control">{children}</div>
    </div>
  );
}

function SelectedInspector({
  annotation,
  pageNumber,
  onPatch,
  onDelete,
  onDuplicate,
  onDeselect,
}) {
  const a = annotation;
  const Icon = TYPE_ICONS[a.type] || Sparkles;
  const patch = (value, options = {}) => onPatch(value, options);
  const textKey = `text:${a.id}`;
  const isTextLike = a.type === 'text' || a.type === 'textEdit';
  const fontSizeStep = a.type === 'textEdit' ? 1 : 2;
  const minFontSize = a.type === 'textEdit' ? 6 : 10;
  const formatFontSize = (value) =>
    Number.isInteger(value) ? value : Number(value).toFixed(1);

  return (
    <>
      <div className="selected-banner">
        <span className="selected-type-icon">
          <Icon size={19} strokeWidth={1.9} />
        </span>
        <div className="selected-banner-text">
          <strong>{ANNOTATION_LABELS[a.type]}</strong>
          <span>第 {pageNumber} 页 · 可直接在页面拖动</span>
        </div>
      </div>

      {a.type === 'image' && (
        <section className="inspector-section image-section">
          <div className="image-preview-card">
            <img src={a.src} alt={a.name || '插入的图片'} />
          </div>
          <div className="image-meta-row">
            <strong title={a.name}>{a.name || '插入的图片'}</strong>
            <span>
              {a.naturalWidth || '—'} × {a.naturalHeight || '—'} px
            </span>
          </div>
        </section>
      )}

      {(a.type === 'text' || a.type === 'textEdit' || a.type === 'note') && (
        <section className="inspector-section">
          <div className="section-heading">
            <span>{a.type === 'textEdit' ? '替换文字' : '内容'}</span>
            {a.type === 'text' && <small>也支持双击页面文字直接编辑</small>}
            {a.type === 'textEdit' && <small>实时更新到页面</small>}
          </div>
          <AutoTextarea
            value={a.text}
            onChange={(value) => patch({ text: value }, { coalesceKey: textKey })}
            placeholder={
              a.type === 'text'
                ? '输入要添加到页面上的文字…'
                : a.type === 'textEdit'
                  ? '输入替换后的文字，留空则移除这行…'
                  : '写下你的批注…'
            }
            label={a.type === 'text' ? '文字内容' : a.type === 'textEdit' ? '替换文字' : '便签内容'}
            maxHeight={a.type === 'note' ? 150 : 220}
          />
        </section>
      )}

      <section className="inspector-section">
        <div className="section-heading">
          <span>样式</span>
        </div>

        {isTextLike && (
          <>
            <PropertyRow label="字体">
              <div className="select-wrap">
                <select
                  className="select-control"
                  value={a.fontFamily}
                  onChange={(event) => patch({ fontFamily: event.target.value })}
                  aria-label="字体"
                >
                  {FONT_OPTIONS.map((font) => (
                    <option key={font.value} value={font.value}>
                      {font.label}
                    </option>
                  ))}
                </select>
                <ChevronDown size={14} strokeWidth={2} aria-hidden="true" />
              </div>
            </PropertyRow>
            <PropertyRow label="字号">
              <div className="stepper">
                <button
                  type="button"
                  onClick={() => patch({ fontSize: Math.max(minFontSize, a.fontSize - fontSizeStep) })}
                  disabled={a.fontSize <= minFontSize}
                  aria-label="减小字号"
                >
                  <Minus size={14} />
                </button>
                <span className="stepper-value">{formatFontSize(a.fontSize)}</span>
                <button
                  type="button"
                  onClick={() => patch({ fontSize: Math.min(96, a.fontSize + fontSizeStep) })}
                  disabled={a.fontSize >= 96}
                  aria-label="增大字号"
                >
                  <Plus size={14} />
                </button>
              </div>
            </PropertyRow>
            <PropertyRow label="字重与对齐">
              <div className="text-format-row">
                <button
                  type="button"
                  className={`format-btn ${a.bold ? 'is-active' : ''}`}
                  onClick={() => patch({ bold: !a.bold })}
                  aria-label="加粗"
                  aria-pressed={a.bold}
                  title="加粗"
                >
                  <Bold size={15} strokeWidth={2.2} />
                </button>
                <div className="align-group" role="group" aria-label="文字对齐">
                  {[
                    ['left', AlignLeft, '左对齐'],
                    ['center', AlignCenter, '居中'],
                    ['right', AlignRight, '右对齐'],
                  ].map(([value, AlignIcon, label]) => (
                    <button
                      type="button"
                      key={value}
                      className={`format-btn ${a.align === value ? 'is-active' : ''}`}
                      onClick={() => patch({ align: value })}
                      aria-label={label}
                      aria-pressed={a.align === value}
                      title={label}
                    >
                      <AlignIcon size={15} strokeWidth={2} />
                    </button>
                  ))}
                </div>
              </div>
            </PropertyRow>
            <PropertyRow label="文字颜色">
              <ColorSwatches
                colors={
                  TEXT_COLORS.some(
                    (option) => option.value.toLowerCase() === String(a.color).toLowerCase(),
                  )
                    ? TEXT_COLORS
                    : [{ name: '原稿色', value: a.color }, ...TEXT_COLORS]
                }
                value={a.color}
                onChange={(color) => patch({ color })}
              />
            </PropertyRow>
            {a.type === 'textEdit' && (
              <div className="rewrite-cover-row">
                <span>覆盖底色</span>
                <span
                  className="rewrite-cover-chip"
                  style={{ backgroundColor: a.background }}
                  title={a.background}
                />
                <code>{a.background}</code>
              </div>
            )}
          </>
        )}

        {a.type === 'image' && (
          <PropertyRow label="不透明度">
            <div className="range-row">
              <input
                type="range"
                min="0.2"
                max="1"
                step="0.05"
                value={a.opacity ?? 1}
                onChange={(event) =>
                  patch(
                    { opacity: Number(event.target.value) },
                    { coalesceKey: `opacity:${a.id}` },
                  )
                }
                aria-label="图片不透明度"
              />
              <span className="range-value">{Math.round((a.opacity ?? 1) * 100)}%</span>
            </div>
          </PropertyRow>
        )}

        {a.type === 'highlight' && (
          <>
            <PropertyRow label="荧光色">
              <ColorSwatches
                colors={HIGHLIGHT_COLORS}
                value={a.color}
                onChange={(color) => patch({ color })}
              />
            </PropertyRow>
            <PropertyRow label="不透明度">
              <div className="range-row">
                <input
                  type="range"
                  min="0.2"
                  max="0.8"
                  step="0.05"
                  value={a.opacity ?? 0.55}
                  onChange={(event) =>
                    patch(
                      { opacity: Number(event.target.value) },
                      { coalesceKey: `opacity:${a.id}` },
                    )
                  }
                  aria-label="高亮不透明度"
                />
                <span className="range-value">{Math.round((a.opacity ?? 0.55) * 100)}%</span>
              </div>
            </PropertyRow>
          </>
        )}

        {a.type === 'shape' && (
          <>
            <PropertyRow label="形状">
              <Segmented label="形状">
                <button
                  type="button"
                  className={a.shape === 'rect' ? 'is-active' : ''}
                  onClick={() => patch({ shape: 'rect' })}
                  aria-pressed={a.shape === 'rect'}
                >
                  <Square size={14} strokeWidth={2} />
                  矩形
                </button>
                <button
                  type="button"
                  className={a.shape === 'ellipse' ? 'is-active' : ''}
                  onClick={() => patch({ shape: 'ellipse' })}
                  aria-pressed={a.shape === 'ellipse'}
                >
                  <Circle size={14} strokeWidth={2} />
                  椭圆
                </button>
              </Segmented>
            </PropertyRow>
            <PropertyRow label="线条颜色">
              <ColorSwatches
                colors={SHAPE_STROKES}
                value={a.stroke}
                onChange={(stroke) => patch({ stroke })}
              />
            </PropertyRow>
            <PropertyRow label="线条粗细">
              <Segmented label="线条粗细">
                {[1, 2, 4].map((width) => (
                  <button
                    type="button"
                    key={width}
                    className={a.strokeWidth === width ? 'is-active' : ''}
                    onClick={() => patch({ strokeWidth: width })}
                    aria-pressed={a.strokeWidth === width}
                  >
                    {width} pt
                  </button>
                ))}
              </Segmented>
            </PropertyRow>
            <PropertyRow label="填充颜色">
              <ColorSwatches
                colors={SHAPE_FILLS}
                value={a.fill}
                onChange={(fill) => patch({ fill })}
                allowNone
              />
            </PropertyRow>
          </>
        )}

        {a.type === 'draw' && (
          <>
            <PropertyRow label="笔触颜色">
              <ColorSwatches
                colors={PEN_COLORS}
                value={a.color}
                onChange={(color) => patch({ color })}
              />
            </PropertyRow>
            <PropertyRow label="笔触粗细">
              <Segmented label="笔触粗细">
                {[2, 3, 5, 8].map((width) => (
                  <button
                    type="button"
                    key={width}
                    className={a.strokeWidth === width ? 'is-active' : ''}
                    onClick={() => patch({ strokeWidth: width })}
                    aria-pressed={a.strokeWidth === width}
                  >
                    <span
                      className="stroke-dot"
                      style={{ width: Math.max(4, width + 2), height: Math.max(4, width + 2) }}
                    />
                  </button>
                ))}
              </Segmented>
            </PropertyRow>
          </>
        )}

        {a.type === 'note' && (
          <PropertyRow label="便签颜色">
            <div className="note-swatch-row">
              {NOTE_COLORS.map((note) => {
                const active = note.value === a.color;
                return (
                  <button
                    type="button"
                    key={note.name}
                    className={`note-swatch ${active ? 'is-active' : ''}`}
                    style={{ backgroundColor: note.value }}
                    onClick={() => patch({ color: note.value, accent: note.accent })}
                    title={note.name}
                    aria-label={note.name}
                    aria-pressed={active}
                  >
                    <span style={{ backgroundColor: note.accent }} />
                  </button>
                );
              })}
            </div>
          </PropertyRow>
        )}
      </section>

      <div className="inspector-actions">
        <button type="button" className="btn btn-outline" onClick={onDuplicate}>
          <Copy size={15} strokeWidth={1.9} />
          复制一份
        </button>
        <button type="button" className="btn btn-danger-ghost" onClick={onDelete}>
          <Trash2 size={15} strokeWidth={1.9} />
          删除
        </button>
      </div>

      <button type="button" className="deselect-link" onClick={onDeselect}>
        <X size={13} />
        取消选择，返回页面操作
      </button>
    </>
  );
}

function Overview({
  docInfo,
  pages,
  annotations,
  currentPage,
  currentPageIndex,
  activeToolDef,
  onPageAction,
  onSelectRecord,
  onStartRewrite,
  onInsertImage,
}) {
  const totalAnnotations = pages.reduce(
    (total, page) => total + (annotations[page.id] || []).length,
    0,
  );
  const dims = getPageDisplaySize(currentPage);
  const isPortrait = dims.height >= dims.width;
  const ToolIcon = TOOL_ICONS[activeToolDef.id] || MousePointer2;
  const records = [];
  pages.forEach((page, pageIndex) => {
    (annotations[page.id] || []).forEach((annotation) => {
      records.push({ annotation, pageId: page.id, pageNumber: pageIndex + 1 });
    });
  });

  return (
    <>
      {activeToolDef.id !== 'select' && (
        <div className="tool-hint-card">
          <span className="tool-hint-icon">
            <ToolIcon size={18} strokeWidth={1.9} />
          </span>
          <div>
            <strong>{activeToolDef.label}工具</strong>
            <p>{activeToolDef.hint}</p>
          </div>
          <kbd>{activeToolDef.shortcut}</kbd>
        </div>
      )}

      <div className="doc-card">
        <div className="doc-card-top">
          <div>
            <span className="card-eyebrow">CURRENT DOCUMENT</span>
            <h3 title={docInfo?.title}>{docInfo?.title || '未命名文档'}</h3>
          </div>
          <span className="page-tile">P.{String(currentPageIndex + 1).padStart(2, '0')}</span>
        </div>
        <div className="doc-card-stats">
          <div>
            <span>页数</span>
            <strong>{pages.length}</strong>
          </div>
          <div>
            <span>标注</span>
            <strong>{totalAnnotations}</strong>
          </div>
          <div>
            <span>页面</span>
            <strong>{isPortrait ? '纵向' : '横向'}</strong>
          </div>
        </div>
        <div className="doc-card-foot">
          {Math.round(dims.width)} × {Math.round(dims.height)} pt · 全部处理均在本机完成
        </div>
      </div>

      <section className="inspector-section quick-insert-section">
        <div className="section-heading">
          <span>编辑内容</span>
          <small>改字 · 换图</small>
        </div>
        <div className="quick-inserts">
          <button
            type="button"
            className="quick-insert-btn"
            onClick={onStartRewrite}
            title="点击页面上的已有文字：真正删除原字并写回可搜索的新文字"
          >
            <span className="quick-insert-icon">
              <TextCursorInput size={18} strokeWidth={1.9} />
            </span>
            <span>
              <strong>改写原文</strong>
              <small>真删原字</small>
            </span>
          </button>
          <button
            type="button"
            className="quick-insert-btn"
            onClick={onInsertImage}
            title="选择图片并插入当前页面"
          >
            <span className="quick-insert-icon">
              <ImagePlus size={18} strokeWidth={1.9} />
            </span>
            <span>
              <strong>插入图片</strong>
              <small>PNG · JPG · WebP</small>
            </span>
          </button>
        </div>
      </section>

      <section className="inspector-section">
        <div className="section-heading">
          <span>页面操作</span>
          <small>第 {currentPageIndex + 1} 页</small>
        </div>
        <div className="page-ops">
          <button
            type="button"
            className="page-op"
            onClick={() => onPageAction('move-up')}
            disabled={currentPageIndex === 0}
            title="将当前页上移"
          >
            <ArrowUp size={17} strokeWidth={1.9} />
            <span>上移</span>
          </button>
          <button
            type="button"
            className="page-op"
            onClick={() => onPageAction('move-down')}
            disabled={currentPageIndex === pages.length - 1}
            title="将当前页下移"
          >
            <ArrowDown size={17} strokeWidth={1.9} />
            <span>下移</span>
          </button>
          <button
            type="button"
            className="page-op"
            onClick={() => onPageAction('rotate')}
            title="将当前页顺时针旋转 90°（同时旋转标注）"
          >
            <RotateCw size={17} strokeWidth={1.9} />
            <span>旋转</span>
          </button>
          <button
            type="button"
            className="page-op"
            onClick={() => onPageAction('duplicate')}
            title="复制当前页及其中的标注"
          >
            <Copy size={17} strokeWidth={1.9} />
            <span>复制</span>
          </button>
          <button
            type="button"
            className="page-op"
            onClick={() => onPageAction('add-blank')}
            title="在当前页后添加空白页"
          >
            <FilePlus2 size={17} strokeWidth={1.9} />
            <span>空白页</span>
          </button>
          <button
            type="button"
            className="page-op page-op-danger"
            onClick={() => onPageAction('delete')}
            disabled={pages.length <= 1}
            title="删除当前页"
          >
            <Trash2 size={17} strokeWidth={1.9} />
            <span>删除</span>
          </button>
        </div>
      </section>

      <section className="inspector-section edits-section">
        <div className="section-heading">
          <span>编辑记录</span>
          <span className="count-badge">{records.length}</span>
        </div>
        {records.length === 0 ? (
          <div className="empty-edits">
            <span className="empty-art">
              <Sparkles size={20} strokeWidth={1.6} />
            </span>
            <strong>页面还很干净</strong>
            <p>从上方选择文字、高亮或画笔，在页面上留下第一处标注。</p>
          </div>
        ) : (
          <div className="record-list">
            {records.map(({ annotation, pageId, pageNumber }) => {
              const RecordIcon = TYPE_ICONS[annotation.type] || Sparkles;
              return (
                <button
                  type="button"
                  key={annotation.id}
                  className="record-item"
                  onClick={() => onSelectRecord(pageId, annotation.id)}
                  title="定位并编辑这处标注"
                >
                  <span className={`record-icon record-icon-${annotation.type}`}>
                    <RecordIcon size={14} strokeWidth={2} />
                  </span>
                  <span className="record-copy">
                    <strong>{annotationSummary(annotation).replace(/\s+/g, ' ').slice(0, 30)}</strong>
                    <span>{ANNOTATION_LABELS[annotation.type]}</span>
                  </span>
                  <span className="record-page">P.{pageNumber}</span>
                </button>
              );
            })}
          </div>
        )}
      </section>

      <div className="inspector-footnote">
        <ShieldCheck size={15} strokeWidth={1.8} />
        <p>所有编辑都在浏览器内完成，文件不会离开你的设备。记得导出 PDF 保存修改。</p>
      </div>
    </>
  );
}

export default function Inspector({
  docInfo,
  pages,
  annotations,
  currentPage,
  currentPageIndex,
  activeToolDef,
  selectedAnnotation,
  onDeselect,
  onPatchSelected,
  onDeleteSelected,
  onDuplicateSelected,
  onPageAction,
  onSelectRecord,
  onStartRewrite,
  onInsertImage,
}) {
  const selectedPageNumber = selectedAnnotation
    ? pages.findIndex((page) => page.id === selectedAnnotation.pageId) + 1
    : 0;

  return (
    <aside className="inspector" aria-label="属性与页面面板">
      <div className="inspector-head">
        <div>
          <span className="inspector-eyebrow">INSPECTOR</span>
          <h2>{selectedAnnotation ? '标注属性' : '文档与页面'}</h2>
        </div>
        {selectedAnnotation ? (
          <button
            type="button"
            className="icon-btn"
            onClick={onDeselect}
            title="取消选择（Esc）"
            aria-label="取消选择"
          >
            <X size={17} strokeWidth={1.9} />
          </button>
        ) : (
          <span className="inspector-pill">第 {currentPageIndex + 1} 页</span>
        )}
      </div>
      <div className="inspector-scroll">
        {selectedAnnotation ? (
          <SelectedInspector
            annotation={selectedAnnotation.annotation}
            pageNumber={selectedPageNumber}
            onPatch={onPatchSelected}
            onDelete={onDeleteSelected}
            onDuplicate={onDuplicateSelected}
            onDeselect={onDeselect}
          />
        ) : (
          <Overview
            docInfo={docInfo}
            pages={pages}
            annotations={annotations}
            currentPage={currentPage}
            currentPageIndex={currentPageIndex}
            activeToolDef={activeToolDef}
            onPageAction={onPageAction}
            onSelectRecord={onSelectRecord}
            onStartRewrite={onStartRewrite}
            onInsertImage={onInsertImage}
          />
        )}
      </div>
    </aside>
  );
}

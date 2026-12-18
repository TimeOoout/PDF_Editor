import {
  BookOpenText,
  Download,
  FileText,
  FolderOpen,
  Keyboard,
  Redo2,
  Undo2,
} from 'lucide-react';

export default function TopBar({
  docInfo,
  currentIndex,
  totalPages,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onOpen,
  onExport,
  onHelp,
  onOpenSample,
  busy,
}) {
  return (
    <header className="topbar">
      <button
        type="button"
        className="brand-panel"
        onClick={onOpenSample}
        title="返回示例文档"
        aria-label="页间 PDF Studio · 返回示例文档"
      >
        <span className="brand-mark" aria-hidden="true">
          <BookOpenText size={18} strokeWidth={2.2} />
        </span>
        <span className="brand-copy">
          <span className="brand-name">页间</span>
          <span className="brand-sub">PDF STUDIO</span>
        </span>
      </button>

      <div className="topbar-main">
        <div className="doc-identity">
          <span className="doc-icon" aria-hidden="true">
            <FileText size={17} strokeWidth={1.8} />
          </span>
          <div className="doc-text">
            <div className="doc-name-row">
              <span className="doc-name" title={docInfo?.name || 'PDF 文档'}>
                {docInfo?.name || '正在准备文档…'}
              </span>
              {docInfo?.isSample && <span className="sample-tag">示例</span>}
            </div>
            <div className="doc-meta">
              <span className="save-dot" aria-hidden="true" />
              {docInfo ? (
                <>
                  <span>本地编辑</span>
                  <span className="meta-sep">·</span>
                  <span>
                    第 {currentIndex + 1} 页，共 {totalPages} 页
                  </span>
                  {!docInfo.isSample && (
                    <>
                      <span className="meta-sep">·</span>
                      <button type="button" className="inline-link" onClick={onOpenSample}>
                        打开示例
                      </button>
                    </>
                  )}
                </>
              ) : (
                <span>正在读取页面…</span>
              )}
            </div>
          </div>
        </div>

        <div className="topbar-actions">
          <div className="history-actions" role="group" aria-label="历史记录">
            <button
              type="button"
              className="icon-btn"
              onClick={onUndo}
              disabled={!canUndo}
              title="撤销（Ctrl + Z）"
              aria-label="撤销"
            >
              <Undo2 size={18} strokeWidth={1.9} />
            </button>
            <button
              type="button"
              className="icon-btn"
              onClick={onRedo}
              disabled={!canRedo}
              title="重做（Ctrl + Shift + Z）"
              aria-label="重做"
            >
              <Redo2 size={18} strokeWidth={1.9} />
            </button>
          </div>
          <span className="top-divider" aria-hidden="true" />
          <button type="button" className="btn btn-quiet" onClick={onOpen} disabled={Boolean(busy)}>
            <FolderOpen size={16} strokeWidth={1.9} />
            打开文件
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={onExport}
            disabled={!docInfo || Boolean(busy)}
          >
            <Download size={16} strokeWidth={2.1} />
            导出 PDF
          </button>
          <button
            type="button"
            className="icon-btn top-help"
            onClick={onHelp}
            title="快捷键与帮助"
            aria-label="快捷键与帮助"
          >
            <Keyboard size={18} strokeWidth={1.8} />
          </button>
        </div>
      </div>
    </header>
  );
}

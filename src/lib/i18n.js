// The Chinese source strings double as translation keys. English copy lives
// here; switching the language never touches document content, only the UI.

export const UI_LANGUAGE_KEY = 'yejian-ui-language';
export const UI_LANGUAGES = ['zh', 'en'];

export const EN = {
  // Brand, common buttons and states
  '页间': 'Yejian',
  '取消': 'Cancel',
  '继续': 'Continue',
  '预览': 'Preview',
  '应用修改': 'Apply changes',
  '正在改写…': 'Rewriting…',
  '关闭提示': 'Dismiss notification',
  '关闭导出窗口': 'Close export dialog',
  '关闭快捷键窗口': 'Close shortcuts dialog',
  '关闭改写窗口': 'Close rewrite dialog',
  '复制一份': 'Duplicate',
  '删除': 'Delete',
  '撤销': 'Undo',
  '重做': 'Redo',
  '删除所选标注': 'Delete selected annotation',
  '取消选择 / 退出工具': 'Deselect / leave tool',
  '导出 PDF': 'Export PDF',
  '放大': 'Zoom in',
  '缩小': 'Zoom out',
  '适合页面': 'Fit page',
  '实际大小 100%': 'Actual size (100%)',
  '重做（Ctrl + Shift + Z）': 'Redo (Ctrl + Shift + Z)',
  '撤销（Ctrl + Z）': 'Undo (Ctrl + Z)',
  '未命名文档': 'Untitled document',
  '取消选择': 'Deselect',

  // Tool names and hints
  '选择': 'Select',
  '点击标注进行选择，拖动移动，拖动控制点缩放':
    'Click an annotation to select it; drag to move, drag a handle to resize',
  '抓手': 'Hand',
  '按住页面拖动，自由浏览文档': 'Drag the page to pan around the document',
  '文字': 'Text',
  '点击页面任意位置，开始输入文字': 'Click anywhere on the page to start typing',
  '插入图片': 'Insert image',
  '选择 PNG、JPG 或 WebP 图片，自动插入当前页中央':
    'Choose a PNG, JPG, or WebP image; it is placed in the center of this page',
  '高亮': 'Highlight',
  '在页面上拖拽，划出需要强调的内容':
    'Drag across the page to mark something for emphasis',
  '改写原文': 'Rewrite text',
  '点击正向页面的文字行：从 PDF 内容流删除原字，再写入可搜索的新文字':
    'Click a text line on an unrotated page to delete the original text from the PDF and write searchable replacement text',
  '删除原图': 'Delete image',
  '点击页面上标出的 PDF 原有图片，将图片从内容流中真正删除；可撤销':
    'Click an original embedded image highlighted on the page to remove it from the PDF; undo is available',
  '画笔': 'Pen',
  '按住鼠标自由绘制，松开完成': 'Hold and drag to draw; release to finish',
  '图形': 'Shape',
  '拖拽绘制图形，可在右侧切换矩形或椭圆':
    'Drag to draw a shape; switch between rectangle and ellipse in the Inspector',
  '便签': 'Note',
  '点击页面放置便签，在右侧写下批注':
    'Click the page to place a note, then write in the Inspector',
  '{{tool}}工具': '{{tool}} tool',

  // Annotation labels, defaults and colour names
  '文本框': 'Text box',
  '原文改写': 'Rewritten text',
  '图片': 'Image',
  '高亮标记': 'Highlight',
  '手绘笔迹': 'Freehand drawing',
  '便签批注': 'Sticky note',
  '空文本框': 'Empty text box',
  '已清除原文': 'Original text removed',
  '插入的图片': 'Inserted image',
  '空白便签': 'Empty note',
  '椭圆图形': 'Ellipse',
  '矩形图形': 'Rectangle',
  '自由手绘': 'Freehand stroke',
  '在这里写下你的想法…': 'Write your thoughts here…',
  '写下你的想法…': 'Write your thoughts…',
  '写下你的批注…': 'Write your note…',
  '批注': 'Note',
  '写下你的想法': 'Write your thoughts',
  '墨黑': 'Ink',
  '朱砂': 'Vermilion',
  '靛蓝': 'Indigo',
  '松绿': 'Pine green',
  '赭石': 'Ochre',
  '纸白': 'Paper white',
  '琥珀': 'Amber',
  '蜜桃': 'Peach',
  '薄荷': 'Mint',
  '晴空': 'Sky',
  '紫藤': 'Wisteria',
  '无填充': 'No fill',
  '暖黄': 'Warm yellow',
  '杏橙': 'Apricot',
  '雾蓝': 'Mist blue',
  '明黄': 'Bright yellow',
  '奶油黄': 'Cream',
  '原稿色': 'Original color',
  '思源黑体': 'Noto Sans SC',
  '思源宋体': 'Noto Serif SC',

  // Top bar
  '返回示例文档': 'Back to sample document',
  '页间 PDF Studio · 返回示例文档': 'Yejian PDF Studio · Back to sample document',
  'PDF 文档': 'PDF document',
  '正在准备文档…': 'Preparing document…',
  '示例': 'Sample',
  '本地编辑': 'Local edits',
  '第 {{current}} 页，共 {{total}} 页': 'Page {{current}} of {{total}}',
  '打开示例': 'Open sample',
  '正在读取页面…': 'Loading pages…',
  '历史记录': 'History',
  '打开文件': 'Open file',
  '快捷键与帮助': 'Shortcuts & help',

  // Sidebar
  '空白页': 'Blank page',
  '页面导航': 'Page navigation',
  '页面': 'Pages',
  '在当前页后添加空白页': 'Add a blank page after this page',
  '第 {{page}} 页': 'Page {{page}}',
  '，有 {{count}} 处标注': ', {{count}} annotations',
  '{{count}} 处标注': '{{count}} annotations',
  '文件仅在本机处理': 'Files stay on this device',
  '源代码 · AGPL-3.0-or-later': 'Source code · AGPL-3.0-or-later',
  '标注工具': 'Annotation tools',

  // Document viewport and zoom dock
  'PDF 编辑区': 'PDF editing area',
  '页面翻页与缩放': 'Page navigation and zoom',
  '上一页': 'Previous page',
  '下一页': 'Next page',
  '缩小（-）': 'Zoom out (-)',
  '适合页面（0）': 'Fit page (0)',
  '当前缩放 {{percent}}%，点击适合页面': 'Zoom {{percent}}%, click to fit the page',
  '放大（+）': 'Zoom in (+)',
  '实际大小（1）': 'Actual size (1)',
  '实际大小': 'Actual size',

  // Page view
  '输入文字…': 'Type text…',
  '在页面上编辑文本': 'Edit text on the page',
  '一张空白页': 'A blank page',
  '从上方选择文字、图形或便签，开始创作':
    'Pick Text, Shape, or Note above to start creating',
  '正在展开页面…': 'Loading page…',
  '点击改写这行原文': 'Click to rewrite this line',
  '改写原文：{{text}}': 'Rewrite text: {{text}}',
  '点击从 PDF 中真正删除这张图片': 'Click to permanently delete this image from the PDF',
  '删除 PDF 原图（{{width}} × {{height}} pt）':
    'Delete original PDF image ({{width}} × {{height}} pt)',
  '改写原文仅支持未旋转的正向页面': 'Rewriting is available on unrotated, upright pages only',
  '删除原图仅支持未旋转的正向页面': 'Image deletion is available on unrotated, upright pages only',
  '空白页没有可删除的原图': 'A blank page has no original images to delete',
  '正在扫描 PDF 中的原始图片…': 'Scanning the PDF for original images…',
  '这一页的图片未能扫描，请稍后重试': 'Could not scan images on this page. Please try again.',
  '这一页没有可单独删除的位图（矢量图形、整页扫描无法拆分）':
    'No removable bitmaps on this page (vector shapes and full-page scans cannot be split)',

  // Inspector
  '第 {{page}} 页 · 可直接在页面拖动': 'Page {{page}} · Drag directly on the page',
  '替换文字': 'Replacement text',
  '内容': 'Content',
  '也支持双击页面文字直接编辑': 'Double-click text on the page to edit too',
  '实时更新到页面': 'Updates live on the page',
  '输入要添加到页面上的文字…': 'Type text to add to the page…',
  '输入替换后的文字，留空则移除这行…': 'Enter replacement text; leave empty to remove this line…',
  '文字内容': 'Text content',
  '便签内容': 'Note content',
  '样式': 'Style',
  '字体': 'Font',
  '字号': 'Size',
  '减小字号': 'Decrease font size',
  '增大字号': 'Increase font size',
  '字重与对齐': 'Weight & alignment',
  '加粗': 'Bold',
  '文字对齐': 'Text alignment',
  '左对齐': 'Align left',
  '居中': 'Align center',
  '右对齐': 'Align right',
  '文字颜色': 'Text color',
  '覆盖底色': 'Cover color',
  '不透明度': 'Opacity',
  '图片不透明度': 'Image opacity',
  '荧光色': 'Highlight color',
  '高亮不透明度': 'Highlight opacity',
  '形状': 'Shape',
  '矩形': 'Rectangle',
  '椭圆': 'Ellipse',
  '线条颜色': 'Line color',
  '线条粗细': 'Line width',
  '填充颜色': 'Fill color',
  '笔触颜色': 'Stroke color',
  '笔触粗细': 'Stroke width',
  '便签颜色': 'Note color',
  '取消选择，返回页面操作': 'Deselect and return to page actions',
  '页面方向': 'Orientation',
  '纵向': 'Portrait',
  '横向': 'Landscape',
  '页数': 'Pages',
  '标注': 'Annotations',
  '{{width}} × {{height}} pt · 全部处理均在本机完成':
    '{{width}} × {{height}} pt · Processed entirely on this device',
  '编辑内容': 'Edit content',
  '改字 · 换图': 'Text · Images',
  '点击页面上的已有文字：真正删除原字并写回可搜索的新文字':
    'Click existing text on the page to truly remove it and write back searchable replacement text',
  '真删原字': 'True redaction',
  '选择图片并插入当前页面': 'Choose an image and insert it on this page',
  '页面操作': 'Page actions',
  '将当前页上移': 'Move page up',
  '上移': 'Move up',
  '将当前页下移': 'Move page down',
  '下移': 'Move down',
  '将当前页顺时针旋转 90°（同时旋转标注）':
    'Rotate this page 90° clockwise (annotations rotate too)',
  '旋转': 'Rotate',
  '复制当前页及其中的标注': 'Duplicate this page and its annotations',
  '复制': 'Duplicate',
  '删除当前页': 'Delete this page',
  '编辑记录': 'Edit history',
  '页面还很干净': 'Nothing here yet',
  '从上方选择文字、高亮或画笔，在页面上留下第一处标注。':
    'Pick Text, Highlight, or Pen above to add your first annotation to the page.',
  '定位并编辑这处标注': 'Locate and edit this annotation',
  '所有编辑都在浏览器内完成，文件不会离开你的设备。记得导出 PDF 保存修改。':
    'All edits happen in your browser; your file never leaves your device. Export a PDF to keep your changes.',
  '属性与页面面板': 'Properties and pages panel',
  '标注属性': 'Annotation properties',
  '文档与页面': 'Document & pages',
  '取消选择（Esc）': 'Deselect (Esc)',

  // Export, shortcuts, confirm and rewrite dialogs
  '{{base}}-已编辑': '{{base}}-edited',
  '导出没有完成，请稍后重试。': 'Export did not finish. Please try again.',
  '导出一份完整的 PDF': 'Export a complete PDF',
  '保留原文档的全部页面，并将你的修改以矢量方式合入其中。':
    'Keep every page of the original document and write your edits into it as vectors.',
  '页文档': 'pages',
  '处标注': 'annotations',
  '本机': 'On-device',
  '直接生成': 'Generated locally',
  '文件名': 'File name',
  '导出文件名': 'Export file name',
  '页面顺序、旋转与增删都会保留':
    'Page order, rotation, additions, and deletions are preserved',
  '文字、高亮、图形与手绘全部合入 PDF':
    'Text, highlights, shapes, and freehand drawing are all written into the PDF',
  '导出后仍可继续编辑，文件不会离开本机':
    'You can keep editing after export; your file never leaves this device',
  '正在生成…': 'Generating…',
  '导出并下载': 'Export & download',
  '正在准备字体并写入页面，较大文档可能需要几秒…':
    'Preparing fonts and writing pages. Larger documents may take a few seconds…',
  '工具': 'Tools',
  '常用操作': 'Everyday actions',
  '缩放与阅读': 'Zoom & reading',
  '让双手留在键盘上': 'Keep your hands on the keyboard',
  '这些快捷键可以帮你更快地完成日常编辑。':
    'These shortcuts help you move through everyday edits faster.',
  '几个顺手的操作': 'A few handy moves',
  '双击文字可直接修改内容；选中标注后拖动可移动，拖动边缘控制点可缩放。':
    'Double-click text to edit it. Drag a selected annotation to move it, or drag its handles to resize.',
  '从 PDF 内容流里删除这行原字，再写入真正可搜索的新文字。':
    'Delete the original glyphs from the PDF content stream, then write truly searchable replacement text.',
  '原文': 'Original',
  '替换为': 'Replace with',
  '输入新的文字；留空可移除这行文字': 'Enter the new text; leave blank to remove this line',
  '第 {{page}} 页 · 原字号约 {{size}} pt · 文字颜色取自原位置':
    'Page {{page}} · Original size ≈ {{size}} pt · Text color sampled from its original position',
  '替换文字字体': 'Replacement text font',
  '加粗替换文字': 'Bold replacement text',
  '原稿色 {{color}}': 'Original color {{color}}',
  '使用原稿文字颜色': 'Use the original text color',
  '自动适配原位置': 'Auto-fit to the original position',
  '新文字更长时自动缩小字号，必要时向下换行':
    'Shrinks the text when the replacement is longer, and wraps when needed',
  '（留空则只移除原文）': '(Leave blank to only remove the original text)',
  '应用后，旧文字会从内容流与文本层中真正移除，旧字不再可搜索或复制；新文字会写入 PDF 并嵌入字体。':
    'On apply, the old text is permanently removed from the content stream and text layer, so it can no longer be searched or copied. The new text is written into the PDF with an embedded font.',
  '操作可撤销，导出后仍然是可搜索、可复制的文字。留空则只删除原文。扫描图片或受保护文件无法提取文字。':
    'This action can be undone, and the new text remains searchable and copyable after export. Leave it blank to only delete the original text. Scanned or protected files cannot be text-extracted.',

  // App messages and errors
  '读取图片文件失败': 'Failed to read the image file.',
  '这张图片无法解码': 'This image could not be decoded.',
  '请选择 PNG、JPG、WebP 等常见图片格式。':
    'Please choose a common image format such as PNG, JPG, or WebP.',
  '图片超过 25 MB，请先压缩后再插入。':
    'Images larger than 25 MB cannot be inserted. Please compress the image first.',
  '无法读取这张图片的尺寸。': 'Could not read the dimensions of this image.',
  '正在摊开示例文档…': 'Loading the sample document…',
  '正在打开 PDF…': 'Opening PDF…',
  '这份 PDF 受密码保护，暂时无法打开。请先移除密码后再试。':
    'This PDF is password-protected and cannot be opened. Remove its password and try again.',
  '无法读取这份 PDF。它可能已损坏，或不是有效的 PDF 文件。':
    'This PDF could not be read. It may be damaged or not a valid PDF file.',
  '示例文档加载失败（{{status}}）': 'The sample document failed to load ({{status}}).',
  '示例文档没有加载成功。请确认资源文件完整，或直接打开一份本地 PDF。':
    'The sample document could not be loaded. Check that the app assets are complete, or open a local PDF instead.',
  'PDF 预览更新失败，请撤销刚才的修改后再试。':
    'The PDF preview could not be updated. Undo the last edit and try again.',
  '请先打开一份 PDF，再插入图片。': 'Open a PDF before inserting an image.',
  '图片已插入，可拖动位置，或拖动四角等比缩放。':
    'Image inserted. Drag to move it, or drag a corner to scale proportionally.',
  '插入图片失败，请换一张图片重试。': 'Could not insert the image. Try another image.',
  '这页暂时无法真文流编辑；请使用未旋转的正向页面。':
    'This page cannot be truly edited yet. Use an unrotated, upright page.',
  '文档状态刚刚发生了变化，请重新打开这行文字再试。':
    'The document changed while you were working. Open this line again and retry.',
  '原文已改写：旧字已从内容流移除，新字已写入 PDF。可 Ctrl+Z 撤销。':
    'Original text rewritten: the old glyphs were removed from the content stream and the new text was written into the PDF. Press Ctrl+Z to undo.',
  '这行原文已从 PDF 内容流中删除。可 Ctrl+Z 撤销。':
    'This line was removed from the PDF content stream. Press Ctrl+Z to undo.',
  '改写没有完成，请稍后重试。': 'The rewrite did not finish. Please try again.',
  '删除原图仅支持未旋转的正向页面。':
    'Deleting original images is only available on unrotated, upright pages.',
  '正在从 PDF 中删除原图…': 'Deleting the original image from the PDF…',
  '文档状态刚刚发生了变化，请重新点击要删除的图片。':
    'The document changed. Click the image you want to delete again.',
  '原图已从 PDF 内容流中真正删除。可 Ctrl+Z 撤销。':
    'The original image was permanently removed from the PDF content stream. Press Ctrl+Z to undo.',
  '删除原图没有完成，请稍后重试。': 'The image deletion did not finish. Please try again.',
  '该页包含原文改写，暂不支持旋转。请先撤销或删除这些原文改写，再旋转页面。':
    'This page contains overlay text edits that must be removed before rotation. Undo or delete them first.',
  '当前页面无法复制：缺少源文档。': 'This page cannot be duplicated: the source document is missing.',
  '正在复制页面…': 'Duplicating page…',
  '文档状态刚刚发生了变化，请重新复制页面。':
    'The document changed. Please duplicate the page again.',
  '复制页面没有完成，请稍后重试。': 'The page duplication did not finish. Please try again.',
  '至少保留一页，不能删除最后一页。': 'A document must keep at least one page.',
  '读取文件失败，请检查文件后重试。': 'The file could not be read. Check it and try again.',
  '请选择 PDF 文件（.pdf）。': 'Please choose a PDF file (.pdf).',
  '文件超过 150 MB，请压缩后再试。': 'The file exceeds 150 MB. Please compress it and try again.',
  '打开新的 PDF？': 'Open another PDF?',
  '当前文档还有尚未导出的修改，打开新文件后这些修改将无法恢复。':
    'This document has unexported changes. They will be lost if you open a new file.',
  '打开新文件': 'Open new file',
  '示例文档已经在编辑台中，可以直接开始编辑。':
    'The sample document is already open in the editor.',
  '示例文档加载失败，请稍后重试。': 'The sample document failed to load. Please try again.',
  '切换到示例文档？': 'Switch to the sample document?',
  '当前文档还有尚未导出的修改，切换后这些修改将无法恢复。':
    'This document has unexported changes. They will be lost if you switch documents.',
  '切换到示例': 'Switch to sample',
  '当前没有可导出的文档。': 'There is no document to export.',
  '已导出「{{fileName}}」 · {{pages}} 页、{{annotations}} 处标注':
    'Exported “{{fileName}}” · {{pages}} pages, {{annotations}} annotations',
  '这份 PDF 受保护，无法写入编辑。请先移除限制后再导出。':
    'This PDF is protected and cannot be edited. Remove its restrictions before exporting.',
  '文档没能打开': 'The document could not be opened',
  '重新加载': 'Reload',
  '选择本地 PDF': 'Choose local PDF',
  '选择 PDF 文件': 'Choose PDF file',
  '选择要插入的图片': 'Choose an image to insert',
  '松开鼠标，添加到编辑器': 'Drop to add to the editor',
  'PDF 会作为新文档打开，图片会插入当前页 · 文件仅在本机处理':
    'PDFs open as a new document; images are inserted into the current page · Files stay on this device',
};

export function normalizeLanguage(value) {
  return value === 'en' ? 'en' : 'zh';
}

export function readStoredLanguage() {
  try {
    if (typeof localStorage !== 'undefined') {
      const stored = localStorage.getItem(UI_LANGUAGE_KEY);
      if (UI_LANGUAGES.includes(stored)) return stored;
    }
  } catch {
    // Storage can be unavailable in privacy modes; fall back to Chinese.
  }
  return 'zh';
}

export function storeLanguage(language) {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(UI_LANGUAGE_KEY, normalizeLanguage(language));
    }
  } catch {
    // A blocked storage API should never break the language switch itself.
  }
}

export function translate(language, key, vars = null) {
  const source = String(key ?? '');
  let output = language === 'en' && Object.prototype.hasOwnProperty.call(EN, source)
    ? EN[source]
    : source;
  if (vars) {
    output = output.replace(/\{\{(\w+)\}\}/g, (match, name) =>
      Object.prototype.hasOwnProperty.call(vars, name) ? String(vars[name]) : match,
    );
  }
  return output;
}

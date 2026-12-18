# Yejian · PDF Studio

[简体中文](README.md) · **English**

> A quiet, focused PDF editing desk in your browser. Truly rewrite text, delete original images, insert pictures, add annotations — as naturally as working at the edge of a printed page.

Yejian is a PDF editor that runs entirely in your browser. Open a PDF and **truly delete and rewrite existing text from the content stream, or delete embedded images that belong to the PDF**, or insert new images, add text boxes, highlights, shapes, freehand notes, organize pages, and export a new PDF. Every file is processed locally in your browser and is never uploaded.

Rendering and annotations are powered by `pdf.js` + `pdf-lib`; real content-stream editing is powered by **MuPDF.js (WebAssembly)**. The project is released under **AGPL-3.0-or-later**.

## Try it online

### 👉 [**https://timeooout.github.io/PDF_Editor/**](https://timeooout.github.io/PDF_Editor/)

**No installation, no sign-in — just open the link.** The ~10 MB MuPDF engine is loaded automatically the first time you use **Rewrite text** or **Delete image**; the other features do not load it.

- A modern desktop browser (Edge or Chrome) is recommended; 1280 px or wider works best.
- Files stay in your browser. Nothing is uploaded to GitHub, Actions, or any server. Export downloads a new PDF; your original file is never modified.
- The bundled sample, *Field Notes 2025*, opens automatically. You can also click **Open file** or drag a local PDF into the window.
- **Interface language:** use the `EN` / `中文` button in the top bar to switch between English and Chinese. The choice is remembered across reloads. Document content and the bundled sample stay as they are in the file.

![Yejian PDF Studio workspace](docs/screenshots/07-workspace-en.png)

## How to use

After opening the editor:

- The floating toolbar at the top holds the editing tools: **Select, Hand, Text, Insert image, Highlight, Rewrite text, Delete image, Pen, Shape, Note**. Hover to see each tool's name and keyboard shortcut.
- With nothing selected, the right-hand panel shows quick **Edit content** actions and **Page actions**. Selecting an annotation turns it into that annotation's Inspector.
- Every change — including true text rewrites and original-image deletion — shares one undo history. Press `Ctrl+Z` to undo.
- Edits live only in the current page's memory. When you are done, click **Export PDF** (`Ctrl+S`) to download a new file. If you try to close or switch documents with unexported changes, the editor warns you.

### 1. Rewrite original text (`W`)

Replace an existing line of text in the PDF for real, not with a patch on top.

1. Click **Rewrite text** in the toolbar (`W`) or **Edit content → Rewrite text** in the Inspector.
2. Hover over a line of text on the page. Recognized lines get a faint dashed outline that turns orange with a “Click to rewrite” hint when hovered. Click the line.
3. In the dialog, type the replacement. The dialog shows the original text and the text color sampled from the page. You can switch between Noto Sans SC / Noto Serif SC, bold it, change the color, and see a live preview.
4. Click **Apply changes**. The old glyphs and text-layer records are removed from the PDF content stream, then the new text is written back on the original baseline with an embedded font:
   - the old text is **no longer searchable or copyable** — it is not simply covered with a background color or hidden;
   - no black redaction box is left behind;
   - the new text is real, searchable, copyable PDF text, not an image.
5. Press `Ctrl+Z` to restore the original text and `Ctrl+Shift+Z` to redo the rewrite. To adjust that line again, select **Rewrite text** and click the line once more.
6. Apply with an empty replacement to delete the line entirely.

> **Note:** true text editing is line-level. It changes only the line you clicked; it does not reflow the paragraph or the whole page. Longer replacements first shrink automatically (down to about 68% of the original size) and then wrap downward. Extra lines may overlap the untouched text below, which you can rewrite or undo. Rewriting and image deletion are available on **unrotated, upright source pages** only; once a true edit has been applied, the page can be rotated again.

### 2. Delete original images (`D`)

Remove embedded images that are already part of the PDF — not just images you inserted yourself.

1. Click **Delete image** in the toolbar (`D`, the picture-with-minus icon next to Rewrite text).
2. Wait for the scan. Original embedded bitmaps on the upright page get an orange dashed outline and a “Delete image” label.
3. Click the image to delete. The bitmap is removed from the PDF content stream and resources; **text and vector graphics in the same area are kept**.
4. `Ctrl+Z` undoes the deletion and `Ctrl+Shift+Z` redoes it. After undo the image reappears and can be selected again.
5. The bundled sample is mostly vector artwork, so it has no removable bitmaps; open your own PDF with embedded images to try this. If a page has no listable images, the page shows a message saying so.

> **Note:** vector shapes (the circles and lines in the sample) are not bitmaps and are never offered by this tool. A full-page scan is one large bitmap, so deleting it removes the whole scanned image. Images added with **Insert image** are editor annotations and are removed by selecting them and pressing `Delete`.

### 3. Insert and adjust images (`I`)

1. Click the image icon in the toolbar (`I`), **Edit content → Insert image**, or drag an image file into the window.
2. The image appears in the center of the current page and is selected. Drag it to move it; drag a corner handle to scale proportionally.
3. Its Inspector shows a preview, file name, pixel dimensions, and an opacity slider. Undo/redo, duplicate, and delete are available.
4. PNG, JPG, WebP, GIF, BMP, SVG, and AVIF are supported. PNG/JPEG keep their original encoding; other formats are rasterized to PNG in the browser (longest side no more than 2400 px). PNG transparency is preserved in the exported PDF.
5. Inserted images are independent annotations: they rotate with the page, can be restyled, and are written as standard image objects in the exported PDF. To remove one, switch to Select (`V`), click it, and press `Delete`.

### 4. Annotate, organize pages, and export

- **Text box** (`T`): click anywhere on a page and start typing; double-click to edit again. Supports Noto Sans SC / Noto Serif SC, font size, bold, alignment, and color.
- **Highlight** (`M`), **Shape** (`R`), **Pen** (`P`), **Note** (`N`): drag or click to create; select one to adjust its style in the Inspector.
- **Page actions**: in the Inspector, move a page up or down, rotate it, duplicate it, add a blank page, or delete the current page. Pages with true content edits can be rotated too.
- **Export** (`Ctrl+S`): click **Export PDF** in the top bar, enter a file name, and download. Page order, rotation, blank pages, duplicated pages, true rewrites, inserted/deleted images, and all annotations are preserved.
- **Undo / redo**: `Ctrl+Z` / `Ctrl+Shift+Z` (or `Ctrl+Y`), 60 steps, covering annotations, page operations, and true content-stream edits.

## Screenshots

| Rewrite dialog | After a true rewrite |
| --- | --- |
| ![Rewrite dialog](docs/screenshots/02-rewrite-modal.png) | ![Text after a true rewrite](docs/screenshots/03-rewrite-applied.png) |

| Original image marked for deletion | After the original image is deleted |
| --- | --- |
| ![Original image marked for deletion](docs/screenshots/04-remove-original-image.png) | ![Page after the original image was deleted](docs/screenshots/05-original-image-removed.png) |

*These dialog screenshots show the Chinese interface; switch the UI to English with the button in the top bar.*

![Reopened exported PDF with the rewritten text](docs/screenshots/06-exported-page1.png)

## What it can do

| Area | Capability |
| --- | --- |
| **True text rewrite** | Click an existing PDF text line, edit it in a dialog with a live preview; MuPDF deletes the old glyphs (content stream, text layer, and invisible text runs), then the new text is written on the original baseline with an embedded font. Samples the original text color, offers Noto Sans SC / Noto Serif SC, bold, color, auto-fit; undo restores the original. |
| **Delete original image** | The Delete image tool (`D`) scans the upright page and marks embedded PDF bitmaps with dashed outlines and a label. Clicking removes the entire bitmap from the content stream and resources while keeping surrounding text and vectors. Undoable. |
| **Insert image** | Toolbar button, Inspector shortcut, or drag and drop. PNG / JPG / WebP / GIF / BMP / SVG / AVIF (the latter formats are converted to PNG). Move, proportional corner resize, opacity, rotation with the page; PNG transparency preserved. |
| Reading | Real PDF rendering, continuous scrolling, thumbnail navigation, hand-tool panning, zoom / fit page / 1:1, lazy page loading. |
| Text | Click to type, double-click to edit; Noto Sans SC / Noto Serif SC, font size, bold, alignment, color; drag to move; adjust text-box width. |
| Highlight | Drag a highlight area; five highlight colors and opacity control. |
| Shape | Draw rectangles and ellipses; stroke color, line width, fill color. |
| Pen | Freehand drawing with four stroke widths and six colors; resize by dragging a handle. |
| Note | Four note colors; auto-grows as you type; stays upright and readable after page rotation. |
| Pages | Move up/down, rotate 90° clockwise, duplicate a page and its annotations, add a blank page, delete a page; undoable. Pages with true edits can be rotated. |
| Files | Open file or drag a PDF into the window; warns when switching with unexported edits; dropped images are inserted into the current page. |
| History | 60-step undo/redo covering annotations, pages, and true content-stream edits; rapid typing is coalesced. |
| Export | Rebuilds a new PDF from the current effective source: preserves page order, rotation, blank/duplicated pages; embeds true-rewrite and text-box fonts as subsets, keeps searchable text; writes standard image XObjects and vector annotations. |

## Keyboard shortcuts

| Action | Shortcut |
| --- | --- |
| Select / Hand / Text | `V` / `H` / `T` |
| Insert image / Rewrite text / Delete image | `I` / `W` / `D` |
| Highlight / Pen / Shape / Note | `M` / `P` / `R` / `N` |
| Undo / redo | `Ctrl+Z` / `Ctrl+Shift+Z` (or `Ctrl+Y`) |
| Delete selected annotation | `Delete` or `Backspace` |
| Deselect / leave tool | `Esc` |
| Zoom in / out | `+` / `-` |
| Fit page / actual size | `0` / `1` |
| Export PDF | `Ctrl+S` |

## FAQ

**Does rewriting really remove the old text?**  
Yes. Applying a rewrite deletes the old glyphs and their text-layer entries from the PDF content stream. The new text is written as a real text object. Ordinary text extraction of the exported PDF cannot find the old text. The old text and images can be restored with `Ctrl+Z` only during the current session; exports contain the result, not the removed content.

**Why does Delete image not outline anything?**  
That page may contain only vector graphics, a scanned page stored as one bitmap, may be rotated, or may store its images in an unusual structure. Make sure the page is upright and unrotated. Images that can be listed are always marked with an orange dashed outline.

**What is the difference between Insert image and Delete image?**  
Images inserted with Insert image are editor annotations; select one and press `Delete` to remove it. Delete image targets bitmaps that already belong to the PDF. Both are undoable.

**Why is there a pause the first time I rewrite text or delete an image?**  
Those features use the MuPDF.js WebAssembly engine (~10 MB), loaded only on first use and reused afterwards. Reading, annotations, and image insertion do not need it.

**How do I save? What happens on refresh?**  
Click **Export PDF** (`Ctrl+S`) to download the result. Edits live only in the current tab's memory; export before refreshing or leaving. The browser warns before you leave with unexported changes.

See **Known limitations** below for the finer details.

## Interface and language

The Chinese and English interfaces share the same layout and features. Use the language button in the top bar to switch at any time. The preference is stored in the browser (`localStorage`, key `yejian-ui-language`), and the page `<html lang>` and document title follow the selected language. PDF content, file names, and sample annotations are not translated.

Design notes are in Chinese: **[docs/DESIGN.md](docs/DESIGN.md)**.

## Run locally and deploy

### Local preview

Requires Node.js 20 or newer. From the project directory:

```bash
npm install
npm run dev          # http://127.0.0.1:5173 (development)
```

Or use the production build with the bundled static server:

```bash
npm run build
npm run serve        # http://127.0.0.1:4173
```

`npm run preview` (Vite preview) is also available. `scripts/serve.mjs` sends the correct `application/wasm` MIME type for `.wasm`, which is required for the MuPDF engine to load.

To check the GitHub Pages subpath (`/PDF_Editor/`) locally, build and run:

```bash
node scripts/serve.mjs --base=/PDF_Editor
# http://127.0.0.1:4173/PDF_Editor/
```

### Deploy to GitHub Pages

The repository includes [`.github/workflows/deploy-pages.yml`](.github/workflows/deploy-pages.yml). A push to `main` makes GitHub Actions:

1. run `npm ci`;
2. run `npm test` — 15 checks, including MuPDF WASM tests for true text redaction and image deletion;
3. run `npm run build` to create `dist/`;
4. upload the Pages artifact and deploy it to GitHub Pages.

Live site: **https://timeooout.github.io/PDF_Editor/** (see the Actions deployment or Settings → Pages for the canonical URL).

First-time deployment notes:

- If Pages is not enabled yet, go to **Settings → Pages → Build and deployment → Source** and choose **GitHub Actions** (once). `GITHUB_TOKEN` is not allowed to create the Pages site, so do not set `configure-pages`'s `enablement: true`; after enabling Pages, run **Deploy PDF Studio to GitHub Pages → Run workflow** from the Actions page, or push to `main` again.
- This is a **purely static site**. Files are read, rewritten, deleted, inserted, and exported entirely in each visitor's browser; PDFs are never uploaded to GitHub or Actions. Actions only builds and publishes the site.
- GitHub Pages serves `.wasm` files as `application/wasm`. Local `npm run serve` sends the same MIME type.
- GitHub Pages can be slow on some networks; if that affects your audience, use Cloudflare Pages or Vercel (Build command: `npm run build`; output directory: `dist`) or any static host.

## Project layout

```text
.
├─ src/
│  ├─ App.jsx                    # loading, history, selection, true edits, images, export, shortcuts
│  ├─ components/
│  │  ├─ TopBar.jsx              # brand, document info, undo/redo, open/export, language switch
│  │  ├─ Sidebar.jsx             # page list, lazy thumbnails, source/licence link
│  │  ├─ Toolbar.jsx             # floating toolbar (10 tools)
│  │  ├─ DocumentView.jsx        # scrolling, page targeting, zoom, panning
│  │  ├─ PageView.jsx            # page rendering, annotation layer, text/image targets
│  │  ├─ Inspector.jsx           # annotation properties, quick edits, page actions, history
│  │  ├─ Modals.jsx              # export, shortcuts, rewrite dialog, confirm
│  │  └─ I18nProvider.jsx        # Chinese / English context and persistence
│  ├─ lib/
│  │  ├─ annotations.js          # annotation factories, geometry, rotation, wrapping
│  │  ├─ editorState.js          # history reducer with coalescing
│  │  ├─ i18n.js                 # translation dictionary and helpers
│  │  ├─ pdfEngine.js            # pdf.js text extraction, pdf-lib text writing, export
│  │  └─ mupdfEngine.js          # MuPDF.js: detect and redact original text/images
│  └─ styles.css
├─ public/
│  ├─ field-notes-2025.pdf       # bundled six-page sample (vector layout)
│  ├─ fonts/                     # Noto Sans/Serif SC and Manrope (OFL)
│  └─ licenses/mupdf-AGPL-3.0-or-later.txt
├─ scripts/
│  ├─ smoke.mjs                  # 15 logic/true-edit checks (npm test)
│  ├─ serve.mjs                  # dependency-free static server (.wasm MIME, --base)
│  └─ make-demo.mjs / demo-source.html
├─ .github/workflows/deploy-pages.yml
├─ docs/
│  ├─ DESIGN.md                  # design notes (Chinese)
│  └─ screenshots/
├─ LICENSE                       # AGPL-3.0-or-later
├─ THIRD_PARTY_NOTICES.md
└─ dist/                         # built static output
```

### Technical notes

- **Rendering:** `pdfjs-dist` renders the current effective source PDF to a canvas; all annotations (text boxes, inserted images, etc.) remain separate editable layers. A true edit changes the effective source PDF and reopens it with pdf.js, so the canvas and thumbnails really show the removed glyphs/images instead of a visual cover.
- **True rewrite pipeline:** with **Rewrite text** active, visual text lines are extracted with `getTextContent()` for pages near the viewport. On apply:
  1. `mupdfEngine.redactTextBlock()` opens the current source with MuPDF, matches the clicked line in MuPDF's structured text by text and geometry, then creates a `Redact` annotation and calls `applyRedactions(false, REDACT_IMAGE_NONE, REDACT_LINE_ART_NONE, REDACT_TEXT_REMOVE)`. This permanently removes the glyphs and text-layer records without painting a black box.
  2. `pdfEngine.writeBakedReplacement()` writes the replacement on the same baseline using a Noto Sans/Serif SC subset embedded with `pdf-lib`.
  3. The resulting PDF bytes become a new `history.present.sourceBytes` revision in the same 60-step undo stack. Undo/redo restore the previous source PDF; no overlay `textEdit` annotation is created.
  4. CJK text continues to use `fontkit@3.1.1` with a small `encodeStream` compatibility adapter; new text stays searchable and copyable.
- **Delete original image pipeline:** `mupdfEngine.listOriginalImages()` reads MuPDF structured-text `type=image` blocks (`preserve-images`) and PageView positions dashed overlays over the bitmaps. Clicking calls `removeOriginalImages()` with `applyRedactions(false, REDACT_IMAGE_REMOVE, REDACT_LINE_ART_NONE, REDACT_TEXT_NONE)`, removing the image XObject while leaving text and line art alone. Each operation is a complete PDF revision in the same history.
- **Source revisions and duplicated pages:** `history.present.sourceBytes` is the effective PDF (including true rewrites and image deletion). Pages reference it through `sourceIndex`. Because true edits can make two copies of the same source page differ, duplicating a page appends a real copy to the end of the source PDF and points the new page at that index. The two copies can then be edited independently. Blank pages stay virtual until export.
- **Inserted images:** PNG/JPEG keep their original encoding with alpha preserved; other browser-decodable formats are rasterized to PNG on a canvas (longest side ≤ 2400 px). Position, size, opacity, and rotation are annotation data; corner resizing locks aspect ratio. Dropped files share the same drop layer and are routed by file type.
- **Export:** starts from the current effective `sourceBytes`, copies pages in the current order with `pdf-lib`, and draws annotations as vectors/text/images. Deleted old text and images are already absent from the source revision. The reopened export has searchable new text, no old text, and no deleted images.
- **Rotation:** highlights, shapes, strokes, and images rotate rigidly with page content; text boxes and notes follow the rotated center while staying upright. True edits are baked into the page and may be rotated afterwards; the editing tools themselves only work on unrotated upright pages.
- **WASM & build:** MuPDF.js is loaded on demand via dynamic `import('mupdf')`; Vite emits a separate `mupdf-*.js` chunk and `mupdf-wasm-*.wasm` (~10 MB). Because MuPDF's WASM initialization uses top-level await, `vite.config.js` targets `esnext`; `scripts/serve.mjs` sends `application/wasm`.
- **Privacy:** no backend requests. PDFs, detection, true edits, and export all happen in the browser. The first use of the true-edit tools loads the WASM engine from the same site and never uploads the file.

## Tests and verification

```bash
npm test
```

The suite contains **15 checks**: CJK wrapping and Latin token breaking, annotation factories/cloning, 90° rotation geometry, upright text boxes and notes after rotation, image rotation angles, source `/Rotate` geometry, color conversion, English UI catalogue coverage, sample PDF page count, export fonts, plus MuPDF WASM checks that text redaction removes the old line from the text layer while preserving its neighbor and that image deletion removes the bitmap while keeping text.

End-to-end verification was performed with Edge + Playwright:

- true rewrite on a sample line → new text appears on the canvas and in extracted text, old text disappears, export contains the new text and no old text;
- undo restores old text, redo restores the rewrite; rotating a rewritten page succeeds and can be undone;
- duplicating a rewritten page, editing only the duplicate, exporting 7 pages and checking each page's text; reopening the exported 7-page PDF succeeds;
- Delete image on a PDF with one embedded photo: the target is listed, clicking removes it, undo restores it, redo removes it again; exported file has 0 image blocks and keeps surrounding text; reopening lists no original images;
- English UI: default Chinese, switching to English updates toolbar tips, Inspector, dialogs, toasts, and export modal; a true rewrite in English succeeds; the choice survives a reload; switching back to Chinese persists as well; 1280 px layout has no horizontal overflow;
- the deployed GitHub Pages site was also exercised End-to-end after deployment.
- English interface: switching updates toolbar tips, the Inspector, dialogs, toasts, and the export modal; a true rewrite succeeds while in English; the choice survives a reload; 1280 px layout has no horizontal overflow; switching back to Chinese persists as well.

### Known limitations

- **Line-level rewrite, no page reflow:** only the clicked line is changed. Wrapped replacement lines may overlap later untouched lines. Auto-fit shrinks to about 68% of the original font size before wrapping.
- True rewrite and Delete image are available only on **unrotated, upright source pages**. Undo rotation (`Ctrl+Z`) first if needed. After a true edit is applied, the page may be rotated again.
- Scanned text and outlined/vector text are not recognized; there is no OCR. Vector artwork is not a bitmap and is not offered by Delete image. A full-page scan is one bitmap and is removed as a whole.
- Replacement text uses Noto Sans SC / Noto Serif SC and may differ slightly from the original font; sampled colors are approximate. Check important documents after export.
- True edits are undoable only in the current session. After export, removed old text/images are not in the new PDF. Keep the original file. This is not a forensic-grade redaction system; forms, annotations, metadata, and other copies may still contain information.
- Complex PDFs (encrypted/damaged, unusual xref, reused fonts, etc.) may not be editable. Password-protected or damaged files show an error and protection is never bypassed.
- Inserted images are decoded by the browser; images larger than 25 MB are rejected with a compression hint. Listing original PDF images relies on MuPDF structured text; special image structures (masks, unusual forms) may not be listed.
- The first true-edit operation downloads ~10 MB of WASM and is slower than ordinary editing. Very large documents (hundreds of pages) are not optimized with virtualization or chunked export.
- Edits live only in the current page's memory. Export before refreshing or leaving; unexported edits trigger a browser warning. There is no account, cloud sync, collaboration, form filling, or digital signature support.
- The build targets modern browsers (`esnext`, since MuPDF WASM uses top-level await); older ES2020-only browsers are unsupported.

## License and credits

- The project as a whole is released under **AGPL-3.0-or-later**, copyright **TimeOoout (2026)**. The full licence text is in [LICENSE](LICENSE). Source code: **https://github.com/TimeOoout/PDF_Editor**. The deployed UI always links to the source from the bottom of the left sidebar.
- **MuPDF.js 1.28.6** (`mupdf` npm package, Artifex Software) is dual-licensed under **AGPL-3.0-or-later** or a commercial Artifex licence. The browser-side true text and image editing depends on it. A copy of its licence is served at `public/licenses/mupdf-AGPL-3.0-or-later.txt`. For distribution terms that cannot comply with AGPL, contact Artifex for a commercial licence; that is separate from this project's own AGPL licence.
- Other third-party components and fonts remain under their own licences (MIT / ISC / Apache-2.0 / OFL, etc.). See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
- **Field Notes 2025** is an original six-page sample magazine included with the project. It has one hand-drawn underline and one sticky note preloaded as an “already edited” example; mainly vector artwork, so Delete image does not list its shapes.
- Chinese text fonts: **Noto Sans SC / Noto Serif SC** (SIL Open Font License 1.1; licence texts in `public/fonts/OFL-*.txt`). Latin font: Manrope (SIL OFL).
- Icons by [Lucide](https://lucide.dev/) (ISC License).
- Test PDFs, test photos, and exported samples used for end-to-end verification exist only in the temporary `.tmp/` directory and are not distributed with the repository.

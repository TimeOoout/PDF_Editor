# 第三方组件与许可 / Third-Party Notices

本项目自身的源代码以 **AGPL-3.0-or-later** 发布（见根目录 [LICENSE](LICENSE)）。它使用的第三方组件仍分别遵循各自的原许可；以下为主要直接依赖。各 npm 包内附带的许可文本同样适用于对应组件。

| 组件 | 版本 | 许可 | 项目 / 源码 |
| --- | --- | --- | --- |
| MuPDF.js (`mupdf`) | 1.28.6 | AGPL-3.0-or-later 或 Artifex 商业许可 | https://github.com/ArtifexSoftware/mupdf.js |
| pdf.js (`pdfjs-dist`) | 4.10.38 | Apache-2.0 | https://github.com/mozilla/pdf.js |
| pdf-lib | 1.17.1 | MIT | https://github.com/Hopding/pdf-lib |
| fontkit | 3.1.1 | MIT | https://github.com/foliojs/fontkit |
| React / React DOM | 19.x | MIT | https://github.com/facebook/react |
| lucide-react | 0.468.0 | ISC | https://github.com/lucide-icons/lucide |
| Vite | 6.x | MIT | https://github.com/vitejs/vite |
| @vitejs/plugin-react | 4.x | MIT | https://github.com/vitejs/vite-plugin-react |

## 字体

- **Noto Sans SC / Noto Serif SC**（思源黑体 / 思源宋体）与 **Manrope** 字体文件以 SIL Open Font License 1.1 发布。项目中附带的许可文本：
  - `public/fonts/OFL-NotoSansSC.txt`
  - `public/fonts/OFL-NotoSerifSC.txt`
  - 各 `@fontsource-variable/*` 包内的 OFL 文本。
- Fontsource 字体包的代码与字体分片按其包内许可（OFL-1.1）分发；它们只作为页面编辑字体使用，不改变本项目代码的许可。

## MuPDF.js 说明

MuPDF.js 是 Artifex Software 的 MuPDF WASM 绑定。它采用 AGPL-3.0-or-later 与商业许可的双重授权。本项目在浏览器中按需加载它来执行真正的内容流 redaction（删旧字、删原图）。随站点提供的许可文本副本位于：

`public/licenses/mupdf-AGPL-3.0-or-later.txt`

如果要在不符合 AGPL-3.0-or-later 的条款下使用 MuPDF.js（例如闭源商业分发），需要另外向 Artifex Software 取得商业许可。请参见 https://www.artifex.com/ 。

## 示例与测试素材

- `public/field-notes-2025.pdf` 是本项目原创排版的示例文档，随项目按 AGPL-3.0-or-later 提供；文档中使用的字体仍按其 OFL 许可。
- 文档截图中出现的测试 PDF 与测试照片仅在 `.tmp/` 中生成用于验证，不随仓库分发。

import { chromium } from 'playwright-core';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import fs from 'node:fs/promises';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const edge = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';

const browser = await chromium.launch({
  executablePath: edge,
  headless: true,
  args: ['--allow-file-access-from-files', '--disable-gpu'],
});
const page = await browser.newPage({ viewport: { width: 1200, height: 1400 }, deviceScaleFactor: 1.5 });
const source = pathToFileURL(path.join(root, 'scripts', 'demo-source.html')).href;
await page.goto(source, { waitUntil: 'load' });
await page.evaluate(async () => {
  await document.fonts.ready;
  await Promise.all([
    document.fonts.load('400 12pt "Noto SC"', '设计'),
    document.fonts.load('700 66pt "Noto SC"', '设计'),
    document.fonts.load('800 66pt "Manrope"', '05'),
  ]);
});
await page.emulateMedia({ media: 'print' });

const outDir = path.join(root, 'docs', 'previews');
await fs.mkdir(outDir, { recursive: true });
const pages = page.locator('section.page');
const count = await pages.count();
for (let i = 0; i < count; i += 1) {
  await pages.nth(i).screenshot({ path: path.join(outDir, `source-page-${i + 1}.png`) });
}

const pdfPath = path.join(root, 'public', 'field-notes-2025.pdf');
await page.pdf({
  path: pdfPath,
  format: 'A4',
  printBackground: true,
  preferCSSPageSize: true,
  margin: { top: '0', right: '0', bottom: '0', left: '0' },
});
await browser.close();
const stat = await fs.stat(pdfPath);
console.log(`Created ${pdfPath} (${(stat.size / 1024).toFixed(1)} KB), ${count} designed pages.`);

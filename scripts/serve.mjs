import http from 'node:http';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist');
const host = process.env.HOST || '127.0.0.1';
const port = Number(process.env.PORT || 4173);
const baseArg = process.argv.find((arg) => arg.startsWith('--base='));
const rawBase = baseArg ? baseArg.slice('--base='.length) : process.env.BASE_PATH || '';
const basePath = rawBase ? `/${rawBase.replace(/^\/+|\/+$/g, '')}` : '';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.wasm': 'application/wasm',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.pdf': 'application/pdf',
  '.txt': 'text/plain; charset=utf-8',
};

const server = http.createServer(async (req, res) => {
  try {
    const requestUrl = new URL(req.url, `http://${req.headers.host || '127.0.0.1'}`);
    let pathname = decodeURIComponent(requestUrl.pathname);
    if (basePath) {
      if (pathname === basePath) {
        res.writeHead(308, { Location: `${basePath}/${requestUrl.search}` });
        res.end();
        return;
      }
      if (!pathname.startsWith(`${basePath}/`)) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end(`Not found. Try ${basePath}/`);
        return;
      }
      pathname = pathname.slice(basePath.length);
    }
    let relative = pathname.replace(/^\/+/, '');
    if (!relative) relative = 'index.html';
    let absolute = path.resolve(root, relative);
    if (!absolute.startsWith(root + path.sep) && absolute !== root) {
      res.writeHead(403, { 'Content-Type': 'text/plain' });
      res.end('Forbidden');
      return;
    }
    let stat;
    try {
      stat = await fsp.stat(absolute);
    } catch {
      stat = null;
    }
    if (!stat || !stat.isFile()) {
      if (path.extname(relative)) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Not found');
        return;
      }
      absolute = path.join(root, 'index.html');
      stat = await fsp.stat(absolute);
    }
    const ext = path.extname(absolute).toLowerCase();
    const headers = {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Content-Length': stat.size,
      'Cache-Control': 'no-store, max-age=0',
      'Access-Control-Allow-Origin': '*',
    };
    res.writeHead(200, headers);
    if (req.method === 'HEAD') {
      res.end();
      return;
    }
    fs.createReadStream(absolute).pipe(res);
  } catch (error) {
    res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end(String(error));
  }
});

server.listen(port, host, () => {
  console.log(`Yejian preview: http://${host}:${port}${basePath}/`);
});

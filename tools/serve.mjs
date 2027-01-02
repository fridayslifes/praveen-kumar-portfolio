/* Local preview server that mirrors the GitHub Pages layout.

   GitHub Actions publishes main's web/ at the site root and the skeleton branch's web/ under
   /demo/. This server does the same on your machine, so the owner switch (Shift+D, then the
   View demo / View real button) works locally exactly as it does live.

     node tools/serve.mjs                 -> http://127.0.0.1:8796/  and  /demo/
     node tools/serve.mjs --port 8000
     node tools/serve.mjs --no-demo       only the real site

   The demo half comes from the git worktree for branch "skeleton" when one exists, and falls
   back to template/web (the placeholder design source) when it does not. No dependencies. */

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT = path.resolve(import.meta.dirname, '..');
const args = process.argv.slice(2);
const opt = (name, dflt = null) => {
  const eq = args.find((a) => a.startsWith(`--${name}=`));
  if (eq) return eq.slice(name.length + 3);
  const i = args.indexOf(`--${name}`);
  return i > -1 && args[i + 1] ? args[i + 1] : dflt;
};
const PORT = Number(opt('port')) || 8796;
const HOST = opt('host', '127.0.0.1');
const NO_DEMO = args.includes('--no-demo');

const skeletonWorktree = () => {
  try {
    const blocks = execFileSync('git', ['worktree', 'list', '--porcelain'], { cwd: ROOT, encoding: 'utf8' }).split('\n\n');
    for (const block of blocks) {
      const dir = block.split('\n').find((l) => l.startsWith('worktree '))?.slice(9);
      const branch = block.split('\n').find((l) => l.startsWith('branch '))?.slice(7);
      if (branch === 'refs/heads/skeleton' && dir && fs.existsSync(path.join(dir, 'web', 'index.html'))) return dir;
    }
  } catch { /* ignore */ }
  return null;
};

const website = path.join(ROOT, 'web');
const demoSource = NO_DEMO ? null
  : skeletonWorktree()
    ? path.join(skeletonWorktree(), 'web')
    : fs.existsSync(path.join(ROOT, 'template', 'web', 'index.html')) ? path.join(ROOT, 'template', 'web') : null;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};
const page = (req, body, status = 200, type = 'text/plain; charset=utf-8') => {
  req.res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store' });
  req.res.end(body);
};

const server = http.createServer((req, res) => {
  let pathname;
  try { pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); } catch {
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Bad request');
    return;
  }
  let base = website;
  let rel = pathname;
  if (demoSource && (pathname === '/demo' || pathname.startsWith('/demo/'))) {
    base = demoSource;
    rel = pathname.slice('/demo'.length) || '/';
  }
  if (rel.endsWith('/')) rel += 'index.html';
  const file = path.resolve(base, `.${rel}`);
  if (file !== base && !file.startsWith(base + path.sep)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Forbidden');
    return;
  }
  fs.stat(file, (err, stat) => {
    if (err || !stat.isFile()) {
      // Pages-style directory redirect for /demo without a trailing slash.
      if (demoSource && pathname === '/demo') {
        res.writeHead(302, { Location: '/demo/' });
        res.end();
        return;
      }
      res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end('<!doctype html><meta charset="utf-8"><title>Not found</title><h1>404</h1>');
      return;
    }
    res.writeHead(200, {
      'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream',
      'Content-Length': stat.size,
      'Cache-Control': 'no-store',
    });
    if (req.method === 'HEAD') { res.end(); return; }
    fs.createReadStream(file).pipe(res);
  });
});

server.listen(PORT, HOST, () => {
  console.log(`real  http://${HOST}:${PORT}/          (${path.relative(ROOT, website) || 'web'})`);
  if (demoSource) console.log(`demo  http://${HOST}:${PORT}/demo/     (${path.relative(ROOT, demoSource)})`);
  else console.log('demo  off');
  console.log('Owner switch: press Shift+D, then click View demo / View real.');
  console.log('Ctrl+C to stop.');
});

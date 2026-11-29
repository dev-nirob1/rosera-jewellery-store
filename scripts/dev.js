// Runs the Tailwind watcher and a small static server (no extra packages).
const { spawn } = require('child_process');
const http = require('http');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const cliDir = path.join(root, 'node_modules', '@tailwindcss', 'cli');
const { bin } = require(path.join(cliDir, 'package.json'));
const cli = path.join(cliDir, typeof bin === 'string' ? bin : bin.tailwindcss);

const watcher = spawn(
  process.execPath,
  [cli, '-i', './assets/css/input.css', '-o', './assets/css/style.css', '--watch=always'],
  { cwd: root, stdio: 'inherit' }
);

const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon'
};

const server = http.createServer((req, res) => {
  let file;
  try {
    const url = decodeURIComponent(req.url.split('?')[0]);
    file = path.join(root, url.endsWith('/') ? url + 'index.html' : url);
  } catch (e) {
    res.writeHead(400);
    return res.end('Bad request');
  }
  if (!file.startsWith(root + path.sep)) { res.writeHead(403); return res.end('Forbidden'); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end('Not found'); }
    res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(data);
  });
});

let port = Number(process.env.PORT) || 3000;
server.on('error', (e) => {
  if (e.code === 'EADDRINUSE') server.listen(++port, '127.0.0.1');
  else throw e;
});
server.on('listening', () => console.log(`\n  Site running at http://localhost:${port}\n`));
server.listen(port, '127.0.0.1');

process.on('SIGINT', () => { watcher.kill(); process.exit(0); });

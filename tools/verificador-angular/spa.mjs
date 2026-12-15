// uso: node spa.mjs <carpeta> <puerto>: sirve el build y devuelve index.html en rutas del router (como ng serve)
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const [dir, puerto] = process.argv.slice(2);
const tipos = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.txt': 'text/plain', '.ico': 'image/x-icon', '.svg': 'image/svg+xml', '.png': 'image/png' };
http.createServer((req, res) => { try {
  if (req.method === 'POST' && req.url === '/api/pedidos') { res.writeHead(200, { 'Content-Type': 'application/json' }); return res.end('{}'); }
  let f = path.join(dir, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!f.startsWith(path.resolve(dir)) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) f = path.join(dir, 'index.html');
  if (!fs.existsSync(f)) { res.writeHead(404); return res.end('sin build'); }
  res.writeHead(200, { 'Content-Type': tipos[path.extname(f)] ?? 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
} catch (e) { try { res.writeHead(500); res.end('err'); } catch {} } }).listen(Number(puerto));

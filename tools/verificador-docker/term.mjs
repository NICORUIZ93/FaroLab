// term.mjs <entrada.txt> <salida.png>: dibuja una captura de terminal (líneas «$ …» en verde) con Chromium.
import { chromium } from '/home/claude/farolab/web/node_modules/playwright/index.mjs';
import fs from 'node:fs';
const [, , inp, out] = process.argv;
const esc = s => s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
const body = fs.readFileSync(inp, 'utf8').replace(/\n+$/, '').split('\n')
  .map(l => l.startsWith('$ ') ? `<span class="c">$ </span><span class="k">${esc(l.slice(2))}</span>` : esc(l)).join('\n');
const html = `<html><body style="margin:0;background:#fff"><pre id="t" style="margin:0;display:inline-block;min-width:860px;padding:14px 20px;background:#fff;color:#1f2328;font:14px/1.45 'DejaVu Sans Mono',monospace">${body}</pre>
<style>.c{color:#1a7f37}.k{color:#1f2328}</style></body></html>`;
const b = await chromium.launch(); const p = await b.newPage({ deviceScaleFactor: 1 });
await p.setContent(html); await p.locator('#t').screenshot({ path: out }); await b.close();

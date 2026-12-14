// uso: node eval.mjs <url> <ancho> "<expresión JS>" [captura.png]
import { chromium } from '../../web/node_modules/playwright/index.mjs';
const [url, w, expr, out] = process.argv.slice(2);
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: +w, height: 600 } });
await p.goto(url, { waitUntil: 'networkidle' }); await p.waitForTimeout(300);
console.log(JSON.stringify(await p.evaluate(expr)));
if (out) await p.screenshot({ path: out });
await b.close();

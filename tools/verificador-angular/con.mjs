import { chromium } from '../../web/node_modules/playwright/index.mjs';
const [url, out] = process.argv.slice(2);
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 900, height: 420 } });
const logs=[]; p.on('console', m => logs.push(m.type()+': '+m.text().split('\n')[0])); p.on('pageerror', e => logs.push('pageerror: '+e.message.split('\n')[0]));
await p.goto(url, { waitUntil: 'networkidle' }); await p.waitForTimeout(600);
if (out) await p.screenshot({ path: out });
console.log('TEXTO:', (await p.innerText('body')).replace(/\n+/g,' | ').slice(0,200)); console.log(logs.join('\n')); await b.close();

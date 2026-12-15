// uso: node act.mjs <url> '<acciones JSON>'  acciones: [["escribir","Lucía"],["tocar","Guardar",3],["enter"]]
import { chromium } from '../../web/node_modules/playwright/index.mjs';
const [url, acc, shot] = process.argv.slice(2);
const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 900, height: 500 } }); const p = await ctx.newPage();
const logs=[]; p.on('console', m => logs.push(m.type()+': '+m.text().split('\n')[0])); p.on('dialog', d => { logs.push('dialog: '+d.message()); d.dismiss(); }); p.on('pageerror', e => logs.push('pageerror: '+e.message.split('\n')[0]));
const pre = JSON.parse(acc || '[]').filter(a => a[0] === 'lento'); for (const [, v] of pre) await p.route('**/chunk-*.js', async r => { await new Promise(z => setTimeout(z, v)); await r.continue(); });
await p.goto(url, { waitUntil: 'load' }); await p.waitForFunction(() => document.body.innerText.trim().length > 0).catch(()=>{}); const t0 = Date.now();
let marca = Date.now();
try { for (const [tipo, valor, veces] of JSON.parse(acc || '[]')) {
  if (tipo === 'escribir') await p.locator('input').first().pressSequentially(valor);
  if (tipo === 'tocarEn') { const t = p.getByText(new RegExp(veces, 'i')).first(); await t.locator('..').getByRole('button', { name: valor, exact: true }).first().click(); }
  if (tipo === 'esperarDesdeAbrir') { const falta = valor + 150 - (Date.now() - t0); if (falta > 0) await p.waitForTimeout(falta); continue; }
  if (tipo === 'esperarDesdeClic') { const falta = valor - (Date.now() - marca); if (falta > 0) await p.waitForTimeout(falta); continue; }
  if (tipo === 'lento') continue;
  if (tipo === 'recargar') { await p.reload({ waitUntil: 'load' }); await p.waitForTimeout(400); continue; }
  if (tipo === 'offline') { await ctx.setOffline(true); continue; }
  if (tipo === 'esperar') { await p.waitForTimeout(valor); continue; }
  if (tipo === 'teclas') { await p.locator('input').first().pressSequentially(valor); continue; }
  if (tipo === 'borrar') { for (let i=0;i<valor;i++) await p.locator('input').first().press('Backspace'); continue; }
  if (tipo === 'reemplazar') { await p.locator('input').first().fill(''); await p.locator('input').first().pressSequentially(valor); continue; }
  if (tipo === 'campo') { await p.locator('input').nth(valor).pressSequentially(veces); }
  if (tipo === 'rellenar') { await p.locator('input').nth(valor).fill(veces); }
  if (tipo === 'numero') { await p.locator('input[type=number]').first().fill(valor); }
  if (tipo === 'ultimo') { await p.locator('input').last().pressSequentially(valor); }
  if (tipo === 'foco') { await p.locator('input').nth(valor).click(); }
  if (tipo === 'afuera') { await p.evaluate(() => document.activeElement instanceof HTMLElement && document.activeElement.blur()); }
  if (tipo === 'elegir') { await p.locator('select').first().selectOption({ label: valor }); }
  if (tipo === 'tocarRapido') { await p.getByRole('button', { name: valor, exact: true }).first().click(); continue; }
  if (tipo === 'tecla') { await p.keyboard.press(valor); await p.waitForTimeout(120); continue; }
  if (tipo === 'tocarTexto') { await p.getByText(valor, { exact: true }).first().click(); }
  if (tipo === 'irA') { await p.evaluate(v => { const a = document.createElement('a'); a.href = v; document.body.appendChild(a); a.click(); a.remove(); }, valor); await p.waitForTimeout(400); continue; }
  if (tipo === 'js') { await p.evaluate(valor); continue; }
  if (tipo === 'tocarN') { await p.getByRole('button', { name: valor, exact: true }).nth(veces).click(); }
  if (tipo === 'tocarIdx') { await p.locator('button').nth(valor).click(); }
  if (tipo === 'enter') await p.locator('input').first().press('Enter');
  if (tipo === 'tocar') for (let i = 0; i < (veces || 1); i++) { const rx = new RegExp('^' + valor.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')); const bt = p.getByRole('button', { name: valor, exact: true }).or(p.getByRole('link', { name: valor, exact: true })).or(p.getByRole('button', { name: rx })).or(p.getByRole('link', { name: rx })); await (valor.startsWith('el bot') ? p.locator('button').first() : bt.first()).click(); await p.waitForTimeout(200); }
  marca = Date.now(); if (tipo !== 'tocarRapido') await p.waitForTimeout(150);
}
} catch (e) { logs.push('accion-fallo: '+e.message.split('\n')[0]); }
if (!JSON.parse(acc||'[]').some(a=>a[0].startsWith('esperar'))) await p.waitForTimeout(300);
if (shot) { await p.setViewportSize({ width: 900, height: Math.min(700, Math.max(260, await p.evaluate(() => document.body.scrollHeight + 24))) }); await p.screenshot({ path: shot }); }
console.log('TEXTO:', ((await p.innerText('body')) + ' ' + (await Promise.all(p.frames().slice(1).map(f => f.innerText('body').catch(() => '')))).join(' ')).replace(/\n+/g,' | ').slice(0,300)); console.log(logs.join('\n')); await b.close();

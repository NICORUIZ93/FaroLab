import { BrowserContext, Page, expect, test } from '@playwright/test';

// Google y Drive simulados en memoria: se prueba nuestro lado (fusión, avisos, cambio de cuenta) sin tocar una cuenta real.
class DriveFalso {
  archivos = new Map<string, { id: string; texto: string }>();
  rechazar = false;
  escrituras = 0;
  constructor(readonly correos: Record<string, string>) {}

  async conectar(ctx: BrowserContext, persona: string): Promise<void> {
    await ctx.route(u => u.pathname === '/' || u.pathname.startsWith('/curso'), async ruta => {
      if (ruta.request().resourceType() !== 'document') return ruta.fallback();
      const r = await ruta.fetch();
      await ruta.fulfill({ response: r, body: (await r.text()).replace('name="google-client-id" content=""', 'name="google-client-id" content="prueba.apps.googleusercontent.com"') });
    });
    await ctx.route('https://accounts.google.com/gsi/client', ruta => ruta.fulfill({
      contentType: 'text/javascript',
      body: `window.google={accounts:{oauth2:{initTokenClient:c=>({requestAccessToken:()=>setTimeout(()=>c.callback({access_token:'${persona}',expires_in:3600,scope:c.scope}),20)}),revoke(){}}}};`,
    }));
    await ctx.route('https://www.googleapis.com/**', async ruta => {
      const p = ruta.request(); const u = new URL(p.url());
      const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
      const json = (b: unknown, status = 200) => ruta.fulfill({ status, headers: cors, json: b });
      if (p.method() === 'OPTIONS') return ruta.fulfill({ status: 204, headers: cors });
      if (this.rechazar) return json({}, 401);
      const quien = (p.headers()['authorization'] ?? '').replace('Bearer ', '');
      const suyo = this.archivos.get(quien);
      if (u.pathname.endsWith('/about')) return json({ user: { permissionId: `id-${quien}`, emailAddress: this.correos[quien] } });
      if (u.pathname.startsWith('/upload/')) { this.escrituras++; suyo!.texto = p.postData() ?? ''; return json({ id: suyo!.id }); }
      if (p.method() === 'POST') { this.archivos.set(quien, { id: `f-${quien}`, texto: '' }); return json({ id: `f-${quien}` }); }
      if (u.searchParams.get('alt') === 'media') return ruta.fulfill({ headers: cors, body: suyo!.texto });
      return json({ files: suyo ? [{ id: suyo.id }] : [] });
    });
  }
  modulos(quien: string): number[] { return JSON.parse(this.archivos.get(quien)?.texto || '{}').tracks?.java?.completedModules ?? []; }
}

const sembrar = (page: Page, modulos: number[]) => page.evaluate(m => {
  localStorage.setItem('farolab-progress-v2', JSON.stringify({ java: { completedModules: m, completedExercises: [], completedTopics: [] } }));
}, modulos);
const enEquipo = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('farolab-progress-v2') ?? '{}').java?.completedModules ?? []);
const boton = (page: Page) => page.locator('app-boton-cuenta button');
const abrir = async (page: Page, modulos: number[]) => { await page.goto('/'); await sembrar(page, modulos); await page.reload(); };

test('cuenta: sin ID de Google no aparece ningún botón de entrar', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.topbar')).toBeVisible();
  await expect(boton(page)).toHaveCount(0);
  await expect(page.locator('.backup')).toContainText('se guarda localmente en este navegador');
});

test('cuenta: el avance de dos equipos se junta y no se pierde nada', async ({ browser }) => {
  const drive = new DriveFalso({ nico: 'nico@ejemplo.co' });
  const [casa, trabajo] = [await browser.newContext(), await browser.newContext()];
  await drive.conectar(casa, 'nico'); await drive.conectar(trabajo, 'nico');
  const [a, b] = [await casa.newPage(), await trabajo.newPage()];

  await abrir(a, [1, 2]);
  await boton(a).click();
  await expect(boton(a)).toHaveText('Guardado');
  expect(drive.modulos('nico')).toEqual([1, 2]);

  await abrir(b, [5]);
  await boton(b).click();
  await expect(boton(b)).toHaveText('Guardado');
  expect(drive.modulos('nico')).toEqual([1, 2, 5]);
  expect(await enEquipo(b)).toEqual([1, 2, 5]);
  await casa.close(); await trabajo.close();
});

test('cuenta: un avance nuevo se sube solo y, si la sesión vence, pide conectar sin perderlo', async ({ browser }) => {
  const drive = new DriveFalso({ nico: 'nico@ejemplo.co' });
  const ctx = await browser.newContext(); await drive.conectar(ctx, 'nico');
  const page = await ctx.newPage(); await abrir(page, [1]);
  await boton(page).click();
  await expect(boton(page)).toHaveText('Guardado');

  await page.locator('a[href="/curso/java/0"], a[href="/curso/java/2"]').first().click();
  await expect(page).toHaveURL(/\/curso\/java\/\d+/);
  const antes = drive.escrituras;
  await page.getByRole('button', { name: /Marcar tema como leído/ }).first().click();
  await expect.poll(() => drive.escrituras, { timeout: 15_000 }).toBeGreaterThan(antes);
  await expect(boton(page)).toHaveText('Guardado');

  drive.rechazar = true;
  await page.getByRole('button', { name: /Marcar tema como leído/ }).first().click();
  await expect(boton(page)).toHaveText('Conectar', { timeout: 15_000 });
  drive.rechazar = false;
  await boton(page).click();
  await expect(boton(page)).toHaveText('Guardado');
  await ctx.close();
});

test('cuenta: otra persona en el mismo navegador no recibe el avance ajeno', async ({ browser }) => {
  const drive = new DriveFalso({ nico: 'nico@ejemplo.co', lore: 'lore@ejemplo.co' });
  const ctx = await browser.newContext(); await drive.conectar(ctx, 'nico');
  const page = await ctx.newPage(); await abrir(page, [1, 2]);
  await boton(page).click();
  await expect(boton(page)).toHaveText('Guardado');
  await page.getByRole('button', { name: 'Salir de la cuenta' }).click();
  await expect(boton(page)).toHaveText('Entrar');

  await ctx.unrouteAll(); await drive.conectar(ctx, 'lore'); await page.reload();
  await boton(page).click();
  await expect(boton(page)).toHaveText('Guardado');
  expect(drive.modulos('lore')).toEqual([]);
  expect(drive.modulos('nico')).toEqual([1, 2]);

  await page.getByRole('button', { name: 'Salir de la cuenta' }).click();
  await ctx.unrouteAll(); await drive.conectar(ctx, 'nico'); await page.reload();
  await boton(page).click();
  await expect(boton(page)).toHaveText('Guardado');
  expect(await enEquipo(page)).toEqual([1, 2]);
  await ctx.close();
});

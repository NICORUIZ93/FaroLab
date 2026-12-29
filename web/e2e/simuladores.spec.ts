import { test, expect } from '@playwright/test';

interface SimCase {
  name: string;
  url: string;
  selector: string;
  role?: 'button' | 'tab';
  buttonName: RegExp;
  expectedText: RegExp;
}

const SIMULATORS: SimCase[] = [
  {
    name: 'opamp-simulador',
    url: '/curso/electronica-i/1',
    selector: '.opamp-sim',
    role: 'tab',
    buttonName: /Seguidor/i,
    expectedText: /1,00|1\.00/,
  },
  {
    name: 'rlc-bode-simulador',
    url: '/curso/circuitos-ii/5',
    selector: '.rlc-bode-sim',
    role: 'tab',
    buttonName: /Pasa-bajas/i,
    expectedText: /Hz/,
  },
  {
    name: 'pid-simulador',
    url: '/curso/control-1/14',
    selector: '.pid-sim',
    buttonName: /PID amortiguado/i,
    expectedText: /%|s/,
  },
  {
    name: 'fourier-simulador',
    url: '/curso/senales-sistemas/9',
    selector: '.fourier-sim',
    buttonName: /Triangular/i,
    expectedText: /%/,
  },
  {
    name: 'buck-boost-simulador',
    url: '/curso/electronica-potencia/4',
    selector: '.buck-boost-sim',
    buttonName: /Boost/i,
    expectedText: /CCM|DCM/,
  },
  {
    name: 'matriz-2d-simulador',
    url: '/curso/algebra-lineal/3',
    selector: '.matriz-2d-sim',
    buttonName: /Rotaci/i,
    expectedText: /0,70 ± 0,70i/,
  },
  {
    name: 'riemann-derivada-simulador',
    url: '/curso/calculo/1',
    selector: '.riemann-derivada-sim',
    buttonName: /Integral|Riemann/i,
    expectedText: /Integral|Exacta/i,
  },
  {
    name: 'campos-em-simulador',
    url: '/curso/fisica-em/0',
    selector: '.campos-em-sim',
    buttonName: /Dos positivas/i,
    expectedText: /Repulsi|x = 0,00 m/i,
  },
  {
    name: 'thevenin-simulador',
    url: '/curso/circuitos-i/3',
    selector: '.thevenin-sim',
    buttonName: /Alta eficiencia/i,
    expectedText: /80 %/,
  },
  {
    name: 'fasores-simulador',
    url: '/curso/matematicas-base/7',
    selector: '.fasores-sim',
    buttonName: /Contrafase/i,
    expectedText: /0,00 ∠/,
  },
  {
    name: 'polos-z-simulador',
    url: '/curso/control-2/2',
    selector: '.polos-z-sim',
    buttonName: /Inestable/i,
    expectedText: /Inestable \(|z| > 1\)/,
  },
  {
    name: 'convolucion-simulador',
    url: '/curso/senales-sistemas/3',
    selector: '.convolucion-sim',
    buttonName: /Pulsos iguales/i,
    expectedText: /1,50/,
  },
  {
    name: 'edo-segundo-orden-simulador',
    url: '/curso/ecuaciones-diferenciales/5',
    selector: '.edo-segundo-orden-sim',
    buttonName: /Crítico/i,
    expectedText: /Crítico \(ζ = 1\)/,
  },
  {
    name: 'diodo-rectificador-simulador',
    url: '/curso/electronica-i/6',
    selector: '.diodo-rectificador-sim',
    buttonName: /Media onda/i,
    expectedText: /60 Hz/,
  },
  {
    name: 'bjt-recta-carga-simulador',
    url: '/curso/electronica-i/7',
    selector: '.bjt-recta-carga-sim',
    buttonName: /Saturación/i,
    expectedText: /Saturación/,
  },
  {
    name: 'lugar-raices-simulador',
    url: '/curso/control-1/11',
    selector: '.lugar-raices-sim',
    buttonName: /Inestable/i,
    expectedText: /Inestable/,
  },
];

test.describe('simuladores interactivos de ingeniería y matemáticas', () => {
  for (const sim of SIMULATORS) {
    test(`${sim.name} renderiza SVG interactivo y responde a presets`, async ({ page }) => {
      await page.goto(sim.url);
      const host = page.locator(sim.selector).first();
      await expect(host).toBeVisible();
      await expect(host.locator('svg').first()).toBeVisible();
      await host.getByRole(sim.role ?? 'button', { name: sim.buttonName }).first().click();
      await expect(host).toContainText(sim.expectedText);
    });
  }

  test('sliders en vivo y temas Claro/Sepia/Noche funcionan sin romper simuladores', async ({ page }) => {
    await page.goto('/curso/circuitos-i/3');
    const host = page.locator('.thevenin-sim').first();
    await expect(host).toBeVisible();
    const vsSlider = host.locator('input[type="range"]').first();
    await vsSlider.fill('30');
    await vsSlider.dispatchEvent('input');
    await expect(host).toContainText('10,00 V');

    for (const theme of ['Claro', 'Sepia', 'Noche']) {
      await page.getByRole('button', { name: theme, exact: true }).click();
      await expect(host).toBeVisible();
      await expect(host.locator('svg').first()).toBeVisible();

      const lowContrast = await page.evaluate(() => {
        const cs = getComputedStyle(document.documentElement);
        const parseHex = (raw: string): [number, number, number] | null => {
          const h = raw.trim().replace('#', '');
          if (h.length !== 6) return null;
          return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
        };
        const lum = ([r, g, b]: [number, number, number]) => {
          const ch = (v: number) => {
            const s = v / 255;
            return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
          };
          return 0.2126 * ch(r) + 0.7152 * ch(g) + 0.0722 * ch(b);
        };
        const ratio = (a: string, b: string) => {
          const ra = parseHex(a);
          const rb = parseHex(b);
          if (!ra || !rb) return 21;
          const la = lum(ra);
          const lb = lum(rb);
          return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
        };
        const bgs = ['--bg', '--bg-elevated', '--bg-subtle'];
        const fgs = ['--text', '--text-secondary', '--text-faint', '--accent', '--success', '--warning', '--error'];
        const issues: string[] = [];
        for (const bg of bgs) {
          for (const fg of fgs) {
            const r = ratio(cs.getPropertyValue(fg), cs.getPropertyValue(bg));
            if (r < 4.5) issues.push(`${fg} on ${bg} = ${r.toFixed(2)}`);
          }
        }
        return issues;
      });
      expect(lowContrast, `Contraste WCAG AA en tema ${theme}`).toEqual([]);
    }
  });

  test('simuladores son operables solo con teclado (focus, flechas y Enter)', async ({ page }) => {
    await page.goto('/curso/circuitos-i/3');
    const host = page.locator('.thevenin-sim').first();
    await expect(host).toBeVisible();

    const vsSlider = host.locator('input[type="range"]').first();
    const initialVal = await vsSlider.inputValue();
    await vsSlider.focus();
    await page.keyboard.press('ArrowRight');
    expect(await vsSlider.inputValue()).not.toBe(initialVal);

    const shortBtn = host.getByRole('button', { name: /Casi cortocircuito/i });
    await shortBtn.focus();
    await page.keyboard.press('Enter');
    await expect(host).toContainText('0,5 Ω');
  });

  test('prácticas interactivas califican respuesta incorrecta y correcta en tiempo real', async ({ page }) => {
    await page.goto('/curso/circuitos-i/3');
    const quiz = page.locator('.practica-card').filter({ hasText: 'corriente pasa por una carga' }).first();
    await expect(quiz).toBeVisible();
    const input = quiz.locator('input').first();
    await input.fill('99');
    await quiz.getByRole('button', { name: /Comprobar/i }).click();
    await expect(quiz).not.toHaveClass(/is-correct/);
    await input.fill('0,5');
    await quiz.getByRole('button', { name: /Comprobar/i }).click();
    await expect(quiz).toHaveClass(/is-correct/);
  });

  test('buscador rápido (Ctrl+K) encuentra y abre simuladores interactivos', async ({ page }) => {
    await page.goto('/');
    await page.keyboard.press('Control+k');
    const searchInput = page.getByRole('textbox', { name: /Buscar cursos/i });
    await expect(searchInput).toBeVisible();
    await searchInput.fill('recta de carga');
    const option = page.getByRole('option', { name: /Simulador de Transistor BJT/i }).first();
    await expect(option).toBeVisible();
    await option.click();
    await expect(page).toHaveURL(/\/curso\/electronica-i\/7/);
    await expect(page.locator('.bjt-recta-carga-sim').first()).toBeVisible();
  });

  test('galería /simuladores lista los 16 laboratorios, filtra y abre laboratorio independiente', async ({ page }) => {
    await page.goto('/simuladores');
    await expect(page.locator('.sim-card')).toHaveCount(16);
    await page.getByRole('button', { name: 'Control y Señales' }).click();
    await expect(page.locator('.sim-card')).toHaveCount(5);
    await page.getByRole('searchbox').fill('Routh');
    await expect(page.locator('.sim-card')).toHaveCount(1);
    await page.getByRole('link', { name: /Abrir laboratorio/i }).click();
    await expect(page).toHaveURL(/\/animaciones\/lugar-raices-simulador/);
    await expect(page.locator('.lugar-raices-sim svg').first()).toBeVisible();
  });
});

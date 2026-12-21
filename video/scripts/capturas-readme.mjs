// Capturas del README: recorre el caso del taller como en la grabación de la demo (E1, E2, E3,
// el registro D1, confirmar lo que ofrece el panel, diagnóstico) y guarda PNG claros y oscuros
// de la interfaz y de los entregables en docs/img/. No gasta: el servidor debe correr con
// DEMO_MODE=true (el de wrangler.jsonc), que reproduce las llamadas grabadas.
//   npx vite build && npx vite preview --port 5191   (en la raíz del repo)
//   node scripts/capturas-readme.mjs [url-base]       (en video/)
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const aqui = dirname(fileURLToPath(import.meta.url));
const salida = resolve(aqui, '../../docs/img');
const base = (process.argv[2] ?? 'http://localhost:5191').replace(/\/$/, '');
mkdirSync(salida, { recursive: true });

const navegador = await chromium.launch();
const contexto = await navegador.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, locale: 'es-MX' });
await contexto.addInitScript(() => localStorage.setItem('indagora-intro-vista', '1'));
const p = await contexto.newPage();

const salud = await (await p.request.get(`${base}/api/salud`)).json();
if (!salud.demo) throw new Error('El servidor no está en DEMO_MODE: estas capturas no deben gastar créditos.');

const boton = (nombre) => p.getByRole('button', { name: nombre, exact: false });
const clic = async (nombre) => { await boton(nombre).first().click(); };
const esperarLibre = async () => { await p.waitForLoadState('networkidle'); await p.waitForTimeout(600); };

// El recorrido usa la interfaz en inglés (etiquetas estables); las capturas se toman en español.
await p.goto(`${base}/?lang=en`);
await clic('Use the workshop case');
await esperarLibre();
await clic('End interview and analyze');
await esperarLibre();
await clic('Role interviews');
for (const rol of ['Jefe de taller', 'Encargada de compras']) {
  await clic(`Interview ${rol}`);
  await esperarLibre();
  await clic('End interview and analyze');
  await esperarLibre();
}
await clic('Add the case document');
await esperarLibre();
for (let i = 0; i < 40; i++) {
  const b = boton('They say the same, confirm');
  if ((await b.count()) === 0) break;
  await b.first().click();
  await esperarLibre();
}
await clic('Go to the diagnosis');
await clic('Run the diagnosis');
await p.getByText('Generated when the diagnosis ended').waitFor({ timeout: 120_000 });

// Captura de un bloque: el contenedor del encabezado (h2/h3) que empieza con el texto dado.
async function bloque(encabezado) {
  const h = p.locator('main h2, main h3').filter({ hasText: new RegExp(`^${encabezado}`) }).first();
  return h.locator('xpath=..');
}

// Del encabezado dado al primer elemento siguiente que cumpla el selector (tabla, diagrama).
async function tramo(encabezado, selector, archivo) {
  const caja = await p.evaluate(([texto, sel]) => {
    const h = [...document.querySelectorAll('main h2, main h3')].find((e) => e.textContent.trim().startsWith(texto));
    let fin = h?.nextElementSibling;
    while (fin && !fin.matches(sel) && !fin.querySelector(sel)) fin = fin.nextElementSibling;
    if (!h || !fin) return null;
    const a = h.getBoundingClientRect(); const b = fin.getBoundingClientRect(); const pad = 16;
    return { x: Math.min(a.left, b.left) - pad + scrollX, y: a.top - pad + scrollY, width: Math.max(a.right, b.right) - Math.min(a.left, b.left) + 2 * pad, height: b.bottom - a.top + 2 * pad };
  }, [encabezado, selector]);
  if (!caja) throw new Error(`No encontré el tramo ${encabezado}`);
  await p.screenshot({ path: archivo, clip: caja, fullPage: true });
}

for (const tema of ['claro', 'oscuro']) {
  await p.emulateMedia({ colorScheme: tema === 'claro' ? 'light' : 'dark' });
  await p.goto(`${base}/?lang=es`);
  await p.getByText('Generado al terminar el diagnóstico').waitFor({ timeout: 30_000 });
  await p.waitForTimeout(800);
  await p.screenshot({ path: `${salida}/app-entregables-${tema}.png` });
  await p.locator('section.resumen-final').screenshot({ path: `${salida}/resultado-${tema}.png` });
  await tramo('Es / No Es', 'table', `${salida}/es-no-es-${tema}.png`);
  await tramo('Diagrama de causa', 'svg', `${salida}/ishikawa-${tema}.png`);
  await (await bloque('Cinco porqués')).screenshot({ path: `${salida}/porques-${tema}.png` });
  await (await bloque('Indicadores')).screenshot({ path: `${salida}/indicadores-${tema}.png` });
  console.log(`capturas ${tema} listas`);
}

await navegador.close();

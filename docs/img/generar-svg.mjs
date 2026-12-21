// Genera las imágenes SVG del README en versión clara y oscura, con los tokens de
// src/client/caso/caso.css: grises neutros, un solo color de acción, bordes de 1 px, sin sombras,
// una sola sans y pastillas N0–N4 con contorno. Los números de las gráficas son los publicados
// en docs/evaluacion.md. Uso: node docs/img/generar-svg.mjs
import { writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const aqui = dirname(fileURLToPath(import.meta.url));

const TEMAS = {
  claro: {
    fondo: '#FAFAFA', sup: '#FFFFFF', sup2: '#F7F7F7', borde: '#E7E7E7', borde2: '#D6D6D6',
    texto: '#111111', texto2: '#4D4D4D', texto3: '#8A8A8A', acento: '#111111', sobre: '#FFFFFF',
    ok: '#15803D', okb: '#BBF7D0', error: '#B91C1C', errorb: '#FECACA',
    n: { 0: ['#8A8A8A', '#E2E2E2'], 1: ['#A16207', '#F2D98A'], 2: ['#475569', '#D5DCE5'], 3: ['#15803D', '#B7E4C4'], 4: ['#6D28D9', '#DDD0F7'] },
    // Series validadas (dataviz, slots 1–3 sobre #FFFFFF).
    serie: ['#257de0', '#f47230', '#00b894'],
  },
  oscuro: {
    fondo: '#111112', sup: '#18181A', sup2: '#1F1F22', borde: '#2A2A2E', borde2: '#3A3A3F',
    texto: '#EDEDED', texto2: '#B4B4B4', texto3: '#7C7C7C', acento: '#EDEDED', sobre: '#111111',
    ok: '#4ADE80', okb: '#1E4D2E', error: '#F87171', errorb: '#5C2222',
    n: { 0: ['#8A8A8A', '#3A3A3F'], 1: ['#FACC15', '#4D4115'], 2: ['#A3B3C7', '#334155'], 3: ['#4ADE80', '#1E4D2E'], 4: ['#C4B5FD', '#3F2D6B'] },
    serie: ['#338ced', '#e76624', '#00a888'],
  },
};

const SANS = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Inter, Helvetica, Arial, sans-serif";
const MONO = "ui-monospace, 'SFMono-Regular', 'Cascadia Mono', Consolas, monospace";
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// ---------- piezas ----------
const ancho = (s, tam, mono = false) => s.length * tam * (mono ? 0.62 : 0.56);

function texto(t, x, y, { tam = 14, color, peso = 400, ancla = 'start', mono = false, cursiva = false } = {}) {
  return `<text x="${x}" y="${y}" font-family="${mono ? MONO : SANS}" font-size="${tam}" font-weight="${peso}" fill="${color}" text-anchor="${ancla}"${cursiva ? ' font-style="italic"' : ''}>${esc(t)}</text>`;
}

function caja(T, x, y, w, h, { relleno = T.sup, borde = T.borde2, r = 8 } = {}) {
  return `<rect x="${x + 0.5}" y="${y + 0.5}" width="${w - 1}" height="${h - 1}" rx="${r}" fill="${relleno}" stroke="${borde}" stroke-width="1"/>`;
}

// Pastilla con contorno, como en la app. Devuelve [svg, ancho].
function pastilla(T, t, x, y, { color = T.texto2, borde = T.borde2, tam = 12, mono = false, peso = 500 } = {}) {
  const w = Math.round(ancho(t, tam, mono) + 18);
  const h = tam + 10;
  return [`<rect x="${x + 0.5}" y="${y + 0.5}" width="${w - 1}" height="${h - 1}" rx="${h / 2}" fill="${T.sup}" stroke="${borde}"/>` +
    texto(t, x + w / 2, y + h / 2 + tam * 0.36, { tam, color, peso, ancla: 'middle', mono }), w];
}

const nivel = (T, n, x, y, extra = '') => pastilla(T, `N${n}${extra}`, x, y, { color: T.n[n][0], borde: T.n[n][1], peso: 600 });

// Chip de evidencia: E2-015 · N4
function chip(T, id, n, x, y) {
  const w = Math.round(ancho(id, 12, true) + ancho(` N${n}`, 12) + 18);
  return [`<rect x="${x + 0.5}" y="${y + 0.5}" width="${w - 1}" height="21" rx="5" fill="${T.sup2}" stroke="${T.borde}"/>` +
    texto(id, x + 8, y + 15, { tam: 12, color: T.texto2, mono: true }) +
    texto(`N${n}`, x + 8 + ancho(id, 12, true) + 4, y + 15, { tam: 11.5, color: T.n[n][0], peso: 600 }), w];
}

function flecha(T, x1, y1, x2, y2, { color = T.texto3, punta = true, discontinua = false } = {}) {
  const id = `p${color.replace('#', '')}`;
  return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="1.5"${discontinua ? ' stroke-dasharray="4 4"' : ''}${punta ? ` marker-end="url(#${id})"` : ''}/>`;
}
function camino(T, d, { color = T.texto3, discontinua = false } = {}) {
  const id = `p${color.replace('#', '')}`;
  return `<path d="${d}" fill="none" stroke="${color}" stroke-width="1.5"${discontinua ? ' stroke-dasharray="4 4"' : ''} marker-end="url(#${id})"/>`;
}
const puntas = (T) => [T.texto3, T.texto2, T.ok, T.error, T.acento]
  .map((c) => `<marker id="p${c.replace('#', '')}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="${c}"/></marker>`).join('');

function svg(T, w, h, titulo, cuerpo) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(titulo)}">
<title>${esc(titulo)}</title>
<defs>${puntas(T)}</defs>
<rect width="${w}" height="${h}" fill="${T.fondo}"/>
${cuerpo}
</svg>
`;
}

// Línea de texto partida en renglones de a lo más n caracteres.
function renglones(t, n) {
  const out = []; let l = '';
  for (const p of t.split(' ')) { if ((l + ' ' + p).trim().length > n) { out.push(l); l = p; } else l = (l + ' ' + p).trim(); }
  if (l) out.push(l);
  return out;
}
const parrafo = (t, x, y, n, op) => renglones(t, n).map((r, i) => texto(r, x, y + i * (op.alto ?? op.tam * 1.45), op)).join('');

// ---------- banner ----------
function banner(T) {
  let c = '';
  // Marca
  c += `<rect x="72" y="72" width="44" height="44" rx="9" fill="${T.acento}"/>` + texto('I', 94, 103, { tam: 24, color: T.sobre, peso: 700, ancla: 'middle' });
  c += texto('Indagora', 134, 106, { tam: 34, color: T.texto, peso: 650 });
  c += texto('The organizational diagnosis agent', 72, 196, { tam: 46, color: T.texto, peso: 650 });
  c += texto('that investigates before it prescribes.', 72, 252, { tam: 46, color: T.texto, peso: 650 });
  c += texto('Every conclusion points to the sentence that supports it. The code checks every move before it happens.', 72, 300, { tam: 19, color: T.texto2 });

  // Recorrido: oración → nivel → causa → plan
  const y = 360, h = 196, w = 262, g = 46;
  const xs = [72, 72 + w + g, 72 + 2 * (w + g), 72 + 3 * (w + g)];
  const etiqueta = (x, t) => texto(t.toUpperCase(), x + 20, y + 32, { tam: 11.5, color: T.texto3, peso: 600 });

  c += caja(T, xs[0], y, w, h) + etiqueta(xs[0], 'A real sentence');
  c += chip(T, 'E3-018', 4, xs[0] + 20, y + 48)[0];
  c += texto('Encargada de compras · turno 12', xs[0] + 20 + 92, y + 63, { tam: 12, color: T.texto3 });
  c += parrafo('“Brevánez se tarda entre ocho y doce días, porque lo manda desde su bodega en otro estado.”', xs[0] + 20, y + 102, 30, { tam: 16, color: T.texto, cursiva: true, alto: 23 });

  c += caja(T, xs[1], y, w, h) + etiqueta(xs[1], 'Level, computed by code');
  let px = xs[1] + 20;
  for (const n of [0, 1, 2, 3, 4]) {
    const [s, pw] = n === 4 ? nivel(T, n, px, y + 50) : pastilla(T, `N${n}`, px, y + 50, { color: T.texto3, borde: T.borde });
    c += s; px += pw + 6;
  }
  c += parrafo('One source never passes N2. N3 needs two roles and your confirmation; N4, a document.', xs[1] + 20, y + 112, 31, { tam: 14.5, color: T.texto2, alto: 21 });

  c += caja(T, xs[2], y, w, h, { borde: T.acento }) + etiqueta(xs[2], 'Main cause');
  c += parrafo('Hardware supplier changed in February: 9.4 days instead of 3.1.', xs[2] + 20, y + 66, 28, { tam: 16.5, color: T.texto, peso: 600, alto: 23 });
  c += nivel(T, 4, xs[2] + 20, y + 146, ' · Document')[0];

  c += caja(T, xs[3], y, w, h) + etiqueta(xs[3], 'Plan in three lanes');
  ['Contain now', 'Fix the cause', 'Keep it from returning'].forEach((t, i) => {
    const yy = y + 52 + i * 44;
    c += caja(T, xs[3] + 20, yy, w - 40, 34, { relleno: T.sup2, borde: T.borde, r: 6 }) + texto(t, xs[3] + 34, yy + 22, { tam: 14, color: T.texto });
  });

  for (let i = 0; i < 3; i++) c += flecha(T, xs[i] + w + 6, y + h / 2, xs[i + 1] - 6, y + h / 2, { color: T.texto2 });

  c += texto('Kepner & Tregoe · Weisbord · Ishikawa · Denzin · built on the Meta Model API · fictional data only', 72, 600, { tam: 14, color: T.texto3 });
  return svg(T, 1280, 640, 'Indagora: a real sentence, its evidence level computed by code, the main cause, and a plan in three lanes', c);
}

// ---------- diagrama 1: los seis pasos ----------
function flujo(T) {
  const pasos = [
    ['Framing', 'Who asks, what they decide, scope, people, records.', ['You']],
    ['First interview', 'The code proposes each question from empty tool boxes.', ['You', 'The code']],
    ['Tools', 'A visible rule picks the method from the evidence.', ['The code']],
    ['Role interviews', 'Each closing runs a checkpoint; you confirm corroborations.', ['You', 'The code', 'The model']],
    ['Diagnosis', 'The model proposes each move; the code approves or rejects it.', ['The model', 'The code']],
    ['Deliverables', 'Cause, three-lane plan, Is / Is Not, Ishikawa, five whys, indicators.', ['The model', 'The code']],
  ];
  let c = texto('The guided flow, and who does each step', 48, 54, { tam: 22, color: T.texto, peso: 650 });
  const w = 181, g = 19, y = 96, h = 250;
  pasos.forEach(([titulo, desc, quien], i) => {
    const x = 48 + i * (w + g);
    c += caja(T, x, y, w, h);
    c += `<circle cx="${x + 32}" cy="${y + 34}" r="13.5" fill="${T.sup}" stroke="${T.acento}"/>` + texto(String(i + 1), x + 32, y + 39, { tam: 13, color: T.texto, peso: 600, ancla: 'middle' });
    c += texto(titulo, x + 18, y + 80, { tam: 16, color: T.texto, peso: 650 });
    c += parrafo(desc, x + 18, y + 106, 24, { tam: 13, color: T.texto2, alto: 19 });
    quien.forEach((q, j) => { c += pastilla(T, q, x + 18, y + h - 38 - (quien.length - 1 - j) * 28, { tam: 11.5 })[0]; });
    if (i < pasos.length - 1) c += flecha(T, x + w + 3, y + h / 2, x + w + g - 3, y + h / 2);
  });
  c += texto('No model call in steps 1 and 3. Voice answers are transcribed by the model; everything else the model writes is checked by code.', 48, 390, { tam: 13.5, color: T.texto3 });
  return svg(T, 1280, 420, 'The guided flow in six steps and who does each one: you, the code or the model', c);
}

// ---------- diagrama 2: el bucle ----------
function bucle(T) {
  let c = texto('One step of the agent loop', 48, 54, { tam: 22, color: T.texto, peso: 650 });
  const y = 120, h = 118, w = 210;
  const nodos = [
    ['Decide', 'The model proposes one move from a fixed list.', 'The model'],
    ['Guards', 'The code approves or rejects it before anything runs.', 'The code'],
    ['Execute', 'Only an approved move runs.', 'The model'],
    ['Review', 'Every output must point to verified sentences.', 'The code'],
    ['Criterion', 'Is there a cause that explains every Is / Is Not row?', 'The code'],
  ];
  const xs = nodos.map((_, i) => 48 + i * (w + 33));
  nodos.forEach(([t, d, q], i) => {
    const x = xs[i];
    c += caja(T, x, y, w, h, { borde: i === 1 ? T.acento : T.borde2 });
    c += texto(t, x + 16, y + 30, { tam: 16, color: T.texto, peso: 650 });
    c += pastilla(T, q, x + w - 16 - Math.round(ancho(q, 11) + 18), y + 14, { tam: 11 })[0];
    c += parrafo(d, x + 16, y + 58, 28, { tam: 13, color: T.texto2, alto: 19 });
    if (i < nodos.length - 1) c += flecha(T, x + w + 3, y + h / 2, xs[i + 1] - 3, y + h / 2, { color: i === 1 ? T.ok : T.texto3 });
  });
  c += texto('approved', xs[1] + w + 16, y + h / 2 + 22, { tam: 11.5, color: T.ok, peso: 600, ancla: 'middle' });

  // Rechazo
  const yr = 300, xr = xs[1], wr = 300;
  c += caja(T, xr, yr, wr, 124, { borde: T.errorb });
  c += texto('✕ Rejected, with a motive', xr + 16, yr + 28, { tam: 14.5, color: T.error, peso: 650 });
  c += parrafo('fase_previa · nivel_insuficiente · repetida · herramienta_no_elegida · criterio_no_cumplido · presupuesto', xr + 16, yr + 52, 34, { tam: 12, color: T.texto2, mono: true, alto: 18 });
  c += flecha(T, xs[1] + w / 2, y + h + 3, xs[1] + w / 2, yr - 3, { color: T.error });
  c += camino(T, `M ${xr - 3} ${yr + 24} L ${xs[0] + w / 2} ${yr + 24} L ${xs[0] + w / 2} ${y + h + 4}`, { color: T.texto3, discontinua: true });
  c += texto('logged in the trace', xs[0] + w / 2 + 10, yr + 42, { tam: 11.5, color: T.texto3 });

  // Vuelta: no se cumple el criterio
  c += camino(T, `M ${xs[4] + w / 2} ${y - 3} L ${xs[4] + w / 2} ${y - 30} L ${xs[0] + w / 2} ${y - 30} L ${xs[0] + w / 2} ${y - 4}`, { color: T.texto3 });
  c += texto('not met: next step', (xs[0] + xs[4] + w) / 2, y - 38, { tam: 11.5, color: T.texto3, ancla: 'middle' });

  // Salidas
  const xo = xs[3] - 10, wo = xs[4] + w - xo;
  const salidas = [
    ['Met', 'deliverables with interventions (causes at N3–N4)', T.ok],
    ['Budget out', 'partial delivery: verification plans only', T.texto2],
    ['Waiting', 'only the consultant can move it; says what is needed', T.texto2],
  ];
  c += flecha(T, xs[4] + w / 2, y + h + 3, xs[4] + w / 2, 297, { color: T.texto2 });
  salidas.forEach(([t, d, col], i) => {
    const yy = 300 + i * 40;
    c += caja(T, xo, yy, wo, 34, { borde: i === 0 ? T.okb : T.borde2, r: 6 });
    c += texto(t, xo + 14, yy + 22, { tam: 13, color: col, peso: 650 }) + texto(d, xo + 108, yy + 22, { tam: 12.5, color: T.texto2 });
  });
  return svg(T, 1280, 460, 'The agent loop: the model decides, code guards approve or reject, execution, evidence review and the stopping criterion with three endings', c);
}

// ---------- diagrama 3: citas y niveles ----------
function citas(T) {
  let c = texto('The model never writes a quote', 48, 54, { tam: 22, color: T.texto, peso: 650 });
  const y = 100, h = 176, w = 270, g = 40;
  const xs = [0, 1, 2, 3].map((i) => 48 + i * (w + g));
  const pasos = [
    ['Points to IDs', 'The model can only choose from an enum of sentence IDs that exist in the loaded sources.', 'The model'],
    ['Rebuilds the text', 'The server takes the sentence from the source itself, never from the model.', 'The code'],
    ['Verifies', 'Speaker, turn and anchor must match. A pointer to a source not read is rejected.', 'The code'],
    ['Computes the level', 'From who said it, in how many roles, and whether a document backs it.', 'The code'],
  ];
  pasos.forEach(([t, d, q], i) => {
    const x = xs[i];
    c += caja(T, x, y, w, h, { borde: i === 3 ? T.acento : T.borde2 });
    c += texto(t, x + 18, y + 32, { tam: 16, color: T.texto, peso: 650 });
    c += pastilla(T, q, x + w - 18 - Math.round(ancho(q, 11) + 18), y + 16, { tam: 11 })[0];
    c += parrafo(d, x + 18, y + 62, 34, { tam: 13, color: T.texto2, alto: 19 });
    if (i < 3) c += flecha(T, x + w + 3, y + h / 2, xs[i + 1] - 3, y + h / 2);
  });
  // Ejemplos dentro de las cajas
  c += chip(T, 'E3-018', 4, xs[0] + 18, y + 138)[0] + chip(T, 'D1-029', 4, xs[0] + 112, y + 138)[0];
  c += texto('“Brevánez se tarda entre ocho…”', xs[1] + 18, y + 152, { tam: 13, color: T.texto, cursiva: true });
  c += texto('✓ speaker · turn · anchor', xs[2] + 18, y + 136, { tam: 12.5, color: T.ok, peso: 600 });
  c += texto('✕ evidencia_ajena', xs[2] + 18, y + 158, { tam: 12.5, color: T.error, peso: 600, mono: true });
  let px = xs[3] + 18;
  for (const n of [0, 1, 2, 3, 4]) { const [s, pw] = nivel(T, n, px, y + 136); c += s; px += pw + 5; }

  // Reglas
  const yr = 310;
  const reglas = [
    ['N0', 'not explored'], ['N1', 'opinion or hearsay'], ['N2', 'specific first-hand testimony'],
    ['N3', 'two roles, confirmed by the consultant'], ['N4', 'documented'],
  ];
  let rx = 48;
  reglas.forEach(([n, t]) => {
    c += nivel(T, Number(n[1]), rx, yr)[0] + texto(t, rx + 44, yr + 16, { tam: 13, color: T.texto2 });
    rx += 44 + ancho(t, 13) + 34;
  });
  c += texto('A cause at N0–N2 only gets a verification plan. Only N3 or N4 admits an intervention.', 48, yr + 64, { tam: 15, color: T.texto, peso: 600 });
  return svg(T, 1280, 400, 'Citation chain: the model points to sentence IDs, the server rebuilds and verifies the text, and code computes evidence levels N0 to N4', c);
}

// ---------- gráfica 1: intervenciones prematuras ----------
const EVAL = [
  ['taller', 0, 0, 3.33], ['clinica', 0, 0, 3.0], ['despacho', 0, 0.5, 3.0], ['hotel', 0, 1.0, 3.33],
  ['imprenta', 0, 1.0, 3.0], ['panaderia', 0, 0, 2.0], ['soporte', 0, 0, 2.5],
];
const BRAZOS = ['A · full agent', 'B · fixed flow', 'C · single prompt'];

function prematuras(T) {
  let c = texto('Premature interventions per run', 48, 50, { tam: 22, color: T.texto, peso: 650 });
  c += texto('An intervention for a cause below N3 or for a planted distractor. Seven fictional cases, three runs per arm (n = 61 of 63).', 48, 78, { tam: 13.5, color: T.texto2 });
  // Leyenda
  let lx = 48;
  BRAZOS.forEach((b, i) => {
    c += `<rect x="${lx}" y="98" width="12" height="12" rx="3" fill="${T.serie[i]}"/>` + texto(b, lx + 18, 109, { tam: 13, color: T.texto2 });
    lx += ancho(b, 13) + 44;
  });
  const x0 = 170, xmax = 1180, vmax = 3.5, esc2 = (v) => x0 + (v / vmax) * (xmax - x0);
  const y0 = 140, fila = 58, barra = 10, hueco = 3;
  // Rejilla
  for (const v of [0, 1, 2, 3]) {
    c += `<line x1="${esc2(v)}" y1="${y0 - 6}" x2="${esc2(v)}" y2="${y0 + EVAL.length * fila - 8}" stroke="${T.borde}" stroke-width="1"/>`;
    c += texto(String(v), esc2(v), y0 + EVAL.length * fila + 10, { tam: 12, color: T.texto3, ancla: 'middle' });
  }
  EVAL.forEach(([caso, ...vals], i) => {
    const yf = y0 + i * fila;
    c += texto(caso, x0 - 16, yf + 22, { tam: 13.5, color: T.texto, ancla: 'end' });
    vals.forEach((v, j) => {
      const yb = yf + j * (barra + hueco);
      const w = esc2(v) - x0;
      if (v === 0) c += `<rect x="${x0}" y="${yb}" width="2" height="${barra}" fill="${T.serie[j]}"/>`;
      else c += `<path d="M${x0},${yb} h${w - 4} a4,4 0 0 1 4,4 v${barra - 8} a4,4 0 0 1 -4,4 h${-(w - 4)} z" fill="${T.serie[j]}"/>`;
      c += texto(v === 0 ? '0' : v.toFixed(2), x0 + Math.max(w, 2) + 6, yb + barra - 1, { tam: 11, color: T.texto2 });
    });
  });
  c += `<line x1="${x0}" y1="${y0 - 6}" x2="${x0}" y2="${y0 + EVAL.length * fila - 8}" stroke="${T.texto3}" stroke-width="1"/>`;
  c += texto('The single prompt computes no evidence level, so every intervention it proposes counts as premature. n is three per cell: this describes this case set, not a general rate.', 48, y0 + EVAL.length * fila + 44, { tam: 12.5, color: T.texto3 });
  return svg(T, 1280, y0 + EVAL.length * fila + 68, 'Premature interventions per run by case: the full agent 0 in every case, the fixed flow 0 to 1, the single prompt 2 to 3.33', c);
}

// ---------- gráfica 2: entrevista guiada con empresas simuladas ----------
function guiada(T) {
  const filas = [
    ['Dental clinic', 0, 2, 3.0, 0],
    ['Online store', 0, 0, 5.0, 0],
    ['Courier', 2, 0, 2.5, 0],
  ];
  const cols = ['Ended by criterion', 'Planted cause among candidates', 'Complete Is / Is Not rows', 'Leaks'];
  let c = texto('Practice with simulated companies', 48, 50, { tam: 22, color: T.texto, peso: 650 });
  c += texto('Guided-interview harness, December 2026: the code asks, a simulated person answers. Two runs per company, USD 1.70 in all.', 48, 78, { tam: 13.5, color: T.texto2 });
  const x0 = 48, wc0 = 200, wc = 250, y0 = 112, hf = 64;
  c += caja(T, x0, y0, wc0 + wc * cols.length, 44 + hf * filas.length, { relleno: T.sup, borde: T.borde });
  cols.forEach((t, j) => { c += texto(t, x0 + wc0 + j * wc + 18, y0 + 28, { tam: 12.5, color: T.texto3, peso: 600 }); });
  c += texto('Company', x0 + 18, y0 + 28, { tam: 12.5, color: T.texto3, peso: 600 });
  filas.forEach(([nombre, fin, cand, filasC, fugas], i) => {
    const y = y0 + 44 + i * hf;
    c += `<line x1="${x0 + 1}" y1="${y}" x2="${x0 + wc0 + wc * cols.length - 1}" y2="${y}" stroke="${T.borde}"/>`;
    c += texto(nombre, x0 + 18, y + 38, { tam: 15, color: T.texto, peso: 600 });
    // Dos corridas: punto lleno = sí
    [fin, cand].forEach((v, j) => {
      const cx = x0 + wc0 + j * wc + 26;
      for (let k = 0; k < 2; k++) {
        const lleno = k < v;
        c += `<circle cx="${cx + k * 24}" cy="${y + 33}" r="8" fill="${lleno ? T.acento : T.sup}" stroke="${lleno ? T.acento : T.borde2}" stroke-width="1.5"/>`;
      }
      c += texto(`${v} of 2`, cx + 50, y + 38, { tam: 13.5, color: T.texto2 });
    });
    c += texto(`${filasC.toFixed(1)} per run`, x0 + wc0 + 2 * wc + 18, y + 38, { tam: 13.5, color: T.texto2 });
    c += texto(`✓ ${fugas}`, x0 + wc0 + 3 * wc + 18, y + 38, { tam: 14, color: T.ok, peso: 600 });
  });
  const yn = y0 + 44 + hf * filas.length + 32;
  c += texto('Courier: a third run concluded the planted cause in other words; the comparator now recognizes paraphrases. No answer fell back to authorized facts.', 48, yn, { tam: 12.5, color: T.texto3 });
  c += texto('Six runs are a small sample.', 48, yn + 20, { tam: 12.5, color: T.texto3 });
  return svg(T, 1280, yn + 40, 'Guided interview with simulated companies: dental clinic 0 of 2 ended by criterion, 2 of 2 had the planted cause among candidates; online store 0 and 0; courier 2 of 2 ended by criterion; no leaks', c);
}

const PIEZAS = { banner, flujo, bucle, citas, prematuras, guiada };
for (const [nombre, f] of Object.entries(PIEZAS)) {
  for (const [tema, T] of Object.entries(TEMAS)) writeFileSync(`${aqui}/${nombre}-${tema}.svg`, f(T));
}
console.log(`SVG listos: ${Object.keys(PIEZAS).length * 2}`);

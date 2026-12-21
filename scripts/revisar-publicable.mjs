// Revisa que lo que se versiona se pueda publicar: sin llaves, sin rutas de una máquina,
// sin correos personales y sin archivos que nunca deben subir (.dev.vars, .env, interno/...).
// Sin dependencias. Corre en el gancho pre-commit y en CI.
//   node scripts/revisar-publicable.mjs              todos los archivos versionados
//   node scripts/revisar-publicable.mjs --preparados solo lo que está en el área de preparación

import { execFileSync } from 'node:child_process';

// Este archivo y su prueba contienen los patrones a propósito.
const IGNORADOS = new Set(['scripts/revisar-publicable.mjs', 'scripts/revisar-publicable.test.mjs']);

const PROHIBIDOS = [
  { re: /(^|\/)\.dev\.vars$/, motivo: 'secretos locales de wrangler' },
  { re: /(^|\/)\.env(\.(?!example$)[^/]*)?$/, motivo: 'archivo de entorno' },
  { re: /(^|\/)CLAUDE\.local\.md$/, motivo: 'reglas privadas' },
  { re: /^interno\//, motivo: 'carpeta interna' },
  { re: /(^|\/)datos-privados\//, motivo: 'datos privados' },
  { re: /(^|\/)\.claude\/settings\.local\.json$/, motivo: 'ajustes locales' },
  { re: /\.(pem|key|p12|pfx)$/i, motivo: 'llave o certificado' },
];

const LLAVES = [
  // Valor literal: entre comillas o en un archivo de entorno (KEY=valor). Una referencia como vars.META_API_KEY no cuenta.
  { re: /\b(META_API_KEY|SESION_SECRETO)\s*(=\s*(?!["'<$({])[^\s#]{16,}|[:=]\s*["'](?![^"']*(prueba|test|ejemplo|example|your-|<))[^"']{16,}["'])/, motivo: 'secreto con valor' },
  { re: /LLM\|\d+\|[A-Za-z0-9_-]{16,}/, motivo: 'llave de la API de Meta' },
  { re: /\bsk-(ant-)?[A-Za-z0-9_-]{20,}/, motivo: 'llave tipo sk-' },
  { re: /\b(ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{30,}|\bgithub_pat_[A-Za-z0-9_]{30,}/, motivo: 'token de GitHub' },
  { re: /\bAKIA[0-9A-Z]{16}\b/, motivo: 'llave de AWS' },
  { re: /\bAIza[0-9A-Za-z_-]{35}\b/, motivo: 'llave de Google' },
  { re: /\bxox[abprs]-[A-Za-z0-9-]{10,}/, motivo: 'token de Slack' },
  { re: /-----BEGIN [A-Z ]*PRIVATE KEY-----/, motivo: 'llave privada' },
];

const RUTAS = [
  { re: /\b[A-Za-z]:[\\/]+Users[\\/]+[^\\/\s'"`]+/i, motivo: 'ruta de usuario de Windows' },
  { re: /\/c\/Users\/[^/\s'"`]+/i, motivo: 'ruta de usuario (Git Bash)' },
  { re: /(^|[\s'"`(=])\/(Users|home)\/[a-z0-9._-]+\//, motivo: 'ruta de usuario (macOS/Linux)' },
  { re: /\bAppData[\\/]/, motivo: 'ruta de AppData' },
];

const CORREO = /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/g;
const CORREO_PERMITIDO = [
  /@users\.noreply\.github\.com$/i,
  /^noreply@anthropic\.com$/i,
  /@(example\.(com|org|net)|[a-z0-9-]+\.(test|invalid|example))$/i,
  /^git@github\.com$/i,
];

/** Hallazgos por nombre de archivo. */
export function revisarRuta(ruta) {
  return PROHIBIDOS.filter((p) => p.re.test(ruta)).map((p) => ({ ruta, linea: 0, motivo: `archivo prohibido: ${p.motivo}` }));
}

/** Hallazgos dentro del contenido de un archivo de texto. */
export function revisarTexto(ruta, texto) {
  if (IGNORADOS.has(ruta)) return [];
  const hallazgos = [];
  texto.split(/\r?\n/).forEach((linea, i) => {
    for (const p of [...LLAVES, ...RUTAS]) if (p.re.test(linea)) hallazgos.push({ ruta, linea: i + 1, motivo: p.motivo });
    for (const c of linea.match(CORREO) ?? []) {
      if (!CORREO_PERMITIDO.some((re) => re.test(c))) hallazgos.push({ ruta, linea: i + 1, motivo: `correo: ${c}` });
    }
  });
  return hallazgos;
}

const git = (...args) => execFileSync('git', args, { encoding: 'buffer', maxBuffer: 256 * 1024 * 1024 });

function archivos(preparados) {
  const salida = preparados
    ? git('diff', '--cached', '--name-only', '--diff-filter=ACMR', '-z')
    : git('ls-files', '-z');
  return salida.toString('utf8').split('\0').filter(Boolean);
}

// Lee la versión del índice: en CI coincide con HEAD; en el gancho, con lo preparado.
const contenido = (ruta) => git('show', `:${ruta}`);

export function revisar({ preparados = false } = {}) {
  const hallazgos = [];
  for (const ruta of archivos(preparados)) {
    hallazgos.push(...revisarRuta(ruta));
    let bytes;
    try { bytes = contenido(ruta); } catch { continue; }
    if (bytes.includes(0)) continue; // binario
    hallazgos.push(...revisarTexto(ruta, bytes.toString('utf8')));
  }
  return hallazgos;
}

if (process.argv[1]?.replace(/\\/g, '/').endsWith('scripts/revisar-publicable.mjs')) {
  const preparados = process.argv.includes('--preparados');
  const hallazgos = revisar({ preparados });
  if (hallazgos.length === 0) {
    console.log(`revisar-publicable: limpio (${preparados ? 'preparados' : 'versionados'}).`);
  } else {
    for (const h of hallazgos) console.error(`${h.ruta}${h.linea ? `:${h.linea}` : ''}  ${h.motivo}`);
    console.error(`\nrevisar-publicable: ${hallazgos.length} hallazgo(s). Quita el dato o el archivo antes de versionar.`);
    process.exit(1);
  }
}

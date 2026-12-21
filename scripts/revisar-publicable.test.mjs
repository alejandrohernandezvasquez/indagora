// Pruebas del revisor de publicación. Uso: node --test scripts/revisar-publicable.test.mjs

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { revisarRuta, revisarTexto } from './revisar-publicable.mjs';

const motivos = (ruta, texto) => revisarTexto(ruta, texto).map((h) => h.motivo);

test('detecta archivos que nunca se versionan', () => {
  for (const r of ['.dev.vars', '.env', '.env.production', 'CLAUDE.local.md', 'interno/STATUS.md', 'certs/llave.pem', '.claude/settings.local.json']) {
    assert.equal(revisarRuta(r).length, 1, r);
  }
  for (const r of ['.env.example', 'README.md', 'src/worker/env.ts', 'scripts/interno.mjs']) {
    assert.equal(revisarRuta(r).length, 0, r);
  }
});

test('detecta secretos con valor, no referencias ni valores de prueba', () => {
  assert.deepEqual(motivos('a.txt', 'META_API_KEY=LLMabcdefghijklmnopqrstu'), ['secreto con valor']);
  assert.deepEqual(motivos('a.ts', "SESION_SECRETO: 'f3a9c1d27be84e0a9c6d'"), ['secreto con valor']);
  assert.ok(motivos('a.txt', 'clave LLM|123456|abcdefghijklmnopqrstuv').includes('llave de la API de Meta'));
  assert.ok(motivos('a.txt', 'ghp_' + 'a'.repeat(36)).includes('token de GitHub'));
  assert.ok(motivos('a.txt', '-----BEGIN RSA PRIVATE KEY-----').includes('llave privada'));
  for (const limpio of [
    'META_API_KEY=',
    '`META_API_KEY=<your-meta-api-key>`',
    'env: { META_API_KEY: vars.META_API_KEY }',
    "SESION_SECRETO: 'secreto-de-prueba',",
    "const l = texto.match(/^META_API_KEY=(.+)$/m)",
  ]) assert.deepEqual(motivos('a.ts', limpio), [], limpio);
});

test('detecta rutas de una máquina', () => {
  assert.ok(motivos('a.md', String.raw`abre C:\Users\alguien\proyecto`).length > 0);
  assert.ok(motivos('a.md', 'cd /c/Users/alguien/proyecto').length > 0);
  assert.ok(motivos('a.md', 'ver /home/alguien/proyecto').length > 0);
  assert.deepEqual(motivos('a.md', 'la ruta /api/users/123 y src/client/main.tsx'), []);
});

test('detecta correos personales y deja pasar los permitidos', () => {
  assert.deepEqual(motivos('a.md', 'escribe a persona@gmail.com'), ['correo: persona@gmail.com']);
  for (const ok of [
    'Co-Authored-By: Claude <noreply@anthropic.com>',
    '123+usuario@users.noreply.github.com',
    'demo@example.com',
    'import x from "@types/node"',
  ]) assert.deepEqual(motivos('a.md', ok), [], ok);
});

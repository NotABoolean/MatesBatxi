// Recorre la web ya construida: cada respuesta buena se acepta y cada error típico se reconoce.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { Script } from 'node:vm';
import { diagnosticar } from '../js/numeros.js';

const html = readFileSync(new URL('../../dist/index.html', import.meta.url), 'utf8');
const datos = JSON.parse(html.match(/<script type="application\/json" id="datos">(.*?)<\/script>/s)[1]);

function* pasos() {
  for (const [id, p] of Object.entries(datos.pisos)) for (const [cual, vs] of Object.entries(p.practicas)) for (const v of vs) for (const paso of v.pasos) yield [`${id} ${cual}`, paso];
  for (const [id, t] of Object.entries(datos.tejados)) for (const v of t.variantes) for (const a of v.apartados) for (const paso of a.pasos) yield [`${id} ${a.letra}`, paso];
}
const cifras = (x, n) => (Number.isInteger(x) ? String(x) : x.toFixed(Math.max(0, n - 1 - Math.floor(Math.log10(Math.abs(x)))))).replace('.', ',');

test('acepta la respuesta buena, con dos, tres o cuatro cifras y en porcentaje', () => {
  let vistas = 0;
  for (const [donde, paso] of pasos()) {
    if (paso.tipo !== 'numero') continue;
    const formas = [2, 3, 4].map((n) => cifras(paso.valor, n));
    if (!paso.unidad) formas.push(`${cifras(100 * paso.valor, 3)} %`);
    for (const texto of formas) assert.equal(diagnosticar(texto, paso).estado, 'bien', `${donde}: ${texto} por ${paso.valor}`);
    vistas += 1;
  }
  assert.ok(vistas > 150, `solo ${vistas}`);
});

test('reconoce cada error típico y nunca lo da por bueno', () => {
  let vistos = 0;
  for (const [donde, paso] of pasos()) {
    if (paso.tipo !== 'numero') continue;
    for (const e of paso.errores) {
      const r = diagnosticar(cifras(e.valor, 4), paso);
      assert.equal(r.estado, 'mal', `${donde}: da por bueno ${e.valor}`);
      assert.equal(r.di, e.di, `${donde}: confunde ${e.valor}`);
      vistos += 1;
    }
  }
  assert.ok(vistos > 300, `solo ${vistos}`);
});

test('ningún texto lleva restos de plantilla ni números rotos', () => {
  const textos = (x) => (typeof x === 'string' ? [x] : x && typeof x === 'object' ? Object.values(x).flatMap(textos) : []);
  for (const texto of textos(datos)) assert.doesNotMatch(texto, /\[\[|\]\]|\\|NaN|undefined|None|\$/);
});

test('el código empaquetado se puede leer y la página no pide nada fuera', () => {
  const codigo = html.match(/<script>(.*)<\/script>/s)[1];
  assert.doesNotThrow(() => new Script(codigo));
  assert.match(html, /default-src 'none'/);
  assert.doesNotMatch(html, /<(script|link|img|iframe)[^>]+(src|href)=/);
  assert.doesNotMatch(codigo, /\b(fetch|XMLHttpRequest|WebSocket|sendBeacon|eval)\b/);
});

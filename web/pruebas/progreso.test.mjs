import assert from 'node:assert/strict';
import { test } from 'node:test';
import { anotarTejado, encender, guardarProgreso, leerProgreso, pendientes, repasado } from '../js/progreso.js';

const almacen = (valor = null) => ({ getItem: () => valor, setItem: (_, v) => (valor = v) });

test('un progreso roto o vacío no impide entrar', () => {
  for (const roto of [null, '', '{', 'null', '[]', '{"pisos":null}', '{"pisos":7}']) assert.deepEqual(leerProgreso(almacen(roto)).pisos, {});
  assert.deepEqual(leerProgreso(null).pisos, {}, 'cookies bloqueadas');
  assert.doesNotThrow(() => guardarProgreso({}, { setItem() { throw new Error('sin sitio'); } }));
});

test('lo que se guarda se recupera', () => {
  const a = almacen(), p = leerProgreso(a);
  encender(p, 'bayes', '2026-12-31');
  guardarProgreso(p, a);
  assert.deepEqual(leerProgreso(a), p);
});

test('el repaso se aleja al acertar, vuelve al fallar y nunca apaga la luz', () => {
  const p = leerProgreso(almacen());
  encender(p, 'bayes', '2026-12-31');
  assert.equal(p.pisos.bayes.toca, '2027-01-01');
  assert.deepEqual(pendientes(p, '2026-12-31'), []);
  assert.deepEqual(pendientes(p, '2027-01-01'), ['bayes']);
  repasado(p, 'bayes', true, '2027-01-01');
  assert.equal(p.pisos.bayes.toca, '2027-01-04');
  encender(p, 'bayes', '2027-01-02');
  assert.equal(p.pisos.bayes.toca, '2027-01-04', 'volver a entrar no reinicia el repaso');
  repasado(p, 'bayes', false, '2027-01-04');
  assert.deepEqual(p.pisos.bayes, { nivel: 0, toca: '2027-01-05' });
});

test('del tejado se guarda la mejor vez', () => {
  const p = leerProgreso(almacen());
  for (const puntos of [0.5, 1.25, 0.75]) anotarTejado(p, 'detector', puntos);
  assert.equal(p.tejados.detector, 1.25);
});

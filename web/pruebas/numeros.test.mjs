import assert from 'node:assert/strict';
import { test } from 'node:test';
import { comparar, diagnosticar, leerNumero } from '../js/numeros.js';

const paso = { valor: 45 / 61, bien: 'Eso es.', pista: 'Repasa.', unidad: '', errores: [{ valor: 0.9, di: 'Al revés.', baja: 'bayes' }] };
const estado = (texto) => diagnosticar(texto, paso).estado;

test('lee los números como los escribe la gente', () => {
  for (const [texto, valor] of [['0,35', 0.35], ['.35', 0.35], ['0.35', 0.35], ['35 %', 0.35], ['7/20', 0.35], [' 35,0% ', 0.35], ['12', 12]]) {
    assert.ok(Math.abs(leerNumero(texto).valor - valor) < 1e-12, texto);
  }
  for (const basura of ['', '%', ',', 'hola', '1/0', '1/2/3', '0,3,5', '<b>1</b>']) assert.equal(leerNumero(basura), null, basura);
});

test('acepta redondear y cortar, pero no redondear de más', () => {
  for (const texto of ['0,74', '0,73', '0,738', '0,7377', '73,8 %', '74%', '45/61']) assert.equal(estado(texto), 'bien', texto);
  for (const texto of ['0,7', '1', '0,75', '0,8']) assert.equal(estado(texto), 'mal', texto);
  assert.match(diagnosticar('0,7', paso).di, /redondeado demasiado/);
});

test('un resultado exacto no necesita dos cifras', () => {
  assert.equal(comparar(leerNumero('0,5'), 0.5), 'bien');
  assert.equal(comparar(leerNumero('30'), 30), 'bien');
});

test('reconoce el error y dice a qué piso bajar', () => {
  assert.deepEqual(diagnosticar('0,9', paso), { estado: 'mal', di: 'Al revés.', baja: 'bayes' });
  assert.deepEqual(diagnosticar('90 %', paso).baja, 'bayes');
  assert.match(diagnosticar('74', paso).di, /símbolo %/);
  assert.match(diagnosticar('3', paso).di, /de 0 a 1/);
  assert.match(diagnosticar('-0,2', paso).di, /de 0 a 1/);
  assert.match(diagnosticar('0,745', paso).di, /Muy cerca/);
  assert.match(diagnosticar('0,2', paso).di, /No reconozco.*Repasa/);
  assert.equal(diagnosticar('hola', paso).estado, 'ilegible');
});

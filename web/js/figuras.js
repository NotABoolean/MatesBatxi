// Dibujos que se tocan. Cada uno tiene un reto y avisa al lograrlo.
import { dibujo, h } from './dom.js';
import { conComa, enTantoPorCiento } from './numeros.js';

const deslizador = (nombre, atributos, alMover) => {
  const cuanto = h('b', {}, atributos.value);
  const rango = h('input', { type: 'range', ...atributos, oninput() { cuanto.textContent = rango.value; alMover(Number(rango.value)); } });
  return h('label', { class: 'deslizador' }, h('span', {}, `${nombre}: `, cuanto), rango);
};

const casilla = (x, y, redonda) => dibujo('rect', { x: x + 0.1, y: y + 0.1, width: 0.8, height: 0.8, rx: redonda ? 0.4 : 0 });

function cien(f, logra) {
  const casillas = Array.from({ length: 100 }, (_, i) => casilla(i % 10, Math.floor(i / 10)));
  const lectura = h('p', { class: 'lectura', 'aria-live': 'polite' });
  const pinta = (n) => {
    casillas.forEach((c, i) => c.setAttribute('class', i < n ? 'a lleno' : 'n'));
    lectura.textContent = `${n} % son ${n} de cada 100, o sea ${conComa(n / 100, 2)}`;
    if (n === f.meta) logra();
  };
  const nodo = h('div', { class: 'cien' },
    dibujo('svg', { viewBox: '0 0 10 10', 'aria-hidden': 'true' }, casillas),
    h('div', {}, lectura, deslizador('Porcentaje', { min: 0, max: 100, value: f.inicio }, pinta)));
  pinta(f.inicio);
  return nodo;
}

// Mil casos en orden: A sin marcar, A marcados, B marcados, B sin marcar. Los marcados quedan juntos en el centro.
function mil(f, logra) {
  const casillas = Array.from({ length: 1000 }, (_, i) => casilla(Math.floor(i / 20), i % 20));
  const lectura = h('p', { class: 'lectura', 'aria-live': 'polite' });
  const cuentas = {};
  const icono = (redonda, llena) => dibujo('svg', { viewBox: '0 0 1 1', class: 'icono', 'aria-hidden': 'true' }, dibujo('rect', { x: 0.1, y: 0.1, width: 0.8, height: 0.8, rx: redonda ? 0.4 : 0, class: `${redonda ? 'b' : 'a'} ${llena ? 'lleno' : ''}` }));
  const fila = (clase, nombre, llena) =>
    h('tr', { class: clase }, h('th', { scope: 'row' }, nombre),
      h('td', { class: 'de-a' }, icono(false, llena), (cuentas[`a${clase}`] = h('span'))),
      h('td', { class: 'de-b' }, icono(true, llena), (cuentas[`b${clase}`] = h('span'))),
      h('td', { class: 'de-todos' }, (cuentas[clase] = h('span'))));
  const tabla = h('table', { class: 'recuento' },
    h('thead', {}, h('tr', {}, h('td'), h('th', { scope: 'col', class: 'de-a' }, f.a), h('th', { scope: 'col', class: 'de-b' }, f.b), h('th', { scope: 'col', class: 'de-todos' }, 'Total'))),
    h('tbody', {}, fila('si', f.si, true), fila('no', f.no, false)));

  function pinta({ pa = f.pa, separado = true, marcado = true, solo = 'todos' }) {
    const a = Math.round(1000 * pa), aSi = Math.round(a * f.sa), bSi = Math.round((1000 - a) * f.sb);
    casillas.forEach((c, i) => {
      const esA = i < a, si = i >= a - aSi && i < a + bSi;
      const fuera = (solo === 'si' && !si) || (solo === 'a' && !esA);
      c.setAttribute('class', `${separado ? (esA ? 'a' : 'b') : 'n'} ${marcado && si ? 'lleno' : ''} ${fuera ? 'fuera' : ''}`);
      c.setAttribute('rx', separado && !esA ? 0.4 : 0);
    });
    const n = { asi: aSi, ano: a - aSi, bsi: bSi, bno: 1000 - a - bSi, si: aSi + bSi, no: 1000 - aSi - bSi };
    for (const [cual, cuantos] of Object.entries(n)) cuentas[cual].textContent = cuantos;
    tabla.dataset.solo = solo;
    return n;
  }

  const controles = h('div', { class: 'botones' });
  if (f.modo === 'pasos') {
    f.botones.forEach((texto, i) => {
      const boton = h('button', { type: 'button', disabled: i > 0, onclick() {
        pinta({ marcado: i > 0 });
        lectura.innerHTML = f.lecturas[i + 1];
        boton.disabled = true;
        const siguiente = controles.children[i + 1];
        if (siguiente) { siguiente.disabled = false; siguiente.focus(); } else logra();
      } }, texto);
      controles.append(boton);
    });
    pinta({ separado: false, marcado: false });
    lectura.innerHTML = f.lecturas[0];
  }
  if (f.modo === 'filtro') {
    const nombre = `filtro-${Math.random()}`;
    for (const [solo, [texto, lee]] of Object.entries(f.filtros)) {
      controles.append(h('label', { class: 'opcion' }, h('input', { type: 'radio', name: nombre, checked: solo === 'todos', onchange() {
        pinta({ solo });
        lectura.innerHTML = lee;
        if (solo === f.meta) logra();
      } }), texto));
    }
    pinta({});
    lectura.innerHTML = f.filtros.todos[1];
  }
  if (f.modo === 'mueve') {
    const mueve = (de100) => {
      const n = pinta({ pa: de100 / 100 });
      lectura.textContent = `Dan positivo ${n.si}. De esos, ${n.asi} están enfermos y ${n.bsi} sanos: ${enTantoPorCiento(n.asi / n.si)} enfermos.`;
      if (de100 === f.meta * 100) logra();
    };
    controles.append(deslizador('Enfermos de cada 100', { min: 1, max: 100 * f.maximo, value: 100 * f.pa }, mueve));
    mueve(100 * f.pa);
  }
  return h('div', { class: 'mil' }, controles, dibujo('svg', { viewBox: '0 0 50 20', 'aria-hidden': 'true' }, casillas), lectura, f.modo !== 'pasos' && tabla);
}

function cadena(f, logra) {
  const lectura = h('p', { class: 'lectura', 'aria-live': 'polite' });
  const eslabones = h('div', { class: 'eslabones', 'aria-hidden': 'true' });
  const lleno = h('div', { class: 'lleno' });
  const pinta = (n) => {
    const total = f.p ** n;
    eslabones.replaceChildren(...Array.from({ length: n }, () => h('span', {}, conComa(f.p, 1))));
    lleno.style.width = `${100 * total}%`;
    lectura.textContent = n === 1 ? `1 paso: ${conComa(f.p, 1)}` : `${n} pasos: ${conComa(f.p, 1)} multiplicado ${n} veces, ${conComa(total, 3)}`;
    if (n === f.meta) logra();
  };
  pinta(1);
  return h('div', { class: 'cadena' }, deslizador('Pasos', { min: 1, max: f.maximo, value: 1 }, pinta), eslabones,
    h('div', { class: 'barra', 'aria-hidden': 'true' }, lleno, h('span', { class: 'mitad' }, '50 %')), lectura);
}

const tirada = (bits) => h('span', { class: 'tirada' }, bits.map((b) => h('i', { class: b ? 'lleno' : '' })));

function casos(f, logra) {
  const todas = Array.from({ length: 2 ** f.veces }, (_, i) => Array.from({ length: f.veces }, (_, j) => (i >> (f.veces - 1 - j)) & 1));
  const nodos = todas.map((bits) => h('li', {}, tirada(bits)));
  const lectura = h('p', { class: 'lectura', 'aria-live': 'polite' }, `${todas.length} maneras. Lleno es acierto, vacío es fallo.`);
  const vistas = new Set();
  const boton = (texto, vale) => h('button', { type: 'button', 'aria-pressed': 'false', onclick(e) {
    for (const otro of e.target.parentNode.children) otro.setAttribute('aria-pressed', String(otro === e.target));
    let cuantas = 0;
    todas.forEach((bits, i) => { const si = vale(bits.some(Boolean)); cuantas += si; nodos[i].className = si ? 'marcada' : 'fuera'; });
    lectura.textContent = `${texto}: ${cuantas} de ${todas.length}.`;
    if (vistas.add(texto).size === 2) logra();
  } }, texto);
  return h('div', { class: 'casos' }, h('div', { class: 'botones' }, boton('Al menos un acierto', (alguno) => alguno), boton('Ningún acierto', (alguno) => !alguno)),
    h('ul', { 'aria-hidden': 'true' }, nodos), lectura);
}

function ordenes(f, logra) {
  const total = Array.from({ length: 2 ** f.veces }, (_, i) => i.toString(2)).filter((b) => b.replaceAll('0', '').length === f.aciertos).length;
  const halladas = new Set();
  const lista = h('ul', { 'aria-label': 'Maneras encontradas, en orden' });
  const lectura = h('p', { class: 'lectura', 'aria-live': 'polite' }, 'Aún no has añadido ninguna.');
  const tiros = Array.from({ length: f.veces }, (_, i) => h('button', { type: 'button', class: 'tiro', 'aria-pressed': 'false', 'aria-label': `Tiro ${i + 1}, ${f.si}`,
    onclick(e) { e.currentTarget.setAttribute('aria-pressed', String(e.currentTarget.getAttribute('aria-pressed') !== 'true')); } }));
  const anade = () => {
    const bits = tiros.map((t) => (t.getAttribute('aria-pressed') === 'true' ? 1 : 0));
    const clave = bits.join('');
    if (bits.filter(Boolean).length !== f.aciertos) return (lectura.textContent = `Tienen que ser justo ${f.aciertos} ${f.si}.`);
    if (halladas.has(clave)) return (lectura.textContent = 'Esa ya la tienes. Cambia el orden.');
    halladas.add(clave);
    // Se colocan siempre en orden: ver el sistema ayuda a encontrar las que faltan.
    const despues = [...lista.children].find((li) => li.dataset.clave < clave);
    lista.insertBefore(h('li', { 'data-clave': clave }, tirada(bits), h('span', { class: 'oculto' }, bits.map((b) => (b ? f.si : f.no)).join(', '))), despues ?? null);
    lectura.textContent = halladas.size === total ? `${total} maneras.` : `Llevas ${halladas.size}. Hay más.`;
    if (halladas.size === total) logra();
  };
  return h('div', { class: 'ordenes' }, h('div', { class: 'botones' }, tiros, h('button', { type: 'button', onclick: anade }, 'Añadir esta manera')), lectura, lista);
}

// Árbol doble: 1000 casos que se separan en grupos y se vuelven a juntar en «todos los marcados».
export function crearDoble({ de, a, b, si, no, juntos, n }) {
  const gente = (cuantos, que, clase = '', grupo = '') => h('div', { class: `gente ${clase}` }, h('b', {}, cuantos), ' ', grupo && h('span', { class: 'oculto' }, `${grupo}, `), h('span', {}, que));
  const ramas = (...tramos) => dibujo('svg', { viewBox: '0 0 100 10', preserveAspectRatio: 'none', 'aria-hidden': 'true' }, dibujo('path', { d: tramos.map(([x1, x2]) => `M${x1} 0L${x2} 10`).join('') }));
  return h('div', { class: 'doble' },
    h('div', {}, gente(1000, de)), ramas([50, 25], [50, 75]),
    h('div', {}, gente(n.a, a, 'a'), gente(n.b, b, 'b')), ramas([25, 12.5], [25, 37.5], [75, 62.5], [75, 87.5]),
    h('div', {}, gente(n.ano, no, 'a', a), gente(n.asi, si, 'a lleno', a), gente(n.bsi, si, 'b lleno', b), gente(n.bno, no, 'b', b)), ramas([37.5, 50], [62.5, 50]),
    h('div', {}, gente(n.si, juntos, 'juntos')));
}

// El árbol sirve para rellenar ramas, para marcar caminos o solo para mirar.
export function crearArbol(ramas, modo, alMarcar) {
  const entradas = new Map(), huecos = new Map(), marcas = new Map();
  const rama = (r, antes) => {
    const camino = [...antes, r];
    const hoja = r.luego.length === 0;
    let peso;
    if (modo.rellena && r.pide) {
      const si = antes.length ? `, si ${antes.map((x) => x.nombre).join(' y ')}` : '';
      peso = h('input', { class: 'peso', autocomplete: 'off', inputmode: modo.fraccion ? 'text' : 'decimal', 'aria-label': `Probabilidad de: ${r.nombre}${si}` });
      entradas.set(r.ruta, { r, nodo: peso });
    } else {
      peso = h('span', { class: 'peso' }, modo.rellena ? '' : r.texto);
      if (modo.rellena) huecos.set(r.ruta, { r, nodo: peso });
    }
    const nombre = [r.nombre, r.es && h('small', {}, r.es)];
    let nudo = h('span', { class: 'nudo' }, nombre);
    if (modo.marca && hoja) {
      const marca = h('input', { type: 'checkbox', onchange: () => alMarcar?.() });
      marcas.set(r.ruta, marca);
      nudo = h('label', { class: 'nudo hoja' }, marca, h('span', {}, nombre), h('small', { class: 'cuenta' }, camino.map((x) => x.texto).join(' · ')));
    }
    return h('li', {}, h('div', { class: 'rama' }, peso, nudo), !hoja && h('ul', {}, r.luego.map((x) => rama(x, camino))));
  };
  return { nodo: h('div', { class: 'arbol' }, h('ul', {}, ramas.map((r) => rama(r, [])))), entradas, huecos, marcas };
}

function caminos(f, logra) {
  const arbol = crearArbol(f.ramas, { marca: true }, () => {
    const marcadas = [...arbol.marcas].filter(([, m]) => m.checked).map(([ruta]) => ruta);
    if (marcadas.length === f.buenos.length && marcadas.every((r) => f.buenos.includes(r))) logra();
  });
  return arbol.nodo;
}

const FIGURAS = { cien, mil, cadena, casos, ordenes, caminos };

export function crearFigura(f) {
  const logrado = h('p', { class: 'logrado', role: 'status' });
  const nodo = FIGURAS[f.tipo](f, () => { logrado.innerHTML = f.logrado; });
  return h('div', { class: 'figura' }, h('p', { class: 'reto', html: f.reto }), nodo, logrado);
}

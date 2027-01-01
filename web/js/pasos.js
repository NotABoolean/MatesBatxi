// Un paso es una pregunta con su manera de contestar. Vale lo que valdría en la corrección oficial.
import { enfocar, h } from './dom.js';
import { crearArbol } from './figuras.js';
import { comparar, conComa, diagnosticar, enTantoPorCiento, leerNumero } from './numeros.js';

const bienEscrito = (x) => (Number.isInteger(x) ? String(x) : conComa(x, Math.max(1, 2 - Math.floor(Math.log10(Math.abs(x))))).replace(/0+$/, ''));
const barajar = (lista) => lista.map((x) => [Math.random(), x]).sort(([a], [b]) => a - b).map(([, x]) => x);
const error = (di, baja) => ({ estado: 'mal', di, baja });
const falta = (di) => ({ estado: 'ilegible', di });

function numero(paso) {
  const campo = h('input', { class: 'respuesta', autocomplete: 'off', inputmode: paso.fraccion ? 'text' : 'decimal', 'aria-label': 'Tu respuesta' });
  return {
    nodo: h('div', { class: 'cuenta' }, paso.antes && h('span', { html: paso.antes }), campo, paso.unidad && h('span', {}, paso.unidad)),
    foco: campo,
    responde() {
      const r = diagnosticar(campo.value, paso);
      campo.setAttribute('aria-invalid', String(r.estado === 'mal'));
      return r;
    },
    ensena() { campo.value = bienEscrito(paso.valor); return paso.resuelto; },
    cierra() { campo.readOnly = true; campo.removeAttribute('aria-invalid'); },
  };
}

function cuantos(paso) {
  const lados = [paso.arriba, paso.abajo].map((lado) => ({ ...lado, campo: h('input', { class: 'respuesta', autocomplete: 'off', inputmode: 'numeric' }) }));
  const casilla = (lado) => h('label', {}, lado.campo, h('span', { html: lado.nombre }));
  return {
    nodo: h('div', { class: 'cuantos' }, casilla(lados[0]), h('span', { class: 'de' }, 'de'), casilla(lados[1])),
    foco: lados[0].campo,
    responde() {
      for (const lado of lados) {
        lado.n = leerNumero(lado.campo.value);
        lado.bien = Boolean(lado.n) && comparar(lado.n, lado.valor) === 'bien';
        lado.campo.readOnly ||= lado.bien;
        lado.campo.setAttribute('aria-invalid', String(Boolean(lado.campo.value.trim()) && !lado.bien));
      }
      const mal = lados.find((l) => !l.bien && l.campo.value.trim()) ?? lados.find((l) => !l.bien);
      if (!mal) return { estado: 'bien', di: paso.bien || 'Bien.' };
      this.foco = mal.campo;
      if (!mal.campo.value.trim()) return falta('Falta un hueco.');
      if (!mal.n) return falta('Escribe cuántos son, con un número.');
      const tipico = mal.errores.find((e) => comparar(mal.n, e.valor) === 'bien');
      if (tipico) return error(tipico.di, tipico.baja);
      if (lados.some((l) => l !== mal && comparar(mal.n, l.valor) === 'bien')) return error('Ese número va en el otro hueco.');
      return error(`No reconozco de dónde sale ese número. ${paso.pista}`);
    },
    ensena() { return paso.resuelto; },
    cierra() { for (const { campo, valor } of lados) { campo.value = String(valor); campo.readOnly = true; campo.removeAttribute('aria-invalid'); } },
  };
}

function arbol(paso) {
  const { nodo, entradas, huecos } = crearArbol(paso.ramas, { rellena: true, fraccion: paso.fraccion });
  const campos = [...entradas.values()];
  return {
    nodo,
    foco: campos[0].nodo,
    responde() {
      const malas = [];
      for (const { r, nodo: campo } of campos) {
        const n = leerNumero(campo.value);
        const bien = n && comparar(n, r.valor) === 'bien';
        campo.readOnly ||= bien;
        campo.setAttribute('aria-invalid', String(Boolean(campo.value.trim()) && !bien));
        if (!bien) malas.push({ r, n, campo });
      }
      if (!malas.length) return { estado: 'bien', di: paso.bien || 'Bien.' };
      const { r, n, campo } = malas.find((m) => m.campo.value.trim()) ?? malas[0];
      this.foco = campo;
      if (!campo.value.trim()) return falta(malas.length === 1 ? 'Falta una rama.' : `Faltan ${malas.length} ramas.`);
      if (!n) return falta('Escribe números. Vale 0,35 y vale 35 %.');
      const tipico = paso.errores.find((e) => comparar(n, e.valor) === 'bien');
      if (tipico) return error(tipico.di);
      if (campos.some((x) => x.r !== r && comparar(n, x.r.valor) === 'bien')) return error('Ese dato es del enunciado, pero va en otra rama.');
      if (comparar(n, 1 - r.valor) === 'bien') return error('Eso es lo que falta hasta 1. Va en la otra rama que sale del mismo punto.');
      if (n.valor > 1) return error('En el árbol van probabilidades, de 0 a 1. Divide el porcentaje entre 100 o ponle el símbolo %.');
      return error(paso.pista);
    },
    ensena() { for (const { r, nodo: campo } of campos) campo.value = r.texto; return paso.pista; },
    cierra() {
      for (const { r, nodo: campo } of campos) { campo.readOnly = true; campo.removeAttribute('aria-invalid'); campo.value = r.texto; }
      for (const { r, nodo: hueco } of huecos.values()) hueco.textContent = r.texto;
    },
  };
}

function caminos(paso) {
  const { nodo, marcas } = crearArbol(paso.ramas, { marca: true });
  const marcadas = () => [...marcas].filter(([, m]) => m.checked).map(([ruta]) => ruta);
  return {
    nodo,
    foco: [...marcas.values()][0],
    responde() {
      const si = marcadas();
      if (!si.length) return falta('Marca los caminos en el árbol.');
      const sobra = si.find((ruta) => !paso.buenos.includes(ruta));
      if (sobra) return error(`Uno de los que has marcado acaba en «${sobra.split('/').at(-1)}». Ese no te lo piden.`);
      return si.length < paso.buenos.length ? error(paso.pista) : { estado: 'bien', di: paso.bien || 'Bien.' };
    },
    ensena() { for (const [ruta, m] of marcas) m.checked = paso.buenos.includes(ruta); return paso.pista; },
    cierra() { for (const m of marcas.values()) m.disabled = true; },
  };
}

function elige(paso) {
  const grupo = `elige-${Math.random()}`;
  const opciones = barajar(paso.opciones).map((o) => ({ o, radio: h('input', { type: 'radio', name: grupo }) }));
  return {
    nodo: h('div', { class: 'opciones', role: 'radiogroup' }, opciones.map(({ o, radio }) => h('label', { class: 'opcion' }, radio, h('span', { html: o.texto })))),
    foco: opciones[0].radio,
    responde() {
      const elegida = opciones.find(({ radio }) => radio.checked);
      if (!elegida) return falta('Elige una.');
      this.foco = elegida.radio;
      return { estado: elegida.o.bien ? 'bien' : 'mal', di: elegida.o.di };
    },
    ensena() { const buena = opciones.find(({ o }) => o.bien); buena.radio.checked = true; return buena.o.di; },
    cierra() { for (const { radio } of opciones) radio.disabled = true; },
  };
}

function tira(paso) {
  const botones = Array.from({ length: paso.hasta + 1 }, (_, k) => h('button', { type: 'button', class: 'tiro', 'aria-pressed': 'false', 'aria-label': `${k} ${paso.cosas}`,
    onclick: (e) => e.currentTarget.setAttribute('aria-pressed', String(e.currentTarget.getAttribute('aria-pressed') !== 'true')) }, k));
  const marcados = () => botones.flatMap((b, k) => (b.getAttribute('aria-pressed') === 'true' ? [k] : []));
  return {
    nodo: h('div', { class: 'tira' }, botones, h('span', {}, paso.cosas)),
    foco: botones[0],
    responde() {
      const si = marcados();
      if (!si.length) return falta('Marca los números que toquen.');
      const mal = si.filter((k) => !paso.buenos.includes(k));
      if (!mal.length && si.length === paso.buenos.length) return { estado: 'bien', di: paso.bien || 'Bien.' };
      if (mal.length === botones.length - paso.buenos.length && mal.length === si.length) return error('Esos son los que te piden. Marca los otros, los contrarios.');
      return error(paso.pista);
    },
    ensena() { botones.forEach((b, k) => b.setAttribute('aria-pressed', String(paso.buenos.includes(k)))); return paso.pista; },
    cierra() { for (const b of botones) b.disabled = true; },
  };
}

const CUERPOS = { numero, cuantos, arbol, caminos, elige, tira };

// abrirPiso(id, despuesDe, alVolver) lo pone quien crea el paso. alAcertar recibe cómo se ha resuelto.
export function crearPaso(paso, { alAcertar, abrirPiso, nombreDe }) {
  const cuerpo = CUERPOS[paso.tipo](paso);
  const como = { fallos: 0, conAyuda: false, regalado: false };
  const aviso = h('div', { class: 'aviso', role: 'status' });
  const bajar = (piso) => h('button', { type: 'button', class: 'bajar', onclick() {
    como.conAyuda = true;
    abrirPiso(piso, nodo, () => enfocar(cuerpo.foco));
  } }, `Bajar a «${nombreDe(piso)}»`);
  const ayuda = paso.piso && bajar(paso.piso);
  const botones = h('div', { class: 'botones' }, h('button', { class: 'principal' }, 'Comprobar'), ayuda);

  const acaba = (di) => {
    cuerpo.cierra();
    botones.remove();
    nodo.classList.add(como.regalado ? 'ensenado' : 'hecho');
    aviso.replaceChildren(h('p', { class: como.regalado ? '' : 'bien', html: di }));
    alAcertar({ ...como, puntos: como.regalado ? 0 : paso.puntos });
  };
  const nodo = h('form', { class: 'paso', novalidate: true, onsubmit(e) {
    e.preventDefault();
    const r = cuerpo.responde();
    if (r.estado === 'bien') return acaba(r.di);
    if (r.estado === 'ilegible') {
      aviso.replaceChildren(h('p', { html: r.di }));
    } else {
      como.fallos += 1;
      const piso = r.baja ?? (como.fallos > 1 ? paso.piso : null);
      if (ayuda) ayuda.hidden = Boolean(piso); // un solo botón para bajar, el que toca
      aviso.replaceChildren(h('div', { class: 'nube' }, h('p', { html: r.di }),
        h('div', { class: 'botones' }, piso && bajar(piso),
          como.fallos > 1 && h('button', { type: 'button', onclick() { como.regalado = true; acaba(cuerpo.ensena()); } }, 'Enséñame este paso'))));
    }
    enfocar(cuerpo.foco);
  } },
  h('p', { class: 'pregunta', html: paso.pregunta }),
  paso.puntos > 0 && h('span', { class: 'cota' }, h('span', { class: 'oculto' }, 'Vale '), h('b', {}, conComa(paso.puntos, 2)), h('span', { class: 'oculto' }, ' puntos')),
  cuerpo.nodo, botones, aviso);
  return nodo;
}

export function crearApuesta(pregunta, alApostar) {
  const salida = h('output', {}, '50 %');
  const rango = h('input', { type: 'range', min: 0, max: 100, value: 50, 'aria-label': 'Tu apuesta, en tanto por ciento', oninput() { salida.textContent = `${rango.value} %`; } });
  const botones = h('div', { class: 'botones' }, h('button', { class: 'principal' }, 'Apostar'), h('button', { type: 'button', class: 'bajar', onclick: () => cierra(null) }, 'No me la juego'));
  const cierra = (apuesta) => { rango.disabled = true; botones.remove(); if (apuesta === null) nodo.remove(); alApostar(apuesta); };
  const nodo = h('form', { class: 'apuesta', onsubmit(e) { e.preventDefault(); cierra(rango.value / 100); } },
    h('p', { class: 'pregunta', html: pregunta }), h('div', { class: 'regla' }, h('span', {}, 'No'), rango, h('span', {}, 'Sí')),
    h('p', { class: 'dicho' }, salida), h('p', { class: 'nota' }, 'A ojo, sin calcular. No cuenta para nada.'), botones);
  return nodo;
}

// Una cota entre lo que apostaste y lo que sale.
export function contraste(apuesta, valor) {
  if (apuesta === null) return h('p', { class: 'contraste' }, `Sale ${enTantoPorCiento(valor)}.`);
  const puntos = Math.round(100 * Math.abs(apuesta - valor));
  const veredicto = puntos <= 3 ? 'Clavado.' : puntos <= 10 ? 'Muy cerca.' : `Te has ido ${puntos} puntos. Para eso sirve calcular.`;
  const [desde, hasta] = [apuesta, valor].sort((a, b) => a - b);
  return h('div', { class: 'contraste' },
    h('div', { class: 'recta', 'aria-hidden': 'true' },
      h('i', { class: 'tramo', style: `left:${100 * desde}%;width:${100 * (hasta - desde)}%` }),
      h('i', { class: 'marca', style: `left:${100 * apuesta}%` }), h('i', { class: 'marca verdad', style: `left:${100 * valor}%` })),
    h('p', {}, `Apostaste ${enTantoPorCiento(apuesta)}. Sale ${enTantoPorCiento(valor)}. ${veredicto}`));
}

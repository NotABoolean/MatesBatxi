// Las pantallas: la calle, el tejado, un piso, los exámenes de verdad y el repaso.
import { dibujo, enfocar, h } from './dom.js';
import { crearArbol, crearDoble, crearFigura } from './figuras.js';
import { conComa, diagnosticar } from './numeros.js';
import { contraste, crearApuesta, crearPaso } from './pasos.js';
import { anotarTejado, diaDe, encender, guardarProgreso, leerProgreso, pendientes, repasado } from './progreso.js';

const DATOS = JSON.parse(document.getElementById('datos').textContent);
let almacen = null;
try { almacen = localStorage; } catch { /* con las cookies bloqueadas, hasta nombrarlo falla */ }
const progreso = leerProgreso(almacen);
const guardar = () => guardarProgreso(progreso, almacen);
const hoy = () => diaDe(new Date());
const nombreDe = (piso) => DATOS.pisos[piso].nombre;
const plantaDe = (n) => (n === 0 ? 'Cimientos' : `Planta ${n}`);
const ORDEN = Object.keys(DATOS.pisos);
const paraRepasar = () => pendientes(progreso, hoy()).filter((id) => DATOS.pisos[id]); // un piso puede cambiar de nombre
const enlace = (a, texto, clase) => h('a', { href: a, class: clase }, texto);
const fuera = (url, texto) => h('a', { href: url, target: '_blank', rel: 'noopener' }, texto);

const ultima = new Map();
function otra(clave, lista) {
  let i;
  do i = Math.floor(Math.random() * lista.length); while (lista.length > 1 && i === ultima.get(clave));
  ultima.set(clave, i);
  return lista[i];
}

// --- Un piso -------------------------------------------------------------------------------

function tablaDe({ columnas, filas }) {
  return h('table', { class: 'recuento' },
    h('thead', {}, h('tr', {}, h('td'), columnas.map((c) => h('th', { scope: 'col' }, c)))),
    h('tbody', {}, Object.entries(filas).map(([nombre, fila]) => h('tr', {}, h('th', { scope: 'row' }, nombre), fila.map((n) => h('td', {}, n))))));
}

function practica(id, cual, titulo, alAcertar) {
  const v = otra(`${id}-${cual}`, DATOS.pisos[id].practicas[cual]);
  const nodo = h('section', { class: 'practica' }, h('h3', {}, titulo), h('p', { class: 'examen', html: v.enunciado }), v.tabla && tablaDe(v.tabla), v.doble && crearDoble(v.doble),
    v.hecho.length > 0 && h('ul', { class: 'escrito' }, v.hecho.map((t) => h('li', { html: t }))));
  const como = { fallos: 0, regalado: false };
  const siguiente = (i) => {
    if (i === v.pasos.length) return alAcertar(como);
    const paso = crearPaso(v.pasos[i], { abrirPiso, nombreDe, alAcertar({ fallos, regalado }) { como.fallos += fallos; como.regalado ||= regalado; siguiente(i + 1); } });
    nodo.append(paso);
    if (i > 0) enfocar(paso.querySelector('.pregunta'));
  };
  siguiente(0);
  return nodo;
}

function crearPiso(id, alSubir) {
  const p = DATOS.pisos[id];
  const taller = h('div', { class: 'practicas' });
  const pon = (nodo) => { taller.append(nodo); enfocar(nodo.querySelector('h3')); };

  const sola = (titulo) => pon(practica(id, 'sola', titulo, ({ regalado }) => {
    if (regalado) return sola('Otra, con otros números');
    encender(progreso, id, hoy());
    guardar();
    caja.classList.add('encendido');
    const siguiente = ORDEN.find((x) => DATOS.pisos[x].planta >= p.planta && !progreso.pisos[x]);
    pon(h('section', { class: 'final' }, h('h3', {}, 'Luz encendida'), h('p', {}, 'Mañana te lo preguntaré otra vez, para que no se apague en tu cabeza.'),
      h('div', { class: 'botones' }, alSubir ? h('button', { type: 'button', class: 'principal', onclick: alSubir }, 'Volver a subir')
        : [siguiente ? enlace(`#/piso/${siguiente}`, `Seguir con «${nombreDe(siguiente)}»`, 'principal') : enlace('#/tejado/detector', 'Subir al tejado', 'principal'), enlace('#/', 'Ver la casa')])));
  }));

  const figura = h('div');
  const muestra = () => figura.replaceChildren(crearFigura(p.figura));
  if (p.figura.apuesta) {
    const { pregunta, valor } = p.figura.apuesta;
    figura.append(crearApuesta(pregunta, (apuesta) => { const c = h('div', {}, h('p', { class: 'pregunta', html: pregunta }), contraste(apuesta, valor)); muestra(); figura.prepend(c); enfocar(c); }));
  } else muestra();

  const caja = h('div', { class: `piso ${progreso.pisos[id] ? 'encendido' : ''}` },
    h('p', { class: 'idea', html: p.idea }), figura, p.notacion && h('p', { class: 'notacion', html: p.notacion }),
    h('section', { class: 'ejemplo' }, h('h3', {}, 'Uno resuelto'), h('p', { class: 'examen', html: p.ejemplo.enunciado }), p.ejemplo.arbol && crearArbol(p.ejemplo.arbol, {}).nodo, p.ejemplo.doble && crearDoble(p.ejemplo.doble),
      h('ol', { class: 'escrito' }, p.ejemplo.lineas.map(([texto, formula]) => h('li', {}, h('span', { html: texto }), h('span', { class: 'formula', html: formula })))),
      p.ejemplo.remate && h('p', { html: p.ejemplo.remate })),
    taller,
    h('p', { class: 'masabajo' }, '¿Sigues sin verlo? ',
      p.necesita.map((otro) => h('button', { type: 'button', class: 'bajar', onclick: () => abrirPiso(otro, caja.querySelector('.masabajo'), () => enfocar(caja)) }, `Bajar a «${nombreDe(otro)}»`)),
      p.fuera && fuera(p.fuera.url, p.fuera.nombre)));
  taller.append(practica(id, 'guiada', 'Te dejo el último paso', () => sola('Ahora sin ayuda')));
  return caja;
}

function abrirPiso(id, tras, alVolver) {
  const abierto = tras.nextElementSibling;
  if (abierto?.dataset.piso === id) return enfocar(abierto.querySelector('h2'));
  abierto?.dataset.piso && abierto.remove();
  const sube = () => { bajo.remove(); alVolver(); };
  const bajo = h('section', { class: 'bajo', 'data-piso': id, 'aria-label': nombreDe(id) },
    h('header', {}, h('p', { class: 'nivel' }, plantaDe(DATOS.pisos[id].planta)), h('h2', {}, nombreDe(id)), h('button', { type: 'button', onclick: sube }, 'Volver a subir')),
    crearPiso(id, sube));
  tras.after(bajo);
  enfocar(bajo.querySelector('h2'));
}

export function pantallaPiso(id) {
  const p = DATOS.pisos[id];
  return [p.nombre, h('article', { class: 'interior' }, h('p', { class: 'nivel' }, plantaDe(p.planta)), h('h1', {}, p.nombre), crearPiso(id))];
}

// --- El tejado -----------------------------------------------------------------------------

const cubierta = () => dibujo('svg', { class: 'cubierta', viewBox: '0 0 100 100', preserveAspectRatio: 'none', 'aria-hidden': 'true' }, dibujo('path', { d: 'M0 100 50 4 100 100' }));

export function pantallaTejado(id) {
  const t = DATOS.tejados[id];
  const v = otra(id, t.variantes);
  const pasos = v.apartados.flatMap((a) => a.pasos.map((paso, i) => ({ paso, apartado: i === 0 && a })));
  const cuerpo = h('div', { class: 'pasos' });
  const marcador = h('p', { class: 'marcador', 'aria-live': 'polite' });
  let apuesta = null, total = 0, sinAyuda = 0;
  const pinta = () => { marcador.textContent = `${conComa(total, 2)} de ${conComa(t.puntos, 2)}`; };

  function siguiente(i) {
    if (i === pasos.length) return termina();
    const { paso, apartado } = pasos[i];
    if (apartado) cuerpo.append(h('h2', { class: 'apartado' }, `${apartado.letra}) `, h('span', { html: apartado.pregunta })));
    const nodo = crearPaso(paso, { abrirPiso, nombreDe, alAcertar({ puntos, conAyuda }) {
      total += puntos;
      if (!conAyuda) sinAyuda += puntos;
      pinta();
      siguiente(i + 1);
    } });
    cuerpo.append(nodo);
    enfocar(apartado ? nodo.previousElementSibling : nodo.querySelector('.pregunta'));
  }

  function termina() {
    anotarTejado(progreso, id, sinAyuda);
    guardar();
    const entero = sinAyuda === t.puntos;
    const titulo = h('h2', {}, entero ? `${conComa(total, 2)} de ${conComa(t.puntos, 2)}, sin bajar ni un piso` : `${conComa(total, 2)} de ${conComa(t.puntos, 2)}`);
    cuerpo.append(h('section', { class: 'final' }, titulo,
      h('p', {}, entero ? 'En el examen, esto ya es tuyo.' : `${total > sinAyuda ? `Sin ayuda habrían sido ${conComa(sinAyuda, 2)}. ` : ''}Repítelo con otros números y mira si sube.`),
      contraste(apuesta, v.apuesta.valor), v.doble && crearDoble(v.doble), h('p', { html: v.apuesta.remate }),
      crearPaso({ tipo: 'elige', puntos: 0, pregunta: v.palabra.pregunta, opciones: v.palabra.opciones }, { alAcertar() {}, abrirPiso, nombreDe }),
      h('section', { class: 'hoja' }, h('h3', {}, 'Así se escribe en el examen'),
        h('p', {}, 'No basta con el número. Piden que expliques qué haces y por qué. Cópialo a mano una vez.'),
        h('ol', {}, v.redaccion.map(([texto, puntos]) => h('li', {}, h('span', { class: 'examen', html: texto }), h('span', { class: 'cota' }, h('b', {}, conComa(puntos, 2))))))),
      h('div', { class: 'botones' }, h('button', { type: 'button', class: 'principal', onclick: () => dispatchEvent(new HashChangeEvent('hashchange')) }, 'Otra vez, con otros números'),
        enlace('#/reales', 'Ahora, uno de verdad'), enlace('#/', 'Volver a la casa'))));
    enfocar(titulo);
  }

  pinta();
  const nodo = h('article', { class: 'interior con-tejado' }, cubierta(), h('header', {}, h('h1', {}, t.nombre), marcador),
    h('p', { class: 'examen enunciado', html: v.enunciado }), h('p', { class: 'nota' }, t.como, ' Los números cambian cada vez.'),
    crearApuesta(v.apuesta.pregunta, (a) => { apuesta = a; siguiente(0); }), cuerpo);
  return [t.nombre, nodo];
}

// --- Los de verdad -------------------------------------------------------------------------

export function pantallaReales() {
  const ejercicio = (r) => h('article', { class: 'real' }, h('h2', {}, r.cuando), h('p', {}, `${r.que}. ${r.tema}.`),
    h('p', { class: 'enlaces' }, r.enlaces.map(([texto, url]) => fuera(url, texto))), r.nota && h('p', { class: 'nota' }, r.nota),
    r.apartados.map((a) => {
      const clave = `${r.id} ${a.letra}`;
      const campo = h('input', { class: 'respuesta', autocomplete: 'off', inputmode: 'decimal' });
      const aviso = h('div', { class: 'aviso', role: 'status' });
      const forma = h('form', { class: progreso.reales[clave] ? 'hecho' : '', novalidate: true, onsubmit(e) {
        e.preventDefault();
        const d = diagnosticar(campo.value, { ...a, errores: [], pista: 'No coincide con la corrección.' });
        if (d.estado === 'bien') { progreso.reales[clave] = true; guardar(); forma.className = 'hecho'; }
        aviso.replaceChildren(d.estado === 'bien' ? h('p', { class: 'bien' }, 'Coincide con la corrección.')
          : h('div', { class: d.estado === 'mal' ? 'nube' : '' }, h('p', {}, d.di), d.estado === 'mal' && h('p', {}, 'Repasa ', a.pisos.map((p) => enlace(`#/piso/${p}`, `«${nombreDe(p)}»`)))));
      } }, h('label', {}, `${a.letra}) ${a.pide}`, campo, a.unidad), h('button', {}, 'Comprobar'), h('span', { class: 'cota' }, h('b', {}, conComa(a.puntos, 2))), aviso);
      return forma;
    }));
  return ['Exámenes de verdad', h('div', { class: 'reales' }, h('h1', {}, 'Exámenes de verdad'),
    h('p', {}, 'Son los ejercicios de probabilidad de la PAU de Cataluña desde 2024. Abre el examen, resuélvelo en papel y comprueba aquí el resultado.'),
    h('p', { class: 'nota' }, 'Desde 2025, el mismo ejercicio acaba con un apartado de análisis que vale 1 punto. Ese todavía no está aquí.'),
    h('section', { class: 'palabras' }, h('h2', {}, 'El examen llega en catalán'), h('p', {}, 'Estas palabras deciden qué método toca.'),
      h('dl', {}, DATOS.palabras.map((p) => h('div', {}, h('dt', { lang: 'ca' }, p.ca), h('dd', {}, h('i', {}, p.es), h('span', {}, p.haz), p.piso && enlace(`#/piso/${p.piso}`, `«${nombreDe(p.piso)}»`)))))),
    DATOS.reales.map(ejercicio))];
}

// --- El repaso -----------------------------------------------------------------------------

export function pantallaRepaso() {
  const cola = paraRepasar();
  const cuerpo = h('div', { class: 'interior' });
  const siguiente = () => {
    const id = cola.splice(Math.floor(Math.random() * cola.length), 1)[0]; // mezclados: hay que reconocer el método
    if (!id) return cuerpo.replaceChildren(h('h1', {}, 'Repaso hecho'), h('p', {}, 'Lo que has acertado tardará más en volver. Lo que no, vuelve mañana.'), enlace('#/', 'Volver a la casa', 'principal'));
    let primera = true;
    const pregunta = (titulo) => practica(id, 'sola', titulo, ({ fallos, regalado }) => {
      if (primera) { repasado(progreso, id, fallos === 0 && !regalado, hoy()); guardar(); primera = false; }
      cuerpo.append(h('button', { type: 'button', class: 'principal', onclick: siguiente }, cola.length ? 'Siguiente' : 'Terminar'));
    });
    cuerpo.replaceChildren(h('h1', {}, 'Repaso'), pregunta(cola.length ? `Quedan ${cola.length + 1}` : 'La última'));
    enfocar(cuerpo.querySelector('h3'));
  };
  siguiente();
  return ['Repaso', cuerpo];
}

// --- La calle ------------------------------------------------------------------------------

function calle() {
  const ALTO = 34, PENDIENTE = 0.16, encendidos = new Set(Object.keys(progreso.pisos));
  const casas = DATOS.calle.map((c) => ({ ...c, ancho: c.puntos * 100, alto: c.plantas.length * ALTO }));
  const suelo = Math.max(...casas.map((c) => c.alto + c.ancho * PENDIENTE)) + 58;
  const cota = (x1, x2, y, texto, clase) => dibujo('g', { class: 'medida' }, dibujo('path', { d: `M${x1} ${y}H${x2}M${x1 - 5} ${y + 5}l10-10M${x2 - 5} ${y + 5}l10-10` }),
    dibujo('text', { x: (x1 + x2) / 2, y: y - 9, class: clase }, texto));
  let x = 0;
  const dibujos = casas.map((c) => {
    const x0 = x, arriba = suelo - c.alto;
    x += c.ancho;
    const cuartos = c.abierta && c.plantas.flatMap((_, i) => {
      const ids = ORDEN.filter((id) => DATOS.pisos[id].planta === i + 1);
      const w = (c.ancho - 14) / ids.length;
      return ids.map((id, j) => dibujo('rect', { class: encendidos.has(id) ? 'ventana encendida' : 'ventana', x: x0 + 7 + j * w + 4, y: suelo - (i + 1) * ALTO + 8, width: w - 8, height: ALTO - 15 }));
    });
    return dibujo('g', { class: c.abierta ? 'abierta' : 'en-plano' },
      dibujo('path', { class: 'muro', d: `M${x0 + 3} ${suelo}V${arriba}l${c.ancho / 2 - 3} ${-c.ancho * PENDIENTE}l${c.ancho / 2 - 3} ${c.ancho * PENDIENTE}V${suelo}` }),
      c.plantas.map((p, i) => [i > 0 && dibujo('path', { class: 'forjado', d: `M${x0 + 3} ${suelo - i * ALTO}h${c.ancho - 6}` }),
        !c.abierta && dibujo('text', { x: x0 + c.ancho / 2, y: suelo - i * ALTO - 11, class: 'letra' }, p.nombre)]),
      cuartos, cota(x0 + 3, x0 + c.ancho - 3, suelo + 80, conComa(c.puntos, c.puntos % 1 ? 1 : 0), 'puntos'),
      dibujo('text', { x: x0 + c.ancho / 2, y: suelo + 110, class: 'letra nombre' }, c.nombre));
  });
  return h('figure', { class: 'calle' }, dibujo('svg', { viewBox: `-8 0 1016 ${suelo + 120}`, role: 'img', 'aria-labelledby': 'pie-calle' }, dibujo('defs', {}, dibujo('pattern', { id: 'trama', width: 10, height: 10, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' }, dibujo('path', { class: 'raya', d: 'M0 0V10' }))),
    cota(3, 997, 34, '10 puntos', 'puntos'), dibujos,
    dibujo('path', { class: 'suelo', d: `M-8 ${suelo + 3}H1008` }), dibujo('rect', { class: 'tierra', x: -8, y: suelo + 6, width: 1016, height: 22 })),
    h('figcaption', { id: 'pie-calle' }, 'El examen de Matemáticas, a escala. Cada casa es tan ancha como los puntos que vale y tan alta como lo que hay que aprender. Probabilidad es la más pequeña, y por ahí se empieza.'));
}

function casa() {
  const cuarto = (a, nombre, hecho, detalle) => h('li', {}, h('a', { href: a, class: `cuarto ${hecho ? 'encendido' : ''}` }, h('span', {}, nombre), h('small', {}, detalle)));
  const tejados = Object.entries(DATOS.tejados).map(([id, t]) => {
    const mejor = progreso.tejados[id];
    return cuarto(`#/tejado/${id}`, t.nombre, mejor === t.puntos, mejor == null ? `${conComa(t.puntos, 2)} puntos` : `${conComa(mejor, 2)} de ${conComa(t.puntos, 2)} sin ayuda`);
  });
  const hechos = Object.keys(progreso.reales).length, deTodos = DATOS.reales.reduce((n, r) => n + r.apartados.length, 0);
  const planta = (nombre, cuartos, clase = '') => h('section', { class: `planta ${clase}` }, h('h3', { class: 'nivel' }, nombre), h('ul', { class: 'cuartos' }, cuartos));
  const plantas = [3, 2, 1, 0].map((n) => planta(plantaDe(n), ORDEN.filter((id) => DATOS.pisos[id].planta === n).map((id) => cuarto(`#/piso/${id}`, nombreDe(id), progreso.pisos[id], `${progreso.pisos[id] ? '✓ ' : ''}${DATOS.pisos[id].tema}`)), n ? '' : 'cimientos'));
  return h('div', { class: 'casa' }, cubierta(), planta('Tejado', [tejados, cuarto('#/reales', 'Exámenes de verdad', hechos === deTodos, `${hechos} de ${deTodos}`)], 'alto'), plantas);
}

export function pantallaInicio() {
  const toca = paraRepasar().length;
  const nueva = Object.keys(progreso.pisos).length + Object.keys(progreso.tejados).length === 0;
  const enPlano = DATOS.calle.filter((c) => !c.abierta).map((c) => h('details', {}, h('summary', {}, h('span', {}, c.nombre), h('small', {}, `${conComa(c.puntos, c.puntos % 1 ? 1 : 0)} puntos. En plano, sin construir.`)),
    h('p', {}, 'Mientras tanto, esto se puede estudiar en un libro libre.'),
    h('ol', {}, c.plantas.map((p) => h('li', {}, h('b', {}, p.nombre), h('span', {}, p.para), fuera(p.url, p.donde))))));
  return ['', h('div', { class: 'inicio' },
    h('h1', {}, 'Empezamos la casa por el tejado. ', h('br'), 'A propósito.'),
    h('p', { class: 'entrada' }, 'Te ponemos delante un ejercicio de examen. Si te atascas, bajas al piso que te falta, lo arreglas y vuelves a subir. Es para quien acabó la ESO y va a por las Matemáticas de la PAU sin haber hecho bachillerato.'),
    toca > 0 && h('p', { class: 'toca' }, enlace('#/repaso', toca === 1 ? 'Hoy toca repasar una cosa' : `Hoy toca repasar ${toca} cosas`, 'principal')),
    h('div', { class: 'botones' }, enlace('#/tejado/detector', nueva ? 'Subir al tejado' : 'Volver al tejado', toca ? '' : 'principal'), enlace('#/piso/porcentaje', 'Empezar por los cimientos')),
    calle(), h('section', {}, h('h2', {}, 'Probabilidad'), h('p', {}, 'Vale 1,5 puntos y ha salido en los nueve exámenes que hemos leído desde 2024. Entra por donde quieras.'), casa()),
    h('section', { class: 'en-plano' }, h('h2', {}, 'El resto de la calle'), enPlano),
    h('footer', {}, h('p', {}, h('b', {}, 'Esto es un borrador.'), ' El código ha comprobado cada número por dos caminos, pero ningún docente ha revisado todavía las explicaciones.'),
      h('p', {}, 'Lo que haces se guarda solo en este navegador. La página no envía nada a ningún sitio.'),
      !nueva && h('button', { type: 'button', onclick() { if (confirm('Se apagarán todas las luces y no se puede deshacer. ¿Empezar de cero?')) { Object.assign(progreso, { pisos: {}, tejados: {}, reales: {} }); guardar(); dispatchEvent(new HashChangeEvent('hashchange')); } } }, 'Empezar de cero')))];
}

// El progreso vive en este navegador y no sale de él.

const CLAVE = 'solve-progreso';
const ESPERA = [1, 3, 7, 21, 60]; // días hasta el siguiente repaso
// shortcut: intervalos fijos, cambiar por FSRS cuando haya gente que vuelva durante semanas

const vacio = () => ({ pisos: {}, tejados: {}, reales: {} });

export function leerProgreso(almacen) {
  const progreso = vacio();
  try {
    const guardado = JSON.parse(almacen.getItem(CLAVE)) ?? {};
    for (const parte in progreso) if (guardado[parte] instanceof Object) progreso[parte] = guardado[parte];
  } catch {
    // Roto, o sin permiso para leer: se empieza de cero.
  }
  return progreso;
}

export function guardarProgreso(progreso, almacen) {
  try {
    almacen.setItem(CLAVE, JSON.stringify(progreso));
  } catch {
    // Sin sitio o en modo privado: se puede seguir jugando, solo que no se recuerda.
  }
}

export function diaDe(fecha) {
  return [fecha.getFullYear(), fecha.getMonth() + 1, fecha.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
}

function dentroDe(dias, hoy) {
  const [a, m, d] = hoy.split('-').map(Number);
  return diaDe(new Date(a, m - 1, d + dias));
}

export function encender(progreso, piso, hoy) {
  progreso.pisos[piso] ??= { nivel: 0, toca: dentroDe(ESPERA[0], hoy) };
}

export function repasado(progreso, piso, bien, hoy) {
  const nivel = bien ? Math.min(progreso.pisos[piso].nivel + 1, ESPERA.length - 1) : 0;
  progreso.pisos[piso] = { nivel, toca: dentroDe(ESPERA[nivel], hoy) }; // si falla vuelve antes, pero la luz no se apaga
}

export const pendientes = (progreso, hoy) => Object.keys(progreso.pisos).filter((p) => progreso.pisos[p].toca <= hoy);

export function anotarTejado(progreso, tejado, sinAyuda) {
  progreso.tejados[tejado] = Math.max(sinAyuda, progreso.tejados[tejado] ?? 0);
}

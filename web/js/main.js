// Qué pantalla toca según la dirección, y el modo de noche.
import { pantallaInicio, pantallaPiso, pantallaReales, pantallaRepaso, pantallaTejado } from './pantallas.js';

const PANTALLAS = { piso: pantallaPiso, tejado: pantallaTejado, reales: pantallaReales, repaso: pantallaRepaso };

function entra(primera) {
  const [, cual, id] = location.hash.split('/');
  let pantalla;
  try {
    pantalla = PANTALLAS[cual]?.(id);
  } catch (e) {
    console.error(e); // una dirección vieja o mal escrita lleva a la calle
  }
  const [titulo, nodo] = pantalla ?? pantallaInicio();
  document.title = titulo ? `${titulo} – Solve` : 'Solve. De la ESO a la PAU de Matemáticas';
  document.getElementById('sitio').replaceChildren(nodo);
  scrollTo(0, 0);
  if (primera !== true) {
    const h1 = nodo.querySelector('h1');
    h1.setAttribute('tabindex', '-1');
    h1.focus({ preventScroll: true });
  }
}

const boton = document.getElementById('luz');
const oscuro = matchMedia('(prefers-color-scheme: dark)');
function pintaLuz() {
  let elegido = null;
  try { elegido = localStorage.getItem('solve-noche'); } catch { /* sin permiso para guardar: manda el sistema */ }
  const noche = elegido ? elegido === 'si' : oscuro.matches;
  document.documentElement.dataset.luz = noche ? 'noche' : 'dia';
  boton.textContent = noche ? 'Ver de día' : 'Ver de noche';
}
boton.addEventListener('click', () => {
  const noche = document.documentElement.dataset.luz !== 'noche';
  try { localStorage.setItem('solve-noche', noche ? 'si' : 'no'); } catch { document.documentElement.dataset.luz = noche ? 'noche' : 'dia'; return; }
  pintaLuz();
});
oscuro.addEventListener('change', pintaLuz);
pintaLuz();

addEventListener('hashchange', () => entra());
entra(true);

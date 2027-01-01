// Crea elementos sin librerías. El texto entra siempre como texto, salvo «html», que solo lleva contenido propio ya escapado.

function crear(nodo, atributos, hijos) {
  for (const [nombre, valor] of Object.entries(atributos)) {
    if (nombre === 'html') nodo.innerHTML = valor;
    else if (nombre.startsWith('on')) nodo.addEventListener(nombre.slice(2), valor);
    else if (valor === true) nodo.setAttribute(nombre, '');
    else if (valor !== false && valor != null) nodo.setAttribute(nombre, valor);
  }
  nodo.append(...hijos.flat(3).filter((x) => x != null && x !== false && x !== ''));
  return nodo;
}

export const h = (etiqueta, atributos = {}, ...hijos) => crear(document.createElement(etiqueta), atributos, hijos);
export const dibujo = (etiqueta, atributos = {}, ...hijos) => crear(document.createElementNS('http://www.w3.org/2000/svg', etiqueta), atributos, hijos);

// Lo nuevo se pone arriba para leerlo; un campo que ya se ve no mueve la página.
export function enfocar(nodo) {
  const campo = nodo.matches('input, button, a');
  if (!campo) nodo.setAttribute('tabindex', '-1');
  nodo.focus({ preventScroll: true });
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  nodo.scrollIntoView({ behavior: quieto ? 'auto' : 'smooth', block: campo ? 'nearest' : 'start' });
}

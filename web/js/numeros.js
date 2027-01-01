// Lee números como los escribe la gente (0,35 · .35 · 35 % · 7/20) y reconoce en qué se ha equivocado.

export function leerNumero(texto) {
  const t = texto.replace(/\s/g, '').replace('−', '-');
  const fraccion = t.match(/^(\d+)\/(\d+)$/);
  if (fraccion) return Number(fraccion[2]) ? { valor: fraccion[1] / fraccion[2], paso: 0, cifras: 9 } : null;
  const decimal = t.match(/^(-?)(\d*)(?:[.,](\d*))?(%?)$/);
  if (!decimal) return null;
  const [, signo, entero, decimales = '', porciento] = decimal;
  if (!entero && !decimales) return null;
  const escala = porciento ? 100 : 1;
  return {
    valor: Number(`${signo}${entero || 0}.${decimales || 0}`) / escala,
    paso: 10 ** -decimales.length / escala, // cuánto vale la última cifra que ha escrito
    cifras: (entero + decimales).replace(/^0+/, '').length,
  };
}

// 'bien' si es exacto, está bien redondeado o cortado. 'corto' si le faltan cifras. 'casi' si se desvía menos del 2 %.
export function comparar(n, exacto) {
  const falta = exacto - n.valor;
  if (Math.abs(falta) < 1e-9) return 'bien';
  const redondeado = Math.abs(falta) <= n.paso / 2 + 1e-12;
  const cortado = falta > 0 && falta < n.paso;
  if (redondeado || cortado) return n.cifras >= 2 ? 'bien' : 'corto';
  return Math.abs(falta) < Math.abs(exacto) * 0.02 ? 'casi' : 'mal';
}

export function diagnosticar(texto, paso) {
  const n = leerNumero(texto);
  if (!n) return { estado: 'ilegible', di: 'Escribe un número. Vale 0,35, vale 35 % y vale 7/20.' };
  const como = comparar(n, paso.valor);
  if (como === 'bien') return { estado: 'bien', di: paso.bien || 'Bien.' };

  const tipico = paso.errores.find((e) => comparar(n, e.valor) === 'bien') ?? (como === 'mal' && paso.errores.find((e) => comparar(n, e.valor) === 'casi'));
  if (tipico) return { estado: 'mal', di: tipico.di, baja: tipico.baja };
  if (como === 'corto') return { estado: 'mal', di: 'Vas bien, pero has redondeado demasiado. Da al menos dos cifras, sin contar los ceros de delante.' };

  if (!paso.unidad && (n.valor > 1 || n.valor < 0)) {
    const enTantoPorCiento = { ...n, valor: n.valor / 100, paso: n.paso / 100 };
    return comparar(enTantoPorCiento, paso.valor) === 'bien'
      ? { estado: 'mal', di: `Eso es el ${String(n.valor).replace('.', ',')} %. Ponle el símbolo % o pásalo a decimal, dividiendo entre 100.` }
      : { estado: 'mal', di: 'Una probabilidad va de 0 a 1. Si te sale fuera, hay una cuenta que no toca.' };
  }
  if (como === 'casi') return { estado: 'mal', di: 'Muy cerca. Guarda más decimales en las cuentas de en medio y redondea solo al final.' };
  return { estado: 'mal', di: paso.errores.length ? `No reconozco de dónde sale ese número. ${paso.pista}` : paso.pista };
}

export const conComa = (x, decimales) => x.toLocaleString('es-ES', { minimumFractionDigits: decimales, maximumFractionDigits: decimales, useGrouping: false });
export const enTantoPorCiento = (x) => `${conComa(100 * x, 0)} %`;

"""Convierte los textos del contenido en HTML: [[fórmula|forma]], $latex$ y **negrita**."""

import html
import re

from latex2mathml.converter import convert

from .formulas import escribe, evalua

HUECO = re.compile(r"\[\[(.+?)(?:\|([^\]|]+))?\]\]")


def rellena(texto, datos):
    return HUECO.sub(lambda m: escribe(evalua(m[1], datos), m[2] or ""), texto)


def _corta(latex):
    """MathML no salta de línea: se corta antes de cada =, ≈ o + que no esté entre paréntesis."""
    hondo, desde, trozos = 0, 0, []
    for i, letra in enumerate(latex):
        hondo += (letra in "({") - (letra in ")}")
        if hondo == 0 and re.match(r" (=|\\approx|\+) ", latex[i:]):
            trozos.append(latex[desde:i])
            desde = i
    return [*trozos, latex[desde:]]


def _cuenta(latex):
    """Lo que vale un trozo de fórmula, o None si lleva letras."""
    antes = None
    while latex != antes:
        antes = latex
        latex = re.sub(r"\\frac\{([^{}]*)\}\{([^{}]*)\}", r"((\1)/(\2))", latex)
        latex = re.sub(r"\\binom\{([^{}]*)\}\{([^{}]*)\}", r"C(\1,\2)", latex)
        latex = re.sub(r"\^\{([^{}]*)\}", r"**(\1)", latex)
    try:
        return evalua(latex.replace(r"\cdot", "*").replace(r"\,\%", "/100").strip(), {})
    except (ValueError, SyntaxError):
        return None


def _es_verdad(latex):
    """Calcula cada igualdad que va a leer el alumno."""
    antes = None
    for lado in re.split(r" (?==|\\approx)", latex):
        signo, resto = re.match(r"(=|\\approx|)(.*)", lado, re.DOTALL).groups()
        ahora = _cuenta(resto)
        if antes is not None and ahora is not None:
            if antes != ahora and (signo == "=" or abs(antes - ahora) > abs(ahora) / 100):
                raise ValueError(f"en pantalla saldría «{latex}», y no es verdad")
        antes = ahora


def _formula(latex, datos):
    latex = rellena(latex, datos).replace("\u00a0%", r"\,\%").replace("≈", r"\approx")
    _es_verdad(latex)
    # El punto decimal solo existe dentro de $…$; al salir se convierte en coma.
    mathml = "<wbr>".join(convert(t).replace("<math ", '<math displaystyle="true" ', 1) for t in _corta(latex))
    # Un + al principio se pinta como signo, sin espacios. Aquí siempre es una suma.
    mathml = mathml.replace("<mrow><mo>&#x0002B;</mo>", '<mrow><mo form="infix">&#x0002B;</mo>')
    return re.sub(r"(<mn>\d+)\.(\d+</mn>)", r"\1,\2", mathml)


def _prosa(texto, datos):
    con_coma = HUECO.sub(lambda m: rellena(m[0], datos).replace(".", ","), texto)
    return re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", html.escape(con_coma, quote=False))


def a_html(texto, datos):
    trozos = re.split(r"\$(.+?)\$", str(texto).strip())
    return "".join(_formula(t, datos) if i % 2 else _prosa(t, datos) for i, t in enumerate(trozos))

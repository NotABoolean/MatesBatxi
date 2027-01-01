"""Calcula las fórmulas del contenido con fracciones exactas y las escribe a la española."""

import ast
import math
import operator
from fractions import Fraction

OPERA = {
    ast.Add: operator.add,
    ast.Sub: operator.sub,
    ast.Mult: operator.mul,
    ast.Div: operator.truediv,
    ast.Pow: operator.pow,
    ast.Mod: operator.mod,
    ast.Lt: operator.lt,
    ast.LtE: operator.le,
    ast.Gt: operator.gt,
    ast.GtE: operator.ge,
    ast.Eq: operator.eq,
    ast.NotEq: operator.ne,
}


def evalua(formula, datos):
    """Evalúa sin eval(): solo números, datos conocidos, las operaciones de OPERA y C(n, k)."""

    def valor(n):
        match n:
            case ast.Constant(value=int() | float()):
                return Fraction(str(n.value))
            case ast.Name() if n.id in datos:
                return datos[n.id]
            case ast.UnaryOp(op=ast.USub()):
                return -valor(n.operand)
            case ast.BinOp() if type(n.op) in OPERA:
                return OPERA[type(n.op)](valor(n.left), valor(n.right))
            case ast.Compare(ops=[op], comparators=[derecha]) if type(op) in OPERA:
                return OPERA[type(op)](valor(n.left), valor(derecha))
            case ast.Call(func=ast.Name(id="C"), args=[total, elegidos]):
                return Fraction(math.comb(int(valor(total)), int(valor(elegidos))))
        raise ValueError(f"no entiendo «{ast.unparse(n)}» en «{formula}»")

    return valor(ast.parse(str(formula), mode="eval").body)


def escribe(x, forma=""):
    """Formas: "" decimal exacto, "%" porcentaje, "f" fracción, "n" entero exacto, "0" o "4" redondeado a esos decimales, "~" tres cifras,
    "=" con su signo: «= 0.75» si es exacto y «≈ 0.738» si no."""
    x = Fraction(x)
    if forma == "%":
        return escribe(x * 100) + "\u00a0%"
    if forma == "f":
        return str(x)
    if forma.isdigit():
        return f"{float(x):.{forma}f}"
    if forma == "n" and x.denominator == 1:
        return str(x)
    if forma == "=":
        exacto = (x * 10**4).denominator == 1
        return f"= {escribe(x)}" if exacto else f"≈ {escribe(x, '~')}"
    if forma == "~":
        decimales = max(0, 2 - math.floor(math.log10(abs(x))))
        texto = f"{float(x):.{decimales}f}"
        if x.denominator != 1 and Fraction(texto).denominator == 1:
            raise ValueError(f"{float(x)} redondeado parece {texto}, que es otra cosa")
        return texto
    if forma:
        raise ValueError(f"no puedo escribir {float(x)} con la forma «{forma}»")
    for decimales in range(5):
        if (x * 10**decimales).denominator == 1:
            return f"{float(x):.{decimales}f}"
    raise ValueError(f"{float(x)} no cabe en 4 decimales: escríbelo con |~")


def separados(a, b):
    """¿Se distinguen a y b aunque el alumno redondee b a dos cifras?"""
    if b == 0:
        return a != 0
    return abs(a - b) >= 2 * Fraction(10) ** (math.floor(math.log10(abs(b))) - 1)

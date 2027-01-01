"""El segundo camino: cuenta todo lo que puede pasar, sin mirar las fórmulas del contenido."""

import itertools
import re
from collections import Counter
from fractions import Fraction

from .formulas import evalua


def casos(modelo, datos):
    """Lista de (etiquetas, probabilidad) con todos los casos posibles del modelo."""
    [(tipo, m)] = modelo.items()
    match tipo:
        case "arbol":
            lista = list(_hojas(m, datos, (), Fraction(1)))
        case "repite":
            lista = _repite(int(evalua(m["veces"], datos)), evalua(m["acierto"], datos))
        case "saca":
            lista = _saca({color: int(evalua(n, datos)) for color, n in m["bolas"].items()}, m["veces"])
        case "cuenta":
            pesos = [(tuple(etiquetas), evalua(peso, datos)) for peso, *etiquetas in m]
            total = sum(peso for _, peso in pesos)
            lista = [(etiquetas, peso / total) for etiquetas, peso in pesos]
        case _:
            raise ValueError(f"no conozco el modelo «{tipo}»")
    if sum(p for _, p in lista) != 1 or any(p < 0 for _, p in lista):
        raise ValueError(f"las probabilidades del modelo «{tipo}» no suman 1")
    return lista


def nombres(rama):
    """Una rama puede contar además como otro suceso: quien entra a la primera ya «tiene plaza»."""
    return (rama["rama"], rama["es"]) if "es" in rama else (rama["rama"],)


def _hojas(ramas, datos, camino, p):
    for rama in ramas:
        aqui = (*camino, *nombres(rama)), p * evalua(rama["p"], datos)
        if "luego" in rama:
            yield from _hojas(rama["luego"], datos, *aqui)
        else:
            yield aqui


def _repite(veces, acierto):
    lista = []
    for tirada in itertools.product((1, 0), repeat=veces):
        p = Fraction(1)
        for sale in tirada:
            p *= acierto if sale else 1 - acierto
        lista.append((sum(tirada), p))
    return lista


def _saca(bolas, veces):
    """Saca sin devolver: todas las ordenaciones de bolas distintas son igual de probables."""
    todas = [color for color, n in bolas.items() for _ in range(n)]
    ordenes = Counter(itertools.permutations(todas, veces))
    total = sum(ordenes.values())
    return [
        (
            (*(f"{i} {color}" for i, color in enumerate(orden, 1)), "iguales" if len(set(orden)) == 1 else "distintos"),
            Fraction(n, total),
        )
        for orden, n in ordenes.items()
    ]


def cumple(suceso, etiquetas, datos):
    """«Señalado», «Bus y Tarde» o, si se repite un experimento, «sale >= 2»."""
    if isinstance(etiquetas, int):
        return evalua(suceso, datos | {"sale": Fraction(etiquetas)})
    return all(parte in etiquetas for parte in suceso.split(" y "))


def probabilidad(consulta, lista, datos):
    """«Señalado» o «IA|Señalado», contando casos."""
    suceso, _, sabiendo = (parte.strip() for parte in consulta.partition("|"))
    quedan = [(e, p) for e, p in lista if not sabiendo or cumple(sabiendo, e, datos)]
    buenos = [p for e, p in quedan if cumple(suceso, e, datos)]
    if not buenos:
        raise ValueError(f"«{consulta}» no pasa nunca en el modelo: ¿está bien escrito?")
    return sum(buenos) / sum(p for _, p in quedan)


def comprueba(formula, lista, datos):
    """Evalúa una fórmula que puede llevar dentro P(…), contada sobre los casos."""
    contadas = {}

    def cuenta(m):
        nombre = f"P{len(contadas)}"
        contadas[nombre] = probabilidad(m[1], lista, datos)
        return nombre

    return evalua(re.sub(r"P\(([^()]+)\)", cuenta, str(formula)), datos | contadas)

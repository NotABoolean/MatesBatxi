from fractions import Fraction as F

import pytest

from solve.azar import casos, comprueba, probabilidad

ARBOL = {
    "arbol": [
        {"rama": "IA", "p": "ia", "luego": [{"rama": "Señalado", "p": "s"}, {"rama": "Libre", "p": "1-s"}]},
        {"rama": "Mano", "p": "1-ia", "luego": [{"rama": "Señalado", "p": "f"}, {"rama": "Libre", "p": "1-f"}]},
    ]
}
DATOS = {"ia": F(1, 5), "s": F(9, 10), "f": F(8, 100)}


def test_arbol():
    lista = casos(ARBOL, DATOS)
    assert probabilidad("Señalado", lista, DATOS) == F(244, 1000)
    assert probabilidad("IA|Señalado", lista, DATOS) == F(180, 244)
    assert probabilidad("IA y Señalado", lista, DATOS) == F(180, 1000)


def test_repetir_cuenta_todos_los_ordenes():
    datos = {"n": F(4), "p": F(1, 4)}
    lista = casos({"repite": {"veces": "n", "acierto": "p"}}, datos)
    assert len(lista) == 16
    assert probabilidad("sale == 2", lista, datos) == F(27, 128)
    assert comprueba("1 - P(sale == 0)", lista, datos) == probabilidad("sale >= 1", lista, datos)


def test_sacar_sin_devolver_no_es_como_devolver():
    lista = casos({"saca": {"bolas": {"negro": 4, "gris": 2}, "veces": 2}}, {})
    assert probabilidad("iguales", lista, {}) == F(14, 30)
    assert probabilidad("2 negro|1 negro", lista, {}) == F(3, 5)


def test_un_suceso_mal_escrito_no_pasa_por_cero():
    with pytest.raises(ValueError, match="no pasa nunca"):
        probabilidad("Senalado", casos(ARBOL, DATOS), DATOS)


def test_un_arbol_que_no_suma_1_se_rechaza():
    with pytest.raises(ValueError, match="no suman 1"):
        casos({"arbol": [{"rama": "A", "p": "0.5"}, {"rama": "B", "p": "0.4"}]}, {})

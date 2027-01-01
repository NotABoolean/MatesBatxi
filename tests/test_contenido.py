from collections import Counter

import pytest

from solve import construir, contenido
from solve.contenido import carga, huella, originales, piso


@pytest.fixture(scope="module")
def todo():
    return carga()


def test_el_contenido_esta_entero(todo):
    datos, cuenta = todo
    assert len(datos["pisos"]) == 8 and len(datos["tejados"]) == 4 and len(datos["reales"]) == 9
    assert cuenta["resultados iguales a la corrección"] == 22
    assert cuenta["números comprobados por dos caminos"] > 1000


def test_la_calle_mide_lo_que_vale_el_examen(todo):
    assert sum(casa["puntos"] for casa in todo[0]["calle"]) == 10


def test_cada_piso_se_apoya_en_los_de_abajo(todo):
    vistos = set()
    for id, p in todo[0]["pisos"].items():
        assert set(p["necesita"]) <= vistos, id
        vistos.add(id)


def test_al_repetir_sale_otro_resultado(todo):
    for t in todo[0]["tejados"].values():
        finales = [v["apartados"][-1]["pasos"][-1]["valor"] for v in t["variantes"]]
        assert len(finales) == len(set(finales)) >= 6


def _estropea(cambia):
    d = originales()["total"]
    cambia(d)
    return d


@pytest.mark.parametrize(
    "cambia, mensaje",
    [
        (lambda d: d["practicas"]["sola"]["pasos"][0].update(resultado="a*s"), "pero"),
        (lambda d: d["practicas"]["sola"]["pasos"][0].update(rezultado="a"), "sobran"),
        (lambda d: d["practicas"]["sola"]["pasos"][0].pop("pista"), "faltan"),
        (lambda d: d["practicas"]["sola"].update(datos={"a": [0.3], "s": [0.5], "f": [0.9]}), "variantes"),
        (lambda d: d["practicas"]["sola"]["pasos"][0].update(tipo="magia"), "magia"),
        (lambda d: d["practicas"]["sola"]["pasos"][0].update(resuelto="Sale [[a]]."), "no dice"),
        (lambda d: d["ejemplo"].update(remate="$1 + 1 = 3$"), "no es verdad"),
    ],
)
def test_un_contenido_roto_no_pasa(cambia, mensaje):
    with pytest.raises(ValueError, match=mensaje):  # Fallo es un ValueError
        piso(_estropea(cambia), "total", Counter())


def test_si_cambia_el_texto_caduca_la_aprobacion(monkeypatch):
    original = originales()["total"]
    aprobado = {"total": {"por": "Docente", "fecha": "2026-12-26", "huella": huella(original)}}
    lee = contenido.lee
    monkeypatch.setattr(contenido, "lee", lambda ruta: aprobado if ruta == "aprobado.yaml" else lee(ruta))
    assert carga()[0]["pisos"]["total"]["aprobado"] == "Docente"
    aprobado["total"]["huella"] = huella(_estropea(lambda d: d.update(idea="Otra cosa")))
    assert carga()[0]["pisos"]["total"]["aprobado"] is None


def _textos(x):
    """Todas las frases que lee el alumno, estén donde estén."""
    if isinstance(x, dict):
        for clave, valor in x.items():
            if clave not in {"fuera", "aprobado", "arbol", "ramas", "ruta", "buenos", "doble", "tabla", "botones"}:
                yield from _textos(valor)
    elif isinstance(x, list):
        for valor in x:
            yield from _textos(valor)
    elif isinstance(x, str) and " " in x:
        yield x


def test_el_docente_ve_todo_lo_que_aprueba(todo, monkeypatch):
    escrito = {}
    monkeypatch.setattr(construir, "_escribe", lambda nombre, texto: escrito.update({nombre: texto}))
    construir.hoja(todo[0])
    for d in [*todo[0]["pisos"].values(), *todo[0]["tejados"].values()]:
        una = d | {"practicas": [vs[0] for vs in d.get("practicas", {}).values()], "variantes": d.get("variantes", [])[:1]}
        faltan = [t for t in _textos(una) if t not in escrito["revision.html"]]
        assert not faltan, d["nombre"]

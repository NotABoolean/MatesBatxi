"""Lee el contenido, saca todas las variantes de cada ejercicio y comprueba cada número dos veces."""

import hashlib
import itertools
import json
import random
from collections import Counter
from fractions import Fraction
from graphlib import CycleError, TopologicalSorter
from pathlib import Path

import yaml

from .azar import casos, comprueba, cumple, nombres
from .formulas import escribe, evalua, separados
from .textos import HUECO, a_html

CONTENIDO = Path(__file__).resolve().parent.parent / "contenido"
MINIMO = 6  # variantes que debe tener un ejercicio para poder repetirlo
VIAJAN = 8  # variantes que se mandan a la web


class Fallo(ValueError):
    """El contenido está mal y no se puede publicar."""


class Descarta(Exception):
    """Esta combinación de números no sirve (ambigua o con gente partida), pero otras sí."""


def campos(d, donde, obligatorios, opcionales=""):
    faltan = set(obligatorios.split()) - d.keys()
    sobran = d.keys() - set(f"{obligatorios} {opcionales}".split())
    if faltan or sobran:
        raise Fallo(f"{donde}: faltan {sorted(faltan)} y sobran {sorted(sobran)}")


class Variante:
    """Un ejercicio con números concretos."""

    def __init__(self, plantilla, datos, cuenta):
        self.datos, self.cuenta = datos, cuenta
        self.modelo = plantilla.get("modelo", {})
        self.casos = casos(self.modelo, datos) if self.modelo else []

    def texto(self, t):
        return a_html(t, self.datos)

    def valor(self, formula):
        return evalua(formula, self.datos)

    def dos_veces(self, formula, otra):
        """El mismo número por dos caminos: la fórmula y contando casos."""
        x, y = self.valor(formula), comprueba(otra, self.casos, self.datos)
        if x != y:
            raise Fallo(f"«{formula}» da {float(x)}, pero «{otra}» da {float(y)}")
        self.cuenta["números comprobados por dos caminos"] += 1
        return x

    def dice(self, texto, x):
        """La solución que se enseña tiene que llevar el número comprobado."""
        if all(self.valor(m[1]) != x for m in HUECO.finditer(texto)):
            raise Fallo(f"«{texto}» no dice {float(x)}")

    def ramas(self, forma="", pide=()):
        pide = set(pide)

        def dibuja(lista, camino):
            salida = []
            for r in lista:
                aqui = (*camino, *nombres(r))
                ruta, x = "/".join(aqui), self.valor(r["p"])
                salida.append(
                    {
                        "nombre": r["rama"],
                        "es": r.get("es", ""),
                        "ruta": ruta,
                        "valor": float(x),
                        "texto": escribe(x, forma).replace(".", ","),
                        "pide": ruta in pide,
                        "luego": dibuja(r.get("luego", []), aqui),
                    }
                )
                pide.discard(ruta)
            return salida

        arbol = dibuja(self.modelo["arbol"], ())
        if pide:
            raise Fallo(f"el árbol no tiene estas ramas: {sorted(pide)}")
        return arbol


# --- Pasos ---------------------------------------------------------------------------------


def _numero(p, v):
    campos(p, "paso numero", f"{COMUN} resultado comprueba pista resuelto", "antes unidad fraccion errores bien puntos piso")
    x = v.dos_veces(p["resultado"], p["comprueba"])
    if "unidad" in p:
        if x.denominator != 1:
            raise Descarta
    elif not 0 <= x <= 1:
        raise Fallo(f"{float(x)} no puede ser una probabilidad")
    v.dice(p["resuelto"], x)
    return {
        "valor": float(x),
        "antes": v.texto(p.get("antes", "")),
        "unidad": p.get("unidad", ""),
        "fraccion": p.get("fraccion", False),
        "errores": _errores(p.get("errores", []), x, v),
        "pista": v.texto(p["pista"]),
        "resuelto": v.texto(p["resuelto"]),
    }


def _errores(errores, bueno, v):
    """Respuestas equivocadas que sabemos reconocer. Si dos se parecen demasiado, la variante no sirve."""
    vistos, salida = [bueno], []
    for e in errores:
        campos(e, "error", "si di", "baja cuando en")
        if "cuando" in e and not v.valor(e["cuando"]):
            continue
        mal = v.valor(e["si"])
        if any(not (separados(mal, otro) and separados(otro, mal)) for otro in vistos):
            raise Descarta
        vistos.append(mal)
        salida.append({"valor": float(mal), "di": v.texto(e["di"]), "baja": e.get("baja")})
    return salida


def _cuantos(p, v):
    """«¿Cuántos de cuántos?», contando personas en vez de probabilidades."""
    campos(p, "paso cuantos", f"{COMUN} arriba abajo pista resuelto", "errores bien puntos piso")
    lados = {}
    for lado in ("arriba", "abajo"):
        campos(p[lado], f"paso cuantos, {lado}", "son comprueba nombre")
        x = v.dos_veces(p[lado]["son"], p[lado]["comprueba"])
        if x.denominator != 1:
            raise Descarta
        v.dice(p["resuelto"], x)
        errores = [e for e in p.get("errores", []) if e["en"] == lado]
        lados[lado] = {"valor": float(x), "nombre": v.texto(p[lado]["nombre"]), "errores": _errores(errores, x, v)}
    return lados | {"pista": v.texto(p["pista"]), "resuelto": v.texto(p["resuelto"])}


def _arbol(p, v):
    campos(p, "paso arbol", f"{COMUN} rellena pista", "forma errores bien puntos piso")
    errores = [{"valor": float(v.valor(e["si"])), "di": v.texto(e["di"])} for e in p.get("errores", [])]
    return {
        "ramas": v.ramas(p.get("forma", ""), p["rellena"]),
        "fraccion": p.get("forma") == "f",
        "errores": errores,
        "pista": v.texto(p["pista"]),
    }


def _caminos(p, v):
    campos(p, "paso caminos", f"{COMUN} suceso pista", "forma bien puntos piso")
    buenos = ["/".join(etiquetas) for etiquetas, _ in v.casos if cumple(p["suceso"], etiquetas, v.datos)]
    if not 0 < len(buenos) < len(v.casos):
        raise Fallo(f"«{p['suceso']}» no separa los caminos")
    return {"ramas": v.ramas(p.get("forma", "")), "buenos": buenos, "pista": v.texto(p["pista"])}


def _elige(p, v):
    campos(p, "paso elige", f"{COMUN} opciones", "bien puntos piso")
    opciones = []
    for o in p["opciones"]:
        campos(o, "opción", "texto di", "bien")
        opciones.append({"texto": v.texto(o["texto"]), "di": v.texto(o["di"]), "bien": o.get("bien", False)})
    if sum(o["bien"] for o in opciones) != 1:
        raise Fallo("un paso «elige» necesita exactamente una opción buena")
    return {"opciones": opciones}


def _tira(p, v):
    campos(p, "paso tira", f"{COMUN} hasta suceso cosas pista", "bien puntos piso")
    hasta = int(v.valor(p["hasta"]))
    buenos = [k for k in range(hasta + 1) if cumple(p["suceso"], k, v.datos)]
    if not 0 < len(buenos) <= hasta:
        raise Fallo(f"«{p['suceso']}» no separa los casos")
    return {"hasta": hasta, "buenos": buenos, "cosas": p["cosas"], "pista": v.texto(p["pista"])}


COMUN = "tipo pregunta"
PASOS = {"numero": _numero, "cuantos": _cuantos, "arbol": _arbol, "caminos": _caminos, "elige": _elige, "tira": _tira}


def paso(p, v):
    if p.get("tipo") not in PASOS:
        raise Fallo(f"no conozco el paso «{p.get('tipo')}»")
    return {
        "tipo": p["tipo"],
        "puntos": p.get("puntos", 0),
        "piso": p.get("piso"),
        "pregunta": v.texto(p["pregunta"]),
        "bien": v.texto(p.get("bien", "")),
    } | PASOS[p["tipo"]](p, v)


# --- Plantillas ----------------------------------------------------------------------------


def variantes(plantilla, donde, compila, cuenta):
    """Prueba todas las combinaciones de datos. Devuelve una muestra fija de las que sirven."""
    nombres, sirven = plantilla["datos"], []
    for valores in itertools.product(*nombres.values()):
        datos = {n: Fraction(str(x)) for n, x in zip(nombres, valores)}
        try:
            if all(evalua(c, datos) for c in plantilla.get("condiciones", [])):
                sirven.append(compila(Variante(plantilla, datos, cuenta)))
        except Descarta:
            cuenta["variantes descartadas por ambiguas"] += 1
        except (ValueError, ZeroDivisionError) as e:
            raise Fallo(f"{donde}, con {dict(zip(nombres, valores))}: {e}") from e
    cuenta["variantes comprobadas"] += len(sirven)
    random.Random(donde).shuffle(sirven)  # siempre el mismo barajado: así la web no cambia sola
    # Al repetir, otro resultado: si no, basta con acordarse del número.
    distintas = list({(v.get("pasos") or v["apartados"][-1]["pasos"])[-1]["valor"]: v for v in sirven}.values())
    if len(distintas) < MINIMO:
        raise Fallo(f"{donde}: solo salen {len(distintas)} variantes y hacen falta {MINIMO}")
    return distintas[:VIAJAN]


def _fijo(plantilla, cuenta):
    """Un ejemplo: la misma maquinaria, con un solo valor por dato."""
    return Variante(plantilla, {n: Fraction(str(x)) for n, x in plantilla.get("datos", {}).items()}, cuenta)


def _figura(f, cuenta):
    v = _fijo(f, cuenta)
    salida = {k: x for k, x in f.items() if k not in {"datos", "modelo", "suceso"}}
    salida |= {k: float(x) for k, x in v.datos.items()}
    for k in ("reto", "logrado"):
        salida[k] = v.texto(f[k])
    if "lecturas" in f:
        salida["lecturas"] = [v.texto(t) for t in f["lecturas"]]
    if "filtros" in f:
        salida["filtros"] = {k: [v.texto(t) for t in par] for k, par in f["filtros"].items()}
    if f["tipo"] == "mil":
        for formula in ("1000*pa", "1000*pa*sa", "1000*(1-pa)*sb"):
            if v.valor(formula).denominator != 1:
                raise Fallo(f"la figura parte a alguien por la mitad: {formula}")
    if f["tipo"] == "caminos":
        salida["ramas"] = v.ramas()
        salida["buenos"] = ["/".join(e) for e, _ in v.casos if cumple(f["suceso"], e, v.datos)]
    if "apuesta" in f:
        salida["apuesta"] = {"pregunta": v.texto(f["apuesta"]["pregunta"]), "valor": float(v.valor(f["apuesta"]["valor"]))}
    return salida


def _doble(d, v):
    """Árbol doble: 1000 casos que se separan y se vuelven a juntar en «todos los marcados»."""
    campos(d, "árbol doble", "de a b si no juntos pa sa sb")
    pa, sa, sb = (v.valor(d[k]) for k in ("pa", "sa", "sb"))
    n = {"a": 1000 * pa, "b": 1000 * (1 - pa), "asi": 1000 * pa * sa, "bsi": 1000 * (1 - pa) * sb}
    if any(x.denominator != 1 for x in n.values()):
        raise Descarta  # partiría a alguien por la mitad
    n |= {"ano": n["a"] - n["asi"], "bno": n["b"] - n["bsi"], "si": n["asi"] + n["bsi"]}
    return {k: d[k] for k in ("de", "a", "b", "si", "no", "juntos")} | {"n": {k: int(x) for k, x in n.items()}}


def _practica(plantilla, donde, cuenta):
    campos(plantilla, donde, "datos enunciado pasos", "modelo condiciones hecho tabla doble")

    def compila(v):
        salida = {
            "enunciado": v.texto(plantilla["enunciado"]),
            "hecho": [v.texto(t) for t in plantilla.get("hecho", [])],
            "doble": _doble(plantilla["doble"], v) if "doble" in plantilla else None,
            "pasos": [paso(p, v) for p in plantilla["pasos"]],
        }
        if tabla := plantilla.get("tabla"):
            filas = {nombre: [int(v.valor(x)) for x in fila] for nombre, fila in tabla["filas"].items()}
            salida["tabla"] = {"columnas": tabla["columnas"], "filas": filas}
        return salida

    return variantes(plantilla, donde, compila, cuenta)


def _ejemplo(e, donde, cuenta):
    campos(e, donde, "enunciado lineas", "datos modelo remate doble")
    v = _fijo(e, cuenta)
    return {
        "enunciado": v.texto(e["enunciado"]),
        "arbol": v.ramas() if "modelo" in e else None,
        "doble": _doble(e["doble"], v) if "doble" in e else None,
        "lineas": [[v.texto(texto), v.texto(formula)] for texto, formula in e["lineas"]],
        "remate": v.texto(e.get("remate", "")),
    }


def piso(d, donde, cuenta):
    campos(d, donde, "nombre tema planta necesita idea figura ejemplo practicas", "notacion fuera")
    campos(d["practicas"], f"{donde}, prácticas", "guiada sola")
    return {
        "nombre": d["nombre"],
        "tema": d["tema"],
        "planta": d["planta"],
        "necesita": d["necesita"],
        "idea": a_html(d["idea"], {}),
        "notacion": a_html(d.get("notacion", ""), {}),
        "figura": _figura(d["figura"], cuenta),
        "ejemplo": _ejemplo(d["ejemplo"], f"{donde}, ejemplo", cuenta),
        "practicas": {n: _practica(p, f"{donde}, práctica {n}", cuenta) for n, p in d["practicas"].items()},
        "fuera": d.get("fuera"),
    }


def tejado(d, donde, cuenta):
    campos(d, donde, "nombre planta como datos modelo enunciado apuesta apartados palabra redaccion", "condiciones doble")
    for a in d["apartados"]:
        campos(a, f"{donde}, apartado {a.get('letra')}", "letra pregunta puntos pasos")
        if round(sum(p["puntos"] for p in a["pasos"]), 2) != a["puntos"]:
            raise Fallo(f"{donde}, apartado {a['letra']}: los pasos no suman {a['puntos']}")
    total = round(sum(a["puntos"] for a in d["apartados"]), 2)
    if round(sum(r[1] for r in d["redaccion"]), 2) != total:
        raise Fallo(f"{donde}: la redacción no suma {total} puntos")

    def compila(v):
        for a in d["apartados"]:  # la respuesta modelo tiene que llegar al mismo sitio que los pasos
            v.dice(" ".join(texto for texto, _ in d["redaccion"]), v.valor(a["pasos"][-1]["resultado"]))
        return {
            "enunciado": v.texto(d["enunciado"]),
            "apuesta": {
                "pregunta": v.texto(d["apuesta"]["pregunta"]),
                "valor": float(v.dos_veces(d["apuesta"]["valor"], d["apuesta"]["comprueba"])),
                "remate": v.texto(d["apuesta"]["remate"]),
            },
            "doble": _doble(d["doble"], v) if "doble" in d else None,
            "apartados": [
                {
                    "letra": a["letra"],
                    "pregunta": v.texto(a["pregunta"]),
                    "puntos": a["puntos"],
                    "pasos": [paso(p, v) for p in a["pasos"]],
                }
                for a in d["apartados"]
            ],
            "palabra": {"pregunta": v.texto(d["palabra"]["pregunta"])} | _elige({"tipo": "", "pregunta": "", "opciones": d["palabra"]["opciones"]}, v),
            "redaccion": [[v.texto(texto), puntos] for texto, puntos in d["redaccion"]],
        }

    return {
        "nombre": d["nombre"],
        "planta": d["planta"],
        "como": d["como"],
        "puntos": total,
        "variantes": variantes(d, donde, compila, cuenta),
    }


def real(d, cuenta):
    """Un ejercicio oficial: aquí no se copia el enunciado, solo se enlaza y se comprueba el resultado."""
    donde = f"real {d.get('id')}"
    campos(d, donde, "id cuando que tema enlaces apartados", "nota")
    apartados = []
    for a in d["apartados"]:
        campos(a, donde, "letra pide resultado oficial pisos puntos", "unidad")
        x, oficial = evalua(a["resultado"], {}), str(a["oficial"])
        margen = Fraction(1, 10 ** len(oficial.partition(".")[2]))
        if abs(x - Fraction(oficial)) >= margen:
            raise Fallo(f"{donde} {a['letra']}: me sale {float(x)} y la corrección dice {oficial}")
        cuenta["resultados iguales a la corrección"] += 1
        apartados.append({**{k: a[k] for k in ("letra", "pide", "pisos", "puntos")}, "unidad": a.get("unidad", ""), "valor": float(x)})
    return {**{k: d[k] for k in ("id", "cuando", "que", "tema", "enlaces")}, "nota": d.get("nota", ""), "apartados": apartados}


# --- Todo junto ----------------------------------------------------------------------------


def huella(d):
    return hashlib.sha256(json.dumps(d, sort_keys=True, ensure_ascii=False).encode()).hexdigest()[:16]


def lee(ruta):
    return yaml.safe_load((CONTENIDO / ruta).read_text(encoding="utf-8")) or {}


def originales():
    """Lo que tiene que aprobar un docente: {id: contenido}."""
    return {f.stem: lee(f.relative_to(CONTENIDO)) for f in sorted(CONTENIDO.glob("*/pisos/*.yaml")) + sorted(CONTENIDO.glob("*/tejados/*.yaml"))}


def carga():
    """Devuelve (datos para la web, recuento de lo comprobado). Si algo falla, lanza Fallo con todo."""
    cuenta, fallos = Counter(), []

    def intenta(hace, *args):
        try:
            return hace(*args, cuenta)
        except Fallo as e:
            fallos.append(str(e))
        except (ValueError, KeyError, TypeError) as e:
            fallos.append(f"{args[1:]}: {e!r}")

    aprobaciones = lee("aprobado.yaml")
    pisos, tejados = {}, {}
    for f in sorted(CONTENIDO.glob("*/pisos/*.yaml")):
        pisos[f.stem] = intenta(piso, lee(f.relative_to(CONTENIDO)), f.stem)
    for f in sorted(CONTENIDO.glob("*/tejados/*.yaml")):
        tejados[f.stem] = intenta(tejado, lee(f.relative_to(CONTENIDO)), f.stem)
    reales = [intenta(real, r) for r in lee("probabilidad/reales.yaml")]
    if not fallos:
        fallos += _enlaces_rotos(pisos, tejados, reales)
    if fallos:
        raise Fallo("\n".join(fallos))

    # De abajo arriba: es el orden en que se recomiendan.
    orden = list(TopologicalSorter({id: p["necesita"] for id, p in pisos.items()}).static_order())
    pisos = {id: pisos[id] for id in sorted(pisos, key=lambda id: (pisos[id]["planta"], orden.index(id)))}

    tejados = dict(sorted(tejados.items(), key=lambda t: t[1]["planta"]))

    for id, d in originales().items():
        a = aprobaciones.get(id)
        (pisos | tejados)[id]["aprobado"] = a["por"] if a and a["huella"] == huella(d) else None
    datos = {"calle": lee("calle.yaml"), "pisos": pisos, "tejados": tejados, "reales": reales, "palabras": lee("probabilidad/palabras.yaml")}
    return datos, cuenta


def _enlaces_rotos(pisos, tejados, reales):
    fallos = []

    def existe(id, donde):
        if id is not None and id not in pisos:
            fallos.append(f"{donde} manda al piso «{id}», que no existe")

    def revisa(paso, donde):
        existe(paso["piso"], donde)
        for e in paso.get("errores", []):
            existe(e.get("baja"), donde)

    for id, p in pisos.items():
        for otro in p["necesita"]:
            existe(otro, id)
            if otro in pisos and pisos[otro]["planta"] > p["planta"]:
                fallos.append(f"{id} necesita {otro}, que está más arriba")
        for variantes_ in p["practicas"].values():
            for v in variantes_:
                for p_ in v["pasos"]:
                    revisa(p_, id)
    for id, t in tejados.items():
        for v in t["variantes"]:
            for a in v["apartados"]:
                for p in a["pasos"]:
                    revisa(p, id)
    for r in reales:
        for a in r["apartados"]:
            for p in a["pisos"]:
                existe(p, r["id"])
    try:
        TopologicalSorter({id: p["necesita"] for id, p in pisos.items()}).prepare()
    except CycleError as e:
        fallos.append(f"los pisos se necesitan en círculo: {e.args[1]}")
    return sorted(set(fallos))

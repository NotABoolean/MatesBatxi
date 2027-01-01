"""Junta contenido, estilo y código en un solo archivo HTML que se abre con doble clic."""

import base64
import hashlib
import json
import re
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
MODULOS = ["numeros", "progreso", "dom", "figuras", "pasos", "pantallas", "main"]


def _lee(ruta):
    return (RAIZ / "web" / ruta).read_text(encoding="utf-8")


def codigo():
    """Empaqueta los módulos sin npm: cada uno en su función, para que no se pisen los nombres."""
    trozos = []
    for m in MODULOS:
        js = re.sub(r"^import \{(.*?)\} from '\./(\w+)\.js';$", r"const {\1} = _\2;", _lee(f"js/{m}.js"), flags=re.M)
        salen = re.findall(r"^export (?:const|function) (\w+)", js, flags=re.M)
        js = re.sub(r"^export ", "", js, flags=re.M)
        trozos.append(f"const _{m} = (() => {{\n{js}return {{ {', '.join(salen)} }};\n}})();")
    return "'use strict';\n" + "\n".join(trozos)


def _escribe(nombre, texto):
    destino = RAIZ / "dist" / nombre
    destino.parent.mkdir(exist_ok=True)
    destino.write_text(texto, encoding="utf-8", newline="\n")
    print(f"\n{destino} ({len(texto.encode()) / 1024:.0f} KB)")


def web(datos):
    js = codigo()
    partes = {
        "estilo": _lee("estilo.css"),
        "codigo": js,
        # Solo se ejecuta este código: si alguien cuela otro <script>, el navegador lo bloquea.
        "huella": base64.b64encode(hashlib.sha256(js.encode()).digest()).decode(),
        "datos": json.dumps(datos, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/"),
    }
    _escribe("index.html", re.sub(r"\{\{(\w+)\}\}", lambda m: partes[m[1]], _lee("index.html")))


def _num(x, unidad=""):
    return f"{x:.4g} {unidad}".strip().replace(".", ",")


def _dice(cuando, que):
    return f"<p class=dice><b>{cuando}:</b> {que}</p>" if que else ""


def _paso(p):
    """Un paso, con todo lo que la web puede llegar a contestar."""
    buena = {
        "numero": lambda: _num(p["valor"], p["unidad"]),
        "cuantos": lambda: " de ".join(f"{_num(p[lado]['valor'])} ({p[lado]['nombre']})" for lado in ("arriba", "abajo")),
        "arbol": lambda: "colocar los datos en el árbol",
        "caminos": lambda: " y ".join(f"«{ruta.replace('/', ', ')}»" for ruta in p["buenos"]),
        "elige": lambda: next(o["texto"] for o in p["opciones"] if o["bien"]),
        "tira": lambda: f"{', '.join(map(str, p['buenos']))} {p['cosas']}",
    }[p["tipo"]]()
    errores = [*p.get("errores", []), *(e for lado in ("arriba", "abajo") if lado in p for e in p[lado]["errores"])]
    return (
        f"<li><p>{p['pregunta']} {p.get('antes', '')}<br><b>Respuesta:</b> {buena}"
        + (f" ({_num(p['puntos'])} puntos)" if p["puntos"] else "")
        + "</p>"
        + _dice("Si acierta", p["bien"])
        + "".join(_dice(f"Si contesta {_num(e['valor'])}", e["di"]) for e in errores)
        + "".join(_dice(f"Si elige «{o['texto']}»", o["di"]) for o in p.get("opciones", []))
        + _dice("Si falla de otra forma", p.get("pista"))
        + _dice("Si pide que se lo enseñen", p.get("resuelto"))
        + "</li>"
    )


def _pasos(pasos):
    return f"<ol>{''.join(map(_paso, pasos))}</ol>"


def _piso(p):
    f, e = p["figura"], p["ejemplo"]
    lecturas = [*f.get("lecturas", []), *(" ".join(par) for par in f.get("filtros", {}).values())]
    practicas = "".join(
        f"<h3>Práctica {'con el último paso en blanco' if cual == 'guiada' else 'entera'}</h3><p>{v['enunciado']}</p>"
        + "".join(f"<p>{hecho}</p>" for hecho in v["hecho"])
        + _pasos(v["pasos"])
        for cual, (v, *_) in p["practicas"].items()
    )
    return (
        f"<p>En el examen se llama: {p['tema']}</p><p>{p['idea']}</p><h3>Dibujo que se mueve</h3>"
        + _dice("Etiquetas", ", ".join(f[k] for k in ("a", "b", "si", "no") if k in f))
        + (_dice("Apuesta a ojo", f"{f['apuesta']['pregunta']} Sale {_num(100 * f['apuesta']['valor'])} %.") if "apuesta" in f else "")
        + _dice("Reto", f["reto"])
        + "".join(_dice("Se lee", t) for t in lecturas)
        + _dice("Al lograrlo", f["logrado"])
        + f"<p>{p['notacion']}</p><h3>Ejemplo</h3><p>{e['enunciado']}</p>"
        + f"<ol>{''.join(f'<li>{texto} {formula}</li>' for texto, formula in e['lineas'])}</ol><p>{e['remate']}</p>{practicas}"
    )


def _tejado(t):
    v, *_ = t["variantes"]
    a = v["apuesta"]
    return (
        f"<p>{t['como']}</p><p>{v['enunciado']}</p>"
        + _dice("Apuesta a ojo, antes de empezar", a["pregunta"])
        + "".join(f"<h3>{x['letra']}) {x['pregunta']}</h3>{_pasos(x['pasos'])}" for x in v["apartados"])
        + f"<h3>Al terminar</h3><p>Sale {_num(100 * a['valor'])} %. {a['remate']}</p>"
        + _pasos([{"tipo": "elige", "puntos": 0, "bien": "", **v["palabra"]}])
        + f"<h3>Así se escribe en el examen</h3><ol>{''.join(f'<li>{texto} ({_num(puntos)})</li>' for texto, puntos in v['redaccion'])}</ol>"
    )


def hoja(datos):
    """Todo el contenido en papel, para que un docente lo revise sin mirar código."""
    trozos = [(id, p, _piso(p)) for id, p in datos["pisos"].items()] + [(id, t, _tejado(t)) for id, t in datos["tejados"].items()]
    cuerpo = "".join(
        f"<section><h2>{d['nombre']} <small>{id}</small></h2><p class=visto>☐ Está bien &emsp; ☐ Cambiaría esto:</p>{contenido}</section>"
        for id, d, contenido in trozos
    )
    _escribe("revision.html", _lee("revision.html").replace("{{cuerpo}}", cuerpo))

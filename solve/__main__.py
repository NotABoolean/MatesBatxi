"""uv run python -m solve comprobar | construir | hoja | aprobar"""

import argparse
import sys
from datetime import date

import yaml

from . import construir
from .contenido import CONTENIDO, Fallo, carga, huella, lee, originales


def aprobar(id, por):
    contenido = originales()
    if id not in contenido:
        raise Fallo(f"no existe «{id}». Hay: {', '.join(contenido)}")
    aprobaciones = lee("aprobado.yaml") | {id: {"por": por, "fecha": date.today().isoformat(), "huella": huella(contenido[id])}}
    (CONTENIDO / "aprobado.yaml").write_text(yaml.safe_dump(aprobaciones, allow_unicode=True), encoding="utf-8")
    print(f"«{id}» aprobado por {por}. Si alguien cambia el texto, la aprobación caduca.")


def main():
    orden = argparse.ArgumentParser(prog="solve", description="Comprueba y construye el contenido de Solve")
    ordenes = orden.add_subparsers(dest="que", required=True)
    ordenes.add_parser("comprobar", help="revisa todo el contenido sin escribir nada")
    ordenes.add_parser("construir", help="comprueba y crea dist/index.html").add_argument(
        "--publicar", action="store_true", help="falla si hay algo sin aprobar por un docente"
    )
    ordenes.add_parser("hoja", help="crea dist/revision.html, para el docente")
    a = ordenes.add_parser("aprobar", help="apunta que un docente ha revisado un ejercicio")
    a.add_argument("id")
    a.add_argument("--por", required=True, metavar="NOMBRE")
    args = orden.parse_args()

    sys.stdout.reconfigure(encoding="utf-8")  # la consola de Windows no siempre lo es
    sys.stderr.reconfigure(encoding="utf-8")
    try:
        if args.que == "aprobar":
            return aprobar(args.id, args.por)
        datos, cuenta = carga()
        for que, cuantos in cuenta.items():
            print(f"{cuantos:>6}  {que}")
        faltan = [id for id, d in (datos["pisos"] | datos["tejados"]).items() if not d["aprobado"]]
        print(f"{len(faltan):>6}  sin aprobar por un docente")
        if args.que == "construir":
            if args.publicar and faltan:
                raise Fallo(f"no se publica: falta aprobar {', '.join(faltan)}")
            construir.web(datos)
        if args.que == "hoja":
            construir.hoja(datos)
    except Fallo as e:
        sys.exit(f"\n{e}")


main()

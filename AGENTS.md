# AGENTS.md — Solve

Web para resolver la PAU de Matemáticas de Cataluña con lo que se sabe de la ESO. Se entra por un ejercicio de examen (el **tejado**). Si te atascas, bajas al **piso** que te falta y vuelves a subir.

- Por qué es así: [docs/decisiones.md](docs/decisiones.md)
- Qué toca ahora: [docs/hito-1.md](docs/hito-1.md)

## Órdenes

```bash
uv run python -m solve comprobar    # revisa cada número; no escribe nada
uv run python -m solve construir    # comprueba y crea dist/index.html, que se abre con doble clic
uv run python -m solve hoja         # crea dist/revision.html, para que la lea un docente
uv run python -m solve aprobar detector --por "Nombre"
uv run pytest                       # pruebas del comprobador
node --test                         # pruebas de la web; antes hay que construir
```

## Cómo fluye

```mermaid
flowchart LR
  Y["contenido/*.yaml"] --> V["Todas las variantes"] --> C{"¿Sale igual por dos caminos?"}
  C -- no --> X["No se construye"]
  C -- sí --> H["dist/index.html"] --> D{"¿Lo aprueba un docente?"}
  D -- no --> B["Borrador"]
  D -- sí --> P["Se puede publicar"]
```

| Quiero cambiar | Está en |
|---|---|
| Un texto, un ejercicio, un error típico | `contenido/probabilidad/` |
| Lo que se comprueba | `solve/contenido.py`, `solve/azar.py` |
| Cómo se corrige una respuesta | `web/js/numeros.js`, `web/js/pasos.js` |
| Un dibujo | `web/js/figuras.js` |
| Las pantallas | `web/js/pantallas.js`, `web/estilo.css` |

`src/` y `tests/test_fracciones.py` son anteriores y no forman parte de la web.

## Reglas

1. **Ningún número a mano.** Se escribe `[[fórmula]]` y el resultado lleva `comprueba`, que lo saca contando casos. Si los dos caminos usan la misma idea, no se está comprobando nada.
2. **No se copian enunciados oficiales.** Se enlaza al examen y se comprueba aquí el resultado.
3. **Un agente nunca ejecuta `aprobar`.** Solo se usa cuando un docente lo ha leído, y con su nombre.
4. **Cada error típico dice qué hacer ahora**, no solo qué está mal. Si dos errores dan casi el mismo número, la variante se descarta sola.
5. **Los puntos son los de la corrección oficial.** Sin medallas, rachas ni confeti.
6. **La web no pide nada a internet** ni lleva librerías.
7. Los textos: español, frases cortas, una idea por frase, y el nombre oficial de cada cosa en cuanto haga falta para el examen.

## Añadir un piso

1. Copia un piso parecido en `contenido/probabilidad/pisos/` y cambia `planta` y `necesita`.
2. Escribe la idea, la figura con un reto, un ejemplo, una práctica `guiada` (falta el último paso) y otra `sola`.
3. Apunta los errores que se cometen de verdad, con la fórmula que lleva a ese número.
4. `uv run python -m solve comprobar` hasta que pase. Después, `construir` y juégalo entero.

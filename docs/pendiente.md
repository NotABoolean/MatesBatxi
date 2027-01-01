# Relevo del Hito 1

Escrito el 26-12-2026. Lee antes [AGENTS.md](../AGENTS.md), [hito-1.md](hito-1.md) y [decisiones.md](decisiones.md).

## Cómo está

Probabilidad se puede jugar entera: 8 pisos, 4 tejados y 9 ejercicios oficiales. Todo está **sin commit**, en `main`. El remoto es público.

- Pasan `comprobar`, 57 pruebas de `pytest` y 12 de `node --test`.
- Tres revisiones hechas con agentes: resolver a ciegas (56 de 56), leerlo como alumno de ESO y corregirlo como tribunal de la PAU. Sus cambios ya están en `contenido/`.
- **Esos cambios de texto son posteriores a las pruebas en el navegador y a la resolución a ciegas.** Nadie ha vuelto a mirar la web desde entonces.

## Qué falta, en orden

1. **Mirar la web con los textos nuevos** a 1280, 360 y 320 px, de día y de noche. Donde más ha cambiado: `#/piso/arbol` (el ejemplo ahora dibuja un árbol), `#/piso/bayes` (la fórmula escrita es ancha), `#/piso/porcentaje` (dos pasos), `#/tejado/segunda-vuelta` (apartado b). Buscar desbordes también después de pulsar «Enséñame este paso».
2. **Resolver otra vez a ciegas** los enunciados nuevos: `porcentaje`, `total`, `repetir`, `al-menos`, `binomial` y `segunda-vuelta`.
3. **Revisar código, seguridad y accesibilidad.** No hay informe: esa revisión no se terminó. Mirar la corrección de respuestas, los pisos anidados y el historial, la CSP e `innerHTML`, el contraste en los dos temas, los lectores de pantalla y Safari de iOS 16.
4. **Terminar un tejado entero solo con teclado.** Probado: apostar, fallar, bajar un piso y volver.
5. **Enlace del piso `condicionada`:** dice «árboles y tablas (p. 415)», pero en Marea Verde I eso empieza en la 418. La 415 trata de sucesos dependientes.
6. **Poner al día** la tabla de `hito-1.md` y `decisiones.md`. Falta apuntar: contar «cuántos de cuántos» y el árbol doble en Bayes, apuesta opcional, igualdades en pantalla comprobadas, variantes sin resultado repetido y hoja del docente completa.
7. **Hueco conocido:** no se practica traducir una cantidad a aciertos (los megavatios de septiembre de 2026).

## Lo decide Sebastián

- Si se queda la idea del tejado y si se empieza por probabilidad.
- Commit, push, milestone en GitHub y publicación.
- La licencia.
- El `README.md`: sigue describiendo el proyecto de notebooks. No se ha tocado.
- Qué docente revisa `dist/revision.html` (se crea con `solve hoja`) y qué persona con la ESO lo prueba.

## Cuidado con

- El `.venv` es suyo, de PyCharm. Para no tocarlo, usa otro entorno con `UV_PROJECT_ENVIRONMENT`.
- `src/`, `sample.ipynb` y `tests/test_fracciones.py` son suyos.
- `../SolveFuentes` tiene los exámenes y correcciones oficiales. No se sube a GitHub ni se copian sus enunciados.
- No se rastrean Khan Academy ni universitats.gencat.cat.
- Un agente no ejecuta `aprobar`.

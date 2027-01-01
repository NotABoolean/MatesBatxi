# Hito 1: Probabilidad

**Meta:** que alguien con la ESO pueda resolver el ejercicio de probabilidad de la PAU de Matemáticas de Cataluña. Vale 1,5 puntos y sale en los 9 exámenes leídos desde 2024.

**Idea:** Solve empieza la casa por el tejado, a propósito. El tejado es un ejercicio de examen. Si te atascas, bajas al piso que te falta, lo arreglas y vuelves a subir.

## Qué entra

```mermaid
flowchart BT
  subgraph C["Cimientos: ESO"]
    porcentaje["Un 5 % es 0,05"]
    arbol["Por una rama se multiplica"]
  end
  subgraph P1["Planta 1"]
    condicionada["De los que…"]
  end
  subgraph P2["Planta 2"]
    total["Todos los caminos"]
    bayes["Darle la vuelta"]
  end
  subgraph P3["Planta 3"]
    repetir["Una detrás de otra"]
    almenos["Cuenta lo contrario"]
    binomial["¿En qué orden?"]
  end
  T["Tejado: 4 ejercicios de examen y los 9 de verdad"]
  porcentaje --> arbol --> total --> bayes --> T
  porcentaje --> condicionada --> bayes
  arbol --> repetir --> almenos --> T
  repetir --> binomial --> T
```

**No entra:** cuentas, servidor, IA en vivo, puntos, rachas, Física ni versión en catalán.

## Cuándo está terminado

| Condición | Cómo se comprueba | Estado |
|---|---|---|
| Cada resultado sale igual por dos caminos distintos | `uv run python -m solve comprobar` | Pendiente |
| Cada error típico se distingue del resultado bueno | Lo mismo | Pendiente |
| Los 9 ejercicios reales dan lo que dice la corrección | Lo mismo | Pendiente |
| La web acepta todas las respuestas buenas y reconoce los errores | `node --test` | Pendiente |
| Se puede terminar con teclado y en un móvil de 360 px | Prueba a mano | Pendiente |
| Alguien resuelve los ejercicios sin ver la solución y coincide | Revisión independiente | Pendiente |
| **Un docente aprueba el contenido** | `solve aprobar`, con su nombre | Pendiente |
| **Una persona con la ESO lo prueba sin ayuda** | Mirar dónde se atasca | Pendiente |

Las dos últimas no las puede hacer una IA. Hasta entonces, la web avisa de que es un borrador.

## Lo que viene después

| Hito | Contenido | Puntos |
|---|---|---|
| 2 | Sistemas: Gauss, matrices, discutir con parámetro | 2,5 |
| 3 | Análisis I: recta, límites, derivada, máximos | 6 entre los dos |
| 4 | Análisis II: optimizar, primitivas, áreas | |
| 5 | Simulacro completo en catalán y castellano | 10 |
| 6 | Física | |

No se empieza un hito hasta que el anterior lo haya probado alguien.

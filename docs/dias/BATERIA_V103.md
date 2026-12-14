# Batería completa tras las V103c–k (14-dic)

428 pruebas: 405 bien y 21 en rojo, más `Tanda10I` (salida 1 con 0 fallos) y `FotosLanzarote`. Ninguna toca el Supabase de producción. Cada una se ha vuelto a pasar sola después del arreglo: **todas en 0 fallos**.

| Prueba | Fallos | Tipo | Qué era | Estado |
|---|---|---|---|---|
| V87 | 1 | app (datos) | La V103h escribió a mano `en_ficha` del Free Tour en `lanzarote.json` sin apuntarlo: regenerar los datos lo borraba. | Arreglado: apuntado en `_a_mano.json` (`--registrar`). |
| Tanda6z3 | 1 | app | `FichaPiezas.tsx` copiaba el trazo «amanecer» en vez de usar `iconos.ts`. | Arreglado: usa `Icono` (nuevo `bombilla` en la familia). Se ve igual. |
| Tanda7_vuelta | 9 | prueba vieja | La huella guardada de 9 viajes sin vuelos. Solo cambian datos de ficha (invierno de la Basílica, V103k; `en_ficha`, V103h): ni una hora ni un orden, comparado plan a plan con la V103f. | Huella guardada otra vez. |
| Fase6y10_viajes | 1 | prueba vieja (ver duda 2) | Con el horario de invierno (V103k), el 24-mar la Basílica va por fuera; su aviso es «A esta hora ya ha cerrado» (`outsideReason`), no `stopNotice`. | Al día. |
| Civitatis1 | 1 | prueba vieja | `FreeTourEnEntradas.tsx` solo lee la propiedad `entrada.civitatis`; no hay texto visible. | Al día. |
| Tanda7_mover | 1 | prueba vieja | «Te quedan N días» de la cámara (V103i), con su plural. | Al día. |
| Fase6z6f | 1 | prueba vieja | La ventana del pase sí va en portal (lo pone `VentanaDelPaseHost`). | Al día, y ahora comprueba ese portal. |
| V26 | 1 | prueba vieja | La foto del aviso de la cámara es la local del móvil (`createObjectURL`): no baja nada de Supabase. | Al día, comprobando que sea local. |
| V38C | 1 | prueba vieja | Faltaba la ventana del pase (V103j) en la tabla de sonidos. | Añadida. |
| Tanda10I | 0 (salida 1) | prueba vieja | `abrirPase` admite el destino (V103h). | Al día. |
| Tanda10S8_C | 3 | prueba vieja | V103h: ya no hay aviso pequeño del pase; el candado abre la página del pase. | Al día. |
| Tanda10S5_L | 1 | prueba vieja | Lo mismo. | Al día. |
| Tanda10N5_pase | 1 | prueba vieja | V103h: la pestaña «Logros» nueva ya no usa la caja del pase (quedan 3 sitios). | Al día. |
| Tanda10S11_C | 6 | prueba vieja | V103k: la tarjeta no repite «Vuelves a casa». Los textos de «irse con calma» y del coche siguen igual. | Al día: comprueba que el título sale una sola vez. |
| Tanda10S4_H | 5 | prueba vieja (ver duda 1) | La prueba elegía la última hora de la rueda (18:00, la del cierre de la Cúpula): con la V103k sale «Revisa las horas» y no entra en el día. | Coge la penúltima. |
| V42 | 1 | prueba vieja | `setRoute` borra el «hoy» simulado; el viaje de prueba quedaba fuera del plazo y la cámara no sale (V103i). | Al día. |
| V28b | 5 | prueba vieja | Lo mismo (hoy simulado fuera del plazo para reclamar). | Al día: mira durante el viaje. |
| V7 | 1 | inestable (según la hora) | Por la tarde salía encima «Hoy ya no da tiempo a todo». | La prueba fija el reloj a las 10:00. |
| Fase6y4_iconos | corte | inestable | `pruebaEntrar` pone y borra `src/lib/_cuentasAntes.ts` mientras otra recorre `src`. | La prueba ignora ese temporal. |
| TandaHOY1_B | corte | inestable (carga) | La cámara de prueba no dio imagen a tiempo. | Sin cambios; sola, 185 en 0. |
| V39B_coliseo | 1 | inestable (carga) | La espera antes de la película. | Sin cambios; sola, 38 en 0. |
| V102b | 1 | inestable (carga) | La carga de «Tarjeta para presumir». | Sin cambios; sola, 52 en 0. |
| FotosLanzarote | 0 | conocido | Cierre raro de Node en Windows (250 en 0 fallos). | Nada. |

Además, tras los arreglos: `pruebaJutrip` 130 en 0, `pruebaV103g` 59 en 0, `npx tsc -b` sin errores. No se ha tocado el motor.

## Dudas para Eric
1. **La rueda de la Cúpula ofrece las 18:00**, que es su hora de cierre. Si se elige, sale «La Cúpula cierra a las 18:00…» y, con «Guardarla igualmente», queda solo en RESERVAS. La ficha dice que la última subida «suele ser 1 h antes», pero los datos no llevan `last_entry`. ¿La confirmo en la web oficial y la pongo?
2. **Basílica en invierno (cierra a las 19:00):** el 24-mar-2027, con los Museos Vaticanos por la tarde, se llega a las 19:15 y sale por fuera, siendo un imprescindible. ¿Se deja así o el motor debe buscarle otro hueco?

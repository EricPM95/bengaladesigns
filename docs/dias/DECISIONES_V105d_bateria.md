# Batería completa tras la V105d (16-dic)

440 pruebas, 34 en rojo. `pruebaV100_rutas`, en verde. Resultados en `docs/dias/_bateria.json`.

Resumen: **23 pruebas viejas, 4 por la fecha, 4 inestables, 3 de la app**. 32 quedan en verde y **2 siguen en rojo** (10N4_flotantes y 10S11_A), pendientes de Eric.

| Prueba | Fallos | Qué es | En palabras sencillas | Estado |
|---|---|---|---|---|
| V99 | 3 | Inestable | Tiempos de respuesta medidos con el PC cargado. Sola: 105/0. | ✅ |
| Tanda10S11_A | 2 | App (motor) | En 2 de 486 viajes (empiezan el 25-mar-2027) Piazza Navona no se ve de noche: el día 2 solo cabe el Panteón. Parece venir de los horarios de la V103l (no probado). | ❌ decisión de Eric |
| Fase6y2_reservas | 1 | Vieja (V105d, punto 3) | DÍAS ya no dice «día completo». | ✅ |
| Civitatis1 | 1 | Vieja (V104f) | El nombre de la empresa sale en el código de `arrivalReturn.ts`, no en textos del viajero. | ✅ |
| Fase6y4_ficha | 1 | Vieja (V104f) | El horario de la ficha cambió. | ✅ |
| Tanda10M_motor | 1 | Vieja (V103l) | El aviso de los lunes ahora nombra dos sitios. | ✅ |
| Tanda6z5 | 1 | Vieja (V103l) | Hay sitios con horario partido; «sin última entrada» se mira en los de un solo tramo. | ✅ |
| Tanda7_ficha | 3 | Vieja (V104f) | Cambió la llegada por dentro (traslados y textos de los aeropuertos). | ✅ |
| Fase6z6f | 1 | Vieja (V104f) | EXPLORAR abre sin mapa. | ✅ |
| Tanda6t | 26 | Vieja (V104f) | Los traslados salen de otra forma en la llegada. | ✅ |
| Tanda7_respuestas | 3 | Vieja (V103l) | Un imprescindible puede verse solo en el Free Tour. | ✅ |
| V86 | 1 | Vieja (V104c, punto 5) | Quitar una excursión ya no pide confirmar: se quita con [Deshacer]. | ✅ |
| V86h | 1 | Fecha | La prueba usaba el 10-dic-2026, ya pasado. Ahora 2027: 38/0. | ✅ |
| Tanda10S4_I | 14 | **App** (V104e) | El botón de plegar la pestaña medía 29 px de alto. Se amplía solo la zona de toque (hacia abajo); se ve igual. | ✅ |
| V102d | caída | Fecha | El asistente de pruebas elegía el día 15 de diciembre, ya pasado. Los viajes en coche (Roma y Lanzarote) sí se crean. | ✅ |
| V94a | 2 | Vieja (V104e y V104g) | «Me ha gustado» es un texto pedido por Eric; y el número de las paradas sigue ya el orden de la lista, no la hora. | ✅ |
| P2b | 2 | Inestable | Sola: 94/0 (una repetición intermedia falló por 19 ms en un sonido). | ✅ |
| V98 | 22 | Fecha | Lo mismo que V102d. | ✅ |
| V103c | caída | Fecha | Lo mismo que V102d. | ✅ |
| V2Hoy | 1 | Vieja (V104e) | Hay un botón más: plegar la pestaña. | ✅ |
| Tanda10N4_flotantes | 1 | **App** | En EXPLORAR con mapa, al final de la lista queda un hueco en blanco y el último sitio se va por arriba: la pestaña oscura es tan alta como la lista (ver abajo). | ❌ decisión de Eric |
| Tanda10N10_reservas | 1 | Vieja (V105c) | El bloque Alojamiento entra cerrado. | ✅ |
| Tanda10B | 1 | Vieja (V104f) | Cambió una línea del código de EXPLORAR que la prueba usaba como marca. | ✅ |
| V97e | 1 | Vieja (V104e) | La regla que esconde la pestaña esconde también la lengüeta. | ✅ |
| V102b | 1 | Inestable | Sola: 52/0. | ✅ |
| V18 | 2 | Vieja (V104f, punto 4) | Fuera el subtítulo («VOLCANES») bajo el título del mapa. | ✅ |
| TandaHOY2b_D | 3 | Vieja (V103l) | Con los horarios nuevos el caso del mirador se movía de día; se cambia la fecha de inicio de la prueba. | ✅ |
| V9 | 1 | Inestable | Sola: 45/0. | ✅ |
| Tanda10N8_ficha | 1 | Vieja (V105c) | El borde se reparte entre dos archivos. | ✅ |
| Tanda10S4_G | 1 | Vieja (V105c, punto 2) | Con el bloque cerrado no sale la línea del pase. | ✅ |
| Tanda10S9_C | 1 | Vieja (V103l) | El ✓ de la rueda de la hora comprueba además las horas permitidas. | ✅ |
| Tanda10S9b_B | 1 | Vieja (V103l) | Lo mismo. | ✅ |
| RetoquesTarjetas | 1 | Vieja (V104f) | La última entrada se escribe en otra pieza. | ✅ |
| V21 | 2 | Vieja (V104g) | El orden de actividades de Roma es el que fijó Eric a mano. | ✅ |

## Para Eric

1. **EXPLORAR y la pestaña de botones (10N4_flotantes).** Con la hoja a media altura, la pestaña tapa todo el lado derecho de la lista. Opciones: que la pestaña se pliegue sola en EXPLORAR, que la hoja se abra más alta, o dejarlo sin hueco al final (los últimos botones «+» quedan debajo de la pestaña). No se ha tocado.
2. **Piazza Navona de noche (10S11_A).** Caso raro (2 de 486). ¿Se ajusta el motor o se acepta?
3. **Visto de paso, sin prueba en rojo y anterior a hoy:** si la primera parada del día tiene entrada estricta y el viajero está lejos de la ruta, la tarjeta dice «Vas tarde para tu turno» pero el aviso de arriba sale en verde («Tu entrada ✓»): el aviso no cuenta el camino desde el alojamiento. No se ha tocado.

## Cambios

- App: `src/components/flotantes/PestanaFlotante.tsx` (clase `zona-toque` en el botón de plegar) y `src/index.css` (esa zona crece solo hacia abajo).
- Pruebas: `scripts/destino/_crearViajeV98.mjs` (pasa al mes siguiente si el día ya pasó) y las `prueba*.mjs` de la tabla marcadas como viejas o de fecha.

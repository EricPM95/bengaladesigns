# INFORME V106 (a, b, c, d, e)

Cada tanda añade su sección debajo. Reglas de estas tandas: sin batería completa, las migraciones NO se aplican (se escriben y su SQL va aquí), todo igual en las dos formas de crear el viaje (ruta nuestra y «la hago yo»), y la app avisa, nunca prohíbe.

## V106a · RESERVAS: colores de estado, reservas cerradas y botones

Decisiones y detalle: `docs/dias/DECISIONES_V106a.md`. Capturas a 390 px: `docs/dias/V106a_capturas/` (Roma y Lanzarote).

**Punto por punto**
1. ✅ **Colores de estado.** Lo reservado, en verde muy suave (entradas, Free Tour, excursiones, alojamiento, ida y vuelta con billete, vuelos con escalas, trenes, ferris, autobuses, «otra», la fila de la reserva del coche). Lo que falta, blanco como ahora. Solo la vuelta que falta, rosa muy suave. La ida que falta, blanca. La A del dibujo no se usa.
2. ✅ **Lo reservado va cerrado.** Pieza nueva `ReservaPlegable`: foto pequeña, nombre, «🕒 Sábado 17 · 11:15», los 3 iconos arriba a la derecha y la flecha abajo. Abierta, solo lo que no está arriba (sin repetir fecha ni hora). Con el documento subido, el QR de la tarjeta cerrada lo abre directo; con el QR gris, abre la tarjeta. Puesta en entradas, Free Tour, excursiones, alojamiento, tren, ferri, autobús y «otra». 🟡 Los vuelos guardados se quedan abiertos (solo en verde; regla V45) y el coche no se pliega (su bloque mezcla elección, fechas y reserva en una línea): solo su fila pasa a verde. Está apuntado en DECISIONES por si Eric los quiere plegados.
3. ✅ **Línea del pase** de Alojamiento en la tarjeta oscura con candado (con el texto propio de Lanzarote). No había más líneas sueltas en RESERVAS.
4. ✅ **«Añádela» dorado** igual en todo RESERVAS (un solo estilo). El de «Excursiones y actividades» ya no sale oscuro.
5. ✅ **Botones de añadir.** Quitado: «Añadir otra reserva» (borde discontinuo) del final de «Entradas y Free Tour». Mirados y NO quitados (no son «añadir otra» de final de bloque): «Añadir mi vuelo/billete», «Añadir mi alojamiento», «Buscar alojamiento», «Añadir tu reserva» del coche, los «+ Sube tu entrada / reserva / billete» de cada tarjeta, «Añadir otra escala» (dentro de la hoja del vuelo) y «Ver todas». Ningún otro bloque tenía un botón propio de añadir al final. El botón general dice ahora «+ Añadir otra reserva».
6. ✅ **«¿Qué excursión tienes?» con foto** pequeña (la del carrusel; Roma 8 de 8). Sin foto, el icono.

**Pruebas pasadas, todas en 0 fallos:** `pruebaV106a` (nueva, 34 comprobaciones, Roma y Lanzarote), `pruebaV105c` (74), `pruebaV45` (54), `pruebaV75` (194), `pruebaV76_a` (113), `pruebaV89` (85), `pruebaV105a` (102), `pruebaTanda10N12_a` (14), `pruebaTanda10N5_pase` (55), `pruebaTanda10N10_reservas` (52) y `pruebaJutrip` (130). (Las pruebas iban lentas porque el ordenador estaba cargado; alguna tardó más de 4 minutos.) Actualizadas por el cambio de diseño a propósito: `pruebaV105c`, `pruebaV45`, `pruebaV75`, `pruebaV105a`, `pruebaTanda10N10_reservas` (las tarjetas guardadas entran cerradas y los colores son los nuevos). Sin batería completa. Sin Supabase real (no se usó el interruptor `PERMITIR_SUPABASE_REAL`). Consultas nuevas a Supabase: ninguna.

**Servidores y Chrome:** abrí 1 Vite (estable, 5173) y 1 API (8787), a prioridad baja; el Vite lo reinicié 4 veces para ver el código nuevo (siempre 1 a la vez; uno se cayó solo y arranqué otro). Chrome de prueba: 1 a la vez, cerrado al acabar cada prueba. Al acabar paré mis procesos por su id: 1 Vite y 1 API cerrados (los puertos 5173 y 8787 quedan libres), 0 Chrome de prueba abiertos.

**Migraciones pendientes (V106a):** ninguna.

## V106b · Excursiones: el día que falta y el día tras quitarla

Decisiones y detalle: `docs/dias/DECISIONES_V106b.md`. Capturas a 390 px: `docs/dias/V106b_capturas/` (Roma y Lanzarote; ruta nuestra y ruta a mano). Prueba nueva: `pruebaV106b` (52 comprobaciones).

**Punto por punto**
1. ✅ **Falta el último día completo.** `excursionTargetDays` quitaba el día de vuelta y luego otro más. Ahora quita el de llegada y el de vuelta una sola vez (Roma del 21 al 25 ofrece 22, 23 y 24). Probado con y sin día de vuelta aparte, y con viajes de 1, 2 y 3 días. El texto «Es una excursión de día entero…» se queda.
2. ✅ **El día tras quitar la excursión (Design A y B).** Sale «Excursión quitada · Deshacer»; el título del día pasa a «Día libre» (cambia al elegir otra excursión o al poner paradas); «¿Qué hacemos este día?» con «Elegir otra excursión» (blanca, 4 fotitos, «N excursiones desde Roma» con el número real) y «Crear mi propio día · Elige tus sitios en el mapa» (azul oscuro). Ya no sale la misma excursión en grande. «Elegir otra excursión» abre la misma pantalla que [Ver todas] (sin filtros, entradas ni Free Tour) y al tocar una se pone en ese día. B: si la quitada estaba reservada, «✓ Tu reserva de X sigue guardada · Ponerla otra vez».
3. ✅ **Quitar una excursión, dos casos.** Sin reserva: «Quitar esta excursión» al momento, con «Deshacer». Ya reservada: sale el aviso de siempre («Quitarla de tu viaje no cancela tu reserva…») y, al confirmar, la excursión sale del día y la reserva se queda en RESERVAS («Ya no está en tu ruta»). 🟡 Apuntado en DECISIONES: el día con interruptor [Roma | Excursión] (día 4 de Roma) no se ha tocado, y la excursión de medio día de un día en blanco sigue con su «Quitar» de la V104c.

**Pruebas pasadas (solo lo tocado + `pruebaJutrip`; sin batería)**
- `pruebaV106b` 52/52 · `pruebaJutrip` 130/130 · `pruebaV104c` 72/72 (P5 puesta al día) · `pruebaV41_viajes` 35/35 · `pruebaV106a` 34/34 · `pruebaV105c` 74/74 · `pruebaFase6y4_reservas` 95/95 · `pruebaFase6y10_excursion` 103/103 (puesta al día: ahora el último día con ruta sí se ofrece) · `pruebaV45` 54/54 · `pruebaCivitatis1` 150/150.
- Fallos que ya estaban y no son de esta tanda (no se ha tocado lo que miden): `pruebaTanda7_reservas` 1 fallo («con dirección hay botón» del alojamiento en RESERVAS) y `pruebaTanda6g` (motor de noches, `noche_d5`). Se miran aparte.
- Sin Supabase real (interruptor no usado). Consultas nuevas a Supabase: ninguna.

**Servidores y navegadores:** abrí 1 Vite (5173) y 1 API (8787), a prioridad baja, y los cerré al acabar; Chrome de prueba: uno cada vez, cerrado al terminar cada prueba.

**Migraciones pendientes:** ninguna.

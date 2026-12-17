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

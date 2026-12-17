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


## V106c · Añadir otra reserva: coche, trenes y otras

Decisiones y detalle: `docs/dias/DECISIONES_V106c.md`. Capturas a 390 px: `docs/dias/V106c_capturas/` (Roma y Lanzarote; ruta nuestra y «la hago yo»). Prueba nueva: `pruebaV106c` (66 comprobaciones).

**Punto por punto**
1. ✅ **«+ Añadir otra reserva» crea siempre una nueva.** Tren, autobús, ferry y «otra» ya lo hacían; el coche no (solo había uno). Ahora se guardan varios coches (el primero como siempre; los demás en `otrosCoches`, dentro del JSON del viaje: sin migración; los viajes de antes se leen como un solo coche). Al crear no sale «Quitar la reserva»; se edita con el lápiz de la tarjeta.
2. ✅ **Coche en un destino sin coche (Roma).** Bloque «Coche de alquiler» en RESERVAS, al final, con tarjetas cerradas como en la V106a. En DÍAS: «Recoges el coche · Aeropuerto de Ciampino · 10:00» y «Devuelves el coche · … · antes de las 17:00» a su hora; la ruta no pasa a coche; sin pase solo se coloca. Lanzarote: su bloque de siempre, con los coches de más debajo y su recogida y devolución en DÍAS.
3. ✅ **Al guardar, a DÍAS.** Tren, autobús, ferry, otra y coche nuevos van a su día, bajan hasta el bloque, lo marcan y sale «Tren colocado a las 8:30 · Deshacer». Solo al crear (no al editar, ni las unidas a una excursión).
4. ✅ **Trayectos alrededor.** Antes y después de una reserva: solo «+ Añadir», y también entre dos bloques. Si el sitio escrito está en nuestra lista (Ciampino, Fiumicino, Termini… o una parada del viaje) se calcula el trayecto; «Aeropuerto» a secas, no. Sin IA ni geocodificación de pago. 🟡 Los trayectos de más de 3 km en línea recta no se enseñan (a pie salían «239 min»): solo «+ Añadir»; a decidir con Eric si se quiere un trayecto «en transporte».
5. ✅ **El precio cuenta en el presupuesto** (una línea por coche). La cartera (V106d) la hace otro agente.

**Pruebas pasadas (solo lo tocado + `pruebaJutrip`; sin batería)**
- `pruebaV106c` 66/66 · `pruebaJutrip` 130/130 · `pruebaV106a` 34/34 · `pruebaV106b` 52/52 · `pruebaV76_a` 113/113 · `pruebaV75` 194/194 · `pruebaV93a` 84/84 · `pruebaV105a` 102/102 · `pruebaV103j` 122/122 · `pruebaV104d` 71/71 · `pruebaV45` 54/54 · `pruebaFase6y4_presupuesto` 101/101 · `pruebaFase6y4_reservas` 95/95 · `pruebaTanda10N7_presupuesto` 44/44 · `pruebaTanda10N_presupuesto` 151/151 · `pruebaFase6y2_reservas` 128/128 · `pruebaFase6y3_reservas` 93/93 · `pruebaArregloReservas` 57/57 · `pruebaV36B` 41/41.
- Puestas al día porque ahora guardar lleva a DÍAS (`pruebaV75`, `pruebaV76_a`, `pruebaV93a`: vuelven a RESERVAS tras guardar). No se ha tocado el motor, así que no se pasó `pruebaV100_rutas`.
- Fallos que no son de esta tanda (miran lo que no he tocado y no los he comprobado en la versión anterior): `pruebaRetoquesReservas` 1 («2e», mira el texto de `CocheDeViaje.tsx` y ya llevaba `TARJETA_VERDE` desde la V106a) y `pruebaFase6y_manual` (8, «EN TU RUTA no trae las entradas»).
- Sin Supabase real (interruptor no usado). Consultas nuevas a Supabase: ninguna (los trayectos usan Mapbox, ~1 KB por hueco).

**Servidores y navegadores:** abrí 1 Vite (5173) y 1 API (8787), a prioridad baja, y los cerré al acabar; Chrome de prueba: uno cada vez, cerrado al terminar cada prueba.

**Migraciones pendientes:** ninguna.

## V106d · Avisos iguales, la cartera, el «Deshacer» a 4 s y la tabla de la IA

Decisiones, la lista de avisos y la tabla de la IA: `docs/dias/DECISIONES_V106d.md`. Capturas a 390 px: `docs/dias/V106d_capturas/`. Prueba nueva: `pruebaV106d` (21 de código + 32 por cada una de las 4 formas: Roma y Lanzarote, ruta nuestra y «la hago yo»; todo en 0 fallos). Pasadas también, en 0 fallos: `pruebaJutrip` 130, `pruebaCorr6z6_efecto` 72 (puesta al día), `pruebaV45` 54, `pruebaV75` 194, `pruebaV76_a` 113, `pruebaV93a` 84, `pruebaV105a` 102, `pruebaV105c` 74, `pruebaV106a` 34, `pruebaV106b` 52, `pruebaV106c` 66, `pruebaV38C` 133, `pruebaV40` 253, `pruebaV34C` 82. `pruebaV81`: 2 fallos («hasta-en-reservas»: la tarjeta de RESERVAS cerrada de la V106a ya no enseña la hora de fin; no es de esta tanda). Sin Supabase real. Servidores: abrí 1 Vite y 1 API, cerrados por pid; 0 Chrome de prueba abiertos.

**Punto por punto**
1. ✅ **Un solo aspecto para «no cuadra»** (Design B y C). `HojaRevisaLasHoras` con la reserva en oscuro, «Lo que no cuadra» y una fila por cosa; varias cosas = una hoja. Nuevo: «Llegas antes de salir · Sale a las 19:30 y llega a las 18:15» (tren, autobús, ferri), «Acaba antes de empezar» y el coche («Lo devuelves antes de recogerlo»). Cambiados: «Revisa las horas» (entradas, cierres), «Añadir otra reserva» (tren, bus, ferri, otra, unidas a la llegada o vuelta), aviso de RESERVAS (`AvisoSolape`), escalas del vuelo y hoja del coche. Sin cambio: línea naranja de la tarjeta, línea de cierre de DÍAS, avisos de HOY y campana (lista completa en DECISIONES).
2. ✅ **Cartera.** El importe sale de la cartera, sube y se desvanece; siempre la diferencia («+100 €» verde, «+50 €», «−50 €» rojo, «−100 €» rojo); otra moneda con su símbolo; un solo sonido (ya no el del vuelo).
3. ✅ **Deshacer a 4 s** en todas las barras con [Deshacer] (ruta, HOY, mapa, «Has visto»); la línea dorada, 4 s; «Viaje eliminado», 8 s.
4. ✅ **Tabla de la IA** (sin cambiar nada). Generar la ruta de Roma o Lanzarote no usa IA; lo que sí puede llamar y los posibles recortes, en DECISIONES.

**Migraciones:** ninguna.

## V106e · Respuestas de Eric a la V105

Decisiones y detalle: `docs/dias/DECISIONES_V106e.md`. Capturas a 390 px: `docs/dias/V106e_capturas/`. Prueba nueva: `pruebaV106e` (código, datos, motor, servidor con base de datos de mentira, y EXPLORAR en Roma y Lanzarote).

**Punto por punto**
1. ✅ **EXPLORAR con mapa.** Sin el hueco de 247 px del final (ahora 104 px, lo justo sobre el menú); el último sitio se ve entero y las dos últimas tarjetas se estrechan para no quedar bajo la pestaña, que NO se pliega. Roma y Lanzarote.
2. 🟡 **Piazza Navona sin noche** (2 de 486): reproducido (solo el viaje que empieza el 25-mar-2027, su viernes 26: la 2.ª nocturna no cabe antes de la «hora límite de la noche»). Arreglarlo exigía tocar el orden del día y arriesgar las otras 484 rutas: ACEPTADO, como dijo Eric. Ya fallaba igual antes de esta tanda.
3. ✅ **«Vas tarde» y el aviso verde.** Si la tarjeta dice «Vas tarde», el aviso de arriba pasa a ámbar «Vas con retraso» (nunca «Tranquilo, tienes margen»). Probado por código; sin captura (hace falta una hora fija y llegar tarde).
4. ✅ **Escala:** «Es posible que llegues justo a tu siguiente vuelo en Milán» (plural: «lleguéis justo a vuestro»).
5. ✅ **«Te recomendamos madrugar» en HOY:** no se ha tocado.
6. ✅ **Sin minutos de taxi en el motor** (a pie o transporte público; el taxi del aeropuerto se queda). `pruebaV100_rutas` 70 bien, 0 fallos; 60 rutas de Roma sin ningún «en taxi» (antes 40 de 60). 🟡 Queda el «en taxi» de los festivos sin bus ni metro (`holidayTransit`): es lo único que hay a esa hora; Eric decide.
7. ✅ **Borghese y Sant'Angelo.** Los enlaces exactos ya estaban en los datos (comprobados el 19-nov) pero se descartaban por no ser sitios de nivel 1; ahora Roma enseña las 6 actividades con su página exacta. 🟡 No he vuelto a abrir las dos páginas en la web de reservas en esta tanda.
8. ✅ **Foto del desayuno** guardada en nuestro servidor (`public/fotos/desayuno/desayuno_cappuccino.jpg`). La lista del resto de fotos que vienen de webs de otros está en DECISIONES §8 (Unsplash en `_fotos.json` y `_llegada.json`, Wikimedia en `_llegada.json`, Civitatis en Lanzarote y las excursiones de Roma, y la búsqueda en vivo de `placePhoto.ts`).
9. ✅ **Migración 0097 escrita, SIN aplicar** (SQL abajo). Si no está aplicada el servidor NO falla (contesta «sin_migracion»): probado.
10. ✅ **Campo `cmp` en todos los enlaces:** con viaje `jutrip-XXXXX` (los viajes que ya tenían `app-…` lo conservan), sin viaje `cmp=jutrip`. Patrón aceptado en el servidor: `jutrip-`, `app-` y `v-`. Sitios (todos por `stampCivitatis`/`withCampaign`): carrusel y «Ver todas» de `DestinationDetailModal.tsx`, sellador de clics `CampaignLinks.tsx`, `openTicketShop` (`EntradaCard.tsx`), `bookings.ts`, `server/index.js`, `server/civitatis/mapeo.js`.
11. ✅ **Línea del pase siempre en la tarjeta azul noche.** Cambiadas: página del destino («Los logros vienen con el Pase Roma…», `LineaDelPase`), Cámara de viaje, «Tus recuerdos» y el día de vuelta de DÍAS (variante clara). Se quedan: candados dentro de botones, y la línea de `VueltaH14` (ya sobre una tarjeta oscura de HOY).
12. ✅ **SaleCards:** «Hemos visto que has reservado … el {día} a las {hora}. ¿La ponemos en tu ruta?» con [Sí] dorado y [Ahora no].
13. ✅ **Migraciones pendientes:** sección de abajo, con todo el SQL.

**Pruebas V106e** (sin batería): `pruebaV106e` 56 comprobaciones (48 de código + 8 en la app, Roma y Lanzarote), 0 fallos · `pruebaJutrip` 130 · `pruebaV100_rutas` 70 bien, 0 fallos (motor tocado: Roma y Lanzarote) · `pruebaTanda10S11_A` solo los 2 de Piazza Navona de siempre (486 revisados) · `pruebaV103d` 66 · `pruebaV103i` 90 · `pruebaV45` 54 · `pruebaV42` 57 · `pruebaV28` 58 · `pruebaTandaLZ1_D` 500 · `pruebaV104d` 71 · `pruebaV104g` 38 · `pruebaV104a` 31 · `pruebaFase6y4_iconos` 10737 · `pruebaTanda7_datosllegada` 0 fallos · `pruebaV106a` 34 · `pruebaV106d` 85 · `pruebaCivitatis1` 150 (puesta al día: el enlace ahora lleva `&cmp=jutrip`) · `pruebaRetoquesExplorar` 46 · `pruebaTanda10N10_explorar` 44 · `pruebaV97g` 39 · `pruebaV97g2` 23 · `pruebaTanda6o` sin fallos · `tsc -p tsconfig.app.json` limpio. Mientras probaba, la prueba encontró dos fallos MÍOS en el servidor del «me gusta» (una variable sin definir y el destino leído mal; el servidor los escondía como «sin_migracion»): arreglados. Sin batería completa.

**Servidores y Chrome:** abrí 1 Vite (5173) y 1 API (8787) a prioridad baja y los cerré por su pid; Chrome de prueba: uno cada vez, cerrado al acabar. Al final reinicié la API (8787, sin Vite). Sin Supabase real (interruptor no usado). Consultas nuevas a Supabase: solo la de la 0097 (1 fila de 2 columnas del viaje + 1 llamada, una vez por [He terminado]).

---

## Resumen de V106a–e

- **V106a** RESERVAS: colores de estado (verde suave lo reservado, rosa la vuelta que falta), reservas guardadas cerradas (`ReservaPlegable`), línea del pase en tarjeta oscura, «Añádela» dorado, fotos en «¿Qué excursión tienes?».
- **V106b** Excursiones: el último día completo se ofrece; «Día libre» tras quitar la excursión; quitar con o sin reserva.
- **V106c** «Añadir otra reserva»: varios coches, bloque de coche en Roma, ir a DÍAS al guardar, trayectos solo con «+ Añadir».
- **V106d** Un solo aspecto para los avisos de «no cuadra», cartera que sube con la diferencia, Deshacer a 4 s, tabla de la IA.
- **V106e** Este apartado: 13 respuestas a la V105.

## Avisos de «no cuadra» cambiados en la V106d
- **Cambiados** al aspecto único (`HojaRevisaLasHoras`): «Revisa las horas» de entradas y de cierres; «Añadir otra reserva» de tren, autobús, ferri y «otra» (también las unidas a la llegada o la vuelta); el aviso de solape de RESERVAS (`AvisoSolape`); las escalas del vuelo; la hoja del coche. Nuevos: «Llegas antes de salir» (tren, autobús, ferri), «Acaba antes de empezar» y «Lo devuelves antes de recogerlo» (coche).
- **Sin cambio:** la línea naranja de la tarjeta, la línea de cierre de DÍAS, los avisos de HOY y la campana. Lista completa en `DECISIONES_V106d.md` §1.

## Tabla de la IA (resumen)
Generar la ruta de Roma o Lanzarote NO usa IA. Lo que sí puede llamar a la IA, con su coste estimado, y los posibles recortes están en `DECISIONES_V106d.md` §4 (sin cambiar nada). Recortes posibles, para que Eric decida: (1) `experience_ids` en Lanzarote; (2) `meal-recommendations` que lee restaurantes de Lanzarote; (3) poner un límite a `read-booking`.

## Tests que fallan y NO son de estas tandas
Comprobados contra el commit anterior (`a28827b4`, en un árbol de trabajo aparte, sin tocar nada): **los mismos números antes y después de la V106e**, así que no los causa esta tanda.
- `pruebaTanda6g`: 497 fallos de 4529 viajes (486 de `noche_d5`: espera «Panteón y Piazza Navona» el día 5 y la regla ya es otra), igual en el commit anterior. Es una prueba vieja.
- `pruebaFase6y_manual`: 16 fallos «5 reservas» («EN TU RUTA» no trae las entradas) — 8 formas × gratis/completa; igual en el commit anterior; vienen del RESERVAS nuevo de la V106a (las reservas por hacer ya no se listan como la prueba espera). (El brief decía 8: son 8 formas contadas dos veces.)
- `pruebaTanda7_reservas` 1 («con dirección hay botón» del alojamiento) y `pruebaRetoquesReservas` 1 («2e», el bloque del coche): iguales que antes; prueba vieja frente al diseño de la V106a/c.
- `pruebaV81` 2 («hasta-en-reservas»): la tarjeta cerrada de la V106a ya no enseña la hora de fin (V106d lo dijo).
- `pruebaTanda10N6_recuerdos` (11 fallos, «No se ha podido subir la foto»): sube fotos al Supabase real, que no se usa (ya apuntado en la V103g).

Todos son pruebas viejas frente a diseños nuevos; ninguno mide algo roto en la app. Si Eric quiere, una tanda las pone al día.

## Dudas y decisiones para Eric
1. **Trayectos de más de 3 km no se enseñan** (en «Añadir otra reserva» / trayectos alrededor): decidir si se enseñan con otro texto.
2. **Recortes de la IA:** ver arriba (3 propuestas).
3. **Sonido de la cartera:** es provisional (en el estudio); falta el definitivo.
4. **Piazza Navona 25/26-mar-2027:** aceptado (punto 2); si se quiere arreglar, hay que tocar el orden de ese día.
5. **Taxi en festivos sin transporte** (punto 6) y **línea de `VueltaH14`** (punto 11): ¿también como tarjeta aparte?
6. **Fotos de terceros** (punto 8): ¿las bajamos todas a nuestro servidor en otra tanda (~80)? Ojo con la licencia de las de Civitatis.
7. **Enlaces de Borghese y Sant'Angelo:** valen los del 19-nov; conviene abrirlos una vez.

---

## Migraciones pendientes

**Qué asumo:** Eric confirmó el 26-nov (V74) que estaban aplicadas todas hasta la **0095**. Desde entonces se han escrito las de abajo; no puedo saber cuáles ha pegado ya sin tocar la base de datos de verdad, así que cada una lleva su comprobación (solo lee: «todo = true» quiere decir que ya está). Orden: 0096, 0097, V97a, UNETE1.

1. **0096 · `0096_fechas_del_viaje.sql`** — la base de datos comprueba las fechas del viaje (no se acorta un viaje empezado ni se toca lo pasado).
2. **0097 · `0097_avisos_programados_anadir.sql`** (nueva, V106e) — deja programar el aviso «¿Te ha gustado…?» a los 10 min de [He terminado]: columna `dinamico` + función `avisos_programados_anadir` + `avisos_programados_guardar` que no pisa esos avisos. La app y el servidor funcionan igual sin ella.
3. **V97a · `docs/dias/MIGRACION_V97a_pionero.sql`** — la función de «Primeras huellas» sin administradores ni modo de pruebas (no está en `supabase/migrations`; el código funciona antes y después).
4. **UNETE1 · `docs/dias/MIGRACION_UNETE1.sql`** — la tabla `inscripciones` y sus funciones para `jutrip.app/unete` y el Panel (no está en `supabase/migrations`; sin ella `/api/unete` da un 503 limpio).

### 0096 · fechas del viaje

`supabase/migrations/0096_fechas_del_viaje.sql`

```sql
-- 0096 · P2c (Eric, 2-dic): las fechas del viaje, también en la base de datos.
-- La app guarda los viajes directamente en `trips` con la sesión del viajero, así que solo un disparador puede parar a quien fuerce la app. La misma regla que `shared/viaje/fechasDelViaje.js`.
-- SOLO BLOQUEA:
--   (a) crear un viaje que ACABA antes de hoy;
--   (b) en un viaje empezado, cambiar el día de empezar o dejar el último día antes de hoy (o sin último día);
--   (c) cambiar las fechas de un viaje acabado.
-- Todo lo demás sigue igual: añadir días al final y quitar días futuros durante el viaje, Vistos, fotos, reservas, gastos, logros, cerrar el viaje, borrarlo, «Empezar de cero» y «Borrar mi cuenta».
-- Margen de un día por la hora de cada país: aquí «hoy» es el día de hoy (en UTC) menos uno.
-- Pueden todo: el administrador con el «Modo viajes de prueba» encendido (`app_metadata.modo_pruebas`, V92b) y el servidor (clave de servicio) o el SQL Editor.
-- No hay tablas nuevas: `empezar_de_cero` no cambia. Se puede aplicar dos veces sin problema.

-- Una fecha 'AAAA-MM-DD' escrita en la ruta; cualquier otra cosa es «sin fecha» (nunca rompe un guardado).
create or replace function public.fecha_de_ruta(p_texto text) returns date
language plpgsql immutable
as $$
begin
  if p_texto is null or p_texto !~ '^\d{4}-\d{2}-\d{2}$' then
    return null;
  end if;
  return p_texto::date;
exception when others then
  return null;
end;
$$;

-- ¿Quien guarda es un administrador con el «Modo viajes de prueba» encendido? Se mira la cuenta tal como está AHORA (el pase de sesión puede ser de antes de encenderlo o apagarlo) y, si no se puede, lo que dice el pase.
-- `app_metadata` solo lo escribe el servidor: el viajero no puede ponérselo.
create or replace function public.administrador_en_modo_pruebas() returns boolean
language plpgsql stable security definer set search_path = public, auth
as $$
declare
  v_cuenta jsonb;
begin
  select to_jsonb(u) into v_cuenta from auth.users u where u.id = auth.uid();
  if v_cuenta ? 'raw_app_meta_data' then
    return coalesce(v_cuenta -> 'raw_app_meta_data' ->> 'modo_pruebas', '') = 'true';
  end if;
  return coalesce(auth.jwt() -> 'app_metadata' ->> 'modo_pruebas', '') = 'true';
end;
$$;

create or replace function public.trips_comprobar_fechas() returns trigger
language plpgsql
as $$
declare
  v_hoy date := (now() at time zone 'utc')::date - 1;
  v_ini_nuevo date := public.fecha_de_ruta(new.route -> 'answers' -> 'dateRange' ->> 'start');
  v_fin_nuevo date := public.fecha_de_ruta(new.route -> 'answers' -> 'dateRange' ->> 'end');
  v_ini_viejo date;
  v_fin_viejo date;
begin
  -- El servidor y el SQL Editor (sin cuenta de viajero) pueden todo.
  if auth.uid() is null or coalesce(auth.jwt() ->> 'role', '') = 'service_role' then
    return new;
  end if;

  if tg_op = 'INSERT' then
    if v_fin_nuevo is not null and v_fin_nuevo < v_hoy and not public.administrador_en_modo_pruebas() then
      raise exception 'viaje_pasado: un viaje no puede acabar antes de hoy' using errcode = 'P0001';
    end if;
    return new;
  end if;

  v_ini_viejo := public.fecha_de_ruta(old.route -> 'answers' -> 'dateRange' ->> 'start');
  v_fin_viejo := public.fecha_de_ruta(old.route -> 'answers' -> 'dateRange' ->> 'end');
  -- Si las fechas no cambian, no se mira nada más (así se guarda todo lo demás).
  if v_ini_viejo is not distinct from v_ini_nuevo and v_fin_viejo is not distinct from v_fin_nuevo then
    return new;
  end if;

  if v_fin_viejo is not null and v_fin_viejo < v_hoy then
    if not public.administrador_en_modo_pruebas() then
      raise exception 'viaje_acabado: el viaje ya ha terminado, las fechas no se pueden cambiar' using errcode = 'P0001';
    end if;
  elsif v_ini_viejo is not null and v_ini_viejo <= v_hoy then
    if v_ini_nuevo is distinct from v_ini_viejo and not public.administrador_en_modo_pruebas() then
      raise exception 'viaje_empezado: el viaje ya ha empezado, el día de empezar no cambia' using errcode = 'P0001';
    end if;
    if (v_fin_nuevo is null or v_fin_nuevo < v_hoy) and not public.administrador_en_modo_pruebas() then
      raise exception 'viaje_empezado: el último día no puede quedar antes de hoy' using errcode = 'P0001';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trips_comprobar_fechas on public.trips;
create trigger trips_comprobar_fechas before insert or update of route on public.trips
  for each row execute function public.trips_comprobar_fechas();

-- Las tres son de uso interno de la base: ninguna da datos de nadie.
grant execute on function public.fecha_de_ruta(text) to authenticated, service_role;
grant execute on function public.administrador_en_modo_pruebas() to authenticated, service_role;
```

Para comprobar si ya está (solo lee) — `docs/dias/COMPROBAR_0096.sql`:

```sql
-- Comprobar la 0096 (solo lee; pégala en el SQL Editor de Supabase). Sale UNA sola fila: si `todo` es true (y cada columna también), la 0096 está aplicada.
select
  (to_regprocedure('public.fecha_de_ruta(text)') is not null) as lee_las_fechas,
  (to_regprocedure('public.administrador_en_modo_pruebas()') is not null) as conoce_el_modo_de_pruebas,
  (to_regprocedure('public.trips_comprobar_fechas()') is not null) as la_regla,
  exists (select 1 from pg_trigger where tgrelid = 'public.trips'::regclass and tgname = 'trips_comprobar_fechas' and tgenabled <> 'D') as el_disparador,
  (
    to_regprocedure('public.fecha_de_ruta(text)') is not null
    and to_regprocedure('public.administrador_en_modo_pruebas()') is not null
    and to_regprocedure('public.trips_comprobar_fechas()') is not null
    and exists (select 1 from pg_trigger where tgrelid = 'public.trips'::regclass and tgname = 'trips_comprobar_fechas' and tgenabled <> 'D')
  ) as todo;
```

### 0097 · aviso «me gusta» programado

`supabase/migrations/0097_avisos_programados_anadir.sql`

```sql
-- 0097 · V106e (Eric, 17-dic): el aviso «¿Qué te ha parecido…?» (V104e) programado por el servidor, 10 minutos después de [He terminado].
-- SIN APLICAR: la pega Eric en el SQL Editor de Supabase (se puede pegar entera y repetir). Comprobación: docs/dias/COMPROBAR_0097.sql.
-- Qué crea: (1) la columna `dinamico` en `avisos_programados` (true = lo programó la app en el momento, no el plan del viaje);
-- (2) la función `avisos_programados_anadir`, que añade UN aviso a una hora y devuelve true si lo ha puesto (false si ese día ya hay uno de «me gusta» en ese viaje: como mucho 1 al día);
-- (3) `avisos_programados_guardar` vuelve a crearse (parte de su ÚLTIMA versión, la de la 0077) con UNA sola diferencia: ya no borra ni pisa los avisos `dinamico`, que el plan del viaje no conoce.
-- La tabla cuelga del VIAJE (no de ninguna cuenta): se borra con él; no hay nada que añadir a `empezar_de_cero`. Sin esta migración el servidor no falla: el aviso simplemente no se programa.
begin;

alter table public.avisos_programados add column if not exists dinamico boolean not null default false;

-- UN aviso suelto. p_clave: «megusta:2026-10-17:Coliseo». p_texto: el texto ya hecho (título, salto de línea, frase). Como mucho UN aviso de «me gusta» al día y viaje.
create or replace function public.avisos_programados_anadir(p_trip uuid, p_clave text, p_tipo text, p_para timestamptz, p_dia_fecha date, p_texto text) returns boolean
language plpgsql security definer set search_path = public as $$
declare v_n integer;
begin
  if not exists (select 1 from public.trips where id = p_trip) then return false; end if;
  if p_tipo = 'megusta' and exists (select 1 from public.avisos_programados where trip_id = p_trip and tipo = 'megusta' and dia_fecha = p_dia_fecha) then return false; end if;
  insert into public.avisos_programados (trip_id, clave, tipo, para, dia_fecha, texto, dinamico)
  values (p_trip, p_clave, p_tipo, p_para, p_dia_fecha, p_texto, true)
  on conflict (trip_id, clave) do nothing;
  get diagnostics v_n = row_count;
  return v_n > 0;
end $$;

-- Guarda el plan de un viaje (la de la 0077, con UNA diferencia: lo `dinamico` no se toca). Cada fila de p_filas = {clave, tipo, para, dia_fecha, texto}.
create or replace function public.avisos_programados_guardar(p_trip uuid, p_huella text, p_filas jsonb) returns integer
language plpgsql security definer set search_path = public as $$
declare v_n integer;
begin
  if not exists (select 1 from public.trips where id = p_trip) then return 0; end if;
  delete from public.avisos_programados where trip_id = p_trip and listo_en is null and not dinamico
    and clave not in (select f ->> 'clave' from jsonb_array_elements(coalesce(p_filas, '[]'::jsonb)) f);
  insert into public.avisos_programados (trip_id, clave, tipo, para, dia_fecha, texto)
  select p_trip, f ->> 'clave', f ->> 'tipo', (f ->> 'para')::timestamptz, (f ->> 'dia_fecha')::date, f ->> 'texto'
  from jsonb_array_elements(coalesce(p_filas, '[]'::jsonb)) f
  on conflict (trip_id, clave) do update set tipo = excluded.tipo, para = excluded.para, dia_fecha = excluded.dia_fecha, texto = excluded.texto
    where public.avisos_programados.listo_en is null and not public.avisos_programados.dinamico;
  get diagnostics v_n = row_count;
  insert into public.avisos_plan (trip_id, huella, planificado_en) values (p_trip, p_huella, now())
  on conflict (trip_id) do update set huella = excluded.huella, planificado_en = excluded.planificado_en;
  return v_n;
end $$;

revoke all on function public.avisos_programados_anadir(uuid, text, text, timestamptz, date, text) from public, anon, authenticated;
grant execute on function public.avisos_programados_anadir(uuid, text, text, timestamptz, date, text) to service_role;
revoke all on function public.avisos_programados_guardar(uuid, text, jsonb) from public, anon, authenticated;
grant execute on function public.avisos_programados_guardar(uuid, text, jsonb) to service_role;

commit;
```

Para comprobar si ya está (solo lee) — `docs/dias/COMPROBAR_0097.sql`:

```sql
-- Comprobar la 0097 (solo lee; pégala en el SQL Editor de Supabase). Sale UNA sola fila: si `todo` es true, la 0097 está aplicada.
select
  exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'avisos_programados' and column_name = 'dinamico') as columna_dinamico,
  (to_regprocedure('public.avisos_programados_anadir(uuid,text,text,timestamptz,date,text)') is not null) as funcion_anadir,
  (to_regprocedure('public.avisos_programados_guardar(uuid,text,jsonb)') is not null) as funcion_guardar,
  (
    exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'avisos_programados' and column_name = 'dinamico')
    and to_regprocedure('public.avisos_programados_anadir(uuid,text,text,timestamptz,date,text)') is not null
    and to_regprocedure('public.avisos_programados_guardar(uuid,text,jsonb)') is not null
  ) as todo;
```

### V97a · Primeras huellas

`docs/dias/MIGRACION_V97a_pionero.sql`

```sql
-- V97a (SIN APLICAR, fuera de supabase/migrations; la pega Eric en el SQL Editor de Supabase): «Primeras huellas» no cuenta ni da número a las cuentas de administrador ni a los hechos del modo de pruebas.
-- Parte de la ÚNICA versión de la función (0023_logros.sql, comprobado con `grep -l "function public.logro_orden_pionero" supabase/migrations/*.sql`); la única diferencia es `and coalesce(motivo, '') <> 'modo_pruebas'`
-- (y, en la función nueva, `and user_id <> all(p_excluir)`).
-- El código funciona igual antes y después de aplicarla: sin ella usa la función de siempre (y no da Primeras huellas a un administrador); con ella, además, los administradores no ocupan número.
-- Idempotente: se puede pegar dos veces. No toca tablas ni datos.
begin;

create or replace function public.logro_orden_pionero(p_user uuid, p_destino text) returns integer
language sql stable security definer set search_path = public as $$
  with primeros as (
    select user_id, min(instante) as primero from public.logro_hechos
    where destino = p_destino and valido and ubic <> 'lejos' and deshecho_en is null and coalesce(motivo, '') <> 'modo_pruebas'
    group by user_id
  ), mio as (select primero from primeros where user_id = p_user)
  select case when exists (select 1 from mio) then (
    select count(*)::int from primeros p, mio m
    where p.primero < m.primero or (p.primero = m.primero and p.user_id <= p_user)
  ) end
$$;
revoke all on function public.logro_orden_pionero(uuid, text) from public, anon, authenticated;
grant execute on function public.logro_orden_pionero(uuid, text) to service_role;

-- La misma, sin contar a las cuentas de `p_excluir` (los administradores, que el servidor conoce por LOGROS_ADMIN_IDS).
create or replace function public.logro_orden_pionero_sin_admins(p_user uuid, p_destino text, p_excluir uuid[]) returns integer
language sql stable security definer set search_path = public as $$
  with primeros as (
    select user_id, min(instante) as primero from public.logro_hechos
    where destino = p_destino and valido and ubic <> 'lejos' and deshecho_en is null and coalesce(motivo, '') <> 'modo_pruebas'
      and user_id <> all (coalesce(p_excluir, '{}'::uuid[]))
    group by user_id
  ), mio as (select primero from primeros where user_id = p_user)
  select case when exists (select 1 from mio) then (
    select count(*)::int from primeros p, mio m
    where p.primero < m.primero or (p.primero = m.primero and p.user_id <= p_user)
  ) end
$$;
revoke all on function public.logro_orden_pionero_sin_admins(uuid, text, uuid[]) from public, anon, authenticated;
grant execute on function public.logro_orden_pionero_sin_admins(uuid, text, uuid[]) to service_role;

commit;
```

Para comprobar si ya está (solo lee) — `docs/dias/COMPROBAR_V97a.sql`:

```sql
-- Comprobar la migración V97a (solo lee; pégala en el SQL Editor de Supabase). Sale UNA sola fila: si `todo` es true, está aplicada.
select
  (to_regprocedure('public.logro_orden_pionero_sin_admins(uuid,text,uuid[])') is not null) as existe_la_funcion_nueva,
  (pg_get_functiondef(to_regprocedure('public.logro_orden_pionero(uuid,text)')) like '%modo_pruebas%') as la_de_siempre_deja_fuera_el_modo_de_pruebas,
  (
    to_regprocedure('public.logro_orden_pionero_sin_admins(uuid,text,uuid[])') is not null
    and pg_get_functiondef(to_regprocedure('public.logro_orden_pionero(uuid,text)')) like '%modo_pruebas%'
    and pg_get_functiondef(to_regprocedure('public.logro_orden_pionero_sin_admins(uuid,text,uuid[])')) like '%modo_pruebas%'
  ) as todo;
```

### UNETE1 · inscripciones

`docs/dias/MIGRACION_UNETE1.sql`

```sql
-- MIGRACION_UNETE1 · LA PÁGINA jutrip.app/unete (apuntarse antes del lanzamiento) y sus dos apartados del Panel. SIN APLICAR: la pega Eric a mano en el SQL Editor de Supabase (se puede pegar entera y repetir). Comprobación: docs/dias/COMPROBAR_UNETE1.sql.
-- NO está en supabase/migrations a propósito: así no se aplica sola.
--
-- En palabras sencillas:
--   1. Una tabla nueva, `inscripciones`: una fila por persona y por tipo de apuntado. `tipo` es 'cero' (Edición Cero: 50 plazas, viaje entre el 15 de enero y el 20 de febrero de 2027) o 'lista' (lista de espera).
--      Es ÚNICA por (correo, tipo): si la misma persona se apunta otra vez, se ACTUALIZAN sus datos (no se duplica). El correo se guarda siempre en minúsculas.
--   2. La tabla tiene la seguridad por filas (RLS) activada y SIN ninguna regla: el móvil, la web y la clave pública no pueden leerla ni escribirla. Solo el servidor (clave de servicio) la usa, a través de las funciones de abajo.
--   3. Las funciones `inscripcion_*` (todas `security definer`, `search_path = public`, solo `service_role`): guardar (el upsert), la lista paginada con filtros, el resumen (los contadores, calculados AQUÍ, sin bajar tablas),
--      cambiar el estado o las notas, y «Pasar a lista de espera».
--   4. «Prioridad» de la lista de espera: dos columnas: `prioridad` (true = viene de Edición Cero y no entró) y `viene_de` (el id de su fila de Edición Cero). Nada más.
-- La tabla NO apunta a ninguna cuenta (no lleva user_id; son personas que aún no tienen la app): la regla de «Empezar de cero» no aplica. (Eric: confírmalo.)
-- SI NO SE APLICA: /api/unete responde un error limpio (la página dice «No se ha podido enviar») y el resto de la app y de la web sigue igual.
begin;

-- ── 1. La tabla ─────────────────────────────────────────────────────────────────────────────────────────────────
create table if not exists public.inscripciones (
  id uuid primary key default gen_random_uuid(),
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now(),
  tipo text not null check (tipo in ('cero', 'lista')),
  nombre text not null check (char_length(nombre) between 1 and 120),
  correo text not null check (char_length(correo) between 3 and 200 and correo = lower(correo)),
  destino text check (char_length(destino) <= 60),
  destinos text[] not null default '{}',
  otro_destino text check (char_length(otro_destino) <= 120),
  ida date,
  vuelta date,
  movil text check (movil in ('iPhone', 'Android')),
  pais text check (char_length(pais) <= 80),
  con_quien text check (char_length(con_quien) <= 40),
  como text check (char_length(como) <= 40),
  comentario text check (char_length(comentario) <= 1000),
  cuando text check (char_length(cuando) <= 40),
  origen text check (char_length(origen) <= 40),
  estado text not null default 'pendiente' check (estado in ('pendiente', 'elegido', 'lista de espera', 'descartado')),
  fuera_de_fechas boolean not null default false,
  notas text check (char_length(notas) <= 2000),
  prioridad boolean not null default false,
  viene_de uuid references public.inscripciones (id) on delete set null,
  constraint inscripciones_correo_tipo unique (correo, tipo)
);
create index if not exists inscripciones_tipo_ida_idx on public.inscripciones (tipo, ida);

-- ── 2. Seguridad: RLS activada y SIN reglas = nadie desde fuera (solo la clave de servicio, que se salta la RLS) ───────
alter table public.inscripciones enable row level security;
revoke all on public.inscripciones from public, anon, authenticated;
grant all on public.inscripciones to service_role;

-- ── 3. Guardar (el upsert de /api/unete) ────────────────────────────────────────────────────────────────────────
-- p: { tipo, nombre, correo, destino, destinos[], otro_destino, ida, vuelta, movil, pais, con_quien, como, comentario, cuando, origen, fuera_de_fechas } (el servidor ya lo ha validado y limpiado).
-- (V36) Cada cuánto: una vez por cada envío de la página /unete. Cuánto baja: nada (solo escribe; devuelve { id, nueva }, ~60 bytes).
-- Repetir (mismo correo y tipo) actualiza los datos y NO toca el estado, las notas ni la prioridad. Devuelve { id, nueva }.
create or replace function public.inscripcion_guardar(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_tipo text := p ->> 'tipo';
  v_correo text := lower(btrim(p ->> 'correo'));
  v_id uuid;
  v_nueva boolean;
begin
  if v_tipo = 'cero' then
    insert into public.inscripciones (tipo, nombre, correo, destino, ida, vuelta, movil, pais, con_quien, como, comentario, origen, fuera_de_fechas)
    values ('cero', p ->> 'nombre', v_correo, nullif(p ->> 'destino', ''), nullif(p ->> 'ida', '')::date, nullif(p ->> 'vuelta', '')::date, nullif(p ->> 'movil', ''), nullif(p ->> 'pais', ''), nullif(p ->> 'con_quien', ''),
            nullif(p ->> 'como', ''), nullif(p ->> 'comentario', ''), nullif(p ->> 'origen', ''), coalesce((p ->> 'fuera_de_fechas')::boolean, false))
    on conflict (correo, tipo) do update set
      nombre = excluded.nombre, destino = excluded.destino, ida = excluded.ida, vuelta = excluded.vuelta, movil = excluded.movil, pais = excluded.pais, con_quien = excluded.con_quien,
      como = excluded.como, comentario = excluded.comentario, origen = excluded.origen, fuera_de_fechas = excluded.fuera_de_fechas, actualizado_en = now()
    returning id, (xmax = 0) into v_id, v_nueva;
  elsif v_tipo = 'lista' then
    insert into public.inscripciones (tipo, nombre, correo, destinos, otro_destino, cuando, movil, como, origen)
    values ('lista', p ->> 'nombre', v_correo, coalesce(array(select jsonb_array_elements_text(coalesce(p -> 'destinos', '[]'::jsonb))), '{}'), nullif(p ->> 'otro_destino', ''), nullif(p ->> 'cuando', ''),
            nullif(p ->> 'movil', ''), nullif(p ->> 'como', ''), nullif(p ->> 'origen', ''))
    on conflict (correo, tipo) do update set
      nombre = excluded.nombre, destinos = excluded.destinos, otro_destino = excluded.otro_destino, cuando = excluded.cuando, movil = excluded.movil, como = excluded.como, origen = excluded.origen, actualizado_en = now()
    returning id, (xmax = 0) into v_id, v_nueva;
  else
    raise exception 'tipo no válido';
  end if;
  return jsonb_build_object('id', v_id, 'nueva', v_nueva);
end $$;

-- ── 4. La lista (paginada) con los filtros ─────────────────────────────────────────────────────────────────────
-- p: { tipo, destino, mes (1-12), semana (número de semana ISO), movil, pais, como, origen, estado, fuera ('si'|'no'), cuando, prioridad ('si'|'no'), q, limite (1-5000), desde }.
-- Devuelve { total, filas } (`total` = las que cumplen los filtros; `filas` = solo la página pedida). «destino» = '__otro' en la lista de espera = quien escribió «otro destino».
-- (V36) Cada cuánto: solo cuando el administrador abre el apartado, cambia un filtro o pasa de página (nada en bucle). Cuánto baja: como mucho `limite` filas (50 en la pantalla, 5.000 en el CSV; ~0,5 KB cada una).
-- Orden: Edición Cero, por fecha de ida (quien viaja antes, arriba); lista de espera, primero los de prioridad y luego por orden de llegada.
create or replace function public.inscripciones_lista(p jsonb) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  v_tipo text := case when p ->> 'tipo' = 'lista' then 'lista' else 'cero' end;
  v_lim integer := least(greatest(coalesce(nullif(p ->> 'limite', '')::integer, 50), 1), 5000);
  v_desde integer := greatest(coalesce(nullif(p ->> 'desde', '')::integer, 0), 0);
  v_q text := nullif(btrim(coalesce(p ->> 'q', '')), '');
  v_patron text;
  v_total bigint;
  v_filas jsonb;
begin
  if v_q is not null then
    v_patron := '%' || replace(replace(replace(left(v_q, 100), '\', '\\'), '%', '\%'), '_', '\_') || '%';
  end if;
  select coalesce(max(t.total), 0), coalesce(jsonb_agg(t.fila order by t.n), '[]'::jsonb) into v_total, v_filas
  from (
    select count(*) over () as total, row_number() over (order by
             case when v_tipo = 'cero' then i.ida end asc nulls last,
             case when v_tipo = 'lista' then i.prioridad end desc,
             i.creado_en asc, i.id) as n,
           to_jsonb(i) as fila
    from public.inscripciones i
    where i.tipo = v_tipo
      and (nullif(p ->> 'destino', '') is null
           or (v_tipo = 'cero' and i.destino = p ->> 'destino')
           or (v_tipo = 'lista' and p ->> 'destino' = '__otro' and coalesce(btrim(i.otro_destino), '') <> '')
           or (v_tipo = 'lista' and p ->> 'destino' <> '__otro' and (p ->> 'destino') = any (i.destinos)))
      and (nullif(p ->> 'mes', '') is null or extract(month from i.ida) = (p ->> 'mes')::integer)
      and (nullif(p ->> 'semana', '') is null or extract(week from i.ida) = (p ->> 'semana')::integer)
      and (nullif(p ->> 'movil', '') is null or i.movil = p ->> 'movil')
      and (nullif(p ->> 'pais', '') is null or lower(i.pais) = lower(p ->> 'pais'))
      and (nullif(p ->> 'como', '') is null or i.como = p ->> 'como')
      and (nullif(p ->> 'origen', '') is null or lower(coalesce(i.origen, '')) = lower(p ->> 'origen'))
      and (nullif(p ->> 'estado', '') is null or i.estado = p ->> 'estado')
      and (nullif(p ->> 'cuando', '') is null or i.cuando = p ->> 'cuando')
      and (nullif(p ->> 'fuera', '') is null or (p ->> 'fuera' = 'si' and i.fuera_de_fechas) or (p ->> 'fuera' = 'no' and not i.fuera_de_fechas))
      and (nullif(p ->> 'prioridad', '') is null or (p ->> 'prioridad' = 'si' and i.prioridad) or (p ->> 'prioridad' = 'no' and not i.prioridad))
      and (v_q is null or i.nombre ilike v_patron or i.correo ilike v_patron)
    order by n
    limit v_lim offset v_desde
  ) t;
  return jsonb_build_object('total', v_total, 'filas', v_filas);
end $$;

-- ── 5. El resumen (los contadores), calculado en la base ───────────────────────────────────────────────────────
-- (V36) Cada cuánto: una vez al abrir cada apartado del Panel. Cuánto baja: una sola fila de ~3 KB (los contadores se cuentan aquí, en la base; nunca baja la tabla).
-- Una sola llamada: devuelve { cero: {...}, lista: {...} } con los totales, los elegidos por móvil y destino, la lista de los «otro destino» (hasta 200) y los valores que salen en los desplegables de los filtros.
create or replace function public.inscripciones_resumen() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'cero', jsonb_build_object(
      'total', (select count(*) from public.inscripciones where tipo = 'cero'),
      'por_estado', coalesce((select jsonb_object_agg(estado, n) from (select estado, count(*) n from public.inscripciones where tipo = 'cero' group by estado) x), '{}'::jsonb),
      'elegidos', (select count(*) from public.inscripciones where tipo = 'cero' and estado = 'elegido'),
      'elegidos_android', (select count(*) from public.inscripciones where tipo = 'cero' and estado = 'elegido' and movil = 'Android'),
      'elegidos_iphone', (select count(*) from public.inscripciones where tipo = 'cero' and estado = 'elegido' and movil = 'iPhone'),
      'elegidos_por_destino', coalesce((select jsonb_agg(jsonb_build_object('destino', destino, 'n', n) order by n desc, destino) from (select coalesce(destino, '—') destino, count(*) n from public.inscripciones where tipo = 'cero' and estado = 'elegido' group by 1) x), '[]'::jsonb),
      'por_destino', coalesce((select jsonb_agg(jsonb_build_object('destino', destino, 'n', n) order by n desc, destino) from (select coalesce(destino, '—') destino, count(*) n from public.inscripciones where tipo = 'cero' group by 1) x), '[]'::jsonb),
      'fuera_de_fechas', (select count(*) from public.inscripciones where tipo = 'cero' and fuera_de_fechas),
      'paises', coalesce((select jsonb_agg(p order by p) from (select distinct initcap(lower(pais)) p from public.inscripciones where tipo = 'cero' and pais is not null limit 300) x), '[]'::jsonb),
      'como', coalesce((select jsonb_agg(c order by c) from (select distinct como c from public.inscripciones where tipo = 'cero' and como is not null) x), '[]'::jsonb),
      'origenes', coalesce((select jsonb_agg(o order by o) from (select distinct lower(origen) o from public.inscripciones where tipo = 'cero' and origen is not null limit 100) x), '[]'::jsonb)
    ),
    'lista', jsonb_build_object(
      'total', (select count(*) from public.inscripciones where tipo = 'lista'),
      'prioridad', (select count(*) from public.inscripciones where tipo = 'lista' and prioridad),
      'por_destino', coalesce((select jsonb_agg(jsonb_build_object('destino', d, 'n', n) order by n desc, d) from (select d, count(*) n from public.inscripciones, unnest(destinos) d where tipo = 'lista' group by d) x), '[]'::jsonb),
      'otro_total', (select count(*) from public.inscripciones where tipo = 'lista' and coalesce(btrim(otro_destino), '') <> ''),
      'otro', coalesce((select jsonb_agg(jsonb_build_object('texto', t, 'n', n) order by n desc, t) from (select lower(btrim(otro_destino)) t, count(*) n from public.inscripciones where tipo = 'lista' and coalesce(btrim(otro_destino), '') <> '' group by 1 order by 2 desc, 1 limit 200) x), '[]'::jsonb),
      'por_cuando', coalesce((select jsonb_agg(jsonb_build_object('cuando', c, 'n', n) order by n desc, c) from (select coalesce(cuando, '—') c, count(*) n from public.inscripciones where tipo = 'lista' group by 1) x), '[]'::jsonb),
      'como', coalesce((select jsonb_agg(c order by c) from (select distinct como c from public.inscripciones where tipo = 'lista' and como is not null) x), '[]'::jsonb),
      'origenes', coalesce((select jsonb_agg(o order by o) from (select distinct lower(origen) o from public.inscripciones where tipo = 'lista' and origen is not null limit 100) x), '[]'::jsonb)
    )
  )
$$;

-- ── 6. Cambiar el estado o las notas de una fila ────────────────────────────────────────────────────────────────
-- p: { id, estado? , notas? } (solo se cambia lo que viene). Devuelve la fila, o null si no existe.
create or replace function public.inscripcion_cambiar(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_fila jsonb;
begin
  update public.inscripciones set
    estado = case when p ? 'estado' then p ->> 'estado' else estado end,
    notas = case when p ? 'notas' then nullif(p ->> 'notas', '') else notas end,
    actualizado_en = now()
  where id = (p ->> 'id')::uuid
  returning to_jsonb(inscripciones.*) into v_fila;
  return v_fila;
end $$;

-- ── 7. «Pasar a lista de espera» (de Edición Cero) ──────────────────────────────────────────────────────────────
-- Crea (o actualiza) la fila 'lista' de esa persona con SU destino, móvil, cómo nos conoció y origen, con prioridad = true y `viene_de` = su fila de Edición Cero; y marca la de Edición Cero como «lista de espera».
-- Un elegido no se pasa (devuelve { error: 'elegido' }). Devuelve { lista_id, nueva } o null si no existe.
create or replace function public.inscripcion_a_lista(p_id uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  c public.inscripciones;
  v_lista uuid;
  v_nueva boolean;
begin
  select * into c from public.inscripciones where id = p_id and tipo = 'cero';
  if not found then return null; end if;
  if c.estado = 'elegido' then return jsonb_build_object('error', 'elegido'); end if;
  insert into public.inscripciones (tipo, nombre, correo, destinos, movil, como, origen, cuando, prioridad, viene_de)
  values ('lista', c.nombre, c.correo, case when c.destino is null then '{}'::text[] else array[c.destino] end, c.movil, c.como, c.origen,
          case when c.ida is not null and c.ida < date '2027-04-01' then 'Enero-marzo 2027' end, true, c.id)
  on conflict (correo, tipo) do update set
    prioridad = true, viene_de = excluded.viene_de, actualizado_en = now(),
    destinos = (select coalesce(array_agg(d order by d), '{}'::text[]) from (select distinct d from unnest(inscripciones.destinos || excluded.destinos) d) x)
  returning id, (xmax = 0) into v_lista, v_nueva;
  update public.inscripciones set estado = 'lista de espera', actualizado_en = now() where id = c.id;
  return jsonb_build_object('lista_id', v_lista, 'nueva', v_nueva);
end $$;

-- ── 8. Solo el servidor puede llamar a las funciones ────────────────────────────────────────────────────────────
revoke execute on function public.inscripcion_guardar(jsonb) from public, anon, authenticated;
revoke execute on function public.inscripciones_lista(jsonb) from public, anon, authenticated;
revoke execute on function public.inscripciones_resumen() from public, anon, authenticated;
revoke execute on function public.inscripcion_cambiar(jsonb) from public, anon, authenticated;
revoke execute on function public.inscripcion_a_lista(uuid) from public, anon, authenticated;
grant execute on function public.inscripcion_guardar(jsonb) to service_role;
grant execute on function public.inscripciones_lista(jsonb) to service_role;
grant execute on function public.inscripciones_resumen() to service_role;
grant execute on function public.inscripcion_cambiar(jsonb) to service_role;
grant execute on function public.inscripcion_a_lista(uuid) to service_role;

commit;
```

Para comprobar si ya está (solo lee) — `docs/dias/COMPROBAR_UNETE1.sql`:

```sql
-- COMPROBAR_UNETE1 · ¿está aplicada la MIGRACION_UNETE1? Pégala en el SQL Editor de Supabase: devuelve UNA fila. Solo lee (no cambia nada).
-- Tiene que decir «Aplicada». Si dice «Falta algo», mira las otras columnas: cuál sale en false es lo que falta (pega otra vez MIGRACION_UNETE1.sql entera; se puede repetir).
select
  case when tabla and rls and sin_acceso_publico and funciones = 5 and funciones_cerradas then 'Aplicada' else 'Falta algo' end as migracion_unete1,
  tabla as tabla_inscripciones,
  rls as seguridad_por_filas_activada,
  sin_acceso_publico as nadie_de_fuera_puede_leerla,
  funciones as funciones_inscripcion_de_5,
  funciones_cerradas as funciones_solo_servidor
from (
  select
    to_regclass('public.inscripciones') is not null as tabla,
    coalesce((select relrowsecurity from pg_class where oid = to_regclass('public.inscripciones')), false) as rls,
    coalesce(not (has_table_privilege('anon', to_regclass('public.inscripciones'), 'select') or has_table_privilege('authenticated', to_regclass('public.inscripciones'), 'select')
                  or has_table_privilege('anon', to_regclass('public.inscripciones'), 'insert') or has_table_privilege('authenticated', to_regclass('public.inscripciones'), 'insert')), false) as sin_acceso_publico,
    (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname in ('inscripcion_guardar', 'inscripciones_lista', 'inscripciones_resumen', 'inscripcion_cambiar', 'inscripcion_a_lista')) as funciones,
    coalesce((select bool_and(not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute'))
              from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname in ('inscripcion_guardar', 'inscripciones_lista', 'inscripciones_resumen', 'inscripcion_cambiar', 'inscripcion_a_lista')), false) as funciones_cerradas
) x;
```


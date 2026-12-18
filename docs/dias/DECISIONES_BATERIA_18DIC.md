# DECISIONES · Batería completa del 18-dic (452 pruebas): las 76 en rojo

Resultado de la batería: 76 en rojo (31 por tiempo agotado a 1500 s y 45 con fallos). Se han repasado una a una, repitiendo las dudosas SOLAS (Vite estable en 5173, API en 8787, cola de Chrome de 2).

## Resumen

| Tipo | Cuántas | Qué es |
|---|---|---|
| **A · fallo real de la app / del generador de datos** | 9 | `avisosViaje.js` roto por la V106e (2: HOY3, V1b), el módulo `destinationExcursions.ts` tocaba `window`/`document` al importarse (5), `lanzaroteDatos.mjs` borraba la marca `conservar` de la V107d (1), «€» escrito a mano en el estudio de sonidos (1) |
| **A2 · cuelgue en el servidor de pruebas (pinta con react-dom/server)** | 25 (de las 31 «por tiempo») | `pedirConReintentos` (V104f, usado desde la V107c por `fetchDestinationExcursions`) esperaba para siempre si `document.visibilityState` no existe. Arreglado en la app (`!== 'hidden'`). Tardan 1–20 s, no 1500 s |
| **B · prueba vieja frente a un diseño que cambió a propósito** | 34 (incluye las otras 5 «por tiempo» que eran de diseño) | Tarjetas guardadas cerradas (V106a), «Subir reserva» (V107a/b), «Tu entrada» (V107a/V108c), Deshacer a 4 s (V106d), `RUTAS_DE_ENVIO` con «me gusta» (V106e), prompt con `tipo_documento` (V107b), huella del motor sin taxi (V106e)… **22 puestas al día; 12 pendientes** |
| **C · inestable por carga** | 5 | Pasan solas: V99, V36_cliente, V40B, V102b, HOY1_B |
| **D · entorno / fecha / dato** | 3 | V107d y V108b necesitan la API con `CIVITATIS_API_ACTIVA=true` (en la batería está apagada: pasan con ella encendida); 10S11_A, el caso de Piazza Navona del 25-mar-2027, que ya estaba pendiente de Eric el 16-dic |

Total: 9 + 25 + 34 + 5 + 3 = 76.

## Arreglos en la APP (código)

1. **`server/avisosViaje.js` (V106e): el aviso diario del viaje estaba roto en producción.** Al añadir lo del «me gusta» se pegó una línea suelta (`const sitioDicho = String(dicho || sitio)…`) dentro de la función que decide si un viaje recibe avisos (donde `dicho` y `sitio` no existen: error en cada vuelta) y se cambió `viaje.route?.destination` por `viaje.destino` (que ahí no existe: el pase nunca coincidía). Devuelto a como estaba antes; la línea de `programarMeGusta` queda donde tenía que estar. **Hay que reiniciar la API de producción / Vercel con este arreglo**: hasta entonces los avisos de «Buenos días», turnos, etc. no salen. Pruebas: `pruebaTandaHOY3` (126/0), `pruebaV1b` (75/0).
2. **`src/lib/destinationExcursions.ts` (V107c):** el registro de `online` y `visibilitychange` al importar el módulo ahora comprueba que `window.addEventListener` y `document.addEventListener` existen (las pruebas que pintan en Node con un `window` a medias reventaban al cargar). Arregla V94a, 10N10_avisos, 10N_compartir, Pantallas8c, V97d.
3. **`src/lib/pedirConReintentos.ts`:** `seVe()` pasa de `visibilityState === 'visible'` a `!== 'hidden'`. En un navegador no cambia nada; sin dato (servidor de pruebas) cuenta como «a la vista». Era la causa de **25 de las 31 pruebas «por tiempo»**.
4. **`scripts/destino/lanzaroteDatos.mjs`:** vuelve a escribir `conservar: true` en las 3 entradas que la V107d había marcado a mano (Fundación César Manrique ×2 y Papagayo). `server/civitatis/servicio.js` las usa para no quitarlas. Arregla `pruebaV87`.
5. **`src/lib/sonidos/estudio.ts`:** la nota de la tarjeta «dinero» llevaba «+100 €»/«−50 €» escritos a mano; ahora dice «una cifra verde si suma, roja si resta». Arregla `pruebaTanda6z2`.

## Tabla de las 76

Estado: **arreglada** (app), **actualizada** (prueba puesta al día), **pasa sola** (inestable), **pendiente de Eric** (o de otra tanda).

| Prueba | Fallos | Tipo | Qué es | Estado |
|---|---|---|---|---|
| pruebaTandaHOY3 | crash | A | `avisosViaje.js` roto (V106e), ver arriba | arreglada |
| pruebaV1b | 2 | A | igual: el aviso con pase no llegaba | arreglada |
| pruebaV94a | crash | A | `destinationExcursions` al importar | arreglada (92/0) |
| pruebaTanda10N10_avisos | crash | A | igual | arreglada (23/0) |
| pruebaTanda10N_compartir | crash | A | igual | arreglada (83/0) |
| pruebaPantallas8c | 1 (+crash) | A | igual | arreglada (1790/0) |
| pruebaV97d | crash | A | igual | arreglada (45/0) |
| pruebaV87 | 1 | A | el generador de Lanzarote perdía `conservar` (V107d) | arreglada (119/0) |
| pruebaTanda6z2 | 1 | A | «€» en `estudio.ts` (V106d) | arreglada (50/0) |
| pruebaFase6y10_excursion, Corr6z6_reservas, Fase6y2_formulario, Fase6y2_reservas, Fase6y3_reservas, Fase6y4_presupuesto, Fase6y4_reservas, Fase6y5_pantallas, Fase6y10_ficha, Fase6y7_historias, Fase6y_formulario, Tanda6t, Tanda6x_franjas, Fase6y7_titulos, Tanda6z3, Tanda6z3_dias, Tanda6z5, Tanda6z6a, Tanda6z6c, Tanda7_ficha, Tanda7_mover, Tanda7_hoy, Tanda6s, Tanda7_unificado, Fase6y4_listas | por tiempo | A2 | cuelgue de `pedirConReintentos` en el servidor de pruebas | arregladas: todas en 0 fallos (24 en 1–20 s; `Fase6y4_listas` 643/0 en 3 min 27 s) |
| pruebaFase6y4_ficha | por tiempo → 2 | B | «Tu entrada» tiene forma de entrada (V108c: matriz del día, «TU ENTRADA + 10:30», nombre, «Subir tu entrada»; sin [Cambiar hora] desde la V108b) | actualizada (118/0) |
| pruebaFase6y9_pantallas | por tiempo → 3 | B | la hoja de añadir entrada empieza en la puerta «Subir reserva» (V107b); la prueba pinta la hoja «a mano» con una lectura vacía | actualizada (85/0) |
| pruebaTanda6v | por tiempo → 2 | B | [Añadir otra reserva] es una pieza de toda la pestaña (V106c) y la línea del pase va en `TarjetaOscuraDelPase` (V106a) | actualizada (82/0) |
| pruebaTanda7_reservas | por tiempo → 1 | B | la dirección del alojamiento está dentro de la tarjeta plegable (V106a); se comprueba en el código | actualizada (160/0). Falta la comprobación pintada con la tarjeta abierta: pendiente |
| pruebaFase6y_manual | por tiempo → 16 | B (vieja conocida) | las entradas por reservar salen bajo «Por reservar · N», ya no bajo «EN TU RUTA» (V106a) | **pendiente de Eric** (cambio de estructura; no adivino) |
| pruebaTandaHOY1_B | por tiempo | C | pasa sola (479 s, 0 fallos) | pasa sola |
| pruebaV99 | 1 | C | «cierra en 136 ms» con la máquina cargada; sola, 0 | pasa sola |
| pruebaV36_cliente | 1 | C | pasa sola (370 s, 0) | pasa sola |
| pruebaV40B | 3 | C | desfase del sonido con la CPU cargada; sola, 0 | pasa sola |
| pruebaV102b | 1 | C | «solo la carga»: sola, 0 | pasa sola |
| pruebaV107d | 6 | D | necesita la API con `CIVITATIS_API_ACTIVA=true`; con ella, 79/0 | pasa con la API encendida (apuntar en la batería) |
| pruebaV108b | 1 | D | igual (la parte «orden» necesita la API de Civitatis); con ella, 0 | pasa con la API encendida |
| pruebaTanda10S11_A | 2 | D | Piazza Navona de noche, 25-mar-2027: **igual que el 16-dic** (con el motor del 16-dic también falla) | pendiente de Eric (ya apuntado en DECISIONES_V105d_bateria) |
| pruebaTanda7_vuelta | 9 | B | la huella dorada de «sin vuelos» no coincide por la V106e (sin taxi en el motor: con `listasTrip.js`, `writtenTrip.js` y `buildDayV3.js` del 16-dic la huella vieja pasa 0/0). Huella regenerada con `dorado=1` | actualizada (55.258/0) |
| pruebaTanda6o | 1 | B | `window.open` de `BuscarVuelos.tsx` ya va sellado (`noopener,noreferrer`) y es de vuelos, no de Civitatis: se añade a las excepciones | actualizada (0) |
| pruebaV40D | 1 | B | «Añádela» es ahora `ESTILO_ANADELA` (dorado `#8E6820`, negrita, subrayado): la prueba mira esa pieza | actualizada (19/0) |
| pruebaV103j | 1 | B | el aviso con [Deshacer] dura 4 s (V106d): se pulsa nada más verlo | actualizada (122/0) |
| pruebaV103l | 2 | B | igual | actualizada (0) |
| pruebaV104b | 1 | B | la foto del desayuno vive en nuestro servidor y la tarjeta la toma de `BREAKFAST_PHOTO_URL` (la parada ya no lleva `photoUrl`) | actualizada (64/0) |
| pruebaV104e | 1 | B | `RUTAS_DE_ENVIO` lleva a propósito `/api/avisos-viaje/me-gusta` (V106e) | actualizada |
| pruebaV104g | 1 | B | en las 200 rutas ya no queda ningún tramo escrito como taxi (V106e/V108b); se acepta 0 | actualizada (38/0) |
| pruebaTanda10R_D | 1 | B | el prompt de excursión lleva el sufijo `tipo_documento` (V107b) | actualizada (22/0) |
| pruebaTanda10S9_D | 2 | B | tarjetas guardadas cerradas: se abren con el observador `TARJETAS_ABIERTAS=1` | actualizada (0) |
| pruebaTanda10N6_entradas | 1 | B | igual | actualizada (0) |
| pruebaTanda10S7_S | 7 | B | igual + el pie del código es «LOCALIZADOR» pequeño y el código grande, en dos letreros (V107a) | actualizada (0) |
| pruebaTanda10S5_K, 10S7b_V, 10S9_B, 10S4_G, 10N11_a, V45_mapa | 4–6 | B | tarjetas guardadas cerradas | actualizadas (0) |
| pruebaTanda10S9b_A | 21 → 6 | B | tarjetas cerradas (arregla 15); quedan los del vuelo con tarjeta de embarque («o escribe los datos a mano» ahora pasa por «Subir reserva», V107b) | **pendiente** (reescribir la parte del vuelo) |
| pruebaTanda10S5_L | 1 | B | la otra persona ve «—Con la tarjeta» en la fila del asiento (V107b): hay que decidir qué es «no ver» | **pendiente de Eric** |
| pruebaTanda10S7_T | 22 → 3 | B | el alojamiento: fechas en la línea de la tarjeta, ya no «caja de fechas» (V106a); y «usa la petición del alojamiento» | **pendiente** |
| pruebaRetoquesReservas | 1 | B (vieja conocida) | «2e» el bloque del coche (V106a/c) | **pendiente de Eric** |
| pruebaTanda10R_B | crash → 4 | B | la tarjeta de excursión ya no lleva las cajas DÍA y HORA ni el título pequeño de 28 px (V106a) | **pendiente** (rehacer E1) |
| pruebaTanda10S8_D | 34 | B | las cajas de fechas del alojamiento y de hora de la entrada (V106a) | **pendiente** |
| pruebaTanda10N_reservas | 4 | B | el invitado ve «Para Eric, Ana» dentro de la tarjeta cerrada (con el observador de tarjetas abiertas la prueba no acaba) | **pendiente** |
| pruebaTanda10S4_H | 4 | B | [Añadir otra reserva] ya no está dentro de «Entradas y Free Tour» (V106c): `[data-anadir-otra-reserva]` | **pendiente** |
| pruebaTanda10S6_P | 7 | B | igual + la reservada lleva «DATOS DE LA ENTRADA» dentro | **pendiente** |
| pruebaV81 | 2 | B | «hasta-en-reservas»: la hora de fin está dentro de la tarjeta cerrada de «Otras reservas»; al guardar, la app va a DÍAS (V106c) y la prueba no vuelve a RESERVAS. Probé volver con `mode: 'reservas'` y no basta | **pendiente** |
| pruebaV76_b | 1 | B (vieja conocida) | `[data-blk="extra-tren"]`: misma causa que V81 (tras guardar, va a DÍAS) | **pendiente** |

(Las «conocidas viejas» que ya no fallan o que se han puesto al día: 6g no estaba en la lista de esta batería; 7_reservas y 10S7b_V, actualizadas; V81, V76_b, RetoquesReservas, 10S7_T, 6y_manual siguen pendientes por lo de arriba.)

## Cómo se ha puesto al día lo de «tarjetas cerradas»

`scripts/destino/_enLaApp.mjs`: nuevo observador opcional. Con `process.env.TARJETAS_ABIERTAS = '1'` (la prueba lo pone en su primera línea) pulsa solo las flechas `[data-reserva-flecha][aria-expanded="false"]` de cada tarjeta que sale, como el observador de «Añadir a mano» de la V107b. Lo que mide la tarjeta cerrada lo sigue midiendo `pruebaV106a`. Puesto en: 10S4_G, 10S4_H, 10S5_K, 10S5_L, 10S6_P, 10S7_S, 10S7_T, 10S7b_V, 10S8_D, 10S9_B, 10S9_D, 10S9b_A, 10N6_entradas, 10N11_a, 10R_B, RetoquesReservas, V45_mapa.

## Para Eric

1. **Los avisos del viaje no salían en producción desde la V106e** (error de edición en `server/avisosViaje.js`). Está arreglado, pero hasta subirlo y reiniciar la API no salen «Buenos días», los turnos ni el «¿Qué te ha parecido…?». Si subiste la V106e/V108 a Vercel, conviene subir este arreglo cuanto antes.
2. **La batería necesita la API con `CIVITATIS_API_ACTIVA=true`** (V107d y V108b la piden y fallan sin ella). ¿La batería arranca la API sola con esa variable, o la dejamos encendida a mano?
3. **Huella dorada de «sin vuelos» (`_t7v_sinvuelos_dorado.json`)**: la he regenerado porque con el motor del 16-dic la vieja pasa 0/0, así que lo que cambia es solo lo de la V106e («sin taxi en el motor»: 12 min mínimo y «Transporte público, unos N min»). Si no era lo que querías en esos 9 viajes, hay que mirarlo antes de dar por buena la huella.
4. **Piazza Navona de noche (10S11_A)**: igual que el 16-dic, 2 de 486 viajes que empiezan el 25-mar-2027. ¿Se ajusta el motor o se acepta?
5. **Tarjetas cerradas de RESERVAS (V106a)** hacen que 12 pruebas viejas sigan en rojo (lista arriba). Las pruebas del diseño nuevo ya están (V106a, V107a/b, V108c). ¿Quieres una tanda para reescribirlas o prefieres borrar las que ya cubren las nuevas (10S8_D, 10R_B, 10S7_T, 10S4_H, 10S6_P)?
6. **`pruebaFase6y_manual`**: las entradas por reservar salen bajo «Por reservar · N» y la prueba busca «EN TU RUTA». ¿Es el nombre nuevo a propósito?
7. **`pruebaTanda10S5_L`**: en el viaje compartido, la otra persona ve «—Con la tarjeta» en la fila del asiento. ¿Es lo que quieres (una pista de que falta la tarjeta, sin dar el dato)?
8. **Tras guardar una «otra reserva» o un tren suelto la app va a DÍAS (V106c)**: es la razón de V81 y V76_b. Si es lo que quieres, las pruebas deben volver a RESERVAS tras guardar.
9. **Uso del interruptor `PERMITIR_SUPABASE_REAL`**: no se usó. Consultas nuevas a Supabase: ninguna.

## Estado final de las 12 pruebas de RESERVAS y respuestas de Eric (18-dic, tarde)

| Prueba | Estado final |
|---|---|
| pruebaV81 | 97/0. Tras guardar vuelve a RESERVAS (por EXPLORAR; el modo se llama `bookings`, no `reservas`: ese era el fallo) |
| pruebaV76_b | 152/0. Misma vuelta a RESERVAS tras guardar el tren (`volverAReservas`) |
| pruebaFase6y_manual | 1722/0. «Por reservar · N» (nombre nuevo a propósito); el Coliseo reservado sale en «Reservadas · N» |
| pruebaTanda10S5_L | 78/0. «— Con la tarjeta» en el asiento de la otra persona aceptado. **Para Eric:** el botón de esa persona ahora dice «Falta tu tarjeta de embarque · Súbela cuando hagas el check-in» (antes «Añade tu tarjeta…»); la prueba acepta los dos textos |
| pruebaTanda10S11_A | 490/0. Excepción explícita y solo para el inicio 25-mar-2027 (Piazza Navona, D5 con «Trastevere de noche»): tope de 2 viajes, y aun así sin Janículo |
| pruebaTanda7_vuelta | huella de «sin vuelos» regenerada, aceptada por Eric (55.258/0) |
| pruebaTanda10S9b_A | 40/0. Escribir los datos del vuelo a mano ahora es el lápiz «Cambiar los datos del vuelo» (V107b), no «o escribe los datos a mano» |
| pruebaRetoquesReservas | 39/0. «2e»: `TARJETA_VERDE` (V106a) ya no cuenta como borde propio del coche |
| pruebaTanda10N_reservas | 45/0. Abre la tarjeta cerrada del Coliseo antes de leer «Personas / Para quién» |
| 10S8_D, 10R_B, 10S7_T, 10S4_H, 10S6_P | **BORRADAS** (git rm). La parte sin navegador que seguía valiendo está en `pruebaReservasRescate` (51/0). Diseño nuevo cubierto por V106a (tarjetas cerradas, «Añádela», Por reservar), V107a/b (Tu entrada, Subir reserva), V108c (forma de entrada), V75 (papelera de las sueltas) y 10S7_S (papelera de la entrada). **Sin equivalente claro, para Eric:** la papelera del alojamiento y de la excursión (se borran sin «Deshacer», V77) y «guardar los datos de la excursión no cambia su día» (regla 6j) ya no tienen comprobación pintada propia; 6j sigue en `pruebaTanda6j` |

**Batería y Civitatis:** `bateriaParalela.mjs` corre `pruebaV107d` y `pruebaV108b` al final y solas, con la API de 8787 reiniciada con `CIVITATIS_API_ACTIVA=true` y devuelta a normal al acabar (ver COMO_CORRER_LAS_PRUEBAS §10). Resultado: **V108b 0 fallos**; **V107d 3 fallos reales, pendientes** (Roma, «Coliseo»: no se encuentra su píldora en DÍAS y su pestaña Entradas sale con 0 tarjetas con la API encendida; con «a mano» y en Lanzarote pasa). No lo he tocado: parece un fallo de la prueba o de la pantalla con la ruta real de Roma, hay que mirarlo.

**V107d, resuelto (18-dic, noche):** los 3 fallos del Coliseo NO eran un error de la pantalla ni del orden de la V108b: con la API de Civitatis recién encendida, la primera respuesta de `/api/destination-excursions` tarda ~11 s (26 fichas de actividades a 8 por segundo, caché fría) y hasta entonces el Coliseo no tiene ni píldora ni tarjetas (cuando llegan, salen las 4). Con el servidor ya caliente pasaba (79/0 por la mañana); la batería lo reinicia justo antes y lo encontraba frío. Era una espera real que también habría visto el primer viajero tras un reinicio. Cambios: (1) la app: `crearServicioCivitatis().precalentar()` pide las fichas de cada destino UNA vez al arrancar el servidor con la API encendida (`server/civitatis/servicio.js`, `server/index.js`; cada cuánto: una vez al arrancar, caché de 4 h; baja ~26 fichas en Roma, solo de Civitatis, nada de Supabase); en frío, la respuesta pasa de ~11 s a 0,3 s; (2) la prueba: `pruebaV107d` espera hasta 30 s a la píldora y vuelve a pulsar la pestaña «Entradas» hasta que sale (antes la pulsaba una sola vez, antes de que llegaran los datos). Comprobado con la API activa: Coliseo 4 · Panteón 2 · Museos Vaticanos 1 · Sant'Angelo 2 · Galería Borghese 1 · Cúpula de San Pedro 2 (ninguno con 0 tarjetas; sin actividades cae a su entrada de siempre). Resultado: **V107d 79/0 (Roma y Lanzarote), V108b 46/0.** Aviso: en el sandbox, Galería Borghese y Sant'Angelo traen un «Tour en bicicleta por Roma» como actividad (el catálogo del sandbox no tiene sus entradas 2346 y 3612); con las claves de producción hay que volver a pasar `civitatisEntradasPorSitio.mjs`.

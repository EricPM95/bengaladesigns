# INFORME V119b: el billete abierto, fuera «Cambiar mi billete» y hojas más limpias

Probado con 1 Chrome sin Supabase, en Roma y Lanzarote, «nuestra ruta» y «la hago yo» (`pruebaV119b`). Sin migración. Sin consultas nuevas.

## 1. El billete abierto: cada bloque entre su raya de arriba y su raya de abajo
- ✅ HECHO — Las 3 cajas llevan raya arriba y abajo (billete del vuelo, RESERVAS › Llegada y vuelta).
- ✅ HECHO — «Más datos» comparte raya con las cajas, lleva raya abajo y, abierto, sus filas van con puntos (billete del vuelo).
- ✅ HECHO — Fuera el título «LOS DE CADA UNO»; una fila por persona con puntos entre ellas y raya debajo de la última (vuelo y entrada).
- 👀 HECHO SIN VER EN PANTALLA — El asiento junto al ✓ («14E ✓», o «— ✓»): en la prueba las demás personas no tenían billete subido, así que no salió ninguna fila con ✓.
- ✅ HECHO — «Cambiar mi billete», fuera (lo manda el punto 2).
- ✅ HECHO — Arriba quedan el QR (gris si falta), el lápiz y la papelera. 👀 El QR con candado sin pase no se ha mirado.
- ✅ HECHO — Las rayas no se duplican (medido en vuelo, entrada y alojamiento).
- 👀 HECHO SIN VER EN PANTALLA — Los mismos bloques en tren, autobús, ferry (la misma pieza que el vuelo y «Otras reservas»), vuelo con escalas, excursiones y coche.

## 2. Fuera «Cambiar mi billete»
- ✅ HECHO — Fuera la fila «Cambiar mi billete» / «Cambiar mi entrada» y la hoja `HojaCambiarMiBillete`.
- ✅ HECHO — Corregir los datos: el lápiz de arriba (ya estaba).
- ✅ HECHO — Subir el mío: «+ Añade tu tarjeta de embarque»; el de otra persona: «+ Añadir el de …» (ya estaban).
- ✅ HECHO — La papelera, con 2 personas o más, pregunta «¿Quitar solo tu billete o el vuelo para todos?» ([Solo el mío] / [Para todos]); en la entrada, [Solo la mía]. Quien no administra: confirmación de siempre y solo quita lo suyo. 👀 La de excursiones y la de tren, autobús y ferry no se han visto en pantalla. [Para todos] no se ha pulsado en la prueba.
- ❓ DUDA — Quien no administra y no tiene nada suyo ya no ve papelera. ¿Te vale? (DECISIONES, 3).
- ✅ HECHO — No ha llegado dibujo nuevo de la tarjeta: seguido el de las capturas.

## 3. «El billete de ALI»: solo los dos botones
- ✅ HECHO — En «El billete de …» quedan [Subir foto o archivo] (con su candado sin pase) y [Escribir los datos].
- 👀 HECHO SIN VER EN PANTALLA — Igual en «La entrada de …» (misma hoja, con otro título).

## 4. Llegada y vuelta: fuera «EN ESTE VUELO»
- ✅ HECHO — Fuera el bloque «En este vuelo · Cambiar».
- ✅ HECHO — [Buscar vuelos] sale siempre en un viaje en avión, también con ida y vuelta puestas, y después el aviso del pase (👀 el aviso: la prueba va con pase).

## 5. Las hojas de rellenar: títulos iguales y sin «opcional»
- ✅ HECHO — «¿Cuánto ha costado en total?» y «¿Dónde lo has comprado?» con el mismo tamaño y peso que las demás preguntas (medido en «Tu vuelo»: 15 px, 600). En «¿Para quién es?» del coche, lo mismo.
- ✅ HECHO — Sin «opcional» en ningún título ni campo (`pruebaV119b` lo vigila en todo `src/`). 👀 En pantalla solo se ha mirado «Tu vuelo».
- ✅ HECHO — Dónde se ha cambiado:
  - Precio (todas las hojas): `CampoPrecio`.
  - «Tu vuelo» (avión, tren, autobús, ferry): `HojaDelVuelo`.
  - «Más datos» (excursión, alojamiento, coche, «otra»): `MasDatosDeHoja`.
  - Entradas y excursiones: `AddReservationSheet`.
  - Alojamiento: `HojaTuAlojamiento`.
  - «Otra», tren, ferry, autobús: `HojaReservaExtra`.
  - Coche: `ReservaDelCoche`.
  - Precio / «¿Dónde lo has comprado?»: `HojaPrecio`.
  - Reserva de transporte: `TransportBookingModal`.
  - «Útil para el viaje»: `UtilParaElViaje`.
  - Primera vez, «¿En qué país vives?»: `PreguntasPrimeraVez`.
  - «Cuéntanos»: `Cuentanos` (ahora con `*` en lo obligatorio).
  - Gastos de la cartera: el precio sale de `CampoPrecio`; no tenían otro «opcional».

## Pruebas
- `tsc`: sin errores. `npm run build`: bien.
- `pruebaDestinos`: 215 comprobaciones, 0 fallos. `pruebaJutrip`: 130, 0 fallos.
- `pruebaV119b` (nueva; código y app): 0 fallos.
- Con 0 fallos: V37_textos, V109b, V110b, V111b, V111c, V111k, V113d, V113f, V113n, V113q, V113v, V113x, V113z, V114b, V114d, V115a_billete, V119a (código y app).
- La batería completa no se ha pasado.
- Pruebas viejas puestas al día porque pedían «opcional» o «En este vuelo»: V110b, V114d, V35B_personas, Tanda10N_reservas y Tanda10N10_reservas. De estas cinco, **V35B_personas y las dos Tanda10N no se han vuelto a pasar**. `pruebaTanda10N5_cadauno` no se ha tocado ni pasado.

## Para revisar en el móvil
- El asiento de otra persona junto al ✓, con su billete subido.
- El billete abierto en tren, autobús, ferry, escalas, excursión y coche.

Migración: ninguna. Sección para CLAUDE.md: está escrita en `DECISIONES_V119b.md`, sin añadir.

# V133d · Reservas: una hoja por tipo, se abra desde donde se abra

## En pocas palabras
- El tren, autobús y ferry sueltos ya usan **la misma hoja que «Llegada y vuelta»**.
- La hoja vieja «Las entradas de cada uno» **se ha borrado**.
- Un papel que es de otra cosa **ya no se guarda donde no toca**: se va a su sitio.
- No hay migración. No se ha hecho commit ni push.

## 1. La misma hoja en todas las puertas
- ✅ HECHO — **Es obligatorio: la misma hoja.** Tren, autobús y ferry sueltos pintan la hoja de «Llegada y vuelta» (`HojaDelVuelo`), sin «Ida | Vuelta» y con su día. Las demás cosas ya tenían una sola hoja (ver la tabla).
  - ❓ DUDA: la hoja suelta no tiene «+ Añadir escala» ni las chapitas «Avión · Tren · Bus · Otro», porque una reserva suelta no guarda escalas y su medio ya está elegido. ¿Quieres escalas también en las sueltas?
- ✅ HECHO — **Puertas revisadas una por una.** Todas abiertas en el navegador de pruebas. Las cinco que faltaban («Otras reservas», el lápiz de cada tarjeta guardada, excursión y reserva suelta en DÍAS, HOY y EXPLORAR) se abrieron después, en la tanda V133e: **todas abren la hoja de siempre y no ha hecho falta arreglar nada en la app**. Dos correcciones a la tabla de abajo, hechas al verlo en pantalla (EXPLORAR y HOY).
- ✅ HECHO — **La vieja se borra.** Borrada `HojaEntradasDeCadaUno.tsx` y la hoja propia del tren suelto (`HojaReservaExtra` ya solo pinta «Otra reserva»). Detalle en `DECISIONES_V133d.md`.
- ✅ HECHO — **La tabla**, aquí:

| Puerta | Hoja que abre |
|---|---|
| Llegada y vuelta: avión, tren, autobús, ferry | `HojaDelVuelo` |
| Llegada y vuelta, viajando varios, «+ Subir» | Ventana de elegir (`HojaLosBilletes`: subir todos, solo el mío, a mano) y de ahí `HojaDelVuelo` |
| + Añadir una reserva › Vuelo | `HojaDelVuelo` |
| + Añadir › Tren, Autobús, Ferry | `HojaDelVuelo` sin «Ida \| Vuelta» (nueva en esta tanda) |
| + Añadir › Otra | `HojaReservaExtra` («Otra reserva») |
| + Añadir › Alojamiento | `HojaTuAlojamiento` |
| + Añadir › Coche, y RESERVAS › Coche | `HojaReservaCoche` |
| + Añadir › Entrada, Free Tour, Excursión o actividad | `AddReservationSheet` |
| Útil para el viaje › Seguro | `HojaSeguro` |
| Otras reservas (lápiz o añadir) | La misma que en «+ Añadir» |
| Tarjeta guardada: lápiz, «Datos de…» | La misma hoja de su tipo |
| Tarjeta guardada: «+ Añade…» | Va directo a elegir el archivo (sin hoja) |
| DÍAS: botón rojo de la entrada | Menú «Tu entrada» y de ahí `AddReservationSheet` |
| DÍAS: excursión | `AddReservationSheet` |
| DÍAS: reserva suelta | La misma que en «+ Añadir» |
| Ficha del sitio › Entradas | `AddReservationSheet` |
| HOY | Excursión organizada: añadir la reserva → `AddReservationSheet`. Excursión por tu cuenta: «Añadir tu billete» → se elige el archivo y sale `HojaDelVuelo` suelta. Los demás «+ Añade…» van directos al archivo. En HOY no hay lápiz |
| EXPLORAR | Ficha del sitio › Entradas › «Añádela» → `AddReservationSheet`. El «+» del Free Tour: en «la hago yo», `AddReservationSheet`; con nuestra ruta pregunta solo «¿A qué día lo añadimos?» (no hay datos que escribir) |

## 2. Cada papel a su sitio (fallo E8 del repaso del 30-dic)
- ✅ HECHO — **El caso E8.** Un PDF de entradas subido por la puerta del vuelo ya no se guarda como vuelo: va a Entradas y abre esa entrada (o pregunta «¿De qué entrada es?»). También probado: un vuelo por la puerta de entradas va a Llegada y vuelta, y un hotel por la puerta del coche va a Alojamiento.
- 👀 HECHO SIN VER EN PANTALLA — **Vale para todas las puertas.** La comprobación está además en: las filas de tarjetas de embarque y billetes, escalas, billete de un invitado, billetes unidos a una excursión, «+ Añade» de entrada y excursión, ficha del sitio, alojamiento, coche (también en DÍAS), seguro y la hoja suelta. Esas no se han probado una a una en pantalla.
- ❓ DUDA — Límites de la comprobación (se hace en el móvil y gratis, mirando el QR y las palabras del PDF):
  - Una foto sin código de avión no se puede saber qué es y se queda donde se sube. ¿Quieres que en ese caso pregunte siempre «¿De qué es esta reserva?»?
  - Una entrada de OTRO sitio (la del Coliseo en la hoja de los Vaticanos) no se distingue: las dos son «entrada».
  - «Otra reserva» acepta cualquier papel, a propósito.

## 3. Pruebas
- ✅ HECHO — **Abrir cada puerta de la tabla.** `pruebaV133d` abre ahora también «Otras reservas», el lápiz de cada tarjeta guardada (vuelo, tren, «otra», excursión, alojamiento, coche), DÍAS (reserva suelta y excursión), HOY y EXPLORAR, en Roma y Lanzarote, con nuestra ruta y «la hago yo» (estas puertas, con pase).
  - En Lanzarote no hay «+» de Free Tour ni botón rojo de entrada en DÍAS en el viaje de prueba: esas dos no se abren allí.
- ✅ HECHO — Los tres papeles cambiados de puerta, en Roma y Lanzarote, con nuestra ruta y «la hago yo». `pruebaV133d`: 140 comprobaciones, 0 fallos.
  - La hoja igual, con y sin pase. Los tres papeles solo con pase (sin pase no existe el botón de subir de la hoja).
- ✅ HECHO — Añadida a `pruebaRepaso`.

## Lo demás que he pasado
- `tsc` y `npm run build`: bien.
- `pruebaDestinos`: 215 comprobaciones, 0 fallos.
- Red de seguridad (`_repaso.mjs`, los puntos de reservas, billetes, entradas, vuelos, hotel, coche y presupuesto; sin D-P, D-C2 ni R-S): **50 puntos, 0 fallan**.
- Dentro de esa red, `pruebaV130l` marcó 4 «MAL» sueltos que no son de ningún punto. Son de la hora: solo en Lanzarote, pasadas las 00:00 en España (en Canarias aún era 31 dic). La app lo hace bien; la prueba es frágil a esa hora. No es de esta tanda.
- No se han pasado las pruebas antiguas que no están en la red.
- No se ha reiniciado ningún api-server de Eric: no hay cambios en el servidor.

## Para volver a mirar en el repaso
- E8 (papeles en la puerta equivocada).
- Tren, autobús y ferry sueltos: añadir, cambiar con el lápiz, subir su billete y el precio.
- Entradas y excursiones en grupo: «+ Añadir la de…» y «+ Subir» desde la tarjeta cerrada.
- Subir un papel desde DÍAS, HOY o la ficha que no sea de eso: ahora salta a RESERVAS.
- Quedan con reparto por orden (tren, autobús y ferry sin nombres) `HojaLosBilletes`, el flujo de «Subir reserva» del billete y el botón de tarjetas: no se han tocado.

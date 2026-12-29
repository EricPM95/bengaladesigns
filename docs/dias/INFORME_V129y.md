# V129y · Reservas: equipaje, asiento, localizador y lo que se lee

No hay migración.

## 1. Asiento y equipaje, siempre que estén escritos
- ✅ HECHO — Asiento y equipaje salen haya tarjeta o no (hoja del vuelo y tarjeta del vuelo de fuera).
- ✅ HECHO — «Equipaje» y «Tu equipaje» fuera de «Más datos». Dentro del lápiz: en su casilla y bajo el nombre («Barcelona → Roma · 1 maleta de 23 kg», en dos líneas si no cabe). Fuera: bajo el nombre, solo el equipaje.
- ✅ HECHO — Asiento: dentro, la pastilla junto al nombre; fuera, como estaba.
- 👀 HECHO SIN VER EN PANTALLA — Mayúsculas en asiento, coche, terminal y puerta de las hojas de vuelo, tren, autobús y ferry (lo comprueba la prueba con el vuelo).
- ❓ DUDA — Viajando solo no hay filas por persona fuera: ahí el equipaje sigue en la lista de datos del billete, para que no desaparezca. ¿Vale así?

## 2. Lo que se lee de la reserva del vuelo
- ✅ HECHO — El precio se vuelve a leer. La causa: con ida y vuelta, la app tiraba el precio, el equipaje y los nombres al separar los dos vuelos.
- ✅ HECHO — Equipaje por pasajero: cada uno a su fila; si la reserva trae uno solo, sale en todas.
- 👀 HECHO SIN VER EN PANTALLA — Lo he probado con la lectura simulada, no con tu `7_reserva_vuelos_ida_y_vuelta.pdf` y el lector de verdad. Pruébalo tú.

## 3. Varias tarjetas en un PDF
- ✅ HECHO — Las que cuadran se ponen ya; por la que no, sale «De las 3 tarjetas, una es de …, que no está en el viaje.» › «¿De quién es?» [Elegir a alguien del viaje] [Subir otra]. Si son varias, una pregunta por tarjeta.

## 4. La tarjeta en el bloque de la reserva
- ✅ HECHO — Sin pase, una tarjeta en «La reserva» saca «Esto es una tarjeta de embarque, no la reserva» y no se guarda (se sabe gratis, por su QR).

## 5. El localizador
- ✅ HECHO — Sin localizador de la reserva, el de la primera tarjeta va a «Más datos». En una fila solo si es distinto; al borrar el de la reserva ya no salta a la fila.
- ✅ HECHO — «Duración» sigue en «Más datos» (no se ha tocado).

## 6. Los colores de las caras dentro del lápiz
- ✅ HECHO — Las filas de tarjetas, las de entradas y «¿Para quién?» de reservas usan `tonoDePersona`.

## 7. Pruebas
- ✅ HECHO pruebaV129y (nueva): 105 comprobaciones, 0 fallos (Roma y Lanzarote, nuestra ruta y «la hago yo»).
- ✅ HECHO V129x 114/0, V129w 31/0, V129o 187/0, V129t 51/0, V129u 64/0, V127b 60/0, V129b 77/0, V127d 24/0, V129a 63/0 (puesta al día) y pruebaDestinos 215/0.
- ✅ HECHO Red de seguridad: salieron 2 fallos (A3 y B1), los dos con el texto antiguo; puestos al día y repetidos en verde. No se ha repetido la red entera después.
- ❌ NO HECHO La batería completa: se lanza mañana, como pediste.

## Para volver a mirar en el repaso
- RESERVAS › Llegada y vuelta: la tarjeta abierta (filas de cada persona) y la hoja «Tu vuelo» (tarjetas, «Más datos», «La reserva»).
- Subir la reserva de ida y vuelta con pase: precio y equipaje.
- Subir desde una fila un PDF con varias tarjetas.

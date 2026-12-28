# Informe V129s · RESERVAS por fuera: solo para ver

## 1. Fuera el botón grande de abajo, en TODAS las tarjetas
- ✅ HECHO — ninguna tarjeta de RESERVAS (ni el billete en DÍAS) enseña el botón grande ni su texto gris.
- ✅ HECHO — para subir quedan [↑ Subir], el icono gris de arriba y el lápiz. El coche ha ganado su icono.
- ✅ HECHO — apuntado en DECISIONES_V129s.
- ❓ DUDA — en DÍAS, las reservas sueltas (tren, autobús, ferry, coche, «otra») tienen su fila «Datos de tu reserva» con «+ Añade tu billete» dentro. No es el billete de RESERVAS y no lo he tocado. ¿Se quita también?

## 2. El [↑ Subir] de cualquier fila vale para todas
- ✅ HECHO — ya admitía varios archivos o un PDF y repartía por nombre (no he tocado esa lógica).
- 👀 HECHO SIN VER EN PANTALLA — los textos grises nuevos. Con varios archivos o un PDF con todas, el reparto no lo he probado aquí.

## 3. El orden de los bloques de la tarjeta abierta
- ✅ HECHO — cajas → «La reserva» → lo de cada persona → «Más datos».
- ✅ HECHO — «Más datos» vacío no sale (vuelo y entradas).
- ❓ DUDA — el hotel y el coche no tienen un «Más datos» plegable (V120d): su lista (dirección, teléfono, precio…) va la última, abierta. El dibujo la pinta plegada: ¿la pliego?

## 4. Las filas por persona de fuera: solo para ver
- ✅ HECHO — QR o [↑ Subir]; ninguna papelera; tocar el asiento ya no cambia nada.

## 5. El icono de arriba es de QUIEN MIRA
- ✅ HECHO — vuelo, tren, bus, ferry, entradas y excursiones: blanco solo si la TUYA está subida.
- ✅ HECHO — hotel y coche: blanco si el papel está subido; el hotel enseña el gris con «+» también sin pase.
- 👀 HECHO SIN VER EN PANTALLA — HOY usa su propio icono, que ya miraba tu billete; no lo he cambiado.

## 6. Un arreglo
- ✅ HECHO — [Subir entrada] de «Ya las tienes» sale también sin pase.

## 7. Pruebas
- ✅ HECHO — `pruebaV129s` (199 comprobaciones, 0 fallos): Roma y Lanzarote, nuestra ruta y «la hago yo», con y sin pase, solo y en grupo de 3 (las «dos cuentas» se prueban cambiando quién mira).
- ✅ HECHO — `pruebaV129o` puesta al día (fuera «La reserva» ya no lleva papelera).

## Para volver a mirar en el repaso
- RESERVAS: vuelo, hotel, coche, entradas y excursiones abiertos; el icono de arriba con dos cuentas.
- DÍAS: el billete de llegada y vuelta.

## Repaso final
- ✅ Repaso (`pruebaRepaso`, 28-dic): 32 puntos; el único que fallaba eran tres pruebas antiguas que esperaban el botón grande y el texto de antes (V129s); puestas al día y en 0 fallos.

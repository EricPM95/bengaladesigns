# V129q — Volver a una reserva que ya existe (nunca dos)

## 1. Lo que quedó de la V129k
- ✅ El aviso del vuelo va ARRIBA: «Ya vas en el vuelo de ERIC» (y «· Tu billete, comprado aparte: 104 €» si toca).
- ✅ Hotel (mismo nombre y mismas fechas), coche (misma compañía y fechas) y entradas o excursiones (sitio, día y hora): es la MISMA reserva. Mismo nº de reserva: se vuelve a la plaza y el precio se reparte. Otro nº: entra en la misma con su precio en su cuenta. Sin nº, y con un precio, se pregunta «¿La comprasteis junto con ERIC?».
- ❓ DUDA: antes (V113v), dos reservas del mismo hotel se veían como «Habitación 1» y «Habitación 2». Ahora, con el mismo hotel y fechas, son una sola, como pide esta tanda.
- ❓ DUDA: en el coche y el hotel, si el papel trae el nombre de los demás no se usa para decidir: decide el nº de reserva.
- 👀 En hotel y coche, el archivo subido la segunda vez no sustituye al que ya tenía la reserva.
- 👀 Coche y entradas, hechos en el código; la pantalla probada es la del hotel.

## 2. Una entrada o excursión subida en otro sitio
- ✅ Se abre la hoja de esa entrada ya rellena (día, hora, personas, nº de reserva y códigos). Si el papel no dice el sitio: «¿De qué entrada es?» con la lista. No gasta otra lectura: la primera ya trae esos datos.
- 👀 La IA de verdad no se ha usado en las pruebas; falta verlo con un papel real (p. ej. `13_compra_entradas_santangelo_3_QR.pdf` subido en el vuelo).

## 3. Pruebas
- ✅ `pruebaV129q`: reglas y pantallas en Roma y Lanzarote, «nuestra ruta» y «la hago yo», como ALI (14 comprobaciones, 0 fallos).
- ❌ Los tres casos con archivos reales y tu ordenador de ALI: no se han hecho (no se usa la IA ni producción).

## Para volver a mirar en el repaso
- Los tres casos del punto 3, con los archivos de verdad.

## Pruebas pasadas
- `tsc`, `npm run build`, `pruebaDestinos` (215, 0 fallos), `pruebaRepaso` (32 puntos, 0 fallan) y `pruebaV129q` (0 fallos).

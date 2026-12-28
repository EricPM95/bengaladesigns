# Informe V129u · Respuestas de Eric a las dudas

## 1. Lo que se queda como está
- ✅ HECHO — los cuatro puntos, apuntados en DECISIONES_V129u.

## 2. La hora de embarque es de todo el vuelo
- ✅ HECHO — embarque, terminal y puerta que ponga cualquiera del vuelo los ven todos los que van en él, en «Más datos». El asiento y el equipaje siguen siendo de cada persona. Sin migración.
- 👀 HECHO SIN VER EN PANTALLA — con dos móviles de verdad no lo he probado (he metido la fila de la otra persona en el móvil de prueba).

## 3. DÍAS: las reservas sueltas, solo para ver
- ✅ HECHO — sin botón dentro de «Datos de tu reserva». He añadido el icono arriba, que esa tarjeta no tenía.

## 4. «Más datos» del hotel y del coche, plegado
- ✅ HECHO — hotel (visto en pantalla).
- 👀 HECHO SIN VER EN PANTALLA — coche.
- ✅ HECHO — sin ningún dato, «Más datos» no sale. En Lanzarote el hotel trae la zona, y eso ya es un dato.

## 5. El nombre del archivo
- 👀 HECHO SIN VER EN PANTALLA — tren, autobús, ferry y «otra» de «Otras reservas» guardan y enseñan el nombre; lo de antes sigue diciendo «Guardado».

## 6. Viajando solo, también una fila
- ✅ HECHO — tarjetas de embarque y billetes: «TÚ», asiento, [↥ Subir] o QR, flecha.

## 7. Sin ojito en las filas de entradas
- ✅ HECHO — entradas y excursiones.

## 8. Mirarlo en pantalla
- ✅ HECHO — a 390 y 360 px: vuelo solo y en grupo, entrada, tren, hotel, DÍAS y quitar una escala con su [Deshacer]. También el asiento en la pastilla.

## 9. Pruebas
- ✅ HECHO — `pruebaV129u` (nueva, 68, 0 fallos), `pruebaV129t` (51, 0), `pruebaV129o` (187, 0; puesta al día: sin ojito) y `pruebaV129s` (199, 0).

## Para volver a mirar en el repaso
- RESERVAS: hotel y coche abiertos («Más datos»); hoja del vuelo viajando solo.
- DÍAS: las reservas sueltas.

## Repaso final
- ✅ `pruebaRepaso`: 32 puntos; el único que fallaba era `pruebaV129e`, que buscaba «cómo llegar» a la vista. Puesta al día (abre «Más datos»): 83, 0 fallos. `tsc`, `npm run build` y `pruebaDestinos` (215, 0 fallos).
- ❓ DUDA — con «Más datos» plegado, «cómo llegar» del hotel y del coche queda a un toque más. ¿Vale, o lo dejo fuera del plegable?

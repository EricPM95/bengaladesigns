# V130n · DÍAS: Lugares pendientes, la primera parada, «+ Añadir día» y el menú ···

Sin migración.

## Punto por punto

### 1. NORMA: al crear una ruta, nada en «Lugares pendientes»
- ✅ HECHO — Al crear o rehacer una ruta no sale nada en «Lugares pendientes»; lo que no cabe sigue en EXPLORAR.
- ✅ HECHO — El bloque no se pinta en DÍAS mientras no haya algo puesto desde HOY o durante el viaje.
- ✅ HECHO — En los viajes ya creados deja de verse lo que no se puso desde HOY.
- ✅ HECHO — Reorganizar antes del viaje dice «Sale de tu ruta»; el aviso de «no cabe» ya no habla de pendientes. Adaptar a los vuelos y «por fuera» no mandan nada antes del viaje.
- 👀 HECHO SIN VER EN PANTALLA — Cierres por fecha: el motor no escribe en la lista que se enseña; no lo he provocado en el móvil de prueba. La tarjeta «Sale de tu ruta» de Reorganizar tampoco la he mirado.
- ❓ DUDA — La hoja del descanso, antes del viaje, aún puede decir «A Lugares pendientes» en la tarjeta de un sitio que no cabe. ¿La cambio también a «Sale de tu ruta»?
- ✅ HECHO — `pruebaRepaso`: viaje recién creado = 0 pendientes y sin bloque.

### 2. Sin línea de trayecto antes de la PRIMERA parada
- ✅ HECHO — Fuera en DÍAS, a pie y en coche (también la de arriba del día en Lanzarote).
- ✅ HECHO — Se calcula sobre el orden de ahora.

### 3. «+ Añadir día»
- ✅ HECHO — No sale con el último día abierto; con otro abierto o todo cerrado, sí.

### 4. Menú ··· de una parada, sin [Deshacer]
- ✅ HECHO — Mover a otro día, antes, después, «Solo lo veré por fuera» y «Quiero entrar», sin aviso. «Quitar parada» conserva [Deshacer]. «Cambiar parada», también sin aviso. HOY no se toca.

### 5. Hoja «¿También por fuera?»
- ✅ HECHO — Como el dibujo: título en dos líneas, frase gris, foto y los dos botones lado a lado, sin X ni tirador. Tocar fuera la cierra sin marcar nada.

### 6. Pruebas
- ✅ HECHO — `pruebaV130n` (70, 0 fallos): Roma y Lanzarote, las dos formas de crear, con y sin pase.
- ✅ HECHO — pruebas relacionadas: V113g, V130c, V130d, Tanda10S8_B y Tanda7_conexion, 0 fallos. Tanda10R_C: 21 comprobaciones, 1 fallo (la 1i, que mira cómo está escrito `paseEstado.ts`, un archivo que esta tanda no toca).
- ✅ HECHO — `pruebaRepaso`: las 9 pruebas que salieron en rojo (tarjetas y reservas) pasan en 0 fallos repetidas con el servidor recién arrancado; habían fallado porque edité archivos con el servidor encendido. `pruebaDestinos` 215/0, `pruebaJutrip` 130/0, `tsc` y `npm run build` bien.
- ✅ HECHO — al repetirlas salió un fallo de la app, ya arreglado: al rehacer un día por el vuelo se perdía la marca de «lo puso la persona» y ese sitio desaparecía de «Lugares pendientes» (`adaptarVuelos.ts`). `pruebaV130d` al día: el sitio que siembra en pendientes lleva la marca.

## Para volver a mirar en el repaso
- DÍAS: el principio de cada día (sobre todo en Lanzarote), el bloque «Lugares pendientes», el menú ··· de una parada, «¿También por fuera?» y las tarjetas de Reorganizar.

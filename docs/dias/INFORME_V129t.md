# Informe V129t · RESERVAS por dentro: tarjetas, entradas y «Sube tu reserva»

No he abierto la app: no he arrancado servidores ni navegador. `tsc` pasa limpio. Todo lo de pantalla va con 👀.

## 1. El bloque «La reserva» de TODAS las hojas
- 👀 Título «Sube tu reserva» y debajo «Foto o archivo» (fuera «La tendrás también sin conexión»). El [+] dorado, igual. Sale en todas las hojas que usan ese bloque: vuelo, tren, autobús, ferry, hotel, coche, seguro, «otra», tu billete y la entrada.
- 👀 Icono de documento en vuelo, tren, bus, ferry, hotel, coche, seguro y «otra» (el hotel y el coche llevaban QR).
- 👀 QR solo en entradas y excursiones.
- 👀 Ya subida: no se ha tocado (miniatura, nombre, ojito y papelera). ❓ DUDA: en tren, bus, ferry y «otra» al lado de la miniatura pone «Guardado» y no el nombre del archivo, porque ese nombre no se guarda. ¿Se deja así?

## 2. Las filas de cada persona: que parezcan una tarjeta de embarque o una entrada
- 👀 Tarjetas de embarque y billetes de tren, bus y ferry: corte perforado vertical con mordiscos. Entradas y excursiones: muescas a los lados. Pieza nueva `FilaTicket.tsx`.
- 👀 Tu fila dice «TÚ». Las de los demás llevan ahora su nombre.
- 👀 Bajo el nombre, la ruta (del QR, «BCN → FCO»; si no lo trae, las ciudades) y el equipaje solo si es distinto. Sin tarjeta: «Aún sin tarjeta / sin billete / sin entrada».
- 👀 Asiento en una pastilla junto al nombre; tren «Coche 7 · 42»; bebé «En brazos».
- 👀 A la derecha: QR · papelera · flecha, o [↥ Subir] · flecha.
- 👀 La flecha despliega Asiento · Equipaje (y Coche, o «Va en brazos») dentro de la tarjeta; abierta mira arriba. ❓ DUDA: cuando viaja UNA sola persona, las tarjetas no usan filas (botón grande «Subir tarjeta de embarque» y casillas siempre a la vista) y lo he dejado igual. ¿Quieres que también sea una fila con «TÚ» y flecha?
- 👀 Las entradas no llevan flecha.
- 👀 Debajo de las filas, un solo texto gris. Embarque: «Súbelas al hacer el check-in, unas 24 h antes. Si tienes un PDF con todas, súbelo desde cualquier fila.» Tren, bus y ferry: «Si tienes un PDF con todos, súbelo desde cualquier fila.» Entradas: el que ya tenían. No he encontrado ningún «Toca una tarjeta…» en el código.
- ✅ HECHO — No se ha tocado el aspecto de las filas de los demás ni el contorno de la tuya. No he puesto la etiqueta «Niño» del dibujo (no la pide el texto).
- 👀 Móvil de 360 px: las medidas caben sobre el papel, falta mirarlo.

## 3. Hoja de la entrada: el orden
- 👀 «Las entradas» va después de «Quién va». ❓ DUDA: en la hoja de la entrada no hay un bloque «Sube tu reserva» aparte (solo el de «Tu entrada» cuando viajas solo); no he creado ninguno.

## 4. Tres arreglos de la batería (zona de reservas)
- 👀 `HojaReservaExtra.tsx`: el efecto va ahora antes del `return`.
- 👀 Quitar una escala de un vuelo saca el aviso «Eliminado: la escala · Deshacer», que devuelve la escala y sus billetes.
- ✅ HECHO — el emoji de candado de `TarjetaBillete.tsx` es ya el candado de la app (`CandadoRedondo`). 👀 sin ver (sale solo sin permiso).

## 5. Pruebas
- ✅ HECHO — `pruebaV129t` (51 comprobaciones, 0 fallos): Roma y Lanzarote, nuestra ruta y «la hago yo», con y sin pase, solo y en grupo, a 390 y 360 px. Mira «Sube tu reserva», «TÚ», la flecha, el orden de la entrada, entradas sin flecha y que nada se salga de la fila.
- 👀 HECHO SIN VER EN PANTALLA — que el asiento escrito salga en la pastilla y el [Deshacer] de la escala: la prueba no los ejercita.
- ✅ HECHO — `pruebaV129o` (187, 0 fallos) y `pruebaV129s` (199, 0 fallos) pasadas.
- ❓ DUDA — en las filas de entradas se queda el ojito (abre el archivo subido), que el dibujo no pinta. ¿Se quita?

## Para volver a mirar en el repaso
- 👀 Hoja del vuelo (ida y vuelta), tren, bus y ferry: filas, pastilla, flecha y texto de abajo, en un móvil pequeño.
- 👀 Hoja de la entrada y de la excursión: orden y muescas.
- 👀 Bloque «Sube tu reserva» en hotel, coche, seguro y «otra».
- 👀 Quitar una escala y pulsar [Deshacer].

## Repaso final
- ✅ Repaso (`pruebaRepaso`, 28-dic): 32 puntos; el único que fallaba eran tres pruebas antiguas que esperaban el botón grande y el texto de antes (V129s); puestas al día y en 0 fallos.

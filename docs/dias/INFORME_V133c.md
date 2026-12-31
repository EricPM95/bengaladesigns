# V133c · Un QR para todos, «no cuadra» y «Seguir con 3»

Resumen: hecha. Sin migración. El api-server (8787) no se ha reiniciado: no lo arranqué yo (no hay cambios en el servidor).

Marcas: ✅ hecho y comprobado · 👀 hecho sin ver en pantalla · ❌ no hecho · ❓ duda.

## 1. Un QR para todos, como Design (E2, E3, E4)
- ✅ Una tarjeta tipo billete en la hoja: caras (más de 4, segunda línea dentro), «N PLAZAS», línea de puntos con mordiscos y el QR. Sin papelera en la fila.
- ✅ «La reserva» arriba con el nombre del archivo, el ojo y la papelera. El archivo ya se guardaba desde la V132g; la captura 96 es de algo subido antes.
- 👀 Free Tour sin QR: la misma tarjeta sin QR.

## 2. La hoja «no cuadra»
- ✅ El número se lee del texto del PDF, sin pase; si el papel no lo dice, no se pregunta.
- ✅ Más marcadas: desmarcar ahí mismo, «Quedan 5 · desmarca 2» → «Listo · 3 de 3».
- ✅ Menos marcadas: «Quedan 3 · marca 1», «Añadir a alguien al viaje» y «Seguir con 3».
- ✅ Añadir: nombre y Adulto/Niño/Bebé; entra en el viaje y sale marcado.
- ✅ Lo marcado es el «¿Quién va?» de la reserva.
- ✅ Entradas y ferry. 👀 Excursiones, actividades, autobús y «otra» (mismo código).
- 👀 El precio escrito se reparte entre los marcados.

## 3. Rótulos y precio
- ✅ «Las reservas» / «Reservas · N de M» (comprobado sin pantalla). 👀 En la hoja.
- ❓ En «otra», el precio del papel no se rellena solo, así que no hay nada que partir. ¿Quieres que se lea?

## 4. Pruebas
- ✅ `pruebaV133c` (Roma y Lanzarote, nuestra ruta y «la hago yo»): 58 comprobaciones, 0 fallos. PDF inventados de 3 y 4 personas con 5 en el viaje.
- ❌ No probado con pase, ni el ojo pulsado (solo que está).
- ✅ Añadida a `pruebaRepaso`.

## Pruebas pasadas
`tsc` y `build` bien · `pruebaDestinos` 215, 0 · `pruebaRepaso`, puntos de entradas y billetes: 12 puntos, 0 fallan

## Para volver a mirar en el repaso
- Subir en una entrada un PDF que diga «para 3 personas» con 5 en el viaje.
- Ferry con un solo QR.
- La hoja de una excursión: rótulos «Las reservas».

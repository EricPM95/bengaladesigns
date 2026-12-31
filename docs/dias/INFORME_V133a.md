# V133a · Reservas: cada QR va a SU persona

Resumen: hecha. Sin migración. El api-server (8787) no se ha reiniciado: no lo arranqué yo (no hay cambios en el servidor).

Marcas: ✅ hecho y comprobado · 👀 hecho sin ver en pantalla · ❌ no hecho · ❓ duda.

## 1. El nombre del papel, siempre y gratis
- ✅ El móvil lee, sin pase, el texto del PDF que va junto a cada QR (su página, o su trozo si hay varios): entradas, excursiones, actividades, «otra», tren, autobús y ferry. En avión, el nombre del código.
- ✅ Empareja con el nombre de la app y con el «nombre y apellidos» privado (también el de quien no tiene la app).
- ✅ Sin nombres en el papel: adultos, niños (del mayor al menor) y bebés los últimos.
- ✅ Foto o captura con varios QR: todos a «¿De quién es?». Con uno solo sigue yendo a la fila desde la que se sube.
- ❓ Sin pase, a alguien de fuera del viaje solo se le reconoce el nombre si el papel pone «Nombre:», «Pasajero:», «Titular:»… Si no, ese QR queda sin dueño y sin nombre.
- ❓ «Niño», «Bebé» o «Adulto 2» (nombres de relleno) solo cuentan como nombre tras una de esas etiquetas, porque las entradas suelen poner «Adulto» o «Niño» como tipo.

## 2. «¿De quién es este billete?» (S1-S3) y cambiarlo a mano
- ✅ «1 entrada sin dueño» con su QR y [¿De quién es?] en las entradas.
- 👀 «1 billete sin dueño» en tren, autobús, ferry y avión (mismo código; no lo he mirado en un billete con sueltos).
- ✅ La hoja: la gente («Ya tiene…» en gris), «Otra persona» con nombre y Adulto/Niño/Bebé, y [Guardar · entra en el viaje].
- ✅ Tocar el QR o la fila de una persona abre la hoja; si la otra ya tenía, se intercambian. Tocando ahí el QR sale la tarjeta grande de siempre, que se desliza.
- 👀 Con pase, «PEPE LÓPEZ no está en el viaje · ¿Lo añadimos?» (sale al tocar un billete sin dueño con nombre; no probado con la lectura con IA).

## 3. Pruebas
- ✅ `pruebaV133a` (Roma y Lanzarote, nuestra ruta y «la hago yo», en un viaje sin pase marcado): 47 comprobaciones, 0 fallos.
- ❌ Con pase no se ha probado.

## Pruebas pasadas
`tsc` y `build` bien · `pruebaDestinos` 215, 0 · `pruebaV132c` 19, 0 · `pruebaV132e` 28, 0 · `pruebaV132f` 36, 0 · `pruebaV121b` 0 fallos · `pruebaV124b` bien · `pruebaV129o` 0 fallos. `pruebaRepaso`, solo los puntos de entradas y billetes: fallaba R-E6 por el toque en el QR; arreglado y repetida `pruebaV129o`.

Cambiado en pruebas viejas: V124b sube ahora un PDF (una foto ya no se reparte sola), V132f ya no espera «¿De quién es cada uno?», V129o toca el QR también dentro de la hoja.

## Para volver a mirar en el repaso
- La hoja de una entrada con varias personas: subir un PDF, tocar un QR, pasar a otra persona.
- Tren con un PDF sin nombres y con una captura.

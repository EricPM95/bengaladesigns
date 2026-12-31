# V133b · Niños y bebés, «Ya las tienes» y la excursión

Resumen: hecha. Sin migración. El api-server (8787) no se ha reiniciado: no lo arranqué yo (no hay cambios en el servidor).

Marcas: ✅ hecho y comprobado · 👀 hecho sin ver en pantalla · ❌ no hecho · ❓ duda.

## 1. Niños y bebés en las entradas
- ✅ Los niños y bebés que van cuentan siempre: «Las entradas · 3 de 4».
- ✅ Su fila sin entrada: cara, nombre, «+ Añadir la suya» con contorno y la flecha; fondo blanco como las demás. Los adultos, sin flecha.
- ✅ Al desplegar, «No necesita entrada», sin marcar (también el bebé). Marcada: solo cara, nombre y «Acceso sin entrada»; sin QR ni papelera; «3 de 3».
- ✅ Las filas con QR, con la línea de puntos y los mordiscos (E8).
- 👀 En la tarjeta guardada y en el QR grande, quien no necesita entrada sale con «Acceso sin entrada» y ya no se le pide.
- ❓ Se guarda como una fila aparte de la reserva («sinentrada:»), sin tocar la base de datos.

## 2. «Ya las tienes»
- ✅ [Añadir entrada] abre directamente la hoja de la entrada, sin ventana en medio.
- ✅ [Subir entrada] (antes «Sube tus entradas»).
- 👀 Sin pase lleva candado arriba a la derecha y abre el pase; con pase elige el archivo y la hoja lo lee sola (no probado con la lectura con IA).

## 3. «Añadir tu reserva» de una excursión sin reservar
- ✅ Abre directamente la hoja de esa excursión, sin pasar por RESERVAS (probado llamando a la misma orden que usan los botones).
- 👀 Los botones de DÍAS y HOY (tarjeta de excursión y «Mañana»).
- ❓ En HOY, si aún no hay ninguna excursión elegida, sigue llevando a RESERVAS.
- ❓ He tocado dos líneas de DÍAS (`DayDetailPanel.tsx`), que es la zona del otro Code.

## 4. Pruebas
- ✅ `pruebaV133b` (Roma y Lanzarote, nuestra ruta y «la hago yo»): 43 comprobaciones, 0 fallos. Familia con niño y bebé.
- ✅ Añadida a `pruebaRepaso`.
- ❌ «Ya las tienes» con pase y sin pase por separado: solo se ha probado con el estado de la prueba.

## Pruebas pasadas
`tsc` y `build` bien · `pruebaDestinos` 215, 0 · `pruebaV132c` 19, 0 (una comprobación cambiada: el niño ahora cuenta) · `pruebaRepaso`, puntos de entradas y billetes (11): 10 bien y 1 con dos comprobaciones viejas, puestas al día (`pruebaV129o` y `pruebaV129s`, 0 fallos)

## Para volver a mirar en el repaso
- Una familia con niño y bebé en el Vaticano: marcar y desmarcar, guardar y volver a abrir.
- «Ya las tienes» › [Subir entrada] con y sin pase.
- «Añadir tu reserva» desde DÍAS y desde HOY.

# Informe V130d · El último día

Hecho en la copia aparte. No se ha tocado `reservas/*`. No se ha abierto ningún `.env` y ninguna prueba ha tocado producción. Sin migración.

## Punto por punto

### 1. Con pase, el último día vacío se prepara solo
- ✅ HECHO · DÍAS: al poner la vuelta con el último día vacío, se prepara solo, sin mover nada de otros días, con el aviso de arriba «Hemos preparado tu último día», sin [Deshacer]. No sale en Reorganizar ni en «¿Adaptamos tus días?».
- 👀 HECHO SIN VER EN PANTALLA · «Si ALGUIEN del viaje tiene el pase»: está en el código, pero no lo he podido probar con dos cuentas. Necesita que se reinicie el servidor de la app.
- 👀 HECHO SIN VER EN PANTALLA · Con paradas ya puestas, se sigue preguntando como antes (no he cambiado ese camino).

### 2. La tarjeta «Tu último día, a tu manera», con y sin pase
- ✅ HECHO · DÍAS: la misma tarjeta con y sin pase (con pase, sin el bloque azul). Si el día ya trae paradas, va debajo.
- ✅ HECHO · La frase nueva: «…Para llegar con 2 horas de margen, el día es tuyo hasta las…».
- ✅ HECHO · [Añadir lugares] se queda; en lugar de [Explorar], «Lo que te quedó por ver · Lo que dejaste pendiente».
- ✅ HECHO · La hoja: «Tienes hasta las…», hasta 5 sitios con foto y motivo, [+] → «✓ Añadido».
- 👀 HECHO SIN VER EN PANTALLA · La hoja vacía («Lo has visto todo»): la cuenta está probada, el dibujo no lo he visto.
- ❓ DUDA · Como imprescindible cuento los sitios de primer nivel del destino que no están vistos ni puestos en un día que aún quede. ¿Es lo que querías? En un viaje recién creado casi siempre salen solo los pendientes, porque los imprescindibles ya están en la ruta.

### 3. Pruebas
- ✅ HECHO · Roma y Lanzarote, «nuestra ruta» y «la hago yo», con y sin pase (`pruebaV130d`).
- ❌ NO HECHO · Dos cuentas a la vez (una con pase y otra sin él): las pruebas no tienen dos cuentas de verdad. Hay que mirarlo en el móvil.

## Pruebas pasadas
`tsc`, `npm run build`, `pruebaV130d` (0 fallos), `pruebaDestinos` (215, 0 fallos), `pruebaV103e` (80), `pruebaTanda10S11_C` (45) y `pruebaRepaso` (31 puntos, 0 fallan).

`pruebaV113o` tiene 1 fallo («Ver cómo» en Lanzarote no encuentra un caso que enseñar); no tiene que ver con el último día.

## Para volver a mirar en el repaso
- DÍAS, el último día: la tarjeta, la hoja nueva y el preparado al poner la vuelta.
- En Lanzarote la hora «hasta las…» sale distinta con pase (13:45) y sin él (15:45): con pase cuenta devolver el coche, como antes.

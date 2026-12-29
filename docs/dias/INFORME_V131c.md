# Informe V131c · Hojas de reserva: sin etiqueta ni línea del reparto

## 1. Fuera la etiqueta «Va a la cuenta común»
- ✅ HECHO — En todas las hojas de reserva ya no sale la caja de debajo del precio («Va a la cuenta común» ni «Va a Mi cuenta»). Todas usan la misma pieza (`BloqueDinero`).
- ✅ HECHO — Igual en Todo junto, Cada uno lo suyo y Por parejas, y viajando solo.

## 2. Fuera la línea del reparto bajo el precio
- ✅ HECHO — Fuera «50 € cada adulto · va a la cuenta común», «cada uno», «Pagado por…», «Pagaste tú» y «Solo entre los que van.».
- ✅ HECHO — En la hoja quedan el precio, «¿Quién va?» y «¿Quién lo ha pagado?» (este, fuera en «Todo junto», como ya hacía).

## 3. Pruebas
- ✅ HECHO — Vuelo, alojamiento y entradas abiertos en pantalla, con un niño y de amigos, con los tres modos, en Roma y Lanzarote, «nuestra ruta» y «la hago yo» (`pruebaV131c`, 72 comprobaciones, 0 fallos).
- 👀 HECHO SIN VER EN PANTALLA — Tren, autobús, ferry, coche, excursiones, Free Tour, seguro y «otra»: usan la misma pieza, pero no he abierto su hoja en la prueba.
- ✅ HECHO — Los dos puntos en `pruebaRepaso` (R-V1 y R-V2).

## Comprobaciones
- `pruebaRepaso`: 67 puntos, 0 fallan. `tsc` sin errores, `npm run build` bien, `pruebaDestinos` 215 comprobaciones, 0 fallos.
- Dos pruebas viejas puestas al día (pedían la línea quitada). Sin migración.
- La batería completa no se ha pasado: la pasa el segundo Code.

## Para volver a mirar en el repaso
- Las hojas de reserva con precio: vuelo, hotel y entradas (y coche y «otra», que no he abierto).

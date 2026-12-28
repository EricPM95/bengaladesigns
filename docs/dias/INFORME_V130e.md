# Informe V130e · Las hojas con el teclado abierto, hasta arriba

Hecho en la copia aparte. No se ha abierto ningún `.env` y ninguna prueba ha tocado producción. Sin migración.

## Punto por punto

### 1. La hoja se estira con el teclado
- 👀 HECHO SIN VER EN PANTALLA DE IPHONE · Con el teclado abierto, las hojas de abajo llegan hasta casi arriba (8 puntos de aire), en todas, desde la pieza común. Probado en el motor de Safari con el teclado **imitado**; el de verdad solo lo puede mirar Eric.
- ✅ HECHO · Se mantiene lo de la V114b (el campo a la vista y el hueco de la barra de Safari).
- ✅ HECHO · La rueda de la hora no se ha tocado.
- ❓ DUDA · Las ventanas pequeñas centradas (no son hojas de abajo) se quedan como estaban, sin estirar. ¿Te vale?

### 2. Pruebas
- ✅ HECHO · WebKit 390×844 y 375×667: Tren, Entrada, Tu vuelo, Tu alojamiento (y coche, ferry y «otra»).

## Pruebas pasadas
`tsc`, `npm run build`, `pruebaV108e webkit` (141 bien, 0 mal, en 390×844 y 375×667), `pruebaV114b` (0 fallos), `pruebaDestinos` (215, 0 fallos) y `pruebaRepaso` (31 puntos, 0 fallan).

## Para volver a mirar en el repaso
- En el iPhone: escribir en Tren, Entrada, Tu vuelo y Tu alojamiento, y ver que la hoja sube hasta arriba y el campo se ve.

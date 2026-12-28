# Informe V130f · Personas: el color de los niños, «N1, N2» y «Va sin la app»

Hecho en una copia aparte. No se ha abierto ningún `.env` y ninguna prueba ha tocado producción. Sin migración.

## Punto por punto

### 1. Respuestas de Eric a tus dudas de la V130b
- ✅ HECHO · **Niño o niña:** la app no pregunta; todos los niños van en verde pastel (`tonoDePersona`). El adulto que iba en verde claro pasa a lila, para que el verde sea solo de los niños.
- 👀 HECHO SIN VER EN PANTALLA · Ese mismo verde sale también en «¿Quién va?».
- ✅ HECHO · **Dos niños sin nombre:** «N1» y «N2» en el círculo (Personas del viaje). Con un solo niño sin nombre, sigue «N».
- ✅ HECHO · **«Va sin la app»** vuelve al menú de una persona «por completar» que aún no lo está, también adultos. Quien se marca no recibe [Invitar] y nadie ocupa su sitio.
- ✅ HECHO · La niña perdida del viaje de prueba la vuelve a añadir Eric a mano (no hay nada que hacer en el código).

### 2. Pruebas
- ✅ HECHO · Viaje en familia (2 adultos y 2 niños) y un abuelo: caras, menú y «Va sin la app»; la otra cuenta entra y ocupa un adulto, y no puede ocupar el sitio de quien va sin la app. Roma y Lanzarote, «nuestra ruta» y «la hago yo», con y sin pase.
- 👀 HECHO SIN VER EN PANTALLA · La otra cuenta está imitada en la prueba: no se ha probado con dos móviles de verdad.

## Cosas a saber
- ❓ DUDA · Dentro de las tarjetas de RESERVAS los círculos tienen sus propios colores (no verde) y no los he tocado, porque esa carpeta es del otro Code. Allí, dos niños sin nombre **con la misma edad** pueden salir los dos como «N1». ¿Que lo iguale el otro Code?

## Pruebas pasadas
`tsc`, `npm run build`, `pruebaV130b` (cuentas y pantalla, 0 fallos, con y sin pase), `pruebaDestinos` (215, 0 fallos) y `pruebaRepaso`: 30 de 32 a la primera; los 2 que faltaban (F2 y F3) exigían los colores azul y rosa y el menú de tres filas, que Eric ha cambiado. Puestos al día, F1, F2 y F3 pasan (0 fallan).

## Para volver a mirar en el repaso
- Perfil / «Personas del viaje»: las caras y el menú de una persona «por completar».
- «¿Quién va?» en una reserva con niños.

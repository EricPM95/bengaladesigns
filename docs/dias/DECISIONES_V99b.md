# V99b · Mis viajes, una sola ficha y el exclusivo en pequeño

## 1. El botón de logros de Mis viajes
- **Qué pasaba (comprobado con los datos reales, solo lectura):** el botón mandaba `route.id` (`route-roma-…`, el del móvil). El servidor solo conoce el id de la fila guardada: contestaba `ok:false, motivo: viaje_sin_fechas` (el mismo motivo para «no existe»), tres veces seguidas, y salía [Reintentar]. Con el id de la fila, Roma y Lanzarote contestan `ok`.
- **Arreglo:** la traducción está en un solo sitio (`llamar`, con `src/lib/idDeViajeEnLaNube.ts`) y vale para todas las llamadas de logros. El mismo fallo afectaba a «Lo que ganaste en este viaje» (salía vacío), a «viaje acabado» (los km no se daban por ese camino) y a las fotos mandadas desde la tarjeta de HOY y desde «Tus recuerdos».
- El servidor distingue ahora `viaje_no_encontrado`, `viaje_sin_fechas` y `destino_sin_logros` (en `estado` y `resumen`); la app no reintenta y dice cuál. Textos nuevos, para revisar: «Este viaje no tiene fechas», «No encontramos este viaje en tu cuenta», «Este destino aún no tiene logros».
- Visto de paso, sin tocar: hay dos filas guardadas del viaje de Roma 1-4 dic (mismo `route.id`).

## 2. Una sola ficha
- La ficha vieja era la hoja «cómo conseguirlo» de «Mi colección» (`ComoConseguirlo`): **quitada**. Ahora todo hueco abre `FichaHoja` (la de «Todos mis logros»). Lo que decía (cómo se consigue y el avance) está en la ficha.
- Exclusivos: todos los toques que hay en el código (vitrina, lista, Perfil, Resumen del viaje) abren `FichaAzul` completa. La única pantalla sin pastilla, filas ni botones es la animación (al ganarlo y en [Volver a ver]), que es así por diseño. **Pendiente de Eric:** si era otra, desde dónde la abrió.
- `FichaDeLogro`: si lo guardado en el móvil aún no tiene ese logro, lo vuelve a pedir; mientras no hay datos, la pantalla de carga.

## 3. El exclusivo en pequeño y la chapa
- **No se ha podido reproducir** el octógono vacío: en WebKit de Playwright (Windows, iPhone emulado) Primeras huellas se ve entero. Ese WebKit no usa el compositor del iPhone.
- Arreglo preventivo, sin poder confirmarlo: el dibujo (siluetas y rótulo) de los 5 exclusivos va en su propia capa (`translateZ(0)`). **Eric tiene que mirarlo en su iPhone.**
- Chapa «PRUEBA» para un administrador sin número (Primeras huellas) y «PRUEBA» en la fila «Nº» (Edición Cero: su dibujo no tiene chapa). Cuesta una lectura de la cuenta, solo cuando falta el número.
- Visto de paso, sin tocar: en WebKit las monedas grises de «Las 7 maravillas» (vitrina) se ven con el texto al revés (la cara de atrás).

## Pruebas
- `pruebaV99b` (código, app en Chrome a 390 px y WebKit). Los viajes de Roma y Lanzarote y el id desconocido se prueban ahí, con datos inventados de la misma forma (no se ha cambiado `pruebaV99`).
- `pruebas8c/destino.mjs` al día: fuera las 3 comprobaciones de la hoja «cómo conseguirlo».
- Capturas en `docs/dias/V99b_capturas/`.

# Informe V129v · [Solo el mío] ya llega al grupo

No hace falta migración.

**La causa:** al pulsar [Solo el mío], el móvil borraba tu fila en la nube y la volvía a escribir con «no voy» casi a la vez. Si el borrado llegaba el último, los demás no se enteraban. Además, el resto de móviles no quitaba del reparto a quien había dicho que no.

## 1. El fallo (repaso de Eric, 28-dic 20:45)
- ✅ HECHO — Reproducido en `pruebaV129v` (borrado más lento que la escritura) y arreglado.

## 2. Lo que debe pasar
- **[Solo el mío] saca a esa persona para TODOS:** 👀 HECHO SIN VER EN PANTALLA en dos aparatos reales. Las escrituras de cada fila van en orden y quien ha dicho que no sale del reparto en todos los móviles (vuelo y hotel; coche, entradas y excursiones ya lo hacían). Probado con dos cuentas simuladas en el mismo navegador.
- **Las demás papeleras:** ✅ HECHO en vuelo, hotel y entrada (con prueba). 👀 HECHO SIN VER EN PANTALLA en tren, bus y ferry (usan el mismo código que el vuelo) y en coche y excursiones (misma escritura en orden, sin prueba nueva). En el seguro no he cambiado nada: quien solo «Recomienda» no tiene ahí papelera.
- **Volver a subir la reserva:** ✅ HECHO en el vuelo, desde «Subir reserva», desde la hoja del vuelo y desde la hoja de quien va aparte: entra otra vez y sale «Ya vas en el vuelo de ERIC». Hotel, coche y entradas ya lo hacían desde la V129q (no los he tocado).
- **La misma reserva estando ya dentro:** ✅ HECHO en el vuelo: «Esta reserva ya estaba en tu viaje.». ❓ DUDA — en el hotel hoy dice «Ese alojamiento ya estaba: no se repite», y sobre una entrada ya guardada dice «Actualizado con el papel». No los he cambiado: ¿quieres ahí la misma frase que en el vuelo?

## 3. Un texto
- **La pregunta nombra solo a quien compró:** ✅ HECHO en el vuelo (probado), 👀 HECHO SIN VER EN PANTALLA en hotel y coche. En entradas y excursiones no he cambiado nada.

## 4. Pruebas
- `pruebaV129v` (nueva): ✅ HECHO — 45 comprobaciones, 0 fallos. Roma y Lanzarote, «nuestra ruta» con pase y «la hago yo» sin pase.
- `pruebaV129o` (187), `pruebaV129s` (199), `pruebaV129t` (51), `pruebaV129q` (14): ✅ HECHO — 0 fallos. También `pruebaV129u` (68) y `pruebaV125d` (41).
- `pruebaRepaso`: ✅ HECHO — 32 puntos; falló 1 (V125d), que era el cambio usando un momento las filas guardadas de antes. Protegido (solo se aplican las filas del viaje abierto) y `pruebaV125d` repetida: 0 fallos. En `pruebaV125d` he cambiado el montaje para que borre las filas del caso anterior antes de poner la ruta.
- `pruebaV120c` (99, 0 fallos): ✅ HECHO. `pruebaV120d` falla en lo que pide «sin Más datos»: es de la V129u (se plegó «Más datos» en hotel y coche), no de esta tanda; la pondré al día con la batería.
- `tsc`, `npm run build`, `pruebaDestinos` (215, 0 fallos): ✅ HECHO.
- Batería completa: ✅ se vuelve a lanzar después de subir; su informe va aparte.

## Para volver a mirar en el repaso
- Con dos aparatos: [Solo el mío] en la ida desde el ordenador y mirar en el móvil la fila, «N de 2», «¿Quién va?» y el precio.
- Volver a subir la misma reserva de vuelo.
- La pregunta «¿Vas en los mismos vuelos que ERIC?».

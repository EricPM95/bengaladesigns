# Decisiones de la V103d (13-dic)

## 1. «Añade tu…» lleva a su bloque de RESERVAS
- Fallaban dos: el coche/camper de DÍAS («Añade tu vehículo de alquiler» abría una hoja suelta) y el de HOY «Pon tu alojamiento para volver con un toque» [Añadir] (abría la hoja «Tu alojamiento»). Los dos van ahora a RESERVAS, a su bloque abierto y a la vista.
- Se queda la hoja de siempre en DÍAS solo cuando el viaje NO tiene bloque «Coche» en RESERVAS (autocaravana en un destino que no es de coche, varios destinos, invitado de un viaje compartido): si no, el botón no llevaría a nada.
- Ya iban bien: el alojamiento de DÍAS, el billete de HOY y DÍAS («Añade tu tarjeta de embarque»), «Añade tu vuelo de vuelta».
- NO se han tocado (abren la hoja de subir o confirmar esa misma reserva, no son recuadros): el icono «+» del código en las tarjetas de llegada y vuelta de HOY, y «¿Ya la has reservado? Añade tu confirmación» de la excursión en DÍAS. Si Eric quiere que también vayan a RESERVAS, se cambian.

## 2. El pin de la excursión
- Un pin en el sitio, del color de su día, con el icono «excursión», sin nombre (al tocarlo no sale nada) y sin línea. Desaparecen la casa de la ciudad y la línea de puntos que salían al abrir el día. Un día de excursión sin excursión elegida sigue como antes (un pin en la ciudad).
- Lanzarote no tenía coordenadas de sus excursiones: se añaden en `data/pipeline_v2/lanzarote.json` (Wikipedia): Caleta de Sebo, La Graciosa 29.2308, -13.5031; Corralejo 28.7315, -13.8688; Isla de Lobos 28.748, -13.822. Los viajes ya guardados las cogen de `public/datos/excursiones.json`.
- En Roma, el mapa general de un viaje con Pompeya o Florencia se aleja más para que se vea el pin (es lo pedido).
- Las excursiones de medio día (día de ciudad) no cambian.

## 3. Recuadros de puntos
- Alojamiento, vehículo y «Añadir día» empiezan donde empieza la tarjeta del día (10 px más adentro); por la derecha, igual. «Lugares pendientes» no es un recuadro de puntos y no se ha tocado.

## 4. La página del destino
- «Lo que te puedes llevar» sale ahora también desde RUTA (antes solo sin viaje). Pide los datos una vez por destino y sesión.
- La línea del pase («Los logros vienen con el Pase …: cada sitio que ves suma.») solo desde RUTA y sin pase; es la línea gris con candado de siempre, pero abre la lista del pase. Con el cobro apagado nadie está «sin pase», así que no sale.

## 5. La maravilla
- Solo donde la hay, según los datos (`sitios.*.maravilla`): Roma sí, Lanzarote no. La pieza es la que ya usa la app (`EmblemaOro`, la de «Una maravilla nueva»). No es un botón.
- El dibujo de Design usa esa misma pieza (`Piezas/Emblema Oro`, coliseo, 120): no hay diferencia (ver `V103d_capturas/design_5_maravilla.jpg` y `despues_5_maravilla_sin_viaje.jpg`). No se gira (su reverso trae una fecha de ejemplo).

## 6. «Sal de tu alojamiento a las…»
- Solo con el alojamiento puesto (el nombre en RESERVAS); la zona sola no basta. Nunca el día de llegada (ahora también sin hora de vuelo: era lo que veía Eric en Lanzarote) ni el de excursión.
- La hoja de la mañana de HOY sigue usando la cuenta por dentro (con o sin alojamiento), para no cambiar cuándo sale.
- La tarjeta «Hoy vuelves a casa» del motor de coche decía «Sal de tu alojamiento a las…» hubiera o no alojamiento: dice «Sal hacia el aeropuerto a las…» (también en los viajes ya guardados).
- Los avisos del móvil no cambian.

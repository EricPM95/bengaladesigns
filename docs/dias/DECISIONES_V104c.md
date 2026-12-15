# V104c · Decisiones

Prueba nueva: `scripts/destino/pruebaV104c.mjs` (Roma y Lanzarote, 390 px; `CAPTURAS=1` deja las fotos en `docs/dias/V104c_capturas/`).

## P1 · El bloque del vuelo y «Llegada a …»
- **A (DÍAS):** `ArrivalReturnBar` (el bloque de llegada y también el de vuelta, que es la misma pieza) pasa al dibujo: franja azul con degradado, círculo con el medio, línea pequeña («LLEGADA · DESDE MADRID») y título grande, y a la derecha el botón blanco «+ Vuelo». Con la hora puesta, la pastilla verde; sin botón (coche), la flecha. Solo se usa en DÍAS.
- **B y C:** `ArrivalReturnSheet` ya no lleva el mapa de arriba: es una **pantalla completa** (`[role=dialog][aria-modal=true]`, fondo crema), con «LLEGADA · SÁB 17 OCT» y la **cruz a la derecha** (`CruzDeHoja`), el título, la reserva en su cuadro de rayas con el botón azul «+ Añadir vuelo» / «Editar», y las pestañas Resumen / Traslados / Tips. Los **datos no se han tocado** (siguen saliendo de `data/dias/<destino>/_llegada.json`, cada destino con sus aeropuertos y traslados). Se quitaron el mapa, el cálculo de sus marcadores y el mapa pequeño de la ficha (`mapaDeLaFicha`), que ya no se pintaba.
- **«Traslados» solo sale donde los datos traen un traslado privado** (Roma y Lanzarote hoy solo tienen «Resumen» y «Tips» en el viaje de pruebas sin pase): sección sin dato, no sale. El dibujo la enseña siempre; no se ha inventado nada para rellenarla.
- Se queda igual (el dibujo no lo enseña): «Con tu vuelo estarás libre hacia las…», «¿Llegas por otro sitio? Ver …» y todo el contenido de la ficha de pago.
- `ArrivalDetailSheet` (la ficha vieja con mapa) sigue en el código pero ya nadie la abre (`arrivalSheetOpen` nunca se pone en verdadero): no se ha tocado.

## P2 · Tarjeta de embarque con candado sin pase
- `BilleteDeVuelo` (DÍAS y HOY): sin pase, el pie sale en gris suave con el candado pequeño (`CandadoRedondo`, el de siempre) en lugar del «+»; con pase o con el cobro apagado, como hoy.
- `IconoDeDocumento` (el QR/documento de arriba a la derecha de las tarjetas): sin pase lleva el candado en lugar del «+». Es la pieza común, así que lo mismo pasa con **billetes de tren, bus y barco, y también con entradas, excursiones, alojamiento y coche** (todo documento es del pase). Quien tenga pase no ve ningún cambio.
- Al tocar: la página del pase, como ya hacía (V103h).

## P3 · «Añadiendo al …»
- `PlaceExplorerScreen` recibe `aireArriba`: 22 px (o la zona segura + 10) encima del título en vez de 4, y la cruz de la izquierda de 36 px en vez de 42. Solo cuando se añade a un día (`AddToTripScreen`). Fuera la línea del destino de debajo del título en ese caso; sin día («Añadir a tu viaje») se queda como estaba.
- 🟡 Con el nombre largo del día el título sigue cortándose con «…» (es lo de siempre: una sola línea).

## P4 · «Roma / Excursión» dentro de la cabecera
- `TarjetaDeDia` recibe `interruptor`: con el día **abierto** va dentro de la cabecera, debajo de «Día de excursión · 13 h», con margen (14 px por encima y 15 px de aire hasta el borde); **plegado** sigue debajo de la tarjeta, a la vista, como hoy. Los iconos y todo lo demás (la tarjeta de la excursión, el resto del día) se quedan igual. Un toque en el interruptor no pliega la cabecera.

## P5 · «Quitar esta excursión»
- Fuera la ventana de confirmar (`ConHojaDeEliminar`). Se quita al momento y sale el aviso de abajo **«Excursión quitada: {nombre} · Deshacer»** (`withUndo`, la misma pieza que al quitar una parada). **Deshacer** devuelve el día tal cual estaba, con su excursión.
- **La reserva guardada no se borra** (comprobado). Antes el botón NO salía si la excursión tenía reserva; ahora sale siempre (el encargo dice que la reserva se queda, así que hay que poder quitar la excursión). La reserva sigue en RESERVAS.
- También en la excursión de medio día de un día en blanco (mismo texto, misma pieza).
- Quitado de `ExcursionBlocks.tsx`: la hoja «Se quitará de este día y no se puede deshacer.».

## P6 · Cifras en los días hechos a mano
- La causa: la cabecera solo pintaba las tres cifras con `showsRoute`, y un día `manual` («Día ejemplo», «Crear la ruta yo mismo») no lo es. Ahora también salen en `dayType === 'manual'` con al menos una parada. Con 0 paradas no sale. Se recalculan en cada cambio (añadir, quitar o mover una parada), comprobado en la prueba. Vale para Roma y Lanzarote y para una ruta con `planMode: 'manual'`.
- 🟡 Un día a mano en Lanzarote cuenta «km a pie» (no es un día en coche: no lleva motor de coche).

## Pruebas viejas actualizadas
Ninguna ha hecho falta (mira el informe).

## Dudas para Eric
- «Traslados» solo sale donde hay traslado privado en los datos. ¿Quieres que salga siempre, aunque sea con otro contenido (p. ej. los traslados públicos)? Habría que escribir datos.
- ¿El candado del QR sin pase también en entradas, excursiones y alojamiento (hoy sí, por ser la misma pieza)?
- No hay capturas «antes» (no las pidió nadie más allá del dibujo de Design); el dibujo está en `design_v104.zip`.

# DECISIONES V104f

## P1 · Horario de la ficha (Design «Horario de la ficha» A, B, C)
- Caja «Abre todos los días · EN TU VIAJE · INVIERNO/VERANO» con ABRE/CIERRA grandes, «Última entrada a las…» y pastilla verde «Abierto a la hora de tu visita» solo si la hora de la visita cae dentro. Doble horario: filas MAÑANA / CERRADO / TARDE. Debajo, la otra temporada («En verano abre de 08:30 a 19:15»); si es igual todo el año, no sale.
- Notas con icono y color, de los datos (`src/lib/notasDeHorario.ts`): «Fechas cerrado» (rojo), «Entrada gratis» (verde), «Bueno saber» (azul). Sin dato, no salen.
- Fuera: el horario repetido, «orientativos — verificar antes de visitar» y «pueden cambiar según temporada».
- Piezas: `FichaPiezas.tsx` (`FichaHorario`, `CajaDeHorario`). Cálculo en `StopDetailSheet.tsx`; `otraTemporadaEnPalabras` en `shared/routeEngine/horarioDeLaFecha.js` (la función vieja `textoDeLaOtraTemporada` se queda: la prueba V103k la usa).
- **Se mantiene aunque el dibujo no lo enseñe (V46):** los avisos rojos y el gris de la parada (`hoursWarning`, `seasonNotice`, `closedNotice`). Pregunta para Eric: ¿se quedan?
- **Sin comprobar:** la rama «pago + hora» de `FichaResumen` no se ha rehecho. En el navegador, la ficha se vio en Lanzarote; en Roma el clic de la prueba no abrió la ficha (se mira por código y con las funciones puras).

## P2 · Eliminar viaje (Design «Eliminar viaje» A)
- Dos cajas: «Se borra para siempre» (rojo, con ✕) y «No se borra» (verde). Sin fotos no sale la línea de fotos ni el botón «Guárdalas antes en tu galería». Con el cobro apagado no sale la línea del pase. Invitado («Salir de este viaje»), «Estás de viaje ahora mismo», el avance al guardar fotos y [Deshacer] se mantienen.
- **No se ha tocado qué se borra** (`lib/eliminarViaje.ts`). Pregunta para Eric: la línea «Tu Pase {destino}, si lo tienes» es texto nuevo del dibujo; se ha comprobado que el pase no se borra con el viaje por el código actual, pero conviene que lo confirme él.

## P3 · «Llegada a {destino}» y «Traslados»
- Tarjetas por dentro: «Nuestro consejo», «Desde {punto} · N km al centro», una tarjeta por opción (precio a la derecha, «★ EL MÁS CÓMODO»), estación con las líneas de metro de su destino, consigna.
- **«Traslados»**: solo sale si el destino tiene un traslado privado de Civitatis, y el que se ofrece es SIEMPRE el de Civitatis con nuestro enlace de afiliado. Ningún nombre de empresa en el texto del viajero.
- **Hoy en Roma y Lanzarote:** antes, ninguno de los dos tenía la pestaña (no había dato fijo; el enlace de la API solo existe con la API de Civitatis encendida y Lanzarote ni siquiera tiene `data/civitatis/lanzarote.json`). Ahora sí en los dos, con datos fijos comprobados el 15-dic en las páginas de Civitatis: Roma (nota 9,1 · 35.958 opiniones; puntos FCO y CIA) y Lanzarote (9,4 · 2.002 opiniones; punto ACE). Son notas del destino, no de cada aeropuerto. Sin precios (no se inventan). El puerto de Civitavecchia NO se ha marcado (sin comprobar).
- Datos nuevos en `data/dias/<destino>/_llegada.json`: `traslado_privado` y `traslado_civitatis` por punto. Un destino nuevo los añade solo si Civitatis tiene su página.

## P4 · EXPLORAR
- La primera pantalla no lleva mapa (solo las tarjetas de categorías). La del mapa: fuera la línea «ATRACCIONES/MIRADORES», nombres de 20 px (antes 18), y el mapa se encuadra en el núcleo del destino (`src/lib/encuadreDeDestino.ts`, deja fuera lo que está lejos de la mediana).
- **Sin comprobar con Mapbox real** (claves falsas): el encuadre se mira por código y con la función pura. «Añadir parada», «Añadiendo al día…» y HOY usan la misma pantalla: no se han tocado sus rutas de entrada; la prueba V104c los cubre.

## P5 · Lo que te puedes llevar, actividades y alojamientos
- Nuevo `GET /api/logros/destino-base` (sin cuenta ni base de datos: la base del destino con nada ganado; 5-7 KB; solo existe cuando los logros están activos en el servidor, como el resto). La app lo guarda en el móvil 24 h (`src/lib/guardadoEnElMovil.ts`) y lo pide por adelantado al abrir el viaje (`RouteView`). La página de actividades y alojamientos igual, 12 h.
- Reintentos (`src/lib/pedirConReintentos.ts`): 5 intentos con esperas de 2, 6, 20 y 60 s, solo con la pantalla visible, sin bucles; si el servidor dice que no hay, no insiste. Cada petición lleva su comentario V36 (cada cuánto / cuánto baja).
- `/api/destino-pagina` ya no contesta «ok» con listas vacías ante un fallo (devuelve error): antes el móvil guardaba «no hay nada» para toda la sesión.
- Mientras llegan los datos, cada sección reserva su hueco (`data-hueco-que-llega`).
- **Tiempos medidos:** el servidor responde en 1-17 ms (destino-base 1 ms; destino-pagina de Roma 17 ms, 8,5 KB). Lo que cambia es el viaje de red y la sesión: antes cada apertura de la página hacía la petición con sesión y base de datos; ahora, con lo guardado, sale en el primer cuadro (medido en el navegador: 1-3 ms desde memoria/guardado). Antes (código viejo): una petición por apertura de sesión, sin reintento y sin guardar. No se pudo medir contra el servidor de producción.

## P6 · Interruptor «{Destino} / Excursión»
- Causa: el cambio rehace los días con ids nuevos y el «día abierto» (`activeDayId`) apuntaba al id viejo: el día se cerraba. Ahora `useInterruptorUiStore` anota el número de día, y al cambiar la ruta reabre el día que ocupa ese sitio, sin desplazar la lista (`sinDesplazarA` en `DayList`). Probado en Roma y Lanzarote (día de prueba con excursión): el día no se cierra ni un instante y el modo cambia de verdad.

## Pruebas
- Nueva: `scripts/destino/pruebaV104f.mjs` (64 comprobaciones, 0 fallos; `SIN_NAVEGADOR=1` corre solo las 35 sin Chrome).
- Pruebas viejas que podían esperar lo de antes: ver el informe final (resultado de cada una).
- Ya fallaban antes: pruebaTanda6g (44), V103d y Tanda10G (necesitan Mapbox real), V87, Civitatis1, 6z3, Tanda 7 mover C11, 10N5_pase, V42.
- No se usó `PERMITIR_SUPABASE_REAL`. Sin migraciones.

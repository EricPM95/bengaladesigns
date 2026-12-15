# DECISIONES V104g (15-dic) · el transporte entre paradas (regla final), los números, el hueco, «Actividades» y «Lo que te puedes llevar»

Todo vale para TODOS los destinos. Capturas a 390 px en `docs/dias/V104g_capturas/` (`scripts/destino/capturasV104g.mjs`); prueba: `scripts/destino/pruebaV104g.mjs` (38 comprobaciones).

## 1. El transporte entre dos paradas (corrige la V104a)
La regla vive en UN archivo, `shared/routeEngine/opcionesDeTrayecto.js › opcionesDelTrayecto({ andando, transito })` (la primera opción de la lista es la de por defecto):
- **Menos de 15 min andando:** solo andando (sin hoja, sin flecha).
- **15 min o más y hay metro, bus o tranvía:** se enseña SIEMPRE en la línea, tarde más o menos que andar.
- **21 min o más andando y el transporte tarda MENOS:** va DELANTE (por defecto): «🚇 A · 17 min · o 🚶 50 min». Si tarda lo mismo o más (o andas menos de 21), va detrás: «🚶 17 min · o 🚌 40 · 64 · 20 min».
- **Fuera el taxi entre paradas** (línea y hoja, DÍAS; HOY solo da andando o coche y no cambia). **El taxi del aeropuerto de «Llegada a…» se queda** (`fichaLlegada.ts`, `arrivalReturn.ts`: no se ha tocado).
- **Si el viajero elige otra cosa en la hoja, se queda lo que elija** (`modeOverrides`; sin elección manda la primera opción).
- Código: `StopConnector.tsx` (una línea, la otra opción con «· o»; el tiempo andando lleva sus km solo cuando va sola), `TransportModeSheet.tsx` (sin cambios de código: ya pintaba lo que le llegaba, ahora sin taxi), `mockDayDetail.ts` (`refineConnectorWithRealDistance`: **ya no pide el coche a Mapbox**, una petición menos por trayecto de 15 min o más —V36, ahora ~1 KB y una sola—; `conTramoEscrito` recibe la ciudad), `DayDetailPanel.tsx`, `legLabel.ts` (solo el comentario).
- **Los tramos escritos como taxi** (Roma): ya no salen como taxi. Pasan a transporte público si hay una línea de verdad entre los dos sitios (`shared/routeEngine/transitLines.js`, las líneas que ya había: no se ha inventado ninguna) y, si no, a solo andando. Lo escrito que sí es transporte público (Bus 23, Metro B) se sigue enseñando. **No se han editado los datos** (`data/dias/roma/listas.json` sigue con sus 54 `taxi` en los «traslado»): el cambio está en lo que se enseña, para todas las rutas ya creadas y las nuevas.
- Medido con la función real sobre 200 rutas de Roma y Lanzarote: 193 tramos con tramo escrito, 153 escritos como taxi → **14 pasan a transporte público y 138 a solo andando**; ningún taxi se ofrece; ningún trayecto de menos de 15 min ofrece otra cosa.
- **Lanzarote** (todo en coche): 0 tramos con tramo escrito, 758 tramos de coche del motor; no cambia nada (el conector de coche, `FilaCoche`, no pasa por esta regla).
- Código que se queda sin llamar: `taxiEsFiable`, `estimarTaxiMin`, `TAXI_*` (por si el taxi vuelve; apuntado en la cabecera del archivo). Quitado: el parámetro `taxi` y `taxiEscrito` de `opcionesDelTrayecto` y el taxi de la hoja.

### La pregunta abierta de la V104a (minutos del taxi/bus escritos que cuenta el motor en el horario) — 🟡 sigue abierta, con datos
El motor (`listasTrip.js › transitMin`) sigue contando en el horario los minutos del tramo escrito (taxi: metros/350 + 6, mínimo 8; y el «más de 25 min andando → taxi» de `andar_max_min`). **No se ha tocado el motor** (cambiaría las horas de todas las rutas y todas las pruebas de rutas; es otra tanda). Lo que ahora se enseña en la línea no siempre coincide con lo que el horario supone: de 144 taxis escritos con 15 min o más andando, el motor cuenta **12 min** (mediana) y la línea enseña **38 min** (mediana: andando o la línea de transporte); 143 de ellos con más de 5 min de diferencia. Es decir, las horas de las paradas suponen un taxi que ya no se ofrece.
**Pregunta a Eric:** ¿el motor debe contar el transporte público (cuando hay línea) o el andando en esos tramos, y que las horas cuadren con lo que se ve? Hay que mirar con `pruebaV100_rutas` que los días sigan cabiendo.

## 2. Los números de las paradas desordenados — 🔴→✅ causa encontrada
**Causa:** el número de cada parada se sacaba ordenando por la HORA (`numberedStopsOf`, `stopKind.ts`) y las tarjetas salen en el orden de la LISTA del día. Al colocar una reserva sin pase (`colocarEnSuHora`, V103j) lo que iba delante de una parada de hora fija (otra reserva o el Free Tour) se corre hacia más tarde para no montarse, pero se queda delante en la lista («las demás mantienen su orden»): con la hora pasada de la de la parada fija, el orden por hora y el de la lista dejaban de coincidir (Free Tour 10:00, Museos Vaticanos corridos a las 12:35, Coliseo reservado a las 11:00 → 1, 3, 2). Reproducido con la función real (`scripts/destino/_v104g_repro_numeros.mjs`): 24 de 294 combinaciones de dos reservas dejaban la lista con horas cruzadas.
**Arreglo:** el número sale del orden de la lista (`numberedStopsOf = day.stops.filter(isNumberedStop)`), el mismo de las tarjetas, el mapa (pines y línea) y HOY (todos pasan por esa función): vale para reservas, mover, arrastrar y descanso, sean cuales sean las horas. Antes de este cambio el orden por hora solo coincidía con la lista porque las horas se recalculaban en el mismo orden.
🟡 Lo que NO cambia: con una reserva sin pase puede quedar una parada con una hora anterior a la de la de delante en la lista (el 2.º de «12:35 Museos / 11:00 Coliseo»): es la regla de la V103j («nada se reordena ni se quita») y la decisión de Eric. Si quiere que además el orden de las tarjetas siga la hora, es otra decisión (mover paradas al reservar).
- Efecto en HOY: la «parada siguiente», los avisos de cerca y los Vistos usan la misma lista; con las horas cruzadas siguen el orden de las tarjetas (lo que se ve en DÍAS).

## 3. El hueco entre el bloque del vuelo y «Mañana»
Eran 52 px (los 12 entre bloques + los 40 de encima de cada franja); los demás bloques, 12. La PRIMERA franja del día ya no suma sus 40 px (`PeriodHeader primero`): ahora 12 px, como los demás bloques. Las franjas de después (Tarde, Noche) conservan sus 40. Captura: `hueco_vuelo_y_manana.jpg`. 🟡 Sin vuelo, bajo las cifras del día, «Mañana» también queda a 12 px (antes 12 + 40).

## 4. «Actividades» de Roma
`data/dias/roma/_actividades.json › orden_actividades`: Coliseo (con el Foro, la misma entrada) → Museos Vaticanos → Free Tour → Panteón → Galería Borghese → Castillo de Sant'Angelo; detrás, lo demás como estaba (Pompeya, Altar de la Patria). `server/paginaDestino.js` lee también esa lista (antes solo la de `_civitatis.json` o la de `excursions` del JSON del destino; el mecanismo `ordenarActividades` es el mismo). **Hoy salen 4 de las 6:** Galería Borghese y el Castillo de Sant'Angelo no tienen entrada con enlace guardado (no salen en «Actividades»); en cuanto la tengan, entrarán en su sitio. Lanzarote, igual que antes (comprobado). **Cuando tengamos la API real de Civitatis, el orden saldrá de su ranking** y esta lista se quita (apuntado en el propio archivo).

## 5. «Lo que te puedes llevar» como bloque aparte (Design «Maravilla en el destino» › C)
`BloqueConsiguelo` (`LoQueTePuedesLlevar.tsx`): fondo crema dorado en degradado, borde de luz arriba, brillo, tres estrellitas, esquinas de arriba de 36, sombra hacia arriba y se funde con el fondo por abajo; «✦ CONSÍGUELO VIAJANDO ✦» con sus rayas y el título centrado de 36. **Lo de dentro no se ha tocado** (medallas de 92, maravilla de 120, colecciones de 84, emblemas de 66; Lanzarote, sin maravilla): medido en la página, las mismas cajas de 342 px de ancho. La línea del pase (solo desde RUTA y sin pase) va dentro del bloque, al final. El hueco de mientras llegan los datos usa el mismo bloque, para que nada salte. No se copian las fotos ni las piezas de Design (eran huecos). Pieza usada: ninguna nueva de botones; solo fondo y marco. No hay botón dorado nuevo.

## Pruebas viejas que esperaban lo de antes
- `pruebaV104a`: esperaba «andando por defecto», «solo lo que tarda igual o menos», el taxi de fiar y el `DEFAULT_MODE`. Actualizada a la regla nueva (31 comprobaciones, 0 fallos).
- (Ver más abajo las que se han pasado y su resultado.)

## Lo que no se ha quitado
Nada que funcionara: los ayudantes del taxi siguen escritos (sin llamar), el taxi del aeropuerto se queda y el orden de las tarjetas no cambia.

## Otras notas
- Servidores: un Vite estable (5173, claves de mentira, `VITE_MAPBOX_TOKEN` falso) y la API (8787, reiniciada con `_reiniciar_api.ps1` por tocar `server/` y `data/`). Sin `PERMITIR_SUPABASE_REAL`. Las rutas de logros no están montadas en desarrollo (sin cuentas ni Supabase): para la captura de «Lo que te puedes llevar» la base del destino la calcula la MISMA función del servidor y la página la recibe por un fetch falso.
- Sin migraciones. Sin consultas nuevas a Supabase (una petición MENOS a Mapbox por trayecto largo).

## Resultado final de las pruebas (V104g)
- 0 fallos: pruebaV104g (38), pruebaV100_rutas (70), pruebaJutrip (130), pruebaV104a (31, actualizada), pruebaV104b (64, actualizada), pruebaV104c (72), V104d (71), V104e (112), V104f (64), V103e (84), V103j (128), V42 (57), V68 (64), V93a (84), V31 (64), Tanda10S10_A (30).
- Pruebas viejas actualizadas: pruebaV104a (taxi y reglas de antes) y pruebaV104b (orden de Roma: Coliseo, Vaticanos, Free Tour, Panteón).
- pruebaV103d: falla en su línea 155 (necesita Mapbox real; ya fallaba antes).
- pruebaV34: 2 fallos en `cortina_temprana` (la cortina «Entrando…» tras la vuelta de Google, V102a). No toca nada de esta tanda; sin revisar si ya fallaba antes.

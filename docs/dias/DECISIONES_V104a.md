# DECISIONES V104a (15-dic) · DÍAS: los trayectos entre paradas y el taxi

Todo vale para TODOS los destinos. La regla vive en UN archivo: `shared/routeEngine/opcionesDeTrayecto.js` (lo usan DÍAS, las pruebas y `legLabel`). HOY no necesita cambio: solo enseña andando o en coche (`trayectoHasta`, `hoyParada.ts`), nunca taxi ni bus.

## 1. Una sola línea
`🚌 40 · 64 · 33 min · o 🚶 33 min · Rutas · + Añadir` (`StopConnector.tsx`, `data-trayecto-linea`).
- Sin la palabra «Bus»/«Metro»/«Tranvía» (el icono ya lo dice) y sin repetir «Metro A» (la fila dice `A · 9 min`; la hoja, título «Metro A» y debajo «9 min»).
- El icono es el de cada clase (`TransitKindIcon`): bus, metro, tranvía. El tiempo andando va con el muñequito, sin paréntesis ni segunda línea.
- A 360 px (menos de 380) solo sale el primer número de línea (`40 · 33 min`); a 390 salen todos. Medido: la línea mide 44 px de alto y no desborda a 390 ni a 360.
- 🟡 Cuando va andando (lo normal) la línea es `33 min · 2.7 km`. Si hay más opciones, lleva la flechita de «abajo» y se abre la hoja; si solo hay andando, no es un botón.

## 2. Qué se ofrece (regla de Eric)
- Menos de 15 min andando: solo andando (sin hoja, sin flecha). Con 15 o más: andando por defecto y, en la hoja, solo lo que tarda IGUAL O MENOS (el bus de 33 min contra 33 andando entra; el de 34, no).
- Ya NO se salta solo a taxi/transporte a partir de 25 min (`LONG_WALK_MINUTES` fuera): por defecto, siempre andando.
- Los tramos escritos (`transitLabel`) pasan por la misma regla (`conTramoEscrito`, `mockDayDetail.ts`). Minutos andando = los de Mapbox si ya llegaron; si no, los de la línea recta (la cuenta del motor: recta × 1,3 / 80 m por min). Si no hay ni coordenadas, no se ofrece lo escrito (nunca un número inventado).
- Consulta (V36): refinar un trayecto pide a Mapbox Directions el tiempo andando (~1 KB) y, **solo si son 15 min o más**, el coche (~1 KB); una vez por par de puntos y sesión (caché en memoria). Antes pedía siempre las dos a la vez: ahora hace menos peticiones. Nada en bucle.
- El instante de antes de que conteste Mapbox ya no inventa un taxi (el mock aleatorio llevaba uno): solo andando.
- `legLabel.ts` (solo lo usa un script de informe): ya no cambia el andando por el tramo escrito.

### Tramos escritos a mano: cuántos incumplían
- **En los datos** (`data/dias/*/listas.json`, «traslado»): Roma 64 (54 taxi, 5 bus 23, 2 metro B, 3 a pie); Lanzarote 2 (coche y ferry, que no son `transitLabel`: van por el motor de coche).
- **En lo que genera el motor** (200 rutas de Roma y Lanzarote, `scripts/destino/_v104a_cuenta.mjs`): **193 tramos con `transitLabel`**, todos de Roma (153 taxi, 40 bus 23). **9 incumplían la regla**: 8 con menos de 15 min andando (el taxi escrito se esconde y queda solo andando) y 1 sin coordenadas para saber el tiempo andando (se esconde). **Ninguno** tardaba más que andar (los 184 restantes cumplen y salen en la hoja, ya no como línea por defecto). Lanzarote: 0 tramos con `transitLabel`; sus 726 tramos son coche del motor.
- Lo que no se ha tocado: el **motor** sigue contando los minutos del taxi/bus escrito en el horario del día (las horas de las paradas). La fila enseña andando por defecto, pero las horas siguen suponiendo el tramo escrito. **Pregunta a Eric:** ¿el motor debe pasar a contar el andando en los tramos de 15 a 25 min? (Lo dejo así: cambiar las horas es otra tanda y toca todas las pruebas de rutas.)
- «Basílica de San Pedro → Fontana de Trevi, Bus 40 y 64 · 33 min» NO era un tramo escrito: sale de las líneas de `transitLines.js`. Ahora, 33 contra 33 andando: se ofrece (igual vale), por defecto andando.

## 3. La hoja «Modo de transporte»
- Fuera «Ocultar rutas» y «Cambiar predeterminado en todos los lugares». Se quitan con ellos: el estado `hiddenConnectors` y `dayDefaultMode` de `DayDetailPanel`, los props `onHide` / `onSetDefaultForDay` de `StopConnector` y de la hoja, y `transitSavesTime`. Nada más.
- **Los trayectos ocultos vuelven a verse sin migración:** «Ocultar rutas» solo vivía en memoria (un `useState`), no se guardaba ni en el móvil, ni en el viaje, ni en Supabase. Al quitarlo, no queda ninguno oculto.
- La hoja solo se abre si hay más de una opción.

## 4. El taxi de 48 min (Coliseo → Museos Vaticanos)
Qué se ha comprobado:
- **Las coordenadas están bien:** Coliseo (41,8902; 12,4922) y Museos Vaticanos (41,9065; 12,4536): 3,67 km en línea recta, y andando sale 64 min (cuadra con ~5 km). No es un error de lugar.
- **La distancia está bien:** por carretera son unos 6,5 km (OSRM). Lo que está mal es el **tiempo**: 48 min para 6,5 km son 8 km/h, una velocidad de peatón. No es un número provisional del código (el mock aleatorio da 2-5 min y solo se ve antes de que conteste Mapbox).
- El mismo patrón en Galería Borghese → Parque: Mapbox daba 24 min para 3,6 km (9 km/h); por la carretera real son ~6 min. Y el rodeo de 3,6 km para 0,8 km de recta (4,6 veces) es un recorrido por fuera del parque (sus caminos no son para coches).
- 🟡 **No he podido llamar a Mapbox:** no hay clave en el entorno y las reglas me impiden abrir los `.env*`. La causa exacta dentro de Mapbox (calles cerradas al tráfico, velocidades de zona, un perfil `driving` sin tráfico pero con restricciones) no está confirmada. La app lo recibe tal cual y lo enseña.

Arreglo (en el código, para todos los destinos): **si el tiempo del taxi no es de fiar, no se ofrece el taxi** (`taxiEsFiable`):
- la carretera no puede ser más de 1,9 veces la recta (+300 m) ni menos de 0,9;
- la velocidad media tiene que estar entre 12 y 80 km/h.
El Coliseo → Vaticanos (8 km/h) y Borghese → Parque (rodeo 4,6) quedan fuera; un taxi de 13-16 min para el mismo trayecto entra. Con la regla del punto 2, además, nunca sale un taxi que tarde más que andar.
Los taxis ESCRITOS (`Un taxi, unos 17 min`) salen de la línea recta (`recta / 350 + 6`, mínimo 8): son de fiar por cómo se calculan y valen sin Mapbox.

### Cinco trayectos de Roma (tabla) — 🟡 sin Google
No he podido obtener la cifra de Google Maps (necesita su página dinámica; la búsqueda web no da tiempos por trayecto). Comparo con: la línea recta, **OSRM** (rutas por calles de OpenStreetMap, coche sin tráfico; su perfil a pie no funciona en el servidor público, por eso no hay columna «OSRM a pie») y la estimación del propio motor (taxi = recta/350 + 6; andando = recta × 1,3 / 80). La cifra de Google que dio Eric (16 min, 20-25 con tráfico) está en la primera fila.

| Trayecto | Recta | Calle (OSRM, coche) | Taxi estimado por el motor | Andando estimado | Lo que dio la app (Mapbox, antes) | Ahora |
|---|---|---|---|---|---|---|
| Coliseo → Museos Vaticanos | 3,7 km | 6,5 km · 13 min (Google, según Eric: ~16; 20-25 con tráfico) | 16 min | 60 min | taxi 48 min · andando 64 | solo andando (taxi descartado: 8 km/h) |
| Galería Borghese → Parque de Villa Borghese | 0,8 km | 3,6 km · 6 min | 8 min | 13 min | taxi 24 min · 3,6 km · andando 13 | solo andando (menos de 15 min) |
| Basílica de San Pedro → Fontana de Trevi | 2,3 km | 3,0 km · 6 min | 13 min | 37 min | no medido (sin clave); caso de Eric: bus 40 y 64 33 min · andando 33 | andando; en la hoja, bus (33 = 33) y taxi |
| Plaza de España → Museos Vaticanos | 2,4 km | 4,4 km · 10 min | 13 min | 39 min | no medido (sin clave) | andando; con 39 min, taxi/bus si tardan menos |
| Santa Cecilia in Trastevere → Fontana de Trevi | 1,6 km | 4,1 km · 8 min | 11 min | 26 min | no medido (sin clave) | andando; taxi/bus solo si de fiar y ≤ 26 min |

Lectura: el taxi estimado del motor y OSRM andan cerca de Google (13-16 min para el Coliseo → Vaticanos); la cifra de Mapbox (48 min) es la que no cuadra, 3 o 4 veces más lenta. Las cifras de Mapbox de las filas 3-5 están por medir con una clave (eso se puede hacer sin abrir `.env`, desde el servidor, en otra tanda).

### Lanzarote (todo en coche)
No usa el taxi ni Mapbox Directions: sus 726 tramos en 200 rutas salen del motor de coche. Velocidades de 14 a 60 km/h (mediana 44) y carretera/recta de 1,0 a 3,9 (mediana 1,3): son de carretera. No hay nada que arreglar; la regla de fiabilidad no se aplica porque no hay taxi.

## Capturas (`docs/dias/V104a_capturas/`)
`antes_*` y `despues_*`, a 390 y 360 px, de: Plaza de España → Escalinata, Galería Borghese → Parque, Basílica → Fontana de Trevi, Coliseo → Museos Vaticanos y Plaza de España → Termini (metro). `_hoja` es la hoja «Modo de transporte»; `_elegido` es la línea con el transporte elegido (la fila `40 · 64 · 33 min · o 🚶 33 min`).
- Mapbox va FALSO en las capturas (un `fetch` de la página contesta los números de cada caso: los que vio Eric y, en Termini, unos plausibles), sin red.
- «Antes» salió de un `git worktree` temporal del último commit (borrado al acabar): reproduce lo que dijo Eric (taxi de 24 min en Borghese, 48 en el Coliseo, metro y taxi en 2 min).
- 🟡 Las tarjetas de las dos paradas enseñan el nombre/foto de la ruta de prueba (el día de prueba de Roma), no los nombres de cada caso; lo que cuenta es la línea entre ellas.

## Pruebas viejas que esperaban lo de antes
Ninguna prueba falló por esto (las que leen `StopConnector.tsx` buscaban `data-edit-tool`, `bg-bg-card pl-[26px]`, `max-[430px]:-ml-[9px]` y `data-hueco-solo-anadir`: se conservan).

## Otras notas
- Servidores de pruebas: API y Vite con claves de mentira (nada contra producción); no se usó `PERMITIR_SUPABASE_REAL`. Un primer arranque de la API de unos segundos, por un fallo mío con las variables vacías, cargó las claves del entorno de desarrollo (no hizo ninguna petición ni tocó nada) y se reinició enseguida con claves de mentira.
- Pruebas: `scripts/destino/pruebaV104a.mjs`; capturas: `scripts/destino/capturasV104a.mjs`; cuenta de tramos: `scripts/destino/_v104a_cuenta.mjs`.

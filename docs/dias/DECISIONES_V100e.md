# Decisiones de la V100e (11-dic): motor (respuestas 5, 6, 8 y 9 de Eric)

## Regla de fondo
Apuntada en `docs/REGLAS_RUTAS.md` (arriba), en `CLAUDE.md` (sección V100e) y en `docs/reglas/CAMBIOS.md`.

## 8 · El día se reorganiza alrededor de la reserva
- Código común: `shared/viaje/reordenarConReservas.js` (puro) y `src/lib/reordenarReservas.ts` (lo llama `placeReservedEntrance`, así que vale al guardar, al rehacer y en `reapplyReservations`).
- Los datos del destino (grupos, accesos, lo que cubre el tour y, en coche, la tabla de tiempos) llegan en `/api/destination-places` (`colocacion`). Es la petición que la app ya hacía una vez por destino; ahora también se hace al abrir la hoja de cualquier entrada. De archivos locales: no toca Supabase.
- **Cuándo reordena:** la reserva cambia más de 15 min la hora de la parada (o llega de otro día), o el día queda desordenado (horas hacia atrás, algo montado sobre la reserva, o el acceso/grupo separado). Si no, no se toca nada (dos veces seguidas = lo mismo).
- **Si no cabe,** las visitas se acortan por pasos (hasta un 45 %, nunca la reservada) y la comida se adelanta; no se quita ninguna.
- **Cambia lo de V100d:** con el Free Tour, lo que al correrse cerraba ya no se va a «Lugares pendientes»: se reordena.
- Un acceso que solo vale llegando por un lado (Puente Sant'Angelo → Castillo) no se fuerza.
- Rutas a mano: como antes (manda el orden del viajero).
- Se conserva (nunca se quita algo que funciona): si la entrada es de un sitio de OTRO día, el motor del servidor sigue rehaciendo los dos días como antes; sobre su resultado solo se reordena si queda desordenado.
- El atardecer se mantiene a su hora (media hora de holgura).
- Tramos a pie: los que cambian se recalculan como al añadir una parada; para ordenar se usa la distancia en línea recta.
- Pruebas puestas al día: `pruebaTanda10S3_D` y `docs/REGLAS_DE_LA_APP.md`.

## 5 · Free Tour reservado en coche
El día se ordena con los minutos de la tabla de coche (más aparcar) y se rehacen las líneas «En coche», la ida, la vuelta, «Sal de casa a las…» y los minutos de coche del día. Comprobado en Lanzarote con el tour a las 10:00, 12:00 y 17:00.

## 6 · Lo que el Free Tour ya enseña
Al reservarlo sale de ese día todo lo de `default_free_tour.covers`, salvo una visita por dentro, una reserva o un paseo de noche (desde las 19:00 la nocturna sí sale). No va a «Lugares pendientes». **Lanzarote no dice qué cubre su Free Tour: no se quita nada** (pregunta en `PREGUNTAS_NOCHE_11DIC.md`).

## 9 · Día y noche del mismo sitio
- El motor del servidor ya lo evitaba; el choque salía al reorganizar por los vuelos (la Roma antigua pasaba al día 2, que llevaba el Coliseo de noche). Ahora, si no hay día con quién cambiar el paseo, entra otro que ningún día lleve.
- Medido en 68 rutas de Roma (36 de la revisión y 32 con llegadas por la tarde o de noche): antes 10 días con choque, ahora 0.
- Lanzarote no tiene paseos de noche: la regla es la misma y no hace nada.

## Prueba 6y5
`pruebaFase6y5_motor` ya sale sola al terminar (antes los procesos de p1 se quedaban abiertos). Carga los datos del destino como la app.

# Decisiones V100b (rutas)

Las 9 decisiones de Eric y los 4 fallos, aplicados en el motor y en los datos. Las reglas, en `docs/REGLAS_RUTAS.md`.

## Las 9 decisiones

1. **Día y noche, en días distintos.** El motor elige paseo de noche mirando todo lo visto ese día; repite el mismo día solo si no queda otro (`listasTrip.js`). Al reorganizar con vuelos, una visita no cae en el día de su paseo de noche si hay otro, y si cae, los paseos se cambian con los de otro día (`reorganizarMinimo.ts`). Un paseo de noche que no cabe va a «Lugares pendientes», no a media tarde de otro día. Días seguidos ya no es fallo.
2. **Fotos de Navidad:** las dos fotos al anochecer (San Pedro y Piazza Navona) solo en parada de noche (`data/dias/roma/_fotos.json`). La de Navona no tiene hoy parada de noche asignada: se queda guardada sin sitio.
3. **Comida:** nada se quita, acorta ni mueve por la hora de la comida (Roma y Lanzarote). La revisión no la mira.
4. **Lanzarote:** con vuelos se mueven días enteros; nunca paradas sueltas.
5. **Día de vuelta:** día normal hasta salir hacia el aeropuerto. Si un sitio ya está en otro día se quita solo ese (antes se tiraba el día entero). En Lanzarote, si su zona no tiene nada, se llena con paradas escritas que aún no se han visto.
6. **Aterrizando por la mañana con Free Tour:** sin la Fontana «sin gente», sin desayuno y sin lo que el tour ya enseña; se empieza en la hora útil.
7 y 8. **Panteón y Navona** tienen su parada en el día de la Roma antigua (`listas.json`, `D1-FT`). El día del tour no repite lo que está en otro día.
9. **Nombres:** solo Booking, Civitatis y Stay22 no salen. La regla de que el proveedor de excursiones no se nombra sigue igual. En CLAUDE.md no había ninguna línea que lo contradijera.

## Los 4 fallos

- Lanzarote con vuelos: cada día vuelve a ser su zona, con su trayecto.
- El día 1 ya no empieza antes de aterrizar. Si el tour es a las 15:00 o más tarde y se llega pasado el mediodía, o la hora útil cae después de las 15:30, los Museos pasan a otro día. Con la hora útil a las 17:00 o más tarde y el tour ya empezado, el día 1 queda con la reserva (y su aviso) y la noche.
- Un imprescindible nunca desaparece: pasa a otro día; si está cerrado todos los que quedan, sale como «Cerrado este día».
- La vuelta ya no se queda vacía (también se perdía cuando salía igual al calcularla dos veces).

## La revisión

- Ahora son 60 rutas (de 2 a 6 días). `casos(200)` sigue valiendo para mirar más.
- Manda la hora elegida del Free Tour igual que la app, y pasa las reservas al poner los vuelos.

## Otros cambios que conviene saber

- El Panteón del día del Free Tour no decide el orden de los días (marca `no_decide_orden` en `listas.json`); si no, el 25 de diciembre se desordenaba el viaje. Ese día sale «por fuera».
- Para hacer sitio, en el viaje de 3 días con Free Tour deja de salir la Fontana dell'Acqua Paola, y algunos días tienen un solo paseo de noche en vez de dos.
- La comida puede quedar tarde (por ejemplo 15:45).
- Pruebas puestas al día por las decisiones de Eric: `pruebaV87`, `pruebaV77_motor`, `pruebaTandaLL_ROMA`, `pruebaTanda10S11_A`, `pruebaTanda7_llegada`, `pruebaTanda7_integracion`, `comprobacionesListas` (la comida tarde solo se apunta) y la referencia de `pruebaTanda7_vuelta` (`_t7v_sinvuelos_dorado.json`).
- Al rehacer un día con vuelos, lo que ya estaba en «Lugares pendientes» se conserva.

## Preguntas para Eric

1. **Instalarse en Lanzarote:** la fórmula de la hora útil dice 1 h, pero en la V67 se dejó en 20 min para que la mañana de llegada no saliera vacía. Se ha dejado en 20. ¿Sigue así?
2. **Llegando muy tarde (22:30)** el día 1 sigue enseñando paradas de la tarde y la cena (R-052, fuera de las 60). ¿Se deja ese día solo con la reserva y el paseo de noche?
3. **Viaje de 2 días (un solo día de ruta):** el Free Tour no se ofrece; si el viajero reserva uno por su cuenta, no sale como parada. ¿Debe salir?

## Visto de paso

- La Playa del Reducto no tiene foto guardada ni está entre los sitios de Lanzarote: no se usa para llenar la vuelta.
- Los viajes ya creados no cambian. Cambian `shared/` y `data/`: hay que reiniciar la API.
- Supabase real: no se ha usado (sin interruptor). Servicios de pago: ninguno.

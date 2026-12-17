# Decisiones V106c — «Añadir otra reserva»

Eric no estaba para contestar: todo lo de abajo lo decidí yo con las reglas del proyecto. Si algo no te gusta, se cambia.

## Sin migración
Los coches van dentro de las reservas del viaje, que ya se guardan como un JSON (`bookings`). Se añadió `otrosCoches` ahí. Un viaje de antes (con un solo `rentalVehicleBooking`) se lee como «el primer coche» y `otrosCoches` sale vacío. No hay tabla nueva, así que no aplica la regla de «Empezar de cero». **Migraciones pendientes: ninguna.**

## Punto 1 — siempre una nueva
- El primer coche se queda en `rentalVehicleBooking` (HOY, `useTripReadiness`, adaptar vuelos y la llegada y la vuelta siguen leyendo solo ese: no se tocan). Los de más van en `otrosCoches`.
- «+ Añadir otra reserva › Coche» abre la hoja vacía y SIN «Quitar la reserva»; editar se hace con el lápiz de la tarjeta, que sí lo lleva. Tren, autobús, ferry y «otra» ya se creaban siempre nuevos (la hoja solo recibe `existente` desde el lápiz): sin cambio.
- Quitar el primer coche sube el siguiente a primero.
- Deshacer devuelve también la lista de coches (`BookingsSnapshot`).

## Punto 2 — coche en un destino sin coche (Roma)
- RESERVAS: bloque «Coche de alquiler» al final (tras «Otras reservas»), con tarjetas cerradas en verde como en la V106a (una por coche). No sale a quien mira el viaje de otro como invitado.
- DÍAS: el día de recogida sale «Recoges el coche · lugar · 10:00» a su hora y el de devolución «Devuelves el coche · lugar · antes de las 17:00». La ruta no pasa a coche. Con pase o sin él solo se coloca (no mueve nada).
- Lanzarote: su bloque «Coche» de siempre; los coches de más salen como filas verdes debajo del primero (con lápiz y papelera). En DÍAS de Lanzarote solo salen las tarjetas de recogida y devolución de los coches DE MÁS (la del primero ya la cuenta la llegada y la vuelta).

## Punto 3 — a DÍAS al guardar
Solo al CREAR una reserva nueva (tren, autobús, ferry, otra o coche): va a DÍAS, baja hasta el bloque, lo marca con el brillo de siempre y avisa «Tren colocado a las 8:30 · Deshacer». No pasa: al editar con el lápiz, con las reservas unidas a una excursión o a la llegada/vuelta, ni con invitados. En el coche de Lanzarote el primer coche solo lleva al día (no hay bloque que marcar).

## Punto 4 — los trayectos alrededor
Antes y después de una reserva suelta solo sale «+ Añadir» (sin minutos ni km); también entre dos bloques. Los trayectos «saltándose» la reserva ya no salen. Si el lugar escrito coincide con uno de NUESTROS puntos (puntos de llegada del destino —Fiumicino, Ciampino, Termini, Tiburtina, Civitavecchia…— o las paradas del viaje) se usa su punto y se calcula el trayecto (línea recta ×1,3 al momento y, si Mapbox contesta, el real; sin Supabase). «Aeropuerto» a secas no vale (hay dos): no se calcula. Si el texto casa con dos sitios a más de 300 m, tampoco. Sin IA ni geocodificación de pago.
- Duda para Eric: un trayecto largo en un destino sin coche (Ciampino → centro: 17 km, «204 min» a pie) NO se enseña: si la línea recta pasa de 3 km (Ciampino → centro: 17 km sería «204 min» a pie) solo sale «+ Añadir». Mejor sería un trayecto «en transporte público»; se decide con Eric.

## Punto 5 — presupuesto
Cada coche es una línea del presupuesto («Coche de alquiler 2 · Sixt»); el primero conserva su clave de siempre. Tren, autobús, ferry y «otra» ya contaban por `reservations`. La cartera (V106d) la hace otro agente.

## Consultas a Supabase
Ninguna nueva. Los trayectos usan Mapbox (1 petición por hueco con coincidencia, ~1 KB, una vez al abrir el día).

## Quitado
Nada se ha quitado. Se sustituye «cambiar la reserva del coche» del botón general por «crear otra»; editar sigue con el lápiz.

# Decisiones V109e

1. **«Tu vuelo»:** se quita [Buscar vuelo] pasando de la prop `buscar` de `PuertaSubirReserva` (la pieza conserva la opción, ya nadie la usa). `pruebaV107b` esperaba el botón: ahora espera que NO esté.
2. **Ficha › Entradas con entrada reservada: CAMBIA la V108d punto 3.** La verde sigue arriba (`order-first`); debajo, las entradas de siempre con «Otras formas de visitarlo». Si el sitio no tiene entradas, no sale el título. `pruebaV108d` puesta al día (antes esperaba 0 entradas debajo).
3. **Icono con candado:** el primer toque llama directamente a `abrirAvisoPase`. Antes buscaba el botón «+ Añade…» dentro de la tarjeta; con la tarjeta plegada no existe y el toque abría la tarjeta (y solo el segundo abría el pase). Vale para RESERVAS, ficha, DÍAS y HOY (todos usan `IconoDeDocumento`).
4. **Editar sin mover:** en `addReservation`, si ya había una reserva del mismo tipo y sitio con el mismo día, fecha y hora, no se llama a `despuesDeReservar` (zoom a DÍAS, marca, aviso «Hemos colocado…») ni al aviso de la excursión. Ferry, tren, bus y «otra» ya no movían al editar (V106c); el coche nuevo siempre es nuevo. El alojamiento no lleva al viajero a ningún sitio al editar. Con pase el motor sigue su camino (no se ha tocado).
5. **Cartera:** al editar una entrada la reserva nueva lleva otro id y el seguidor veía «quitada la vieja + añadida la nueva» (−400 y +500). Ahora la clave es tipo + sitio. Si cambia la moneda, sigue yendo como antes (quita y añade).
6. **Alojamiento:** por defecto, noches sin hotel; si no hay, mitad→final (en un viaje de 1 noche, todo). [Ajustar] solo acorta el anterior (salida = entrada del siguiente) cuando se pisan; nunca alarga ni quita. El aviso lleva [Deshacer] (devuelve `accommodationSelections`).

Sin migración. Sin consultas nuevas a Supabase (0 KB).

# V132a · Decisiones

## Puertas de cada hoja (pantalla › botón › pieza)
| Qué | Puertas | Hoja |
|---|---|---|
| Vuelo (ida y vuelta) | RESERVAS › Llegada y vuelta (lápiz, [Subir reserva]); DÍAS y HOY (icono del billete) | `HojaDelVuelo` |
| Tren, bus, ferry sueltos y «otra» | RESERVAS (bloques, «+ Añadir otra reserva»); DÍAS (lápiz) | `HojaReservaExtra` (ver abajo) |
| Alojamiento | RESERVAS; DÍAS; ficha | `HojaTuAlojamiento` |
| Coche | RESERVAS › Coche; DÍAS | `HojaReservaCoche` |
| Entrada, excursión, Free Tour | RESERVAS; DÍAS › «Tu entrada»; ficha › Entradas; HOY | `AddReservationSheet` |
| Seguro | «Útil para el viaje» | `HojaSeguro` |

## Quitado o cambiado
- La hoja «Las entradas de cada uno» ya no se abre desde ningún sitio: la ficha hace lo mismo que RESERVAS (abre los archivos del móvil). El componente se queda porque reparte los archivos.
- La ficha ya no enseña la hoja intermedia «Añadir documento» al subir una entrada; escribir a mano sigue en el lápiz.
- En DÍAS y HOY, el «+» gris de tren, bus, ferry y excursión ya no lleva a RESERVAS.
- «Tu billete de tren / autobús / ferry» se llama ahora «La reserva», como en «Llegada y vuelta».

## Pendiente
- La hoja suelta de tren, bus y ferry sigue siendo otra: un tren de en medio del viaje no es ni ida ni vuelta, y la de «Llegada y vuelta» solo sabe de esos dos.
- En un vuelo con escalas, el «+» de HOY sigue llevando a RESERVAS (hay que elegir qué vuelo).
- El botón «+ Añade tu billete» de HOY, cuando aún no hay ninguna reserva, sigue llevando a RESERVAS.

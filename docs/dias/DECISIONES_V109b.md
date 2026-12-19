# Decisiones V109b — Varios alojamientos, la dirección gratis y el texto del pase

(Eric, 19-dic. No había dibujo de Design «Varios alojamientos» en `docs/diseno/proyecto/`: se siguió la descripción del prompt y se copiaron las piezas que ya existen.)

## Cómo se guarda (sin migración)
- El primer hotel sigue donde siempre: `accommodationSelections[<primer día de la estancia>]`. Los demás van en el MISMO diccionario con la clave `extra:<id>`. Así el guardado en la nube (el viaje es un JSON), el presupuesto, «Deshacer» y los viajes de antes (un solo hotel) funcionan igual. **No hace falta migración y no hay tabla nueva** (por eso «Empezar de cero» y `pruebaTanda10J` no cambian).
- Campos nuevos, opcionales, dentro del alojamiento (`TuAlojamiento`): `estancia {entrada, salida}` (las «Noches» de la ficha) y `lugar {lat, lng, direccion}` (el punto del mapa de un hotel que no es el primero; el del primero sigue en `route.accommodationPoint` / `accommodationAddress`).
- Las fechas de un hotel salen, por este orden, de: «Noches» (`estancia`) → fechas de su reserva leída → las del viaje. «Por defecto, todo el viaje»: quien tiene un solo hotel no toca nada y no se guarda `estancia`. Si luego se lee una reserva con fechas, mandan ellas y `estancia` se borra (una sola verdad).
- Todo el cálculo vive en una pieza pura, `src/lib/alojamientosDelViaje.ts` (noches, estado, avisos, en qué día va cada hotel). Se guardan las noches de cada hotel de forma que otra tanda pueda hacer que cada día salga de SU hotel (hoy, con pase, la ruta sigue con una sola zona: la del primer hotel).

## Cosas que había que elegir
1. **Una ficha nueva se abre con las noches que faltan** (la primera racha seguida sin hotel); si no falta ninguna, con todo el viaje. Así «+ Añadir otra reserva › Alojamiento» y el [Añadir] del aviso abren una ficha vacía y lista para guardar.
2. **«Revisa las noches» gana a «Falta N noches»** cuando hay a la vez noches sin hotel y dos hoteles la misma noche (o noches fuera del viaje): es lo más importante que mirar. Las franjas naranjas salen como mucho 2.
3. **El contador «X de Y reservadas» no cambia**: sigue contando «hay hotel puesto» (V58). «Falta 1 noche» no lo apaga (avisa, no prohíbe).
4. **Quitar el primer hotel** pasa el siguiente (el de la entrada más temprana) a ser el primero, con su dirección y su punto (`quitarAlojamiento`). Así la estancia nunca se queda sin «hotel de la estancia» mientras quede alguno.
5. **Un viaje de antes** con un hotel cuya reserva tiene fechas más cortas que el viaje (22→24 en un viaje del 21 al 25) ahora dice «Faltan 2 noches». Es verdad y solo avisa.
6. **DÍAS:** el primer hotel arriba del todo como siempre; cada hotel siguiente justo encima del día de su entrada (`diaDeCadaHotel`); con más de un hotel, cada uno dice sus noches («Sáb 17 → Lun 19 · 2 noches»). Una entrada fuera del viaje se pone encima del día más cercano. No hay «Cambias de hotel» dentro del día.
7. **Solo viajes de un destino.** Los viajes de varios destinos siguen con su hotel por destino (`AccommodationRow`, como antes): «varios alojamientos» dentro de un mismo destino se pide desde el bloque de RESERVAS, que solo existe con un destino.
8. **Fechas cortas:** «21 → 24 dic» (mismo mes) o «30 nov → 2 dic» (meses distintos), en una franja amarilla, y la pastilla «2 noches» al lado; nunca con «…». La hoja de la reserva leída sigue con sus fechas largas (es otra pantalla).

## La dirección gratis (cambia la V105)
- `BotonComoLlegarAlojamiento` ya no mira el pase ni lleva candado: sale con o sin pase, si hay dirección. Lo usan la hoja «Tu alojamiento», RESERVAS, la ficha de llegada y HOY.
- La hoja «Tu alojamiento» enseña SIEMPRE «Dirección» (el mapa «Pon tu alojamiento en el mapa», la caja «O escribe la dirección» con sugerencias y [Cómo llegar]); la **zona** sigue con pase (sin pase, la casilla con candado). La pregunta «La dirección de la reserva no es la que tenías. ¿Cuál dejamos?» también sale sin pase.
- El bloque de DÍAS: la flecha de «Cómo llegar» sin candado (con la dirección del viaje o la del hotel de que se trate). La etiqueta del bloque sigue diciendo la zona solo con pase («ALOJAMIENTO · PRATI»); sin pase, la ciudad.
- **No se tocó** la tarjeta «Cómo llegar a tu alojamiento» de HOY (`BotonAlojamientoHoy`): sigue saliendo solo con pase (es la que usa la zona y la hora de salir). Si Eric la quiere gratis también, es una línea. (Duda para Eric.)
- La hoja del invitado (lo suyo, `LoDeCadaUno`) no guarda dirección ni punto: no los pide (`sinDireccion`).

## La tarjeta azul noche del pase
- Se quita la que salía al abrir el bloque de Alojamiento (con hotel y sin hotel) y se deja la de dentro de «Añadir a mano» (la hoja «Tu alojamiento»), con la frase nueva: «Con el Pase Roma, organizamos tus días desde donde duermes: la llegada, la vuelta y cada mañana.» («Pase Lanzarote» en Lanzarote; es la misma frase en todos los destinos, en `TEXTO_TARJETA_PASE_ALOJAMIENTO`, `avisoPaseTextos.ts`).
- No se tocó la línea del pase de la página del destino, la Cámara ni «Tus recuerdos». La frase de la PÁGINA del pase («alojamiento» en `AVISO_PASE_TEXTOS`, y la propia de Lanzarote, que dice «adaptamos cada día a donde duermes…») se queda como estaba: el prompt solo pedía la tarjeta del bloque.

## Reglas de siempre
- La app avisa, nunca prohíbe: ninguna de las franjas impide guardar nada.
- Funciona igual en «nuestra ruta» y «la hago yo» (los días en blanco): la cuenta de noches sale de las fechas del viaje, no de las paradas.
- Los botones flotantes no se han tocado. Un solo botón dorado por pantalla: la hoja sigue con [Guardar el alojamiento] como único dorado (el mapa y [Buscar alojamiento] son claros).
- Sin Supabase real: no se usó `PERMITIR_SUPABASE_REAL`. Ninguna consulta nueva (todo sale del viaje que ya está cargado).

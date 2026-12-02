# V93a · Decisiones (2-dic)

Lo que el prompt no decía y se ha decidido así. Si algo no te cuadra, se cambia.

## El descanso

1. **«+ Añadir»**: solo ha cambiado el texto que está entre dos paradas de DÍAS (antes «+ Añadir parada»). Los demás botones «Añadir parada» se quedan como estaban.
2. **«Añadir parada» desde esa hoja** hace lo de siempre en DÍAS: no mueve las horas de las demás.
3. **El descanso guarda su sitio y su rato.** Las demás paradas se corren; las comidas se corren con ellas y cuentan para la regla de los 15 minutos. Lo que ya no cabe se propone pasarlo al mejor día posterior; si no cabe en ninguno, a «Lugares pendientes».
4. **Quitar un descanso** devuelve las horas que él había movido.
5. **Coordenadas**: el café y «en el alojamiento sin hotel guardado» no son un sitio: el trayecto se cuenta desde la parada de antes.
6. **[Ir]**: en el café abre nuestros cafés y heladerías cercanos y, debajo, la búsqueda en Google Maps; en el parque o la playa, [Cómo llegar] a ese sitio; en el alojamiento, solo si hay dirección guardada (si no, solo [···]).
7. **Desde HOY el descanso entra AHORA**: delante de la parada de la tarjeta; si ya has pulsado [Ya he llegado] (o el GPS te ve en ella), detrás.
8. **Cuándo es «lo de ahora»**: al terminar la parada de antes; si se puso desde HOY después de terminarla, desde que se puso. Pasado su rato, HOY sigue solo.
9. **En «Tu día»** el descanso es una fila más y no cuenta como parada. Si el descanso va detrás de la última parada, sale su tarjeta y debajo el cierre de siempre.
10. **[Añadir una parada] desde «¿Qué hago ahora?»**: la búsqueda de siempre; entra a continuación. Se aplica la misma regla de los 15 minutos y el aviso es «X, en tu día · Deshacer». No convierte la parada en experiencia de noche ni avisa de «cierra ese día» (eso sigue en DÍAS).
11. **«¿Qué hago ahora?»**: arriba las dos filas nuevas; debajo se queda la tarjeta de sugerencia que ya había y, bajo ella, lugares pendientes e ideas cerca (CLAUDE.md: no se quita lo que funciona). No se ha puesto el [···] que el dibujo Q2a enseña en «Después».
12. **«¿Cómo vais?» › [Cansados] sin nada que quitar**: se quita la hoja de +15/+30 y se abre solo «Un descanso». Las otras respuestas, igual.
13. La pregunta «¿Acabamos aquí el día?» (V66) sigue saliendo antes, como hasta ahora.

## Los sitios de descanso (`data/dias/<destino>/_descanso.json`)

- Roma: 8 parques y jardines. Lanzarote: 17 playas y 2 parques de Arrecife; la tercera fila de Lanzarote es «La playa» (solo playas).
- Coordenadas de OpenStreetMap (la dirección de cada una está en el archivo); la segunda fuente es casi siempre Wikidata o una web de turismo. **No se han comprobado horarios** de los parques (la hoja no dice horarios).
- Dudas: Villa Doria Pamphilj no se ha cruzado con segunda fuente; el punto del Colle Oppio queda a unos 217 m del otro; Famara tiene corrientes (la hoja no lo avisa).
- Se han dejado fuera: Guacimeta, La Cantería, Janubio, Playa del Pozo, las playas de La Graciosa y el Jardín de Cactus (de pago, ya es una visita).
- Un destino sin catálogo: la hoja «Un descanso» enseña dos opciones (café y alojamiento).

## Las hojas

Pasadas al aspecto nuevo (sin cambiar lo que hacen):

- Todas las que ya usaban `HojaOpciones` (menú de una parada en DÍAS, cambiar / añadir / mover / quitar, menús de comida y de noche, «Un permiso», opciones de ajustes, país, moneda, mi viaje soñado y demás): cambian solas al cambiar la pieza.
- HOY: «Cambiar plan», «Más tiempo» y «¿Qué hacemos con…?».
- RESERVAS: «¿Qué excursión tienes?» (conserva la foto, redonda).
- «¿Qué quieres contarnos?» (antes, mosaico con cuadrados de color).
- «Cómo llegar a…», «Modo de transporte», «Tu cámara de viaje», «Personas del viaje».

Las que se han dejado como estaban, y por qué:

- La hoja [Añadir una reserva] (casillas con círculo dorado): es el dibujo vigente de la V75, no es el estilo antiguo.
- «Más excursiones» (catálogo con fotos grandes) y el formulario de entradas de cada uno: no son hojas de elegir ni menús.
- El segundo paso de `DayPositionPicker`: es código que hoy no se puede abrir.

Las hojas de elegir que ya aplicaban al tocar (país, moneda, transporte) siguen sin botón dorado.

## RESERVAS

- **«Falta tu billete»: solo el «+»**, como pide el prompt. **Ojo, Eric:** mientras no se suba el billete, esa reserva no se puede cambiar ni borrar desde esa fila. Dime si quieres otra forma de llegar a ella.
- **Pompeya con 4 billetes: había un fallo.** La app daba por ida solo el primero y por vuelta todos los demás (el de las 10:40 salía «de vuelta»), y HOY solo enseñaba dos. Ahora lo decide una sola función (`indiceDeLaVuelta`): es vuelta el que llega a la estación de la que saliste o deshace un trayecto anterior; sigue siendo ida el transbordo (sale de la ciudad a la que llegó el anterior, antes de 4 h: Nápoles Centrale y Nápoles Garibaldi). Sin estaciones claras, como antes (el segundo es la vuelta).
- Límite: la ciudad del transbordo se reconoce por la primera palabra escrita. Si en un billete pones «Nápoles» y en el otro «Napoli», el segundo saldrá como vuelta.
- En HOY cada billete tiene su paso. En un transbordo, [He embarcado] del primer tren da por hecho solo ese tren (también pasa solo al llegar la hora del siguiente).
- **«Otras reservas»** entra cerrado; se abre solo con lo recién guardado.

## Lanzarote

- «+ Añadir» y «Un descanso» igual; la tercera fila es «La playa», con minutos en coche y la más cercana marcada. El resto (hojas, HOY, RESERVAS) es código común.

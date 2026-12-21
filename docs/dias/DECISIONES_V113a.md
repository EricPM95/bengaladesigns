# DECISIONES V113a · Cada destino con lo suyo

Regla: nada de un destino escrito a mano; todo sale del viaje y de los datos de su destino. Antes de subir, `pruebaDestinos`.

## Lo que se encontró y lo que se hizo (archivo · qué ponía · qué pone ahora)

| Archivo | Qué ponía | Qué pone ahora |
|---|---|---|
| `src/components/logros/momentos/primerDia/TuDiaDeHoy.tsx` | «Tu día de hoy» sacaba las paradas de la ruta ABIERTA en el móvil, sin mirar que fuera la del viaje de la pantalla. Si la ruta abierta era otra (la de Roma), en «Tu primer día en Lanzarote» salía «Empiezas en el Coliseo», la foto del Coliseo y 14 paradas. | Nueva `rutaEsDeEsteViaje(route, ciudad)`: solo enseña el día si el destino de la ruta es el de la pantalla. Si no, la tarjeta no sale (nunca datos de otro viaje). |
| `src/components/logros/momentos/PrimerDia.tsx` | La fecha de arriba («Domingo 8 · Tu primer día») también salía de la ruta abierta. | Sale de la ruta solo si es la del viaje de la pantalla (misma comprobación). |
| `src/lib/pasarDiaARoma.ts` | Aviso «Día pasado a Roma» (también en una excursión de La Graciosa). | «Día pasado a {destino del viaje}». |
| `src/lib/planLlegadaVuelta.ts` | Texto de reserva del botón «Pasar este día a Roma» (el motor ya manda el suyo con la ciudad; esto era el de respaldo). | «Pasar este día a la ciudad». |
| `src/components/route/reservas/ReservaDelAlojamiento.tsx` | Ejemplos en gris: «Hotel Palatino» y «Via Cavour 12, Roma» en cualquier destino. | «Hotel Sol» y «Calle Mayor 12, {destino}». |
| `src/components/route/reservas/HojaDelVuelo.tsx` | Ejemplo en gris del aeropuerto: «Ciampino» (todos menos coche) o «Aeropuerto de Lanzarote» (coche). | «Aeropuerto de {destino}». |
| `src/components/route/dayDetail/DayDetailPanel.tsx` | El trayecto al aeropuerto del día de vuelta decía «Aeropuerto de Lanzarote» a mano. | «Aeropuerto de {destino de la ruta}». |
| `src/components/route/dayDetail/DayMenu.tsx` + `data/pipeline_v2/lanzarote.json` | El menú «···» del día traía escritas «Pompeya, Florencia, la Costa Amalfitana…» y, en coche, «La Graciosa, Fuerteventura…». | Salen de los datos del destino (`excursions.ejemplos_linea`, ya existía en Roma; añadido a Lanzarote). Sin dato: «Sitios cerca de tu destino…». **Hay que reiniciar la API (dato nuevo).** |
| `src/components/logros/pantallas/sorteo/PaginaDelSorteo.tsx` | La foto de la página del sorteo era siempre el Coliseo. | La portada propia del destino del año (`portadaPropiaDe`, `data/…`/`portadaViaje.ts`); sin destino elegido, solo el degradado. |

## Lo que se miró y está bien
- HOY sin pase («Pase {destino}», «Cuando estés en {destino}»): ya salían de `route.destination` (`nombreDelPase`, `HoySinPase`, `diaDePrueba`). Con la ruta del viaje abierta, la prueba nueva confirma que en Lanzarote no sale nada de Roma. **El fallo de las capturas de Eric era la ruta abierta que no era la del viaje**: si la ruta abierta es de otro destino, HOY enseña los textos de ese destino. En «Tu primer día» se ha puesto la guarda; el origen de que la ruta abierta no sea la del viaje (sincronización al cambiar de viaje) NO se ha podido reproducir sin los datos de Eric: queda en «Dudas».
- El libro del pase, DÍAS, RUTA, EXPLORAR y RESERVAS en Lanzarote: sin palabras de Roma (ver `pruebaDestinos`).
- Nombres internos (`horaRoma`, `codigoRoma`, `pasarDiaARoma`, `SwitchToRoma…`, `'roma'` como modo del interruptor del día 4): son nombres de código, no textos; no se renombran (obligaría a tocar datos guardados).

## Lo que se deja (con el porqué) — para decidir
1. **Motor de coche (`shared/routeEngine/cocheTrip.js`)**: «Tu llegada a Lanzarote», «Vuelta desde Lanzarote», «Hasta pronto, Lanzarote.» van escritos. Hoy solo existe un destino de coche y toda su lógica (T1, aeropuerto ACE) es de Lanzarote; tocar el motor obliga a pasar `pruebaV100_rutas`. Se hará cuando llegue el segundo destino de coche (la regla de «cada dos destinos» lo recoge).
2. **Avisos del tiempo en directo** (`avisosDelViaje.js`, `avisosDelTiempo.ts`, `AvisosDelTiempo.tsx`, `RainAlert.tsx`): se activan con `esLanzarote` (comprobación por nombre). Es una función de producto de Lanzarote (no un texto): se deja hasta que otro destino la quiera, y entonces pasa a ser un dato de `destination_config`.
3. **EXPLORAR de un destino sin lista propia** (`ExplorePanel.tsx`): la foto de las tarjetas «Fuentes» y «Hoteles» se pide por «Nasoni de Roma» y «Hotel Eden». Es una foto, no un texto; cambiarla pide elegir una foto por destino. Se deja para la limpieza de después de Madrid.
4. **«Añadir lugares» del menú del día**: «Volcanes, playas, miradores…» (coche) / «Monumentos, barrios, miradores…» siguen por tipo de destino (coche / ciudad), no por nombre. Se revisará con el segundo destino de coche.
5. **Datos de Roma solo de Roma que viven en `shared/`** (`listasTrip.js`, `listasOrden.js`: «el Vaticano no va el último día», nombres de sitios): son el motor de Roma con sus datos; Lanzarote tiene su motor de coche. No se tocan.
6. `src/lib/textosCompanero.ts › vaticano` y `shared/verPor.js`: frases de sitios concretos (historia del Vaticano), no de un destino. Se quedan.

## Pruebas viejas actualizadas
- `pruebaTandaLZ2b1_B` (6a, 6b, 6d): miraban el texto del código anterior («La Graciosa… : Pompeya», «Ciampino»/«Aeropuerto de Lanzarote», `listaParaDestino`). 6a y 6b miran ahora los datos del destino y «Aeropuerto de {destino}»; 6d ya estaba rota desde el libro del pase (V111i) y mira `paginaDelViaje`.

# V103b: la hora de salir

## Qué se ha hecho
- **Una sola cuenta** (`src/lib/horaDeSalir.ts`, `salidaDelDia`) y **una sola pieza** (`src/components/route/LineaDeSalida.tsx`) para DÍAS y HOY: hora de la primera parada menos lo que se tarda desde donde se sale, hacia abajo al cuarto de hora (`shared/viaje/horaDeSalir.js`). Andando, la misma cuenta que la tarjeta de HOY; en coche, la tabla de coche del destino (con aparcar).
- **Cuándo no sale:** día de llegada, día de excursión, día sin paradas, día de vuelta sin paradas antes de irse, y sin saber desde dónde (Roma sin hotel ni zona). No se inventa nada.
- **Desde dónde:** «del alojamiento» (hotel puesto) · «de {zona}» (zona sin hotel) · «de Arrecife» (Lanzarote sin nada). Con hotel pero sin zona ni punto en el mapa, en Lanzarote los minutos se cuentan desde Arrecife y el texto sigue diciendo «del alojamiento».
- **Salida por defecto:** en los datos de cada destino en coche (`destination_config.zona_salida_por_defecto` en `data/pipeline_v2/lanzarote.json` y `zona` en `data/destinos/salida_sin_alojamiento.json`). Un destino en coche nuevo la añade en los dos; `pruebaV103b` falla si no.
- **La causa del «todo desde Arrecife»:** el motor usaba la zona MÁS LEJANA (del aeropuerto o de las paradas) cuando no había zona, y Costa Teguise fija en las excursiones (`cocheTrip.js`, `cocheLlegada.js`).
- **Viajes ya creados sin zona** (`src/lib/migrarSalidaPorDefecto.ts`): al abrirlos se rehacen solo los trayectos de ida y vuelta desde Arrecife. No se mueve ninguna parada; no se tocan los días pasados ni con algo visto; sin consultas.
- **«Sal hacia el aeropuerto a las…»** y los avisos con hora de salir, también al cuarto (hacia abajo). Para saber si caben las paradas se usa la hora exacta (`hastaExacta`), para no avisar «no te da tiempo» de más.

## Quitado (lo sustituye la línea)
- «Sal de casa a las…» (DÍAS en coche y HOY): fuera `salidaDeCasa` / `SalidaDeCasa` (`hoyParada.ts`).
- `TarjetaPorLaManana` (`ParadaHoy.tsx`): no la usaba nadie.
- Se mantiene «Sales del aeropuerto a las…» (día de llegada en coche), sin redondear: es la hora a la que se está listo, no una hora de salir.

## Lanzarote
Sin nada: «Sal de Arrecife a las 9:15» (y 7:45 los días de turno temprano). Con zona: «Sal de Costa Teguise a las 9:15». Con hotel: «Sal del alojamiento a las 9:15». La excursión (D4) sin línea. En Roma, ejemplo con hotel en Trastevere: 8:45, 8:15, 8:15 y 14:15 el día de vuelta.

## Pruebas
- Cambian a propósito: `pruebaTandaLL_LZ` (sin zona: Arrecife, no Playa Blanca) y `pruebaTandaLZ2a_A` («desde» es `zona_por_defecto`; y su comprobación de la llegada a las 11:00 estaba vieja desde que instalarse vuelve a ser 1 h: 14:00 y fila C).
- Rojas de antes y que no son de esto: `pruebaTandaLZ2a_B` (4j) y `pruebaTandaLZ2b1_B` (5b) buscan el «Coche de alquiler» por defecto del formulario antiguo.

## Visto de paso, sin tocar
Dos expresiones regulares han perdido sus barras: `src/lib/articulos.ts` (`/^(el|la|los|las)s/i`) y `src/lib/hoyParada.ts` (`/^aparcamientos+…/i`).

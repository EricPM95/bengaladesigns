# Decisiones de la V117a (Civitatis)

## Cambios sobre algo que ya funcionaba
1. **El `cmp` ya no lleva el código del viaje** (`jutrip-8F3K2`). Civitatis pide que `cmp` diga desde dónde se reserva. Consecuencia: las ventas que lleguen ya no se pueden unir solas a un viaje concreto (las tarjetas «hemos visto tu reserva», `SaleCards`, no recibirán ventas nuevas). El código, la ruta `/api/trip-sales` y la tabla siguen; el servidor admite también los `cmp=jutrip_…`.
2. **Las actividades 2346 y 3612 salen de las pruebas** (la comprobación de `pruebaV107d` que miraba que estuvieran). En los datos (`data/civitatis/roma.json`) se quedan: el 404 es del sandbox.
3. La búsqueda con solo el nombre de un destino («Ver todas las actividades») abre ahora la **página del destino** (`/es/roma/`), que es la forma que pide Civitatis.

## Cómo se ha decidido lo que no estaba escrito
- **Desde dónde (`cmp`):** ficha de parada, de llegada y de vuelta = `jutrip_ficha`; bloque «Entradas y Free Tour» de RESERVAS = `jutrip_entradas`; resto de RESERVAS = `jutrip_reservas`; DÍAS = `jutrip_dias`; EXPLORAR, página del destino y página de excursiones = `jutrip_explorar`; HOY = `jutrip_hoy`.
- **Fechas:** las del viaje; las de un día concreto si el enlace es de ese día. Un día o viaje ya pasado no manda fechas. La página de OTRO destino (desde el Perfil) no lleva las fechas del viaje abierto.
- **Mercado:** por el país donde vive (lo último leído o guardado en Ajustes, copia en el móvil); si no, por el idioma del móvil. MX → mx, AR → ar, BR → br, PT → pt, IT → it, países de habla inglesa → en, el resto → es. Sin consultas nuevas.
- **Idiomas:** `mx` y `ar` cambian el principio de cualquier dirección (mismas direcciones que España; comprobado). En `en`, `it`, `pt` y `br` las actividades tienen otro nombre (la dirección española puesta en inglés abre un listado), así que solo se traduce la página del destino; las actividades se quedan en la web de España.
- **Mínimo de personas:** la tarjeta de la actividad dice «Mínimo N personas por reserva» (solo si N es 2 o más).

## Para CLAUDE.md (lo pone quien junte las tandas)

## V117a (Eric, 23-dic): los enlaces a Civitatis y el mínimo de personas
- **Todo enlace que abre la web de reservas sale de `enlaceDeReserva`** (`shared/affiliate/civitatis.js`; en la app lo pone solo, al pulsar, `src/lib/enlaceDeReserva.ts`): `aid=5206`, `cmp=jutrip_<ficha|dias|reservas|entradas|explorar|hoy>` (siempre), `fromDate`/`toDate` (las del viaje, o las del día concreto) y la web del mercado. Nunca la hora ni la sesión. Una pantalla nueva se marca con `data-cmp` y, si es de un día, `data-fecha-reserva`; un botón que no sea un enlace usa `openTicketShop`.
- **Un destino nuevo añade `excursions.civitatis_nombres`** (es, en, it, pt, br, mx, ar) en `data/pipeline_v2/<destino>.json` y pasa `node scripts/destino/generarDestinosCivitatis.mjs`.
- **El mínimo de personas es `MinimumPaxPerBooking`** (M mayúscula; 0 = sin mínimo). `pruebaV117a` lo vigila.

# V136a — Mapbox: las pruebas y el desarrollo no gastan Mapbox de verdad

> Mapbox nos ha cobrado 131,89 $ por el mes del 3-dic al 2-ene. Sin viajeros de verdad, casi todo lo ha gastado el ordenador de pruebas. Lo que pasó del gratis: **Directions 130.970 peticiones (gratis 100.000)** y **cargas de mapa 50.737 (gratis 50.000)**. Esta tanda corta ese gasto. Son 3 puntos; no subas hasta tenerlos los 3.

Reglas de siempre:
- No abras ni leas ningún archivo `.env*`. Nunca escribas ni enseñes una clave.
- Ninguna prueba toca el Supabase de producción.
- Design es un prototipo: mandan nuestros textos y datos. Un solo botón dorado por pantalla.
- «medalla» y «gema», nunca «sello» (salvo el pasaporte). Fuera solo los nombres de Booking, Civitatis y Stay22 (restaurantes y sitios sí llevan su nombre). Sin palabras con género.
- No quites nada que funcione sin apuntarlo en DECISIONES.
- **Los botones flotantes (la pestaña oscura y el [+] del Perfil) no se mueven ni se rediseñan.**
- Push sin --force. Nada de `git stash`, `git restore` ni `git checkout` de archivos.
- Como mucho 1 Chrome de prueba.
- Si hace falta una migración: NO pares y NO la apliques. Escríbela en `supabase/migrations/`, pon su texto SQL completo en el informe para que Eric lo pegue en Supabase, y sigue con todo lo demás (que la app no falle mientras no esté aplicada).

**Reglas de Eric:** todo funciona igual en las dos formas de crear un viaje: nuestra ruta y «la hago yo» (página en blanco). Pruébalo en los dos casos. **Todo es genérico: vale para TODOS los destinos (Roma, Lanzarote, Madrid, Tenerife…), nunca solo para uno; lo que dependa del destino sale de sus datos.** Y **la app avisa, nunca prohíbe**.


## Punto 1 — Las pruebas y el desarrollo no hablan con Mapbox (como con Supabase, V97g2)
- Mismo patrón que `shared/dev/sinSupabaseReal.js`: **sin el interruptor `PERMITIR_MAPBOX_REAL=1`**, el desarrollo (Vite, la API en 8787, las pruebas, cualquier agente) **no hace ninguna petición a `*.mapbox.com`** (api, events, tiles).
  - Pruebas: en `scripts/destino/_enLaApp.mjs`, junto al bloqueo de Supabase, bloquear `*://*.mapbox.com/*` (y `*.tiles.mapbox.com`) salvo con el interruptor.
  - Servidor de desarrollo: `server/routeAlgorithm.js › fetchWalkingMinutes`, la ruta de coche de `server/index.js` (~línea 1770) y `server/panel/proximamente.js` devuelven lo de siempre sin red (los minutos por defecto o la línea recta que ya hay), con un aviso claro una vez en la consola.
  - Cliente en desarrollo (`import.meta.env.DEV`): `src/lib/mapboxDirections.ts`, `mapboxGeocoding.ts`, `mapboxReverseGeocode.ts`, `mapboxAttractionsSearch.ts`, `nearbyPlacesSearch.ts` y las imágenes fijas (`portadaDelMapa.ts`, `MapaDelAlojamiento.tsx`, `AvisosDeViajeros.tsx`, `HoyDurante.tsx`, `MapaDelAviso.tsx`) no piden nada; los mapas (`new mapboxgl.Map`) no se crean: en su lugar, un recuadro gris «Mapa (desarrollo)».
  - **Producción no cambia en nada** (`import.meta.env.DEV` falso, `NODE_ENV=production` o `VERCEL`).
  - Los scripts que construyen datos (`buildTravelMatrix.mjs`, `construirMatrizCoche.mjs`, `lanzaroteCoordenadasRestaurantes.mjs`, `validar.mjs`) siguen pudiendo usar Mapbox, pero SOLO con el interruptor puesto a mano.
- Las pruebas que ahora fallan porque miraban un mapa o una dirección de Mapbox: arréglalas para que miren el recuadro de desarrollo; si alguna de verdad necesita Mapbox, apúntala en `docs/dias/MAPBOX_REAL_NECESARIO.md` y no la pases.

## Punto 2 — Un tramo que ya sabemos no se pregunta
- Los tiempos entre dos sitios del destino YA están en la matriz (`scripts/buildTravelMatrix.mjs`, `shared/routeEngine/travelTimes.js`). **Los tramos que se pintan en DÍAS y HOY** (`src/lib/mapboxDirections.ts`, `DestinationDistanceConnector.tsx`, `stopScheduling.ts`, `legLabel.ts`, `describeStopApi.ts`) **miran primero la matriz del destino**; solo un tramo con un sitio que no está en ella (el alojamiento, un sitio puesto a mano) va a Mapbox.
- Lo que se pregunta a Mapbox se guarda en el móvil (clave por par de puntos redondeados a 5 decimales y modo, 30 días), así que abrir DÍAS otra vez no vuelve a preguntar. Nunca Supabase para esto.
- Cada llamada a Mapbox que quede lleva un comentario que dice CADA CUÁNTO se hace y CUÁNTO cuesta (como las de Supabase, regla V36).
- En el informe: **cuántas peticiones a Directions hace abrir DÍAS de un viaje de 4 días en Roma y en Lanzarote, antes y después** (cuéntalas con el contador del punto 3, con el interruptor puesto una sola vez para medir).

## Punto 3 — Un contador y una prueba que vigila
- Contador de desarrollo como el de Supabase: en la consola, «Mapbox: X peticiones (Directions N · Geocoding N · Mapas N · Imágenes N)» cada minuto.
- `pruebaV136a`: abre RUTA, DÍAS, EXPLORAR, RESERVAS y HOY en Roma y Lanzarote (nuestra ruta y «la hago yo») y **falla si sale UNA sola petición a `*.mapbox.com`**. Debe entrar en la batería.
- Añade a `CLAUDE.md` una sección corta «V136a: desde desarrollo, Mapbox nunca» con lo de arriba (interruptor, qué hace cada parte, la prueba).

## El informe
- Paso por paso, según estos 3 puntos: qué has hecho, qué no y por qué.
- Las cifras de antes y después del punto 2.
- Lista de pruebas que tocaste y si alguna quedó en `MAPBOX_REAL_NECESARIO.md`.
- Si usaste `PERMITIR_MAPBOX_REAL=1`, para qué y cuántas peticiones fueron («no se usó» también se dice).

Al terminar:
- Si existe `npm run pruebaRepaso` (la red de seguridad de lo que Eric ya ha aprobado), pásala antes de subir: si algo que ya funcionaba falla, arréglalo antes de subir.
- Pasa `tsc`, `npm run build` y `pruebaDestinos` antes de subir. Haz `git pull` y luego commit y push (sin --force).
- Cierra los servidores y navegadores de prueba.
- Reinicia el api-server.
- Escribe `docs/dias/INFORME_V136a.md` y dame un resumen corto, en palabras sencillas: qué has hecho, qué pruebas pasan y, si hay migración, su SQL completo.
- **En el informe, una lista PUNTO POR PUNTO, con el MISMO número y título que en este prompt, y cada línea del punto (cada guion) con una de estas marcas:**
  - ✅ HECHO — qué has cambiado y dónde (pantalla).
  - 👀 HECHO SIN VER EN PANTALLA — hecho en el código, pero no lo has podido mirar en el móvil de prueba: Eric lo tiene que revisar.
  - ❌ NO HECHO — por qué (y qué haría falta).
  - ❓ DUDA — la pregunta concreta.
  No te saltes ninguna línea, aunque sea pequeña. Nada de «hecho» sin decir qué.

- **En el informe, una sección «Para volver a mirar en el repaso»:** los puntos del repaso (o pantallas) que tus cambios pueden afectar, para que Eric mire solo eso. Si ninguno, pon «ninguno».

No apagues el PC ni programes el apagado.

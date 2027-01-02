# V136a — Mapbox: las pruebas y el desarrollo no gastan Mapbox de verdad

## Punto 1 — Las pruebas y el desarrollo no hablan con Mapbox
- ✅ HECHO — Interruptor `PERMITIR_MAPBOX_REAL=1` (`shared/dev/sinMapboxReal.js`, `vite.config.ts`, `src/lib/mapbox.ts`).
- ✅ HECHO — Pruebas: `_enLaApp.mjs` bloquea `*.mapbox.com` y `*.tiles.mapbox.com`.
- 👀 HECHO SIN VER EN PANTALLA — Servidor de desarrollo: minutos andando, ruta en coche y «Próximamente» contestan lo de siempre sin red, con un aviso en la consola.
- ✅ HECHO — Cliente en desarrollo: direcciones, búsquedas e imágenes fijas no piden nada; en los mapas sale el recuadro «Mapa (desarrollo)». La búsqueda de ciudades contesta con una lista corta propia (`src/dev/lugaresDeDesarrollo.ts`), para poder crear viajes en las pruebas.
- ✅ HECHO — Producción no cambia: en la versión publicada se usa la clave de siempre (comprobado en el archivo construido).
- ✅ HECHO — Los cuatro scripts de datos solo usan Mapbox con el interruptor (también `verifyDays.mjs`).
- ✅ HECHO — Pruebas que miraban mapas: pasan con el recuadro. Una queda en `MAPBOX_REAL_NECESARIO.md` (`pruebaV41_globo`).

## Punto 2 — Un tramo que ya sabemos no se pregunta
- ✅ HECHO — DÍAS y HOY miran primero la matriz del destino (`src/lib/tramoSabido.ts`).
- ✅ HECHO — Lo preguntado a Mapbox se guarda en el móvil 30 días (5 decimales y modo; como mucho 500 tramos). Nada en Supabase.
- ✅ HECHO — Cada llamada que queda lleva su comentario de cada cuánto y cuánto cuesta.
- ✅ HECHO — Cifras al abrir DÍAS (peticiones a Directions):

| Viaje | Antes | Después |
| --- | --- | --- |
| Roma, 4 días | 46 | 11 |
| Lanzarote, 6 días | 19 | 19 |

- ❓ DUDA — Lanzarote no baja porque su matriz es solo de coche y la app pregunta esos tramos a pie. ¿Quieres que, en un destino de coche, los tramos a pie se calculen sin Mapbox (línea recta) o que se construya su matriz a pie?
- La cifra de Lanzarote es de un viaje de 6 días, no de 4 como pedías.

## Punto 3 — Un contador y una prueba que vigila
- 👀 HECHO SIN VER EN PANTALLA — Contador en la consola cada minuto (`src/dev/contadorDeMapbox.ts`).
- ✅ HECHO — `pruebaV136a` (32 comprobaciones, 0 fallos): Roma y Lanzarote, nuestra ruta y «la hago yo», las cinco pestañas, ninguna petición a Mapbox. Entra sola en la batería.
- ✅ HECHO — Sección «V136a» en `CLAUDE.md`.

## Pruebas
- `npm run pruebaRepaso`: 94 puntos, 0 fallan.
- `pruebaDestinos`: 215 comprobaciones, 0 fallos. `tsc` y `npm run build`: bien.
- Puestas al día: `pruebaV97g2`, `_enLaApp.mjs`. En verde además: V101, V109b, V110b, V115b, V115b_app, V120a, V93c, V95a, V102d, V103d, 10S3_A, 10S5_J.
- No se ha pasado la batería completa.

## Interruptor y claves
`PERMITIR_MAPBOX_REAL=1` se puso una vez en el Vite de pruebas para intentar medir. El Chrome de prueba seguía bloqueando Mapbox: **0 peticiones llegaron a Mapbox**. Las cifras se contaron en el móvil de prueba, sin salir nada. `PERMITIR_SUPABASE_REAL` no se usó. Sin migración.

## Para volver a mirar en el repaso
- DÍAS y HOY: los minutos y el modo (a pie, coche, transporte) entre paradas, porque ahora salen de la matriz del destino.

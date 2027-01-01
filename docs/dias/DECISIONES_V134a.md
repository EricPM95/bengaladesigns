# Decisiones de la V134a · La app de las tiendas

- **Nombre «Jutrip», identificador `app.jutrip`.** El identificador NO se puede cambiar después de publicar en las tiendas.
- La app lleva dentro la versión compilada (`dist`); no carga jutrip.app. Solo las llamadas a `/api` salen a jutrip.app.
- Capacitor 9.2.1 (Android mínimo 8.0).
- La dirección sale de `src/lib/direccionDeLaApp.ts`. El permiso del servidor (CORS) es solo para `https://localhost` (Android) y `capacitor://localhost` (iPhone): `server/appNativa.js`.
- Dentro de la app no se registra el service worker (se quedaría con la versión vieja al actualizar) ni se pide «añadir a la pantalla de inicio».
- Dentro de la app no se usa `sendBeacon` (no puede salir a jutrip.app): va por `fetch`.
- iPhone NO se monta todavía (hace falta la cuenta de Apple y un Mac o un servicio en la nube).

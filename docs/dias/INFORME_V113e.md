# INFORME V113e · Fallo de las fotos del álbum

**Causa real:** no era la V112b. La cámara de HOY guardaba la foto con el id de la fila guardada del viaje (`activeTripId`) y el álbum, Ficha › «Tus recuerdos», el Perfil y «Mis viajes» leen por `route.id`. La foto subía (de ahí la animación «va a tu Perfil») pero quedaba bajo un id que nadie lee.

## Qué se hizo
1. **Punto 1:** `src/lib/idDeFotosDelViaje.ts` (una regla: se guarda con `route.id`, se lee con los dos ids; el resolutor lo pone `idDeViajeEnLaNube.ts`). Cambios en `fotosViaje.ts`. Las fotos ya hechas con el otro id salen solas: sin migración. Si una foto falla, «No se ha podido guardar la foto · Reintentar» (`subirYComprobar` en `camaraViaje.ts`, `AvisoDeFotoFallida` en `CamaraViaje.tsx`); «Foto guardada» y el vuelo al Perfil solo cuando ya está en el álbum.
2. **Punto 2:** sin pase, «¿De qué parada es?» si no hay parada; si ya tiene foto, «Más fotos con el Pase {destino}» (lleva al pase) / «Cambiar la que tenía» / «Dejar la que tenía». Con pase, sin límite.
3. **Punto 3:** `pruebaV113e` con una foto de 4000 × 3000 (5 MB): guardada (2500 × 1875, ~890 KB), en el álbum, en Ficha › Tus recuerdos (se ve la grande, 2500 px de ancho) y contada en «Mis viajes». Capturas en `docs/dias/V113e_capturas/` (44).

## Pruebas
- `pruebaV113e`: Roma y Lanzarote, nuestra ruta y «la hago yo», sin y con pase: todas en 0 fallos (codigo 11/11; sesiones de 18 a 22 comprobaciones; lanzadas por partes).
- `pruebaJutrip` 130/0; `pruebaV103i` 90/0; `pruebaV112b` 63/0; `pruebaCuentas1` 314/0; `pruebaTanda10F` 84/0; `pruebaV26` 44/0 (la 1.ª vez falló con 2 por el Vite compartido; repetida sola, bien); `pruebaFotos6z3` 52/0 y `pruebaTanda6z6b` 80/0 (sus mocks solo conocían `.eq`: añadido `.in`).
- `pruebaDestinos` (de la V113a): solo su parte de código, 7/0.
- `tsc` limpio, `npm run build` completo bien.
- **NO pasadas / fallan por otra causa:** `pruebaV12` (logros de viajero del resumen demo, no es de fotos); `pruebaTanda10N6_recuerdos` (usa el Supabase de verdad: sin el interruptor da «No se ha podido subir la foto»); `pruebaV36_cliente` (pide el Vite estable de pruebas, el 5173 es el del otro agente); `pruebaDestinos` completa. No se pudo comprobar el Storage real.

## Dudas para Eric
Ver `DECISIONES_V113e.md` (si se cierra «¿De qué parada es?» la foto no se guarda; límite real de Storage no probado).

Migración: ninguna. Supabase real: no se usó el interruptor. Consultas nuevas: 0.

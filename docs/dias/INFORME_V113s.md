# Informe V113s (22-dic) — HOY: el día de prueba, «Todo lo que hace HOY» y «Lo que te dejaste ayer»

## Qué se ha hecho
1. **Diez tarjetas** en «Todo lo que hace HOY» (`tarjetasDeHoy2.ts`): la cámara y los logros se separan en «Guarda tus recuerdos», «Gana recompensas en cada sitio» y «Rellena tu pasaporte», y los otros cinco títulos y líneas cambian como pedía el prompt (en coche se mantienen las líneas de coche y del tiempo).
2. **HOY antes del viaje con día de prueba:** arriba del todo la tarjeta dorada del regalo («TU DÍA DE PRUEBA · El jueves 24, HOY completo y gratis · Dentro de 2 días · no tienes que hacer nada, solo entrar a la pestaña HOY») en vez de la pastilla del pase; fuera el bloque dorado de abajo. «Adelanto · Tu día 1» enseña solo 3 paradas + «+ N paradas más · Ver el día entero ›»; si el día 1 es el de prueba, sin candados y «Este día lo tienes gratis».
3. **«Lo que te dejaste ayer»:** H6 también cuenta las recompensas pendientes de ayer (marcó [Visto] y le faltó la foto): tres formas (solo sin marcar, solo recompensas, las dos). V8 con el estilo nuevo (mármol, tira con fotos y «+N», [Subir mis fotos], «Ahora no») y sus dos antetítulos (día de prueba / pase comprado).
4. Todo igual en Roma y Lanzarote: HOY antes del viaje se probó en «nuestra ruta» y «la hago yo» (pruebaV113h); H6 y V8 se probaron en «nuestra ruta» (pruebaV113s); el código de H6/V8 es común y no distingue cómo se creó el viaje.

## Pruebas pasadas (resultados reales)
- `npx tsc -p tsconfig.app.json --noEmit`: 0 errores.
- `npm run build`: bien.
- `pruebaV113s` (nueva, corta): código 27/27 · Roma 8/8 · Lanzarote 8/8, 0 fallos.
- `pruebaV113h` (HOY antes del viaje, la tocada): Roma 82/82 y Lanzarote 82/82, 0 fallos (con la prueba puesta al día para el regalo arriba).
- `pruebaV84 manana` (H6 y V8 de siempre): 22/22, 0 fallos.

## NO pasadas (modo rápido, orden de Eric)
- Batería completa y `pruebaDestinos`: se pasan al final de las tres tandas.
- Sin capturas (modo rápido). El «guion» del punto 4 del prompt (Roma 24-27 dic, ida que llega a las 16:30) NO se ha corrido tal cual: se probaron los mismos casos con el montaje de pruebas (día de prueba a 3 días, V8 de prueba y de pase, H6 con las dos cosas).
- `pruebaTandaHOY2_A` solo se actualizó (títulos esperados); no se ha vuelto a correr.

## Consulta a Supabase (V36)
Ninguna nueva en la base. `GET /api/logros/lo-de-ayer` (ya existía; la usa V8) ahora también la pide H6: UNA vez por viaje y día, solo cuando H6 podría salir, ~150 bytes por parada pendiente (unos 4-5 KB con 30 sitios). Comentado en `src/lib/recompensasDeAyer.ts`. No se usó `PERMITIR_SUPABASE_REAL`.

## Migración
No hace falta ninguna.

## Dudas
Ver `docs/dias/DECISIONES_V113s.md`.

## Procesos
Un Vite en 5173 (arrancado por mí, cerrado al acabar); la API en 8787 no se ha tocado (no cambié `server/` ni datos). Un Chrome de prueba a la vez, cerrado por prueba.

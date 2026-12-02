# REPASO P2c (2-dic) — acabar y subir la P2b con lo decidido

- ✅ **1. Las fechas: la regla nueva, con migración.** 0096 (`supabase/migrations/0096_fechas_del_viaje.sql` + `docs/dias/COMPROBAR_0096.sql`), **sin aplicar** (la aplicas tú). Probada en PGlite con todas las migraciones: lo bloqueado falla; todo lo de «sigue funcionando» pasa; el administrador con el modo, pasa; el margen de un día, pasa (53/0). La app funciona igual con ella y sin ella (no llama a nada nuevo).
- ✅ **2. En la app, lo mismo.** Durante: se añade y se quitan solo días futuros, el inicio fijo; acabado: ni añadir ni quitar; modo de pruebas: todo. Hoy y los días pasados no se tocan (probado añadiendo, quitando, moviendo la vuelta por el calendario con la ruta rehecha y con «Recuperar mi ruta»).
- ✅ **3. Pruebas 10H y 10I al día.** 51/0 y 59/0.
- ✅ **4. Un solo trayecto hasta el aeropuerto.** La tarjeta y las 2 horas del resumen usan la misma función (`trayectoHastaElSitio`).
- ✅ **5. Pruebas y batería.** Batería entera: 377 pruebas en 143 min; 360 bien a la primera y 17 caídas, **todas en 0 al repetirlas solas**: 9 porque la prueba daba por hecho la regla antigua (se han puesto al día) y 8 por la carga del ordenador. `pruebaFotosLanzarote` sigue igual: 238 comprobaciones y 0 fallos, pero Node se cierra en Windows con el fallo 3221226505 (libuv); no es un fallo de la app. `pruebaFase6y5_envivo_real` no entra (Supabase real).

Cómo queda en Lanzarote: las pruebas de navegador de `pruebaP2b` son con un viaje a Lanzarote (en marcha, acabado y por empezar). La regla no depende del destino.

## Pruebas de la tanda (todas en 0 fallos)
pruebaP2b 94/0 · pruebaP2c_fechas_sql (la migración) 53/0 · pruebaV92b 94/0 · pruebaV91 104/0 · pruebaV79_a 80/0 · pruebaTanda10H 51/0 · pruebaTanda10I 59/0 · pruebaJutrip 130/0 · `npm run build` sin errores.

Lo de la P2b está en `REPASO_P2b.md` (se sube en esta misma tanda). Sin probar en un iPhone de verdad.

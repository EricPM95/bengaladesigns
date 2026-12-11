# Resumen de la noche del 11-dic

✅ HECHO (subido, en producción y comprobado) · 🟡 A MEDIAS · ❌ NO HECHO · ❓ PREGUNTA PARA ERIC (están enteras en `PREGUNTAS_NOCHE_11DIC.md`)

## V100d · Las 3 respuestas de rutas, las pruebas viejas y los créditos

1. **Las 3 respuestas de rutas**
   - 1 h para instalarse en todos los destinos — ✅ HECHO. Lanzarote daba 20 min. Comprobado con: `pruebaV100_rutas` y `pruebaTandaLL_LZ`.
   - Llegando a las 22:30 o más tarde, día 1 solo con la llegada y las reservas — ✅ HECHO. Antes, con un Free Tour reservado, además ponía una cena. Comprobado con: `pruebaV100_rutas` (Roma y Lanzarote). ❓ 7: lo leí como «22:30 o más tarde».
   - Free Tour reservado, siempre en su día y hora — ✅ HECHO. Antes no salía en viajes de 1 y 2 días de Roma, y nunca en Lanzarote. Comprobado con: `pruebaV100_rutas`. ❓ 5 y 6: en Lanzarote no cuenta el trayecto en coche, y lo que iba a esa hora se corre detrás.
   - Comprobar las tres en Roma y Lanzarote y pasar las 60 rutas — ✅ HECHO. `pruebaV100_rutas` 54 comprobaciones, 0 fallos (las 60 rutas y 14 casos nuevos; 1 aviso ya conocido).
   - Esperar a `pruebaFase6y5_motor` y dar su veredicto — ✅ HECHO. Se esperó. **Veredicto: había un fallo de verdad.** Con dos reservas, el día puede quedar desordenado y una reserva de las 10:00 salir como «Tarde». El resto de la prueba, 0 fallos.
   - El arreglo de ese fallo (no lo pedía el prompt) — 🟡 A MEDIAS. Bajó de 76 a 64 fallos en una fecha. Lo que queda viene de una decisión tuya anterior (la reserva se queda donde está su parada). ❓ 8: ¿se queda donde está o pasa a su hora? Si dices «a su hora», ya está probado.
2. **Las pruebas viejas**
   - `pruebaPantallas8b` — ✅ HECHO. 173, 0 fallos. Sin tocar la app.
   - `pruebaFase6z6fWikimedia` — ✅ HECHO. 42, 0 fallos. Sin tocar la app.
   - `pruebaTanda7_respuestas` encuentra sola el puerto — ✅ HECHO. 264, 0 fallos. Sigue avisando del viaje 11 (Free Tour a las 19:00: el resto del día no cabe por 105 min); es un pendiente ya conocido.
3. **Créditos de las fotos**
   - Las 18 de Roma de Wikimedia — ✅ HECHO. Autor y licencia mirados en Commons. Comprobado con: `pruebaV93c`.
   - Revisar Lanzarote y los Dorados — 🟡 A MEDIAS. Añadida 1 de Lanzarote, y 8 de Unsplash y Turismo de Haría; los Dorados estaban bien. Sin crédito con nombre: 10 fotos de la pantalla de entrada (no se sabe el autor), las de hoteles y las de excursiones. ❓ 1 a 4.
   - `pruebaV93c` falla si una foto de Commons no está en «Créditos» — ✅ HECHO. Probado quitando una a propósito. 119, 0 fallos.
4. **Subir REGLAS_RUTAS** — ✅ HECHO.

**Pasan:** `pruebaV100_rutas` 54 · `pruebaV100_pantallas` 17 · `pruebaV93c` 119 · `pruebaPantallas8b` 173 · `pruebaFase6z6fWikimedia` 42 · `pruebaTanda7_respuestas` 264 · `pruebaJutrip` 130, todas con 0 fallos.
**Commit:** 158b9132. No se usó el Supabase real.
**Sin comprobar:** el apartado «Otras fotos de los lugares» no se ha mirado en pantalla.

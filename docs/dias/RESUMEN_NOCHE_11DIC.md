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

## Aviso: por qué se paró la noche
Windows reinició el PC solo a las 06:35 para instalar una actualización. Cortó a los dos agentes de la V100c. Se reanudó a las 12:20.

## V100c · Pantallas: lo que quedó de la V100

1. Entradas, un solo botón dorado — ✅ HECHO. Solo la primera [Reservar entrada] que falta; en Excursiones igual. Comprobado con: `pruebaV100c_a` (Roma y Lanzarote) y captura `1_entradas_*`.
2. Botón del mapa del alojamiento en claro — ✅ HECHO. `pruebaV100c_a`, `pruebaV45_mapa`, captura `2_alojamiento_*`.
3. «Presumir de mi colección» solo abajo — ✅ HECHO. `pruebaV100c_a`, `pruebaV82`, `pruebaV96e`, capturas `3_presumir_*`.
4. «La vuelta al mundo» sin km, con la frase nueva — ✅ HECHO. `pruebaV100c_a`, captura `4_vuelta_roma`.
5. Fuera solo Booking, Civitatis y Stay22 — ✅ HECHO. Quedaba un texto en Lanzarote (kayak en Papagayo). `/privacidad` y el panel los conservan (❓ pregunta 3 de V100c). `pruebaV100c_b`.
6. «Toca para añadirlo a tu viaje» y buscar «pool» — ✅ HECHO. No había otro «pool» visible. `pruebaV100c_a`.
7. Aviso largo: 3 sitios y «y N más» — ✅ HECHO. `pruebaV100c_a`, captura `7_aviso_largo_roma`.
8. Lanzarote: «Desde el alojamiento» / «Desde Costa Teguise» / «Desde Arrecife» — ✅ HECHO. `pruebaV100c_b`, capturas `hoy_desde_*`. ❓ 1 y 2 de V100c: sin zona, las horas de DÍAS no salen aún de Arrecife; Roma sigue con «Desde el centro».

**Lo que quedó sin mirar en la V100**
- Botones dorados de más — 🟡 A MEDIAS. Entradas, alojamiento y «Presumir» hechos. En RESERVAS queda uno por cada bloque abierto (❓ pregunta 5 de V100c).
- Los textos apuntados — 🟡 A MEDIAS. Quitado «4 países» repetido en «Mis viajes». «Sal de casa a las…» no se ha tocado (❓ pregunta 6).
- Las dos fotos de EXPLORAR de Lanzarote — ✅ HECHO. De Wikimedia Commons, con su crédito. `pruebaV93c`, captura `explorar_lanzarote`. ❓ 4: ¿te valen?
- Título «Navidad en Roma» — ✅ HECHO. Capturas `titulo_navidad_390` y `_360`.

**Apuntar:** `DECISIONES_V100c.md` — ✅ HECHO.
**Pasan, con 0 fallos:** `pruebaV100c_a` 21 · `pruebaV100c_b` 30 · `pruebaV100_pantallas` 17 · `pruebaJutrip` 130, y las de lo tocado.
**Queda en rojo:** `pruebaV83`, 2 fallos: es una prueba vieja (cambió en la V99); va a la batería.
**Commit:** 22b511e2. No se usó el Supabase real.

## V100e · Tus 9 respuestas

- Regla de fondo: lo del motor vale para todos los destinos — ✅ HECHO. Apuntada en `REGLAS_RUTAS` y `CLAUDE.md`.
1. «Otras fotos de los lugares», vale — ✅ HECHO. Mirada en pantalla (capturas `V100e_capturas/creditos_*`).
2. Las 10 fotos de la entrada son tuyas — ✅ HECHO. `pruebaV39C` 110.
3. Fotos de hoteles con permiso — ✅ HECHO. Los 12 hoteles. `pruebaV28` 58.
4. Fotos de excursiones de Civitatis, con permiso, sin nombrarlo — ✅ HECHO. `pruebaV93c` 120. El nombre sigue en `/privacidad` y en tu panel.
5. Free Tour en coche: cuenta ida y vuelta y rehace el día — ✅ HECHO. `pruebaV100_rutas` (Lanzarote).
6. Lo que el tour enseña se quita ese día — 🟡 A MEDIAS. Hecho en Roma. En Lanzarote no hay datos de qué enseña el tour de Teguise, así que no se quita nada (❓ pregunta 1 de V100e). `pruebaV100_rutas`.
7. 22:30 o más tarde — ✅ HECHO (ya estaba en la V100d).
8. El día se reorganiza para que la reserva quede a su hora — 🟡 A MEDIAS. Hecho: orden por hora, sin etiqueta «Tarde», grupos juntos, el acceso justo antes, ninguna parada desaparece; en Roma y Lanzarote. **Falta:** en un día muy lleno una visita puede quedar demasiado tarde, incluso con el sitio ya cerrado (❓ pregunta 2 de V100e). `pruebaFase6y5_motor` 142.221 y `pruebaV100_rutas` 70, en 0. No se ha mirado en pantalla un día reorganizado.
9. Día y noche del mismo sitio en días distintos — ✅ HECHO. En 68 rutas de Roma: de 10 choques a 0. `pruebaV100_rutas`.
- Prueba de la 10S3 al día y apuntado en DECISIONES y REGLAS_RUTAS — ✅ HECHO.

**Pasan, con 0 fallos:** `pruebaV100_rutas` 70 (1 aviso ya conocido) · `pruebaFase6y5_motor` 142.221 · `pruebaTandaLL_LZ` 2.116 · `pruebaV93c` 120 · `pruebaJutrip` 130 · `pruebaTanda10S3_D` 33 · `pruebaV36` (4 pruebas).
**Commit:** 5fee6c3d. No se usó el Supabase real.

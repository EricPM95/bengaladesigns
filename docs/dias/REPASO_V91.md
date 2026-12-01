# REPASO V91 (1-dic) — lo ganado en un sitio (orden, gemas a la vez, resumen del sitio y [Saltar]), «Tu primer día» nuevo, Venecia y los destinos nuevos

Capturas en modo iPhone (390 × 844) en `docs/dias/V91_capturas/` (`app_*.jpg`; los dibujos de Design, `design_*.jpg`). **Sin migración.** Decisiones con mi propuesta en `DECISIONES_V91.md`. Una línea por punto: ✅ hecho · 🟡 a medias · ❌ no hecho.

- ✅ **1. El orden.** Emblema oculto → maravilla → gemas → colección completa (una por colección) → resumen del sitio → medalla → país, destino y patrimonio → logros de viajero → EXP → nivel o rango. Probado con el servidor real (Panteón: primero el emblema).
- ✅ **2. Gemas nuevas (M1 y M2).** Una gema = la insignia grande; varias = filas de 2 columnas, más grandes, todas a la vez y con un solo sonido (dura lo mismo que una). También si una completa su colección. Vuelven a salir TODAS las insignias; «También suma en…» solo queda en la tarjeta de la parada.
- ✅ **3. Resumen del sitio (FS1 y FS2).** Solo si el sitio dio más de un tipo de cosa; quieto; nombre del sitio arriba; gemas, emblema y maravilla del mismo tamaño con su línea; sin la medalla; se desliza y [Seguir] fijo.
- ✅ **4. [Saltar].** Pastilla pequeña arriba a la derecha en cada pantalla de lo ganado; lleva a la EXP (y al nivel o rango si toca); la EXP no lo lleva.
- ✅ **5. La hoja de abajo.** Solo con emblema oculto, sin ubicación, o un imprescindible/maravilla que no da nada. Con una gema normal, sin hoja y sin la franja «Nueva gema».
- ✅ **6. «Tu primer día» nuevo (L0a y L0b).** Filas solo si tocan y en su orden; km calculados con `kilometros.js`; «Logros de viajero» la última; «Cómo funciona» siempre; [Empezar mi día] fijo.
- 🟡 **7. Venecia y los destinos nuevos.** ✅ EX13b (3, 2 y 1 foto), ✅ ND1 y ND2 (una vez por destino, nunca junto a EX13, banderas de los destinos curados), ✅ el mapa de destinos en ese destino. 🟡 EX13c: la pantalla y el servidor están probados, pero **[Subir mis fotos] no lo he podido probar con un móvil real** (galería y fotos con ubicación).
- ✅ **8. Sonidos.** Tarjetas «Gemas nuevas (varias a la vez)» y «Resumen del sitio» en el estudio (de 39 a 41); no queda ninguna tarjeta que no suene.
- ✅ **9. Pruebas.** Ver abajo.

## Pruebas
**Todas en 0 fallos:** `pruebaV91` nueva (104: orden, 3 gemas a la vez con un sonido, resumen del sitio solo con más de un tipo, [Saltar] a la EXP, sin hoja tras una gema normal, «Tu primer día» con sus filas y km calculados, EX13b con 3, 2 y 1 foto y EX13c, ND una vez y nunca junto a EX13), `pruebaV38B` (65), `pruebaV86f` (76), `pruebaV86i` (pura 32 · vuelta 13 · primer día 9 · bucle en 0; la parte «vuelta» falló una vez por el Vite viejo con dos copias del almacén, repetida tras reiniciarlo), `pruebaV90` (87), `pruebaLogros1` (459), `pruebaLogros2` (53) y `pruebaJutrip` (130). `npm run build` sin errores.

**Pruebas puestas al día porque esta tanda cambia lo que miraban:** `pruebaV38B` (`pedazos_1` ahora espera UN solo sonido para todas las gemas; 41 tarjetas), `pruebaV86f` (ya no hay hoja ni «También suma en…» en la pantalla grande) y `pruebaLogros1` (el orden nuevo). **No las he corrido y siguen esperando el «Saltar todo» de antes:** `pruebaV6`, `pruebaV7`, `pruebaV25_congelado` y `pruebaV29` (DECISIONES §2).

## Cómo queda en Lanzarote
El mismo código. «Tu primer día» en Lanzarote (L0b): 7 colecciones, 11 secretos, sin fila de maravilla (no tiene), sin patrimonio, sin país ni destino nuevos si ya los tiene, km desde su origen y la medalla que ya tenga (probado con datos reales de Lanzarote en `pruebaV91`). Gemas, emblema y resumen del sitio van igual (el servidor da el nombre del sitio con el catálogo de cada destino). Los destinos nuevos (ND/EX13) no dependen del destino: leen los datos de cada uno.

## Qué no he podido comprobar
- [Subir mis fotos] de EX13c con un móvil real (selector de la galería, fotos con ubicación dentro).
- Que `salida_app` deje fuera a Roma de los «destinos nuevos» (DECISIONES §6): depende de un valor de la base que no he leído.
- El sonido del resumen del sitio es provisional.
- El mapa de ND1/ND2 en desarrollo sale sin fondo (necesita el token de Mapbox); las banderas de ND2 salen con destinos de verdad (en la prueba eran de mentira).

## Capturas: app al lado de Design

| Dibujo de Design | La app |
|---|---|
| M1 y M2 · Gemas nuevas<br><img src="V91_capturas/design_M1_M2.jpg" width="300"> | M1 · una gema<br><img src="V91_capturas/app_M1_una_gema.jpg" width="240"> M2 · tres gemas a la vez<br><img src="V91_capturas/app_M2_tres_gemas.jpg" width="240"> |
| FS1 y FS2 · Final del sitio<br><img src="V91_capturas/design_FS1_FS2.jpg" width="300"> | FS2 · el Coliseo (3 gemas y la maravilla)<br><img src="V91_capturas/app_FS2_resumen_coliseo.jpg" width="240"> |
| [Saltar] | [Saltar] en la maravilla → EXP y nivel<br><img src="V91_capturas/app_saltar_va_a_la_exp.jpg" width="240"> |
| L0a y L0b · Tu primer día<br><img src="V91_capturas/design_L0a_L0b.jpg" width="300"> | L0a · Roma<br><img src="V91_capturas/app_L0a_primer_dia_roma.jpg" width="240"> L0b · Lanzarote<br><img src="V91_capturas/app_L0b_primer_dia_lanzarote.jpg" width="240"><br>Abajo: <img src="V91_capturas/app_L0b_primer_dia_lanzarote_abajo.jpg" width="240"> |
| EX13b · con 3 fotos<br><img src="V91_capturas/design_EX13b.jpg" width="300"> | EX13b · 3 fotos<br><img src="V91_capturas/app_EX13b.jpg" width="200"> 2 fotos<br><img src="V91_capturas/app_EX13b2.jpg" width="200"> 1 foto<br><img src="V91_capturas/app_EX13b1.jpg" width="200"> |
| EX13c<br><img src="V91_capturas/design_EX13c.jpg" width="300"> | EX13c<br><img src="V91_capturas/app_EX13c.jpg" width="240"> |
| ND1 y ND2 · Nuevos destinos<br><img src="V91_capturas/design_ND1_ND2.jpg" width="300"> | ND1<br><img src="V91_capturas/app_ND1.jpg" width="240"> ND2<br><img src="V91_capturas/app_ND2.jpg" width="240"> |

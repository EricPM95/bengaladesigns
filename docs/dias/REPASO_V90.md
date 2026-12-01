# REPASO V90 (1-dic) — los logros de las excursiones: sitios únicos (Pompeya), destinos visitados en un día, fotos que dan recompensas después y «La vuelta al mundo» nueva

Capturas en modo iPhone (390 × 844) en `docs/dias/V90_capturas/` (`app_*.jpg`; las imágenes para compartir, a 1080 × 1920, en `compartir_*.png`; los dibujos de Design, en `design_*.jpg`). **Sin migración.** Decisiones con mi propuesta en `DECISIONES_V90.md`. Una línea por punto: ✅ hecho · 🟡 a medias · ❌ no hecho.

- ✅ **1. Sitio y lugar.** `tipo: sitio | lugar` en los datos de las excursiones (Roma y Lanzarote). Pompeya = sitio; el resto = lugar.
- ✅ **2a. «Sitios únicos»** en «Todos mis logros», debajo de las maravillas: «1 de 1», filas de 3, los que faltan en silueta con su nombre; no es de ningún destino (Roma sigue con sus 14 emblemas, probado).
- ✅ **2b. La ficha** (la azul, «SITIO ÚNICO»): nombre, frase, «Conseguido el 11 mar 2026», [Compartir], [Volver a ver] y la pastilla de la vitrina arriba a la derecha.
- ✅ **2c. Por país** («Italia · 1 de 1») y en la vista «Países», dentro de la tarjeta de cada país.
- 🟡 **2d. En el Resumen del viaje** en que se ganó: el dato llega y la fila «Sitio único» está hecha, pero no he sacado captura del Resumen.
- ✅ **2e. El emblema de Pompeya** (dibujo y animación de Design, E14) con los mismos momentos clave que Roma; entra en la tarjeta «Emblema de Roma» del estudio (sin tarjeta nueva).
- 🟡 **2f. La historia de Pompeya**: escrita con su fuente (DECISIONES §4), sin audio; la app todavía no la enseña ni la reproduce.
- 🟡 **3a. Destino visitado en un día cuenta como visitado**: cuenta en destinos, en el contador del pasaporte y en el país; el mapa y el sello del pasaporte no (necesitan un destino con medalla; DECISIONES §5).
- ✅ **3b. Sus km** suman a «La vuelta al mundo» como un recorrido más («Roma → Florencia»); en Lanzarote suma Fuerteventura y La Graciosa no (es de Lanzarote).
- ✅ **3c. Si el destino existe**, sus gemas, medallas y emblemas se ganan solos (probado con un destino de mentira).
- ✅ **3d. N4** en la misma fila: Florencia (existe) con su medalla de plata y «Visitada en una excursión de un día desde Roma · 12 mar 2026»; Venecia (no existe) con medalla vacía y «Aún sin medalla · Llegará pronto a Jutrip» con su foto.
- 🟡 **3e. UNESCO**: números comprobados en la lista de Wikipedia (la UNESCO da 403 a mis herramientas); enlaces y tabla en DECISIONES §6.
- ✅ **4a-4f. Las fotos dan recompensas después.** La visita y la foto con su sitio y fecha ya se guardaban (V86, V88). Cuando llega el destino, las fotos CON ubicación del día de la excursión dan sus gemas y su medalla; un aviso UNA vez («Florencia ya está en Jutrip: tus fotos del 12 de marzo te dan 2 gemas y su medalla de plata»). Probado con un destino de mentira.
- 🟡 **4b. La cámara guarda la ubicación del móvil** al hacer la foto (mismo guardado, sin consultas nuevas): hecho y compila; sin probar con un móvil real. 🟡 **4c.** una foto sin ubicación prueba el día pero no da gemas (DECISIONES §7).
- ✅ **5. El punto de cada destino** sale de los datos (`puntosDeDestino.ts`); fuera la tabla a mano de `geometria.ts` y la de `PasaporteScreen`.
- 🟡 **6a. Las 9 medallas**: la página de Design con las 9 no está en el zip; uso «Medalla Destino» con el globo, etapas 1-9 y el metal lila de Design desde la «Vuelta y media» (DECISIONES §1).
- ✅ **6b. 4 metas nuevas con su EXP** (60.113 · 1.250, 80.150 · 1.500, 120.225 · 2.000, 384.400 · 3.000); las 5 de siempre no cambian; ya no hay metas «de enseñar».
- 🟡 **6c. Niveles**: desde el 6, 1.500; nadie baja; no puedo leer la EXP de Eric ni de las cuentas de prueba: tabla antes/después en DECISIONES §2.
- ✅ **6d. Imágenes para compartir S1 y S2** (1080 × 1920, datos reales). Instrument Serif y Geist salen bien; Geist Mono no estaba cargada y cae a una de reserva (DECISIONES §8).
- 🟡 **7. Pruebas**: `pruebaV90` (87), V82 (56), V83 (92), V85 (102), Logros1 (459), Logros2 (53) y Jutrip (130) en 0; V36 servidor (31) y V36B (41) en 0; `npm run build` sin errores. **No están en 0:** `pruebaV38B` (3 fallos de la parte «pedazos_1» del estudio), `pruebaV36C` (3: cuenta 31 tarjetas del estudio y hay 39 desde la V86i, más «nivel» y «rango» del marco) y `pruebaV36_cliente` (3 de montaje: no abre HOY con el Supabase de mentira, falta la barra de pestañas y «se guarda solo con cambios reales»; lo que mide sí da bien: app quieta y 30 min en segundo plano, 0 peticiones). **Las tres fallan igual en la versión anterior** (el último commit, V89, en una copia aparte: mismos fallos): no son de esta tanda (DECISIONES §12).

## Cómo queda en Lanzarote
El mismo código: sus excursiones llevan `tipo` (Fuerteventura e Isla de Lobos, lugares; La Graciosa, lugar «parte del destino»: ya tiene su emblema en Lanzarote y no cuenta como destino aparte). Comprobado en `pruebaV90`: Fuerteventura cuenta como destino visitado y suma su recorrido (Lanzarote → Fuerteventura); La Graciosa no. Los sitios únicos son de toda la app (Pompeya es de Italia, no de Roma); un sitio único en España se añadiría en `sitios_unicos.json` y valdría desde un viaje a Lanzarote igual.

## Capturas: app al lado de Design

| Dibujo de Design | La app |
|---|---|
| Todos mis logros nuevo · «Sitios únicos» y N4<br><img src="V90_capturas/design_todos_logros_nuevo.jpg" width="300"> | Sitios únicos<br><img src="V90_capturas/app_sitios_unicos.jpg" width="300"><br>En silueta<br><img src="V90_capturas/app_sitios_unicos_silueta.jpg" width="300"> |
| N4 (dos casos en la misma fila: Florencia existe, Venecia no) | <img src="V90_capturas/app_N4_dos_casos.jpg" width="240"> <img src="V90_capturas/app_N4_venecia_sin_destino.jpg" width="240"> |
| Ficha de Pompeya | <img src="V90_capturas/app_ficha_pompeya.jpg" width="300"> |
| Vista «Países» con Italia | <img src="V90_capturas/app_paises_italia.jpg" width="300"> |
| Emblemas Cine · E14 «Pompeya, el cielo se apaga» (el tablero de Design sale negro hasta pulsar «Repetir animación»)<br><img src="V90_capturas/design_emblema_pompeya.jpg" width="300"> | 1 · el dibujo<br><img src="V90_capturas/app_animacion_1_dibujo.jpg" width="200"> 2 · la luz<br><img src="V90_capturas/app_animacion_2_luz.jpg" width="200"> 3 · el emblema<br><img src="V90_capturas/app_animacion_3_emblema.jpg" width="200"> |
| El aviso «Venecia ya está en Jutrip…» | <img src="V90_capturas/app_aviso_venecia.jpg" width="300"> |
| La vuelta al mundo con las 9 metas (4 viajes Sídney ↔ Madrid) | <img src="V90_capturas/app_vuelta_9_metas.jpg" width="300"> |
| Compartir Imágenes · S1 y S2<br><img src="V90_capturas/design_compartir_imagenes.jpg" width="400"> | S1 · la vuelta al mundo<br><img src="V90_capturas/compartir_S1_vuelta_al_mundo.png" width="240"> S2 · mi día<br><img src="V90_capturas/compartir_S2_mi_dia.png" width="240"> S2 sin fotos<br><img src="V90_capturas/compartir_S2_mi_dia_sin_fotos.png" width="240"> |

Diferencias a propósito: los datos son los de la prueba (Florencia de mentira, cuatro viajes de Sídney a Madrid, «MI VIAJE» porque el modo demo no tiene nombre); la medalla de Florencia es la de Roma dibujada (no hay sello propio todavía).

## Qué no he podido comprobar
- La cámara con GPS real y la subida a Supabase de verdad (solo compila y la prueba de consultas da 0).
- El Resumen del viaje con Pompeya (sin captura) y la historia de Pompeya en la app (no se enseña).
- Los números de la UNESCO en la web oficial (403).
- El nivel de Eric (no leo la base de producción).
- Nada más: las tres pruebas en rojo (V38B, V36C, V36 cliente) fallan igual antes de esta tanda.

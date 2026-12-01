# CHECKLIST V86h a V90 (30-nov)

Cada agente añade su sección.

## V86h (30-nov) — arreglos: Reorganizar en fila, «Devuelve el coche» y las dudas de la V86b-g

Sin migración. Detalle en `REPASO_V86h.md` y `DECISIONES_V86h.md`; capturas en `V86h_capturas/`.

- ✅ **1** Reorganizar: los dos caminos en fila y con los mismos datos; aceptar una vez deja el viaje estable; nunca se propone un día pasado; Jameos 10 de 10 (HOY2_B y HOY2_C en 0)
- ✅ **2** «Devuelve el coche»: con el coche guardado su lugar y su hora; sin él «en el aeropuerto · llega antes de las…»; la terminal solo del billete; ningún «T1» a mano en las tres piezas
- ✅ **3** Dudas V86b-g: lo que se queda, texto unificado «Aún te queda tiempo antes de las…», `VistosPorPersona` con la marca de toque, `pruebaV57` fuera (no existe), tarjeta de la vuelta sin pase sin tocar y capturas con y sin pase para decidir
- ✅ **4** [Cerrar mi viaje] botón claro con borde
- 🟡 **5** «Guarda un recuerdo»: la tira de la parada ya no sale tras una gema; la hoja de abajo de la gema sigue (DECISIONES §7: ¿era esa?)
- 🟡 **6** «Lanzarote al completo»: los textos de `Chapa.tsx` eran la clave del icono, no se veían; el nombre ya salía con el destino; claves neutras
- ✅ **7** Pruebas: `pruebaV86h` (38), V86g, V86c, V87, V80_a, V80_b, HOY2_B, HOY2_C y Jutrip en 0; build sin errores
- Decisiones pendientes de Eric: reparto de los Jameos según se ponga antes la zona o los vuelos (§1); «T1» a mano en los avisos del servidor y en DÍAS (§3); tarjeta de la vuelta con o sin pase (§6); «Guarda un recuerdo» en la hoja de la gema (§7)

## V86i (1-dic) — sonidos (nivel, rango, emblema al acercarte), «La vuelta al mundo» siempre que sume km, «Tu primer día» en cada viaje y simulación de los audios

Sin migración. Detalle en `REPASO_V86i.md` y `DECISIONES_V86i.md`; capturas en `V86i_capturas/`.

- ✅ **1a** «Subir de nivel» y «Cambio de rango»: cada una con su tarjeta (grupo Logros), su pantalla de verdad al lado y un sonido provisional propio; la app los hace sonar (antes sonaban con el de la barra de EXP)
- ✅ **1b** «Emblema oculto al acercarte» (A1 y A2): dos tarjetas con sonido EN BUCLE mientras el bloque está en pantalla; se para (y el bloque desaparece) al ganar el emblema, al salir la hoja grande, con la X y al quitar el bloque; respeta el silencio de la app
- ✅ **1c** La pantalla nueva de «La vuelta al mundo»: su tarjeta (`vuelta_viaje`)
- 🟡 **1d** Repaso de todo lo que se mueve: tabla en el REPASO; creadas 3 tarjetas con sonido provisional (aviso de abajo, aviso de arriba, hoja que sube) que aún no suenan en la app; el resto de lo que falta, para que decidas (DECISIONES §5 y §6)
- ✅ **2** «La vuelta al mundo» SIEMPRE que el viaje sume km (también 500), antes del Resumen del viaje, una vez por viaje; meta nueva con su medalla y su EXP; 0 km, directo al Resumen. 🟡 Las metas pasada la primera vuelta (LV2) solo se enseñan, no son logro (DECISIONES §2)
- ✅ **3** «Tu primer día en Lanzarote» en CADA viaje, una vez por viaje, guardado dentro del viaje; «Toca He terminado»
- ✅ **4** Audios simulados (sin generar nada): Roma 31 historias · 73.572 caracteres; Lanzarote 13 · 27.738; el script avisa de que falta `AUDIOS_SECRETO`
- ✅ **5** Pruebas: `pruebaV86i` (59), V86b, V83, Logros1, Logros2 y Jutrip en 0; build sin errores
- Decisiones pendientes de Eric: metas después de la primera vuelta como logros (§2); ¿una o dos tarjetas del emblema al acercarte? (§1); ¿enchufar los sonidos de los avisos y las hojas? (§5); tarjetas para sorteo y exclusivos (§6); generar un solo audio de prueba antes de los 101.310 créditos (§8)

## V89 (1-dic) — las excursiones en HOY: «¿Cómo vas a…?», el GPS que decide, pasos de una línea y billetes unidos

Sin migración. Detalle en `REPASO_V89.md` y `DECISIONES_V89.md`; capturas en `V89_capturas/`.

- ✅ **1** Una sola regla: reserva guardada → organizada; billete unido → por libre; nada guardado → «¿Cómo vas a…?» con «Con una excursión» marcada; fuera `modo_habitual`
- ✅ **2a-b** Tarjeta «¿Cómo vas a Pompeya?» con los iconos de las formas que existen para ese lugar; cajas solo con datos reales (nombres, sin horas inventadas)
- 🟡 **2c** [Añadir tu billete] abre la hoja de RESERVAS ya unida (sin R5); Pompeya con dos tramos: uno cada vez (Design los dibuja en una hoja)
- ✅ **2d-f** Cada forma lo suyo (tren con tramos, coche [Cómo llegar], excursión con sus tours); se guarda en la cuenta; la visita por libre se guarda con el GPS
- ✅ **3** El GPS decide sin molestar; en el lugar nunca «Falta tu billete»
- ✅ **4** Pasos de una línea con el icono del billete; [Cómo llegar] claros; Venecia con la cámara en su bloque; organizada con «Si tienes tiempo libre»; nunca el nombre de la compañía
- ✅ **5** R14, R14b y R15: billetes unidos en filas pequeñas en RESERVAS y DÍAS
- ✅ **6a, 6d, 6e** Una excursión por lugar; las 9 fotos; «Incluye» copiado a la reserva
- 🟡 **6b** Formas reales y la normal con fuente; sin horarios (no comprobados)
- ❌ **6c** Consejos que faltan: sin fuente legible, no se ponen
- ✅ **7** `pruebaV89` (84), V80, V76, V75 y Jutrip en 0; build sin errores
- Decisiones pendientes de Eric: horarios y consejos con fuente (§5, §6); hoja de varios tramos (§4); formas de Pompeya, Autobús y Coche (§7); «solo transporte» (§2); cancelar excursión «Cancelada por X» (§10)

## V90 (1-dic) — los logros de las excursiones: sitios únicos (Pompeya), destinos visitados en un día, fotos que dan recompensas y «La vuelta al mundo» nueva

Sin migración. Detalle en `REPASO_V90.md` y `DECISIONES_V90.md`; capturas en `V90_capturas/`.

- ✅ **1** `tipo: sitio | lugar` en los datos de las excursiones (Pompeya = sitio)
- ✅ **2a-c** «Sitios únicos» en «Todos mis logros» (1 de N, filas de 3, silueta, por país), su ficha azul con «SITIO ÚNICO» y la vista «Países»; Roma sigue con sus emblemas
- 🟡 **2d** Sale en el Resumen del viaje en que se ganó (hecho; sin captura)
- ✅ **2e** Emblema de Pompeya: dibujo y animación de Design, mismos momentos clave y tarjeta «Emblema de Roma» del estudio
- 🟡 **2f** Historia de Pompeya escrita con fuente; sin audio y sin sitio donde enseñarla todavía
- 🟡 **3a** Destino visitado en un día: cuenta en destinos, país y contador del pasaporte; sin mapa ni sello hasta que sea destino
- ✅ **3b-d** Sus km suman («Roma → Florencia»), sus gemas/medallas se ganan solas si el destino existe, N4 en la misma fila (existe / aún sin medalla)
- 🟡 **3e** UNESCO: números comprobados en Wikipedia (la UNESCO da 403); enlaces en DECISIONES
- ✅ **4a-f** Las fotos dan gemas y medalla cuando llega el destino, con su aviso UNA vez (probado con un destino de mentira); 🟡 la cámara guarda el GPS (sin probar con móvil real)
- ✅ **5** El punto de cada destino sale de los datos (adiós a la tabla a mano)
- 🟡 **6a** 9 medallas: «Medalla Destino» con globo y metal lila (la página de Design con las 9 no estaba en el zip)
- ✅ **6b** 4 metas nuevas con su EXP (1.250 · 1.500 · 2.000 · 3.000); ✅ imágenes para compartir S1 y S2 (1080 × 1920); 🟡 niveles desde el 6 a 1.500 (tabla antes/después; no leo la EXP de Eric)
- 🟡 **7** `pruebaV90` (87), V82, V83, V85, Logros1, Logros2, Jutrip y V36 en 0; build sin errores; V38B, V36C y V36 cliente con 3 fallos cada una (estudio y montaje de HOY; fallan igual en el commit anterior, comprobado en una copia aparte)
- Decisiones pendientes de Eric: medallas 6-9 (§1), tu EXP/nivel (§2), Ostia y Tívoli como sitios (§3), audio y dónde enseñar la historia (§4), pin del mapa para un destino sin sello (§5), confirmar la UNESCO (§6), Geist Mono en las imágenes (§8), pase de Pompeya (§9), EXP del sitio único (§10)

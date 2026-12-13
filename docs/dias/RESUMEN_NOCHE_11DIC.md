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

## V102a · La primera vez: bienvenida, preguntas y entrada

1. **Bienvenida y las 5 preguntas**
   - Bienvenida con mapa, ruta y avión, textos de siempre, un solo dorado y sin flecha — ✅ HECHO. Captura `390_1_bienvenida`.
   - Franja con 5 paradas y el avión avanzando, cinta de monumentos — ✅ HECHO. Capturas `390_2` a `390_6`.
   - Las 5 preguntas con sus textos de siempre — ✅ HECHO.
   - Respuestas y [Continuar] sin bajar, también a 360 px — ✅ HECHO. Capturas `360_*`.
   - Con «reducir movimiento», quietos — ✅ HECHO. `pruebaV102a`.
   - Ligero y sin cargar nada de fuera — ✅ HECHO. Al abrir pesa 317 KB (tope 340).
2. Fuera «Saltar», flecha ‹ que conserva lo marcado, y se puede seguir sin contestar — ✅ HECHO. `pruebaV102a`.
3. Iconos de «¿Con quién sueles viajar?» (mochila, corazón, adulto con niño, copas) — ✅ HECHO en la primera vez y en «Crear viaje» (allí mirado con la pieza suelta). Antes eran: estrella, corazón, dos cabezas y torre; en «Crear viaje», siluetas. Perfil y Ajustes no tienen estas opciones. ❓ 1: «Crear viaje» dice «Solo», no «A mi aire».
4. **«¿En qué país vives?»**
   - Lista a todo el alto, buscador «Busca tu país», sin cinta — ✅ HECHO. Captura `390_7_buscador_Me`.
   - Lo mismo en Ajustes — ✅ no hacía falta: usa otra pieza que ya tenía buscador.
5. **Entrar**
   - Sin «Entrando…», con Google y con correo — ✅ HECHO. Cuenta nueva con Google: de 2,6 s a 1,1–1,7 s. Tardaba porque se esperaba a pasar «lo del móvil» aunque estuviera vacío. ❓ 6: las cuentas de antes aún esperan.
   - El Perfil no se cuela — ✅ HECHO. Grabado cada 100 ms: `grabacion_google_cuenta_nueva`, `grabacion_correo_cuenta_nueva`.
   - Google enseña la lista de cuentas — ✅ HECHO en el código (comprobado en la petición simulada; míralo en tu iPhone).
   - «Cerrar sesión» cierra de verdad — ✅ HECHO. `pruebaV102a`.
   - Sin traductor del navegador y logo de entrada en dibujo — ✅ HECHO. ❓ 4 y 5.

**Comprobar:** capturas a 390 y 360 ✅ · cuenta nueva con Google simulado y correo ✅ · `pruebaV102a` 61 ✅
**Pasan, con 0 fallos:** `pruebaV102a` 61 · `pruebaJutrip` 130 · `pruebaUnete1` 197 · `pruebaCuentas1` 314 · `pruebaCuentas3` 473 · `pruebaV39C` 110 y otras de la primera vez.
**En rojo (ya fallaban antes de esta tanda; van a la batería):** `pruebaV31` 5 (el globo de destinos) y `pruebaV34` 1.
**Commit:** 143d6875. No se usó el Supabase real.

## V102b · El Perfil de alguien nuevo

1. **El pasaporte no abre**
   - Reproducirlo — 🟡 A MEDIAS. Con una cuenta nueva y tras «Empezar de cero» (base de pruebas) abre a la primera: tu fallo no se ha podido repetir.
   - Abre vacío, con pantalla de carga y reintento solo (3 veces y luego [Reintentar]) — ✅ HECHO. `pruebaV102b`.
   - Decir qué fallaba — 🟡 A MEDIAS. Probado: si una sola consulta tropieza, el pasaporte daba error y la app no volvía a intentarlo. Que fuera eso aquel día es una suposición; por qué duró 20 minutos no se sabe (❓ 1).
   - Mirar los demás sitios con cuenta vacía — ✅ HECHO. Contestan bien y llevan los mismos reintentos.
2. **El Perfil de alguien nuevo**
   - Orden sin viajes, tarjeta «Tu primer viaje empieza aquí», 3 logros en gris, siluetas en la vitrina — ✅ HECHO. Capturas `V102b_capturas` a 390 y 360.
   - Con un viaje, el orden de siempre — ✅ HECHO.
   - Sellos de ejemplo París y Nueva York, sin «Ejemplo», que se van con el primero de verdad — ✅ HECHO.
3. **Crear un viaje:** el [+] y la tarjeta van directos, sin la hoja de confirmar; el [+] no se ha movido — ✅ HECHO.
4. **Cargas:** solo pantalla completa, nunca a trozos — ✅ HECHO (pasaba en 13 pantallas). ❓ 4: si lo que viste en «Mi colección» era la pantalla ya cargada, se ha dejado igual.
5. **El teclado**
   - «Unirme con un código» se ve sobre el teclado — ✅ HECHO (probado con el motor de Safari y teclado simulado).
   - Las demás hojas con casilla — 🟡 A MEDIAS. Arreglados las reservas, el Visto y «¿Borrar tu cuenta?», pero esas dos últimas no se han probado con teclado.

**Pasan, con 0 fallos:** `pruebaV102b` 55 · `pruebaJutrip` 130 (falló una vez al crear el viaje de pruebas; repetida, bien) · `pruebaP2b` 94 (la prueba ahora espera a que se vaya el aviso de abajo) · V99, V96c, V36 y otras del Perfil y logros.
**En rojo (va a la batería):** `pruebaV9` 1 fallo de velocidad.
**Commit:** 87acec5e. No se usó el Supabase real.

## V102c · Foto del Vaticano, títulos de DÍAS y nombre de los días

1. Foto nueva de los Museos Vaticanos (DÍAS, ficha y HOY, con crédito) — ✅ HECHO. `pruebaV102c` y capturas. La fuente de Unsplash se comparó a la vista, no punto por punto.
2. Títulos de DÍAS más grandes (+2), máximo dos líneas — ✅ HECHO. A 390 se corta 1 nombre de Roma; a 360, 7 de Roma y 5 de Lanzarote (❓).
3. «Cambiar el nombre» en todos los días — ✅ HECHO. Probado en Roma y Lanzarote: se ve en DÍAS y HOY y aguanta reorganizar. RUTA no enseña nombres de día. En un viaje compartido no se ha probado con dos cuentas.
4. Lista de fotos de Roma que no son tuyas — ✅ HECHO. En `DECISIONES_V102c.md`.
5. Quitada la fila bajo [Trazar ruta] — ✅ HECHO.
6. La pestaña ya no queda encima de las ventanas — ✅ HECHO. Reproducido con la ventana de Navidad en el motor de Safari y arreglado.

**Pasan, con 0 fallos:** `pruebaV102c` 54 · `pruebaJutrip` 130 · `pruebaV93c` 120 · `pruebaV97c_hojas` 20 · `pruebaV98` 92 · `pruebaP2b` y otras.
**En rojo (van a la batería):** `pruebaTanda10N4_flotantes` 17 · `pruebaV97f` 1 · `pruebaV97c` 1 o 2 · `pruebaV18` 1 · `pruebaTanda6z6a` 1.
**Commit:** deef92e7. Comprobado en producción. No se usó el Supabase real.

## V102d · «¿Cómo llegar?» y buscador de origen

1. **«En coche» sin más preguntas**
   - «En tu coche» pasa a «En coche», de un toque, sin preguntar el tipo de vehículo — ✅ HECHO. `pruebaV102d` recorre todas las llegadas y crea 5 viajes enteros (Roma y Lanzarote).
   - El ferry no pregunta el vehículo — ✅ HECHO.
   - Escondido, no borrado: todo queda detrás de `PREGUNTAR_VEHICULO = false` (lista en `DECISIONES_V102d.md`) — ✅ HECHO. ❓ 6.
   - Lanzarote: antes ponía siempre «coche de alquiler», aunque llevaras el tuyo. Ahora «En coche» = coche propio — ✅ HECHO (fallo real, arreglado). Los viajes ya creados no cambian.
   - Roma por ferry sin coche, y Lanzarote en ferry con «Mi coche» después — ✅ HECHO. En Roma no existe «Mi coche» en RESERVAS (❓ 1).
2. **Buscador de origen** — ✅ HECHO. Solo ciudades, con país y bandera, la más importante primero. «barce», «roma», «madr», «las pal», «méxi» salen bien (probado con respuestas guardadas de Mapbox y escribiendo en la app). «Barceloneta» era la región de Puerto Rico, ya no sale. Puerto Rico lleva su bandera. «tenerife» sale primero Santa Cruz de Tenerife (regla general, sin listas; ❓ 3). Los demás buscadores no cambian.

**Pasan, con 0 fallos:** `pruebaV102d` 136 · `pruebaJutrip` 130 · `pruebaV98` 92 · `pruebaArregloCrearLanzarote` 41 · `pruebaFase6y_formulario` 457 · `pruebaV102c` 54 · `pruebaTanda10G` 78.
**Commit:** fa769b7d. Comprobado en producción. No se usó el Supabase real.
**Ojo:** en producción, que «En coche» salga hacia Lanzarote depende de lo que conteste la consulta de transportes; la prueba solo comprueba que, si sale, todo funciona.

## V102e · La letra de los títulos de las hojas

- Títulos de hojas y formularios en Geist semibold — ✅ HECHO. Cambian 7 piezas comunes (unas 100 hojas) y 45 títulos propios en 41 archivos. El tamaño baja un 12 % para que las hojas no cambien de alto. Capturas antes/después a 390 px de 11 hojas (coche, seguro, vuelo, alojamiento, entrada, «Añade una reserva», «Cambiar el nombre», dos de HOY, menú de parada y de día), miradas.
- Títulos grandes de marca (Perfil, Origen Destino, logros, resúmenes, pasaporte, nombres de sitio y de día, pase) — ✅ siguen en letra de revista. `pruebaV102e` lo comprueba.
- Dudosas, sin tocar y apuntadas en `DECISIONES_V102e.md` — 🟡 (❓ 2 y 3).
- «Vehículo de alquiler» — 🟡 no sale en ninguna pantalla de la app; su ficha es la misma que «Seguro de viaje», que sí se capturó. «Añadir un documento» está cambiado pero no capturado (solo sale con una reserva guardada).
- ❓ 1: los menús de parada y de día usan el nombre como título y ahora van en Geist. ❓ 4: ¿el −12 % es el tamaño bueno?

**Pasan, con 0 fallos:** `pruebaV102e` 63 · `pruebaJutrip` 130 · `pruebaP2b` 94 · `pruebaV97c_hojas` 20 · `pruebaTanda10N4_menus` 64 · `pruebaTanda10N8_paradas` 32 (estas dos exigían la letra antigua: puestas al día a propósito).
**No corre:** `pruebaV93a` (error de carga de módulos; falla igual con el código de antes de la V102e).
**Commit:** 7c0ed6d7. Comprobado en producción. No se usó el Supabase real.

---
# CIERRE DE LA NOCHE (11-dic)

**Subidas y en producción:** V100d, V100c, V100e, V102a, V102b, V102c, V102d, V102e. **La batería completa NO se ha pasado** (la dejas para mañana).

**Rojas conocidas, para la batería** (no se han podido atribuir a una tanda, salvo lo dicho): `pruebaV93a` (no arranca) · `pruebaV31` 5 · `pruebaV34` 1 · `pruebaV9` 1 · `pruebaV18` 1 · `pruebaTanda6z6a` 1 · `pruebaV97f` 1 · `pruebaV97c` 1-2 · `pruebaTanda10N4_flotantes` 17 · `pruebaV83` 2 (prueba vieja).

**Migraciones:** ninguna. **`PERMITIR_SUPABASE_REAL`:** no se usó en ninguna tanda.

## Lo que tienes que mirar con tus ojos en el iPhone
1. **Entrar con Google** (nueva y de antes): que salga la lista de cuentas, sin «Entrando…» y sin que se cuele el Perfil. Toca [Continuar con Google] en la pantalla de entrada.
2. **Traductor de Safari:** que ya no salte en la app, /unete y /privacidad.
3. **Bienvenida y 5 preguntas:** el avión avanza, [Continuar] se ve sin bajar, el buscador «Busca tu país» con el teclado puesto, y con «Reducir movimiento».
4. **Perfil con una cuenta nueva:** el orden (Hola → «Tu primer viaje empieza aquí» → logros en gris → vitrina → pasaporte) y que el pasaporte abre a la primera. Toca la tarjeta del pasaporte.
5. **«Unirme con un código»** (botón [+] del Perfil): que la casilla y el botón se vean sobre el teclado. Lo mismo en «¿Borrar tu cuenta?» (Ajustes, al final).
6. **Roma en Navidad:** que la pestaña oscura ya no queda encima de la ventana.
7. **DÍAS:** títulos más grandes (¿se cortan demasiado?) y «Cambiar el nombre» de un día (menú «···»).
8. **Crear viaje:** «En coche» a un toque y el buscador de origen con banderas (escribe «barce», «tenerife»).
9. **Hojas con Geist:** abre «Tu vuelo», «Tu alojamiento» y el menú de una parada: ¿se leen bien y no cambian de alto?
10. **Iconos de «¿Con quién viajas?»** (mochila, corazón, adulto con niño, copas).

Las preguntas para ti, por tanda, en `PREGUNTAS_NOCHE_11DIC.md`.

---
# V103a · «Mis logros» con todo contado (12-dic)

1. **«Mis logros» cuenta TODO**
   - Las 8 cifras en su orden, 5 siempre y 3 solo cuando hay alguno, filas automáticas, ceros apagados, sin iconos — ✅ HECHO. `pruebaV103a` y capturas con 0, 1, 5 y 8 a 390 y 360.
   - La misma cuenta en el Perfil y en «Todos mis logros», con el total; «Presumir» solo abajo — ✅ HECHO. ❓ 1: «Presumir de mi colección» sigue con sus cuatro cifras.
   - `pruebaV82` y `pruebaV96c` al día — ✅ HECHO.
2. **Tus respuestas**
   - «Solo» → «A mi aire» — ✅ HECHO.
   - Logo dibujado en la bienvenida — ✅ HECHO (captura).
   - Fuera el aviso de personas y coche — ✅ HECHO.
   - «En coche» donde decía «Coche» o «Tu coche» para el transporte — ✅ HECHO. El bloque «Coche» de RESERVAS no se ha cambiado (❓ 3).
   - Hojas de logros y avisos en Geist — ✅ HECHO (comprobado en el código; no capturada cada hoja). ❓ 4.
3. **Fotos de Lanzarote en EXPLORAR** — ✅ HECHO. Sin crédito ni metadatos; las de Wikimedia fuera de «Créditos». ❓ 2: la tarjeta de la piscina se llama «Hoteles».

**Pasan, con 0 fallos:** `pruebaV103a` 71 · `pruebaJutrip` 130 · `pruebaV82` 55 · `pruebaV96c` 38 · `pruebaV93c` 120 · `pruebaV102e` 66.
**Commit:** el de «V103a». No se usó el Supabase real. Preguntas en `PREGUNTAS_V103.md`.

---
# V103b · La hora de salir (12-dic)

1. **«Sal del alojamiento a las…» en cada día** (DÍAS y HOY), al cuarto de hora hacia abajo — ✅ HECHO. `pruebaV103b`.
2. **Sin alojamiento ni zona, en Lanzarote se sale desde Arrecife** — ✅ HECHO. ❓ En viajes NUEVOS con vuelos pueden salir otras paradas los días de llegada y de vuelta.
3. **Roma sin hotel ni zona: no sale la línea** — ✅ HECHO (no se inventa). ❓ Con zona y sin hotel sale «Sal de {zona}».

Detalle en `DECISIONES_V103b.md`; preguntas en `PREGUNTAS_V103.md` (sección V103b).

---
# Batería completa (12 y 13-dic)

- **419 pruebas:** 323 en verde a la primera y 96 en rojo. Las 96 están ahora en verde.
- **Qué eran:** 10 por fallos de la app, 57 por pruebas viejas y 29 por la carga del PC. La tabla, una a una, en `DECISIONES_BATERIA_13DIC.md`.
- **Tiempo:** unos 303 minutos, más las repeticiones de la noche (el PC se reinició a las 00:09 y la cortó).
- **Fallos de la app arreglados (subidos):**
  1. Error interno al cargar los sitios de un día (dos archivos se llamaban entre sí).
  2. Con una reserva a primera hora, lo de la mañana se iba a la tarde.
  3. El mismo vuelo puesto dos veces volvía a proponer un cambio.
  4. Los logros tardaban de más en abrirse.
  5. La fila de niveles de la ficha de un logro se movía en vertical.
- **Antes de subir:** 15 pruebas de vuelos y reservas y `pruebaJutrip` en verde. No se usó el Supabase real.

**Dudas nuevas:**
1. Cúpula reservada a las 18:00 en un día del centro: la app va al Vaticano a media tarde y vuelve. ¿Vale así, o ese día se reordena para empezar o acabar en el Vaticano?
2. Free Tour reservado a otra hora: los sitios sin reserva cambian de hora (la Galería Borghese pasa de las 12:00 a las 9:00 o a las 12:55). ¿Te parece bien?

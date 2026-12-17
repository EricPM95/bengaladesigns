# INFORME V107 (tandas a, b, c y d)

## V107a — La entrada en la ficha, un solo QR y el icono blanco

1. **Entrada en la ficha (D y E):** hecho. Con la entrada subida, la tarjeta verde lleva dentro el QR pequeño en su cuadro blanco, «Tu entrada, lista · Enséñala en la puerta» y el [Ampliar] dorado con las flechas. Se quita el botón oscuro «Ver QR». Tocar el QR, [Ampliar] o el icono de arriba abre el código a pantalla completa en blanco (el de RESERVAS), con el sitio, «Lunes 19 · 09:00», el código y «LOCALIZADOR». Con dos personas, «TU ENTRADA · 1 DE 2» y se pasa de lado. RESERVAS se queda azul noche.
2. **Un solo QR:** ya era un solo documento guardado; ahora hay prueba en los dos sentidos (una y dos personas; ruta nuestra y «la hago yo»). El «Añádela» de la ficha y el de RESERVAS abren la misma hoja.
3. **Icono blanco:** `IconoDeDocumento` (una pieza) con documento: círculo blanco con borde fino y QR (o la hoja) en negro; cambia a la vez en RESERVAS, HOY (grande), DÍAS y la ficha. Gris con candado y gris con «+» igual. «Cómo llegar a tu alojamiento» sin tocar.
4. **Capturas:** `docs/dias/V107a_capturas/` (390 px, Roma y Lanzarote).

Decisiones: `docs/dias/DECISIONES_V107a.md`. Prueba: `scripts/destino/pruebaV107a.mjs` (90 comprobaciones, 0 fallos: Roma 45, Lanzarote 45).
Migraciones: ninguna. Consultas nuevas a Supabase: ninguna. `PERMITIR_SUPABASE_REAL`: no se usó.

## V107b — Subir reserva: el documento primero y se rellena solo

1. **Hoja de añadir con [Subir reserva]:** hecho en Llegada y vuelta, Alojamiento, Entradas y Free Tour, Excursiones, Coche, tren/autobús/barco/otra y «Añadir otra reserva». Candado sin pase; «Tu tren / Tu autobús / Tu barco» sin [Buscar vuelo].
2. **«Leyendo tu reserva…» (S4)** y «Revisa los datos» (nada se guarda antes); ilegible: campos vacíos.
3. **Vuelos S5/S6:** confirmación crea el vuelo (asiento «—», «Con la tarjeta», línea de rayas); la tarjeta completa el MISMO vuelo. Sin aviso de check-in.
4. **Ida y vuelta en un documento:** se crean las dos (con escalas).
5. **Sin repetir y en su sitio:** se completa lo que ya está; aviso «Esto parece la reserva de un hotel» con [Sí, en Alojamiento] / [No].
6. **Prueba:** `pruebaV107b` y capturas en `docs/dias/V107b_capturas/`. Decisiones y límites: `docs/dias/DECISIONES_V107b.md`.
Migraciones: ninguna. Consultas nuevas a Supabase: ninguna. `PERMITIR_SUPABASE_REAL`: no se usó.

## V107d — La pestaña «Entradas»: todo lo que visita ese sitio, como en Roma

1. **Máximo 4 por sitio** ✅: la misma tarjeta de Roma (foto, nota, opiniones, banderas, duración, «desde»), cerradas; abierta una sola (un dorado). El servidor corta en 4 (`MAX_ENTRADAS_POR_SITIO`).
2. **Script con la API** ✅: `scripts/destino/civitatisEntradasPorSitio.mjs roma` / `lanzarote` (cualquier destino nuevo: su bloque en `DESTINOS`). Guarda `data/civitatis/<destino>.json` › `entradas` (máx. 4) y, para revisar, `entradas_detalle`. Galería Borghese = 2346 y Castillo de Sant'Angelo = 3612 añadidos. Pasada: 17-dic, de 23:38 a 23:44 (hora de España), sandbox; Roma 77 peticiones, Lanzarote 220 (8 por segundo, nunca más de 20).
   **Cómo se vuelve a pasar con las claves de producción (llegarán hacia el 28-dic):** poner las claves de producción en `.env.local` y `CIVITATIS_API_ENV=production`; luego `node scripts/destino/civitatisEntradasPorSitio.mjs roma` y `... lanzarote` (con `--seco` solo cuenta lo que haría). Reescribe el archivo y los registros. Para que la app las use: `CIVITATIS_API_ACTIVA=true` en el servidor (y `VITE_CIVITATIS_ACTIVA` en la app).
   **¿Datos de verdad o de prueba?** De verdad: títulos, fotos, notas y opiniones reales (Vaticanos 9,2 con 52.378 opiniones; Coliseo 9,3 con 16.210) y enlaces a la web de verdad; pero el sandbox solo tiene parte del catálogo: 14 de las 49 candidatas de Roma y 14 de las 32 de Lanzarote dan 404 en su ficha (la ficha es de donde sale la nota), y algunas actividades no tienen nota todavía (0 opiniones). Por eso, **lo que hoy sale incompleto (sobre todo Lanzarote: Cueva de los Verdes, Jameos, Mirador, Jardín de Cactus, La Geria, Papagayo con una o dos) es por el sandbox**; con producción saldrán completas.
3. **Sin nada de Civitatis, entrada oficial** ✅: tarjeta con la foto del propio sitio, nombre, línea de «incluye», etiqueta «Web oficial» y «desde»; abierta, [Comprar en la web oficial] (sin nuestro código de afiliado). Con las dos cosas (Timanfaya, Cúpula de San Pedro), la oficial primero. Sin enlace oficial (Domus Aurea, Villa Farnesina, Galería Nacional de Arte Moderno, San Clemente) no se pone etiqueta ni botón (quedan como estaban).
4. **Píldora frambuesa en DÍAS** ✅: misma regla que la pestaña. Todos los de Lanzarote (10) y los de Roma ya la tenían; la gana ahora la Basílica de San Pedro (visitas guiadas). Fontana de Trevi: no (tasa).
5. **Enlaces** ✅: `aid=5206` y `cmp` (`jutrip-XXXXX` con viaje, `jutrip` sin viaje) en todos (comprobado con `stampCivitatis`).
6. **Comprobado** ✅: capturas a 390 px en `docs/dias/V107d_capturas/` (`lanza_grande_entradas.png` = Montañas del Fuego; `roma_grande_entradas.png` = Coliseo, 4; `roma_oficial_entradas.png` y `roma_oficial_oficial_abierta.png` = Ara Pacis, solo la oficial; los mismos con `-a-mano` para «la hago yo»). Se tocó el servidor de consulta (`/api/destination-excursions`) para dar hasta 4.
Pruebas: `pruebaV107d` (79 comprobaciones, 0 fallos: datos y código 19, Roma 28, Lanzarote 32; ruta nuestra y «la hago yo»), `pruebaCivitatis1` (150, 0), `pruebaTandaLZ1_A` (61, 0), `pruebaV108a` (32, 0), `pruebaV28` (58, 0), `pruebaV103g` (59, 0), `pruebaV107a` (94, 0), `pruebaJutrip` (130, 0). Sin batería. Lo del nombre de la empresa en `subirReserva.ts` era un comentario: reescrito (la prueba estaba bien).
Migraciones: ninguna. Consultas nuevas a Supabase: ninguna. `PERMITIR_SUPABASE_REAL`: no se usó. Decisiones: `docs/dias/DECISIONES_V107d.md`.

## V107c — Si no llega la información del destino (y el lápiz de «Tu entrada»)

1. **Que lo vuelva a intentar sola** ✅: 3 intentos seguidos (esperas de 1 y 3 s) y, después, otra vez al volver a ver la app, al volver la red, al entrar en RESERVAS, HOY o DÍAS (cada pantalla que usa el destino lo pide; con un fallo de menos de 5 s se reutiliza) y al pulsar [Reintentar]. Nunca un reloj. Con la API de Civitatis encendida (clave `…|civitatis`) pasa por la MISMA función: mismo arreglo (probado con el servidor encendido: Roma y Lanzarote, 0 fallos; el servidor ya contesta con lo propio si falla solo la parte de Civitatis, eso no es un fallo y no se reintenta).
2. **Que avise si no llega** ✅: línea pequeña arriba de RESERVAS y de DÍAS, «No hemos podido cargar Roma · [Reintentar]» (forma de las líneas de aviso de RESERVAS, botón de borde, nunca dorado). HOY no la lleva (🟡 a decidir; ver dudas).
3. **Lo guardado se ve siempre** ✅: «Entradas y Free Tour» ya no desaparece nunca (antes hacía `return null`); con entradas guardadas salen con su día y su hora y el contador («1 de 4 reservas listas», «Entradas 1/1») las cuenta; las excursiones guardadas salen igual; sin ninguna, sale «Entradas y Free Tour · Ninguna en tu ruta» (sin datos del destino, «Sin cargar») con «¿Ya tienes una? Añádela». En la ficha del sitio, si no llegan los datos pero hay entrada guardada, la pestaña «Entradas» sale con «Tu entrada» (antes desaparecía).
4. **Cortando la petición a propósito (en desarrollo)** ✅: en la página de prueba el `fetch` de `/api/destination-excursions` falla como sin red. Se ve: a los ~4 s, 3 intentos y la línea «No hemos podido cargar Roma · Reintentar» arriba de RESERVAS y de DÍAS; los bloques siguen («Entradas y Free Tour · Sin cargar»); una entrada y una excursión guardadas salen con su hora y cuentan; [Reintentar] con la red aún cortada hace otros 3 intentos y la línea sigue; al volver la red (botón o aviso «online») la línea se va sola y llegan las 21 entradas de Roma. Roma y Lanzarote; ruta nuestra y «la hago yo»: igual. Capturas a 390 px en `docs/dias/V107c_capturas/`.
5. **Extra de la V107a: el lápiz junto al QR** ✅: en la ficha › «Entradas», con la entrada subida, arriba a la derecha de la tarjeta verde: icono del QR (blanco) y al lado el lápiz (`LapizDeReserva`, círculo oscuro con borde dorado), como el dibujo «Tu entrada en la ficha» D/E. Abre la MISMA hoja que [Cambiar hora] (la prueba compara los dos textos). **[Cambiar hora] se queda** (el lápiz lo duplica; no se ha quitado nada; si se quiere como el dibujo, se quita en una línea). Los iconos quedan 24 px a la izquierda del borde porque la pestaña oscura de los botones flotantes tapaba el lápiz (no se ha movido la pestaña). Una persona y dos personas: igual.

Pruebas: `pruebaV107c` (58 comprobaciones por destino, 0 fallos: Roma 58, Lanzarote 58; también con la API de Civitatis encendida, 0 fallos), `pruebaV107a` (94, 0), `pruebaV107b` (126, 0), `pruebaV107d` (79 con la API de Civitatis encendida; la primera pasada tras reiniciar el servidor falló 3 por servidor frío y la repetición de Roma dio 47 de 47; con la API apagada, que es como queda, falla 6 de las que necesitan el servidor encendido, como dice su cabecera), `pruebaJutrip` (130, 0), `tsc -p tsconfig.app.json`: limpio. Sin batería. Decisiones: `docs/dias/DECISIONES_V107c.md`.
Migraciones: ninguna. Consultas nuevas a Supabase: ninguna (los reintentos van a nuestra API: ~30 KB si llega, <1 KB por intento fallido; máx. 3 seguidos y luego solo al volver a la app, tener red, entrar en una pantalla o pulsar [Reintentar]). `PERMITIR_SUPABASE_REAL`: no se usó.

## V107d · Lista sitio → actividades (para que Eric la revise; títulos y números de Civitatis)
### roma
- **Coliseo**: Coliseo, Foro y Palatino + Arena de gladiadores (3834) nota 9.3, 16210 · Visita guiada por el Coliseo, Foro y Palatino (83) nota 8.9, 3526 · Free tour por la Roma Imperial (125646) nota 9.6, 2899 · Tour privado en tuk tuk por Roma (167921) nota 9.3, 28
- **Foro Romano y Palatino**: Coliseo, Foro y Palatino + Arena de gladiadores (3834) nota 9.3, 16210 · Visita guiada por el Coliseo, Foro y Palatino (83) nota 8.9, 3526 · Tour en tuk tuk por Roma (143705) nota 9, 35 · Coliseo Subterráneo y Arena + Foro y Palatino (47029) nota 8.6, 3650
- **Panteón**: Entrada al Panteón de Agripa sin colas (170340) nota 7.6, 1642 · Visita guiada por el Panteón de Agripa (2023) nota 8.7, 313 · Tour por el Panteón y el barrio judío (197596)
- **Museos Vaticanos y Capilla Sixtina**: Visita guiada por los Museos Vaticanos y Capilla Sixtina (84) nota 9.2, 52378 · Tour por la Capilla Sixtina, Museos Vaticanos y Basílica de San Pedro a primera hora (87637) · Oferta: Audiencia papal + Museos Vaticanos (2266)
- **Castillo de Sant'Angelo**: Entrada al Castillo de Sant’Angelo con audioguía (175270) nota 7.6, 112 · Entrada Castillo de Sant'Angelo y tour con subida a la terraza (3612) · Tour en bicicleta por Roma (14854) nota 9.4, 149 · Free tour por los alrededores del Vaticano (27541)
- **Galería Borghese**: Tour en bicicleta por Roma (14854) nota 9.4, 149 · Visita guiada por la Galería Borghese (2346)
- **Cúpula de San Pedro**: Visita guiada por la Basílica de San Pedro (75875) nota 7.6, 1750 · Tour por la Capilla Sixtina, Museos Vaticanos y Basílica de San Pedro a primera hora (87637)
- **Museos Capitolinos**: Visita guiada por los Museos Capitolinos y alrededores (2026) nota 9.4, 230
- **Termas de Caracalla**: Visita guiada por las termas de Caracalla y el Circo Máximo (2020)
- **Catacumbas de San Calixto**: Catacumbas de la Vía Appia + San Sebastián y San Pablo Extramuros (185) nota 8.7, 4084 · Tour por las Catacumbas de Priscila (33241) nota 6.3, 6
- **Cripta de los Capuchinos**: Cripta de los Capuchinos y Santa María de la Victoria (33202) nota 8.9, 53
- **Free Tour**: Free tour por Roma (2671) nota 9, 42394 · Free tour por la Roma Imperial (125646) nota 9.6, 2899 · Free tour por las iglesias barrocas (28115) nota 9.6, 1269 · Free tour por Letrán y la Escalera Santa (120417) nota 9.5, 74
- **Basílica de San Pedro**: Visita guiada por la Basílica de San Pedro (75875) nota 7.6, 1750 · Tour por la Capilla Sixtina, Museos Vaticanos y Basílica de San Pedro a primera hora (87637)
### lanzarote
- **Montañas del Fuego (Timanfaya)**: Excursión privada por Lanzarote ¡Tú eliges! (135260) nota 9.4, 31 · Tour en coche eléctrico por Timanfaya (166239) · Tour por Timanfaya y sur de Lanzarote para cruceros (57874) · Excursión a Timanfaya y los Jameos del Agua (1648)
- **Jameos del Agua**: Excursión privada por Lanzarote ¡Tú eliges! (135260) nota 9.4, 31 · Excursión a Timanfaya y los Jameos del Agua (1648) · Tour de Lanzarote al completo con entradas (1655) · Jameos del Agua y norte de Lanzarote para cruceros (57934)
- **Cueva de los Verdes**: Tour de Lanzarote al completo con entradas (1655) · Excursión por el norte de Lanzarote (1652)
- **Mirador del Río**: Jameos del Agua y norte de Lanzarote para cruceros (57934) · Tour de César Manrique por Lanzarote (1653)
- **Jardín de Cactus**: Tour de César Manrique por Lanzarote (1653)
- **Fundación César Manrique**: Tour de César Manrique por Lanzarote (1653)
- **La Geria y sus bodegas**: Excursión por el sur de Lanzarote (1649) · Visita a las bodegas El Grifo (171867) · Visita a la bodega Vega de Yuco Testeina (133716) · Tour por los viñedos del volcán Guardilama + Cata en las Bodegas Rubicón (176844)
- **Playas de Papagayo**: Coasteering en la playa de Papagayo desde Playa Blanca (128413) · Paddle surf y snorkel en la playa de Papagayo desde Playa Blanca (128415) · Kayak y snorkel en la playa de Papagayo desde Playa Blanca (94136) · Tour en velero por las playas de Papagayo (2057)

---

# Resumen de las tandas V107 (a, b, c, d) y de la V108a

- **V107a** (`b0c5f578`): ✅ la entrada en la ficha con QR y [Ampliar]; ✅ un solo QR en los dos sentidos; ✅ icono del documento en blanco; ✅ (V107c) el lápiz junto al QR de «Tu entrada».
- **V107b** (`43c034b9`): ✅ [Subir reserva] primero y se rellena solo (puerta S1–S4); ✅ ida y vuelta con escalas; ✅ la tarjeta de embarque completa el mismo vuelo; ✅ aviso de bloque equivocado (avisa, no prohíbe). 🟡 límites conocidos en `DECISIONES_V107b.md`.
- **V107c** (este commit): ✅ reintenta solo, ✅ avisa, ✅ lo guardado se ve siempre, ✅ lápiz de «Tu entrada». 🟡 HOY sin la línea.
- **V107d** (`59acc27a`): ✅ pestaña «Entradas» con todo lo que visita el sitio (máx. 4), ✅ script con la API (Borghese 2346, Sant'Angelo 3612), ✅ entrada «Web oficial», ✅ registro de llamadas. 🟡 lo que hoy sale incompleto (sobre todo Lanzarote) es del sandbox.
- **V108a** (`4d4ad197`): certificación de la API de Civitatis; su informe: `docs/dias/INFORME_V108a.md`.

## Pruebas
- Pasan: `pruebaV107a` 94/0, `pruebaV107b` 126/0, `pruebaV107c` 58+58/0, `pruebaV107d` 79 (con la API encendida), `pruebaV108a` 32/0 y `pruebaCivitatis1` 150/0 (V107d/V108a), `pruebaJutrip` 130/0.
- Sin batería en estas tandas. Las que fallan por ser viejas (no las ha roto V107): `pruebaTanda10S7_T` (22), `pruebaTanda10S7b_V` (6), `pruebaV76_b` «Roma·g-no-bloque» (1) y las ya conocidas de la V106: `pruebaTanda6g`, `pruebaFase6y_manual`, `pruebaTanda7_reservas`, `pruebaRetoquesReservas`, `pruebaV81`. (No se han vuelto a pasar en esta tanda: son las cifras de la tanda anterior.)

## Migraciones
Ninguna en V107a, b, c ni d.

## Coste y límite de la IA al leer documentos (V107b)
Una lectura con Haiku 4.5 cuesta unos 0,003–0,004 $ (varias entradas en un PDF, 0,01–0,03 $). Límite: 10 lecturas al día por cuenta (`MAX_LECTURAS_AL_DIA`, tabla `lecturas_de_documentos`, migración 0073; en memoria si no está), 10 MB por documento, con sesión y pase. **El camino viejo `read-booking` (Sonnet, 0,004–0,025 $ por lectura) no tiene sesión, ni pase, ni límite: V107b no lo usa, pero sigue abierto en el servidor. Conviene cerrarlo** (posible fuga de gasto).

## Dudas abiertas para Eric
V107a/b:
1. ¿Quito la fila [Cambiar hora] de «Tu entrada» (el lápiz ya hace lo mismo)? (V107c)
2. ¿Pongo la línea «No hemos podido cargar…» también en HOY? (V107c)
3. [Sí, en …] de «bloque equivocado»: el mismo archivo viaja a Alojamiento, Coche, Llegada y vuelta y tren/bus/barco (se lee otra vez, una lectura más); a entrada y excursión solo se abre el bloque. ¿Bien así?
4. Una tarjeta de embarque de una escala se sube desde la tarjeta de la escala, no por la puerta.
5. Con varios destinos con noche, «+ Añadir otra reserva › Alojamiento» sigue abriendo «Tu alojamiento» (hace falta elegir el destino).
6. Si se cambia una reserva ya guardada (lápiz) no sale la puerta: sale la hoja de siempre.
7. La puerta del Coche sale desde «+ Añadir otra reserva › Coche»; los botones propios de CocheDeViaje y CochesDeAlquiler abren su hoja de siempre.
8. «Revisa los datos» de la entrada de dos personas cierra en «Casi lista» como antes.
9. ¿Cierro `read-booking`?
V107d:
10. Revisar la lista sitio → actividades (arriba): son datos reales del sandbox, pero parte del catálogo no tiene ficha, por eso Lanzarote sale corto hasta que lleguen las claves de producción (hacia el 28-dic: se vuelve a pasar el script, ver arriba).
11. Sin enlace oficial (Domus Aurea, Villa Farnesina, Galería Nacional de Arte Moderno, San Clemente) no se pone etiqueta «Web oficial» ni botón: ¿está bien así?
12. Los viejos enlaces de Civitatis que daban 404 (`lanzarote_resolver.json`) no se tocan.

## Servidores
Al empezar, la API en 8787 (pid 20060, no mía). Arranqué un Vite en 5173 (pid 6604; cerrado al final). Para probar con la API de Civitatis encendida reinicié la API una vez con el interruptor y al acabar la dejé reiniciada con el arranque normal (ver pid abajo). Un solo Chrome de prueba a la vez, cerrado al acabar cada prueba.

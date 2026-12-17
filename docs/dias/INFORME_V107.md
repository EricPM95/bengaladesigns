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

### Lista sitio → actividades (para que Eric la revise; títulos y números de Civitatis)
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

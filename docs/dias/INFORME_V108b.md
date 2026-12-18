# Informe V108b · Parte 2 (respuestas y lo demás)

La Parte 1 (certificación Civitatis, 6 de 6 OK) está en el commit a2f34b45 y en `DECISIONES_V108b.md › Parte 1`. Aquí, la Parte 2.

## Punto por punto
1. ✅ **`read-booking` cerrado.** Contesta 410 con un error limpio y ya no llama a la IA ni gasta. Nada de la app lo usaba de verdad: solo una rama muerta de `AddReservationSheet` (no se puede abrir). Apuntado en DECISIONES.
2. ✅ **Orden de las actividades de cada sitio.** Nota y opiniones a la vez, con la fórmula «media con peso»: `(opiniones·nota + 100·8,5) / (opiniones + 100)`; las de 0 o menos de 5 opiniones, al final; ninguna se quita; la entrada simple del sitio y lo hecho a mano de antes van primero; máximo 4. Pasado en el sandbox hoy **18-dic a las 01:21–01:22** (Roma 77 llamadas, Lanzarote 220; ritmo bajo de 20/s). Comando para volver a pasarlo con producción: `node scripts/destino/civitatisEntradasPorSitio.mjs roma` (y `lanzarote`) con `CIVITATIS_API_ENV=production` y las claves en `.env.local`.
   🟡 En Lanzarote el sandbox solo da ficha (con nota) a 18 de 32 candidatas, así que en Montañas del Fuego la única con nota sigue siendo «Excursión privada…» (9,4 · 31). En la app ya no sale la primera (va la entrada oficial «Web oficial» y luego ella), pero la ordenación completa de Lanzarote saldrá con las claves de producción.
3. ✅ **Respuestas V107.** [Cambiar hora] quitada de «Tu entrada» (y el lápiz ahora sale también sin documento, para no dejar sin forma de cambiar la hora); línea «No hemos podido cargar Roma · [Reintentar]» también en HOY; «bloque equivocado» y sitios sin web oficial, como estaban; renombrados `src/lib/civitatis.ts` → `actividadesDeLaApi.ts` y `src/lib/fotoCivitatis.ts` → `fotoDeActividad.ts` (`subirReserva.ts` no lleva ninguna empresa). `pruebaCivitatis1` sigue en 150 · 0.
4. ✅ **Respuestas V106.** Trayectos de más de 3 km: se enseñan en transporte (línea nuestra si la hay; si no, «Transporte público · ~55 min» con «~») y sin opción de andar. Taxi en festivos: se queda. Fotos de otras webs: bajadas las 6 que de verdad se enseñaban (abajo); las de Civitatis se quedan con su enlace. 🟡 El «~80» de la V106e eran sobre todo candidatas de trabajo (no se enseñan) y las de Civitatis; las que se cargaban de otra web eran 6.
5. ✅ **Comprobaciones y capturas** (abajo).

## Fotos bajadas a nuestro servidor (`public/fotos/roma/llegada/`)
| Archivo | Sitio | Origen | Autor y licencia |
|---|---|---|---|
| fiumicino.jpg | Aeropuerto de Fiumicino | Wikimedia Commons | Apaleutos25 · CC BY-SA 4.0 (sale en «Créditos») |
| ciampino.jpg | Aeropuerto de Ciampino | Wikimedia Commons | Jarke · CC BY-SA 3.0 (sale en «Créditos») |
| tiburtina.jpg | Estación Tiburtina (2 usos) | Wikimedia Commons | Blackcat · CC BY-SA 3.0 IT (sale en «Créditos») |
| civitavecchia.jpg | Puerto de Civitavecchia (Forte Michelangelo) | Wikimedia Commons | Shapiro1983 (Wikipedia en italiano) · dominio público (sale en «Créditos») |
| termini.jpg | Estación Termini | Unsplash | Nico Ruge · licencia Unsplash |
| ztl.jpg | Zona ZTL / llegada en coche | Unsplash | Pauline Iakovleva · licencia Unsplash |

`_llegada.json` apunta ya a `/fotos/roma/llegada/…`; los créditos de Wikimedia están en `data/creditos/fotos_commons.json`. Sin migración (van en `public/fotos`, como las demás; el peso de arranque no cambia: son datos de la ficha de llegada, no del arranque). No se han tocado las ~43 de Civitatis ni lo que se pide en ejecución como último recurso (`placePhoto.ts`).

## Lista nueva sitio → actividades (sandbox, 18-dic)
Orden de izquierda a derecha = orden en la pestaña «Entradas».
- **Coliseo**: 1. Coliseo, Foro y Palatino + Arena de gladiadores (3834; 9.3 · 16210 op.) · 2. Visita guiada por el Coliseo, Foro y Palatino (83; 8.9 · 3526 op.) · 3. Free tour por la Roma Imperial (125646; 9.6 · 2899 op.) · 4. Tour nocturno por la Roma iluminada (350; 8.7 · 6143 op.)
- **Foro Romano y Palatino**: 1. Coliseo, Foro y Palatino + Arena de gladiadores (3834; 9.3 · 16210 op.) · 2. Visita guiada por el Coliseo, Foro y Palatino (83; 8.9 · 3526 op.) · 3. Tour en tuk tuk por Roma (143705; 9 · 35 op.) · 4. Coliseo Subterráneo y Arena + Foro y Palatino (47029; 8.6 · 3650 op.)
- **Panteón**: 1. Entrada al Panteón de Agripa sin colas (170340; 7.6 · 1642 op.) · 2. Visita guiada por el Panteón de Agripa (2023; 8.7 · 313 op.) · 3. Tour por el Panteón y el barrio judío (197596; sin ficha en el sandbox)
- **Museos Vaticanos y Capilla Sixtina**: 1. Visita guiada por los Museos Vaticanos y Capilla Sixtina (84; 9.2 · 52378 op.) · 2. Tour por la Capilla Sixtina, Museos Vaticanos y Basílica de San Pedro a primera hora (87637; sin ficha en el sandbox) · 3. Oferta: Audiencia papal + Museos Vaticanos (2266; sin ficha en el sandbox)
- **Castillo de Sant'Angelo**: 1. Entrada al Castillo de Sant’Angelo con audioguía (175270; 7.6 · 112 op.) · 2. Entrada Castillo de Sant'Angelo y tour con subida a la terraza (3612; sin ficha en el sandbox) · 3. Tour en bicicleta por Roma (14854; 9.4 · 149 op.) · 4. Free tour por los alrededores del Vaticano (27541; sin ficha en el sandbox)
- **Galería Borghese**: 1. Tour en bicicleta por Roma (14854; 9.4 · 149 op.) · 2. Visita guiada por la Galería Borghese (2346; sin ficha en el sandbox)
- **Cúpula de San Pedro**: 1. Visita guiada por la Basílica de San Pedro (75875; 7.6 · 1750 op.) · 2. Tour por la Capilla Sixtina, Museos Vaticanos y Basílica de San Pedro a primera hora (87637; sin ficha en el sandbox)
- **Museos Capitolinos**: 1. Visita guiada por los Museos Capitolinos y alrededores (2026; 9.4 · 230 op.)
- **Termas de Caracalla**: 1. Visita guiada por las termas de Caracalla y el Circo Máximo (2020; sin ficha en el sandbox)
- **Catacumbas de San Calixto**: 1. Catacumbas de la Vía Appia + San Sebastián y San Pablo Extramuros (185; 8.7 · 4084 op.) · 2. Tour por las Catacumbas de Priscila (33241; 6.3 · 6 op.)
- **Cripta de los Capuchinos**: 1. Cripta de los Capuchinos y Santa María de la Victoria (33202; 8.9 · 53 op.)
- **Free Tour**: 1. Free tour por Roma (2671; 9 · 42394 op.) · 2. Free tour por la Roma Imperial (125646; 9.6 · 2899 op.) · 3. Free tour por las iglesias barrocas (28115; 9.6 · 1269 op.) · 4. Free tour de los misterios y leyendas de Roma (6161; 9 · 15779 op.)
- **Basílica de San Pedro**: 1. Visita guiada por la Basílica de San Pedro (75875; 7.6 · 1750 op.) · 2. Tour por la Capilla Sixtina, Museos Vaticanos y Basílica de San Pedro a primera hora (87637; sin ficha en el sandbox)

- **Montañas del Fuego (Timanfaya)**: 1. Excursión privada por Lanzarote ¡Tú eliges! (135260; 9.4 · 31 op.) · 2. Tour en coche eléctrico por Timanfaya (166239; sin ficha en el sandbox) · 3. Tour por Timanfaya y sur de Lanzarote para cruceros (57874; sin ficha en el sandbox) · 4. Excursión a Timanfaya y los Jameos del Agua (1648; sin ficha en el sandbox)
- **Jameos del Agua**: 1. Excursión privada por Lanzarote ¡Tú eliges! (135260; 9.4 · 31 op.) · 2. Excursión a Timanfaya y los Jameos del Agua (1648; sin ficha en el sandbox) · 3. Tour de Lanzarote al completo con entradas (1655; sin ficha en el sandbox) · 4. Jameos del Agua y norte de Lanzarote para cruceros (57934; sin ficha en el sandbox)
- **Cueva de los Verdes**: 1. Tour de Lanzarote al completo con entradas (1655; sin ficha en el sandbox) · 2. Excursión por el norte de Lanzarote (1652; sin ficha en el sandbox)
- **Mirador del Río**: 1. Jameos del Agua y norte de Lanzarote para cruceros (57934; sin ficha en el sandbox) · 2. Tour de César Manrique por Lanzarote (1653; sin ficha en el sandbox)
- **Jardín de Cactus**: 1. Tour de César Manrique por Lanzarote (1653; sin ficha en el sandbox)
- **Fundación César Manrique**: 1. Tour de César Manrique por Lanzarote (1653; sin ficha en el sandbox)
- **La Geria y sus bodegas**: 1. Excursión por el sur de Lanzarote (1649; sin ficha en el sandbox) · 2. Visita a las bodegas El Grifo (171867; sin ficha en el sandbox) · 3. Visita a la bodega Vega de Yuco Testeina (133716; sin ficha en el sandbox) · 4. Tour por los viñedos del volcán Guardilama + Cata en las Bodegas Rubicón (176844; sin ficha en el sandbox)
- **Playas de Papagayo**: 1. Coasteering en la playa de Papagayo desde Playa Blanca (128413; sin ficha en el sandbox) · 2. Paddle surf y snorkel en la playa de Papagayo desde Playa Blanca (128415; sin ficha en el sandbox) · 3. Kayak y snorkel en la playa de Papagayo desde Playa Blanca (94136; sin ficha en el sandbox) · 4. Tour en velero por las playas de Papagayo (2057; sin ficha en el sandbox)


(«sin ficha en el sandbox» = la ficha da 404 en el sandbox, sin nota; se ordena al final. Con las claves de producción saldrá completa.)

## Pruebas (sin batería; API en 8787 y un Vite en 5173)
`pruebaV108b` 46 · 0 (nueva) · `pruebaV107a` 94 · 0 · `pruebaV107b` 126 · 0 · `pruebaV107c` 115 · 0 (con la fila [Cambiar hora] quitada; actualizada) · `pruebaV107d` 79 · 0 · `pruebaV108a` 32 · 0 · `pruebaCivitatis1` 150 · 0 · `pruebaTandaLZ1_A` 61 · 0 · `pruebaV103g` 59 · 0 · `pruebaV103a` (créditos) 70 · 0 · `pruebaTanda10N4_entradas` 48 · 0 (actualizada: ya no hay [Cambiar hora]) · `pruebaJutrip` 130 · 0 · `tsc -p tsconfig.app.json` limpio.

Capturas a 390 px en `docs/dias/V108b_capturas/`: `roma_tu_entrada_sin_cambiar_hora.png`, `roma_hoy_no_hemos_podido_cargar.png`, `roma_entradas_orden_nuevo.png` (Coliseo), `lanza_entradas_orden_nuevo.png` (Montañas del Fuego), `roma_ficha_sin_destino_con_tu_entrada.png`.

## Supabase real
No se usó `PERMITIR_SUPABASE_REAL`. Nada de la parte 2 pregunta a Supabase.

## Dudas para Eric
1. Los trayectos de más de 3 km sin línea nuestra salen con un tiempo estimado («~55 min»): ¿vale, o prefieres solo «Transporte público» sin minutos?
2. ¿Quito la rama muerta de leer email/PDF de `AddReservationSheet` (ya sin servidor)?
3. `GeneralBookingModal`, `TransportBookingModal` y `bookings.ts` llevan «booking» (la palabra, no la empresa): los dejé. ¿Renombro?

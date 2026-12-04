# V95a · Decisiones y fuentes (4-dic)

## Para que decidas
1. **La Veleta de Arrieta** se dañó hacia el 30-sep-2025 y no he encontrado ninguna noticia de que esté reparada. Está en los datos marcada como `pendiente`: no sale ni se puede ganar. Mientras siga así, la colección de Lanzarote no se puede completar. Si me dices que está puesta, se quita esa marca.
2. **El Diablo de Timanfaya:** se ha puesto la figura de la entrada del parque (LZ-67, desvío a las Montañas del Fuego; 29.010217, -13.733944). Hay otra frente al Centro de Visitantes de Mancha Blanca (29.033361, -13.702529). Confirma cuál quieres.
3. **Pasquino:** no he encontrado ninguna fuente que diga que fue el primer «periódico» de Roma. Tampoco ninguna que diga lo contrario, así que se deja tu texto. Si prefieres quitarlo: «…versos anónimos burlándose del poder. De su nombre viene la palabra "pasquín".»
4. **Madama Lucrezia:** que «contestaba» con versos a Pasquino casi no tiene apoyo (su pareja de diálogo conocida es Marforio). Se deja tu texto. Alternativa: «…y también le colgaban versos contra los gobernantes.»
5. **Abate Luigi:** desde 2013 está sin cabeza. La única foto libre buena (2005) la enseña con cabeza. Se puede añadir al texto «…y hoy está sin ella» o quitar la foto.
6. **El Róbalo** no tiene foto libre: su pantalla sale sin foto.
7. **Los textos de Lanzarote** son nuevos: revísalos (en `data/logros/lanzarote.json` › `dorados` y en la hoja `docs/dias/V95a_DORADOS_FOTOS.html`).

## Cómo se ha hecho
- **Sin migración.** Encontrar un Dorado se guarda como un hecho de siempre (tipo `visto`, destino `_dorados`, sitio `destino:id`). Las cuentas de «vistos» del panel de administrador pueden incluirlos.
- «Buena precisión» del GPS: 30 m o menos. Con el botón, el servidor deja de margen lo que el móvil dice que se equivoca (como mucho 30 m).
- La tarjeta, una vez a la vista, aguanta un 15 % más de distancia para que no parpadee.
- Si pasas al lado de un Dorado escondido hoy, se gana igual.
- Con «Sugerencias del compañero» apagadas no hay tarjeta ni se gana solo. Los Dorados salen con el pase o en el día de prueba.
- La colección de Dorados no cuenta para los logros de viajero «Coleccionista» ni «Cazador».
- No se ha ampliado el bloque «AHORA» de «Tus logros en…» con los Dorados, ni se ha cambiado el texto fijo de la pantalla del pase.
- DR6: como las demás pantallas de premio, arriba conserva [Saltar] y no tiene cruz. Debajo de «Dónde está» se ve el autor y la licencia de la foto.
- «Todos mis logros» no tiene un bloque de emblemas ocultos propio: los bloques dorados van después de «Por destino», uno por cada destino con Dorados. En la página del destino, debajo de sus emblemas; en «Tus logros en…», debajo de «Secretos».
- Para abrir la ficha de la colección completa, el bloque completo lleva «La colección completa ›» (no está en el dibujo).
- En las fichas, la vitrina se ofrece solo con la pastilla de arriba a la izquierda (regla de la vitrina); no se repite el botón de abajo del dibujo.
- El orden de las pantallas de los Dorados va en `ajustes.json › orden_momentos_dorados` (van las primeras), sin tocar `orden_momentos`.
- Estudio de sonidos: las dos tarjetas del emblema oculto son ahora las de los Dorados y ya no suenan en bucle. El dibujo antiguo (`TarjetaBrilla`) sigue en el código sin usarse. `pruebaV86i` se ha puesto al día en esa comprobación.
- Retoques de última hora: el dorado del escudo usa `#96702A` (una prueba prohíbe el color antiguo de borde en el código); la colección suena con un toque por cada escudo; en el mapa de la zona (DR4) faltaba cargar la hoja de estilos del mapa y salía en blanco.
- Pruebas puestas al día porque hay cosas nuevas, sin quitar comprobaciones de nada que funcione: `pruebaV86i`, `pruebaV38B` y `pruebaV92` (57 tarjetas en el estudio), `pruebaV36C` (los momentos nuevos) y `tablaSonidosV38C` (la tarjeta del Dorado).
- Nuevo solo para desarrollo: `src/lib/logrosDemo_dorados.ts` (el servidor de mentira para probar).
- Las coordenadas de los Dorados viajan al móvil (hacen falta para contar los metros sin preguntar al servidor).
- Supabase: ninguna consulta repetida nueva. Los Dorados llegan dentro de «cerca de aquí», que HOY ya pedía; solo se manda algo al encontrar uno.

## Tabla de los Dorados
| Dorado | Dónde está | Coordenadas | Foto | Estado | Fuentes principales |
|---|---|---|---|---|---|
| Roma · Pasquino | En la Piazza di Pasquino, en una esquina del Palazzo Braschi, muy cerca de Piazza Navona. | 41.897715, 12.472308 | Cruz.croce, CC0 | ✅ en su sitio · 🟡 «primer periódico» sin fuente (se deja tu frase) | [1](https://www.openstreetmap.org/node/301361919) [2](https://www.wikidata.org/wiki/Q958448) [3](https://it.wikipedia.org/wiki/Pasquino) |
| Roma · Abate Luigi | En Piazza Vidoni, pegado a un lateral de la basílica de Sant'Andrea della Valle. | 41.895968, 12.474633 | Lalupa, dominio público | ✅ en su sitio · 🟡 desde 2013 está sin cabeza y la foto (2005) la enseña con ella | [1](https://www.openstreetmap.org/node/1396574132) [2](https://www.wikidata.org/wiki/Q3603141) [3](https://commons.wikimedia.org/wiki/File:Paolo_Monti_-_Servizio_fotografico_(Roma,_1979)_-_BEIC_6353634.jpg) |
| Roma · Madama Lucrezia | En Piazza di San Marco, en la esquina entre el Palazzo Venezia y la basílica de San Marco. | 41.895677, 12.481312 | Albarubescens, CC BY-SA 4.0 | ✅ en su sitio · 🟡 que «contestaba» a Pasquino casi no tiene apoyo (se deja tu frase) | [1](https://www.openstreetmap.org/node/1391514187) [2](https://commons.wikimedia.org/wiki/File:Madama_Lucrezia_-_panoramio.jpg) [3](https://www.wikidata.org/wiki/Q1115154) |
| Roma · Il Facchino | En Via Lata, en un lateral del Palazzo De Carolis, junto a Via del Corso. | 41.898303, 12.481382 | Merulana, CC BY-SA 4.0 | ✅ comprobado | [1](https://www.openstreetmap.org/node/281348354) [2](https://www.wikidata.org/wiki/Q3968656) [3](https://it.wikipedia.org/wiki/Fontana_del_Facchino) |
| Roma · Il Babuino | En Via del Babuino, junto a la iglesia de Sant'Atanasio dei Greci. | 41.907751, 12.479661 | Girolamo Cannatà, CC BY-SA 4.0 | ✅ comprobado | [1](https://www.openstreetmap.org/node/4758761431) [2](https://www.wikidata.org/wiki/Q1085738) [3](https://it.wikipedia.org/wiki/Babuino) |
| Lanzarote · Fobos | En el centro de la rotonda de Tahíche (LZ-1), junto a la Fundación César Manrique. | 29.001632, -13.544625 | H. Zell, CC BY-SA 3.0 | ✅ en su sitio (noticias de nov-2026) | [1](https://www.openstreetmap.org/node/9323386462) [2](https://www.openstreetmap.org/#map=19/29.001622/-13.544626) [3](https://commons.wikimedia.org/wiki/File:Wind_sculpture,_Entrada_a_Fundacion_Cesar_Manrique_-_panoramio.jpg) |
| Lanzarote · Veleta de Arrieta | En la rotonda de entrada a Arrieta (municipio de Haría). | 29.13343, -13.464463 | H. Zell, CC BY-SA 3.0 | ❌ dañada hacia el 30-sep-2025, sin noticia de arreglo: ni sale ni se puede ganar | [1](https://www.lancelotdigital.com/lanzarote/el-juguete-roto-de-cesar-manrique) [2](https://www.canarias7.es/canarias/lanzarote/juguete-viento-arrieta-nuevo-reparacion-20251002230528-nt.html) [3](https://www.openstreetmap.org/node/13190397498) |
| Lanzarote · El Róbalo | En la rotonda de la playa de Los Pocillos, en la Avenida de las Playas de Puerto del Carmen. | 28.929269, -13.629763 | sin foto | ✅ en su sitio · 🟡 sin foto libre | [1](https://www.openstreetmap.org/node/11540229013) [2](https://www.openstreetmap.org/#map=19/28.929265/-13.629767) [3](https://www.diariodelanzarote.com/noticia/el-juguete-del-viento-el-r%C3%B3balo-de-c%C3%A9sar-manrique-punto-de-llegar-al-municipio-de-t%C3%ADas) |
| Lanzarote · Montaña Blanca | En la rotonda del cruce de la LZ-35 con la LZ-301, en Montaña Blanca (San Bartolomé). | 28.983623, -13.627766 | MiguelAlanCS, CC BY-SA 4.0 | ✅ de vuelta en nov-2026 | [1](https://www.openstreetmap.org/node/9323420217) [2](https://www.openstreetmap.org/#map=19/28.983623/-13.627766) [3](https://commons.wikimedia.org/wiki/File:Juguete_del_viento_(Monta%C3%B1a_Blanca)_03.jpg) |
| Lanzarote · Diablo de Timanfaya | Junto a la carretera LZ-67, en el desvío a las Montañas del Fuego (la entrada del parque). | 29.010217, -13.733944 | H. Zell, CC BY-SA 3.0 | 🟡 obra de Manrique; hay dos figuras posibles (se ha puesto la de la entrada del parque) | [1](https://fcmanrique.org/en/fcm-obra/restaurante-el-diablo-timanfaya/?cpg=1) [2](https://www.miteco.gob.es/en/parques-nacionales-oapn/red-parques-nacionales/parques-nacionales/timanfaya/guia-visitante/mapa-accesos.html) [3](https://maletayviaje.com/como-visitar-el-timanfaya/) |

## Todas las fuentes
### Pasquino (roma)
- https://www.openstreetmap.org/node/301361919
- https://www.wikidata.org/wiki/Q958448
- https://it.wikipedia.org/wiki/Pasquino
- https://www.turismoroma.it/en/page/talking-statues
- https://www.comune.roma.it/web/it/notizia.page?contentId=NWS1081637
- https://dle.rae.es/pasqu%C3%ADn
- https://bibliamedieval.es/bibliateca.es/corominas/DATA/HTML/pasqu%C3%ADn.html
- https://www.ilmeteo.net/notizie/tempo-libero/le-statue-parlanti-di-roma-la-voce-irriverente-del-popolo-contro-i-potenti.html
- https://www.estateromana.com/proposte/statue-parlanti-di-roma/
- Foto: https://commons.wikimedia.org/wiki/File:Pasquino2025_(2).jpg

### Abate Luigi (roma)
- https://www.openstreetmap.org/node/1396574132
- https://www.wikidata.org/wiki/Q3603141
- https://commons.wikimedia.org/wiki/File:Paolo_Monti_-_Servizio_fotografico_(Roma,_1979)_-_BEIC_6353634.jpg
- https://it.wikipedia.org/wiki/Abate_Luigi
- https://en.wikipedia.org/wiki/Abbot_Luigi
- https://www.sovraintendenzaroma.it/content/statue-parlanti
- https://www.iltempo.it/roma-capitale/2009/08/24/news/l-abate-luigi-sparito-il-vicolo-resto-la-statua-702059/
- https://www.turismoroma.it/en/page/talking-statues
- https://www.ilmeteo.net/notizie/tempo-libero/le-statue-parlanti-di-roma-la-voce-irriverente-del-popolo-contro-i-potenti.html
- https://www.estateromana.com/proposte/statue-parlanti-di-roma/
- Foto: https://commons.wikimedia.org/wiki/File:Abate_luigi_1.JPG

### Madama Lucrezia (roma)
- https://www.openstreetmap.org/node/1391514187
- https://commons.wikimedia.org/wiki/File:Madama_Lucrezia_-_panoramio.jpg
- https://www.wikidata.org/wiki/Q1115154
- https://it.wikipedia.org/wiki/Madama_Lucrezia
- https://en.wikipedia.org/wiki/Madama_Lucrezia
- https://www.turismoroma.it/en/page/talking-statues
- https://www.sovraintendenzaroma.it/content/statue-parlanti
- https://www.ilmeteo.net/notizie/tempo-libero/le-statue-parlanti-di-roma-la-voce-irriverente-del-popolo-contro-i-potenti.html
- https://www.estateromana.com/proposte/statue-parlanti-di-roma/
- Foto: https://commons.wikimedia.org/wiki/File:Madama_Lugrezzia.jpg

### Il Facchino (roma)
- https://www.openstreetmap.org/node/281348354
- https://www.wikidata.org/wiki/Q3968656
- https://it.wikipedia.org/wiki/Fontana_del_Facchino
- https://en.wikipedia.org/wiki/Il_Facchino
- https://www.turismoroma.it/en/page/talking-statues
- https://www.ilmeteo.net/notizie/tempo-libero/le-statue-parlanti-di-roma-la-voce-irriverente-del-popolo-contro-i-potenti.html
- https://www.estateromana.com/proposte/statue-parlanti-di-roma/
- Foto: https://commons.wikimedia.org/wiki/File:Fontana_del_Facchino.jpg

### Il Babuino (roma)
- https://www.openstreetmap.org/node/4758761431
- https://www.wikidata.org/wiki/Q1085738
- https://it.wikipedia.org/wiki/Babuino
- https://en.wikipedia.org/wiki/Babuino
- https://www.sovraintendenzaroma.it/content/statue-parlanti
- https://www.laboratorioroma.it/nella-roma-degli-artisti.html
- https://www.sportoutdoor24.it/viaggi/italia/statue-parlanti-roma/
- https://www.ilmeteo.net/notizie/tempo-libero/le-statue-parlanti-di-roma-la-voce-irriverente-del-popolo-contro-i-potenti.html
- https://www.estateromana.com/proposte/statue-parlanti-di-roma/
- Foto: https://commons.wikimedia.org/wiki/File:Wiki_media_2020_047.jpg

### Fobos (lanzarote)
- https://www.openstreetmap.org/node/9323386462
- https://www.openstreetmap.org/#map=19/29.001622/-13.544626
- https://commons.wikimedia.org/wiki/File:Wind_sculpture,_Entrada_a_Fundacion_Cesar_Manrique_-_panoramio.jpg
- https://www.livinglanzarote.com/es/2026/11/07/juguetes-del-viento-cesar-manrique-lanzarote-donde-verlos/
- https://www.elchaplon.com/el-juguete-del-viento-fobos-vuelve-a-su-lugar-en-la-rotonda-de-tahiche
- https://www.lancelotdigital.com/lanzarote/fobos-ya-vuelve-a-lucir-en-la-rotonda-de-tahiche
- https://www.lavozdelanzarote.com/actualidad/politica/la-escultura-fobos-de-manrique-se-instalara-la-proxima-semana-en-la-rotonda-de-tahiche_147989_102.html
- https://yaizateinforma.es/cultura/fobos-ya-juega-con-el-viento-en-la-rotonda-de-tahiche/
- Foto: https://commons.wikimedia.org/wiki/File:Large_Wind_Toy_-_C%C3%A9sar_Manrique_-_Tahiche.JPG

### Veleta de Arrieta (lanzarote)
- https://www.lancelotdigital.com/lanzarote/el-juguete-roto-de-cesar-manrique
- https://www.canarias7.es/canarias/lanzarote/juguete-viento-arrieta-nuevo-reparacion-20251002230528-nt.html
- https://www.openstreetmap.org/node/13190397498
- https://commons.wikimedia.org/wiki/File:Wind_Toy_-_C%C3%A9sar_Manrique_-_Arrieta.jpg
- https://ociolanzarote.com/vuelve-arrieta-juguete-viento-veleta-cesar-manrique
- https://www.lavozdelanzarote.com/actualidad/politica/arrieta-recupera-su-juguete-del-viento-de-cesar-manrique-totalmente-restaurado_124702_102.html
- https://rtvc.es/el-juguete-de-viento-de-arrieta-recobra-vida-tras-una-exhaustiva-restauracion/
- https://www.cronicasdelanzarote.es/articulo/lanzarote/cabildo-lanzarote-culmina-reparacion-juguete-viento-arrieta/20250922124723353579.html
- https://www.eldiario.es/canariasahora/sociedad/haria-pide-restauracion-escultura-juguete-viento-cesar-manrique-arrieta_1_12646244.html
- https://www.livinglanzarote.com/es/2026/11/07/juguetes-del-viento-cesar-manrique-lanzarote-donde-verlos/
- Foto: https://commons.wikimedia.org/wiki/File:Wind_Toy_-_C%C3%A9sar_Manrique_-_Arrieta.jpg

### El Róbalo (lanzarote)
- https://www.openstreetmap.org/node/11540229013
- https://www.openstreetmap.org/#map=19/28.929265/-13.629767
- https://www.diariodelanzarote.com/noticia/el-juguete-del-viento-el-r%C3%B3balo-de-c%C3%A9sar-manrique-punto-de-llegar-al-municipio-de-t%C3%ADas
- https://www.biosferadigital.com/articulo/sin-categoria/escultura-movil-robalo-cesar-manrique-inaugurada-oficialmente/20170605210854074650.html
- https://www.lavozdelanzarote.com/actualidad/politica/el-robalo-de-cesar-manrique-ya-luce-en-puerto-del-carmen_117392_102.html
- https://www.cronicasdelanzarote.es/articulo/sociedad/robalo-manrique-vuelve-lucir-rotonda-puerto-carmen/20220114233921305157.html
- https://www.livinglanzarote.com/es/2026/11/07/juguetes-del-viento-cesar-manrique-lanzarote-donde-verlos/

### Montaña Blanca (lanzarote)
- https://www.openstreetmap.org/node/9323420217
- https://www.openstreetmap.org/#map=19/28.983623/-13.627766
- https://commons.wikimedia.org/wiki/File:Juguete_del_viento_(Monta%C3%B1a_Blanca)_03.jpg
- https://www.canarias7.es/canarias/lanzarote/recolocado-juguete-viento-montana-blanca-20261106071200-nt.html
- https://www.livinglanzarote.com/es/2026/11/07/juguetes-del-viento-cesar-manrique-lanzarote-donde-verlos/
- https://gazettelife.com/news/the-montana-blanca-wind-sculpture-has-been-reinstalled/
- https://www.diariodelanzarote.com/noticia/comienza-la-rehabilitaci%C3%B3n-del-juguete-del-viento-de-monta%C3%B1a-blanca
- Foto: https://commons.wikimedia.org/wiki/File:Juguete_del_viento_(Monta%C3%B1a_Blanca)_03.jpg

### Diablo de Timanfaya (lanzarote)
- https://fcmanrique.org/en/fcm-obra/restaurante-el-diablo-timanfaya/?cpg=1
- https://www.miteco.gob.es/en/parques-nacionales-oapn/red-parques-nacionales/parques-nacionales/timanfaya/guia-visitante/mapa-accesos.html
- https://maletayviaje.com/como-visitar-el-timanfaya/
- https://www.cancolanzarote.es/parque-nacional-de-timanfaya/
- https://lamaletainquieta.com/timanfaya/
- https://www.mochileandoporelmundo.com/consejos-visitar-timanfaya-lanzarote/
- https://commons.wikimedia.org/wiki/File:El_Diablo_by_C%C3%A9sar_Manrique_-_Timanfaya_-_Lanzarote.JPG
- Foto: https://commons.wikimedia.org/wiki/File:El_Diablo_by_C%C3%A9sar_Manrique_-_Timanfaya_-_Lanzarote.JPG

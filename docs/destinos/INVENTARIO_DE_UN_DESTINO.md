# El inventario de un destino

Todo lo que lleva un destino, sacado de Roma y Lanzarote (V135a, 1-ene-2027). Sirve de lista para el siguiente.

**Cómo leer las tablas.** «Quién»: **Code** = datos o una línea de código, lo hace un Code solo · **Design** = necesita un dibujo o una pieza propia · **Design → Code** = Design lo dibuja y Code lo porta.
`<d>` = la clave del destino (`roma`, `lanzarote`, `madrid`).

## 0. Lo primero: el interruptor (si falta, el destino sale a medias)

Un destino sale **solo** en el mapa del formulario cuando existen estos 4 archivos (`server/destinosCurados.js`):
`data/dias/<d>/listas.json` · `data/pipeline_v2/<d>.json` · `data/logros/<d>.json` · `data/dias/<d>/_mapa.json`.

Hoy **no hay ningún destino oculto** por defecto. Antes de crear esos archivos, hay que esconderlo (ver `madrid/ESTADO.md`, «Cómo se esconde»).

Los logros **no** se cargan solos: hay que añadir la clave a `DESTINOS_CON_LOGROS` (`server/logros/datos.js`). Con eso y sin ocultarlo, se vende también su pase (`server/index.js`, `destinosConPase`).

## 1. Sitios y rutas

| Qué es | Archivo o campo | Quién | Roma | Lanzarote |
|---|---|---|---|---|
| Catálogo de sitios (nivel 1-3, zona, coordenadas, duración, horarios, cierres, `por_que_recomendamos`, `gancho`) | `data/pipeline_v2/<d>.json › places` | Code | 93 sitios (11 de nivel 1, 35 de nivel 2, 47 de nivel 3), todos con gancho | 35 (7 · 12 · 16), todos con gancho y `coordinates_fuente` |
| Gancho y zona horaria del destino, moneda, transporte por defecto | `gancho_destino`, `timezone`, `moneda`, `default_transport` | Code | «la capital de Italia», a pie y transporte | «la isla de los volcanes», coche |
| «Solo lo veré por fuera» | `solo_por_dentro: true` y `minutos_fuera` en cada sitio | Code | 6 sitios solo por dentro | 3 |
| Sitios que van juntos | `van_juntos`, `contained_in`, `neighbor_of`, `groups` | Code | 2 grupos | 3 grupos |
| Días escritos (días por paradas) | `data/dias/<d>/listas.json` | Code | 56 listas (D0, D1…D7, Free Tour, llegadas por zona) | 7 (D1-D5, DG, DF) y el reparto |
| Normas de las franjas y textos del día | `_destino.json` | Code | franjas, minutos por dentro, parejas de noche, paradas con nombre | llegadas por turno, `cortes_luz` |
| Nocturnas | `night_experiences`, `night_walks`, `_destino.json › noche_frases` | Code | 10 nocturnas y 14 paseos | ninguna (`sin_paseo_nocturno`) |
| Zonas del alojamiento y cómo se llega | `destination_config.zonas_alojamiento`, `llegada`; `_llegada.json`, `_ll.json` | Code | 5 medios, 25 tramos, consigna, maleta, última tarde (3 pestañas por punto) | `_llegada.json` + tablas A/B en `_ll.json` |
| Tiempos entre sitios | `data/pipeline_v2/travel/<d>.json` (o `<d>_coche.json`), `.ajustes.json` | Code (`scripts/buildTravelMatrix.mjs`, Mapbox) | a pie | en coche |
| Paradas de aparcar (solo destino en coche) | `_paradas.json`, `_dias_coche.json` | Code | — | 43 paradas, 6 zonas |
| Colores de las líneas de metro | `destination_config.metro` (con fuente) y `shared/routeEngine/transitLines.js › LINES` | Code | sí | — |
| Fotos de los trayectos, excursiones desde los días | `data/destinos/puntos_de_destino.json`, `lugares_de_excursion.json`, `salida_sin_alojamiento.json` | Code | sí | sí |
| Free Tour principal | `default_free_tour` (`turnos_reserva`, qué cubre, punto de encuentro) | Code | sí | sí (Arrecife) |
| Puestas de sol | `destination_config.sunset_by_season`; `shared/avisos/avisosDelViaje.js › SOL_POR_DESTINO`; `src/lib/puestaDeSolYManana.ts`; `generarSitiosDeAtardecer.mjs` | Code | sí | sí |
| Alias para reconocer el destino | `server/routeAlgorithm.js`, `server/index.js` (`aliases`); `src/lib/zonaHoraria.ts › ZONAS`; `src/lib/flagColors.ts` | Code | sí | sí (no todas las tablas) |

## 2. Restaurantes

| Qué es | Archivo o campo | Quién | Roma | Lanzarote |
|---|---|---|---|---|
| Lista de restaurantes | `pipeline_v2/<d>.json › restaurants` o `data/dias/<d>/_restaurantes.json` | Code | 74, con horarios, `what_to_order`, `comprobado` | por comida y día (14 huecos), cenas por zona y 6 `solo_lista` |
| **`tipos` en cada uno; un filtro solo sale con 7 o más** | `tipos` (regla V130q, `docs/METODO_DESTINOS.md`) | Code | **ninguno de los 74 lleva `tipos`** ⚠️ | llevan `tipos` los 6 `solo_lista` |
| Coordenadas con fuente | `coordinates`, `_restaurantes_coords.json`, `coord_fuente` | Code | sí | sí |
| Sin notas de trabajo a la vista | `_nota`, `telefono`, `coord_fuente` | Code | — | — |
| Comer y cenar por zona | `meal_zones`, `curated_breaks`, `destination_config.cena_horas` / `cena_cerca_del_alojamiento` | Code | 11 zonas | cena cerca del alojamiento |

⚠️ Roma no cumple hoy la regla de `tipos` en sus datos (no es de esta tanda; lo apunto para no copiarlo como modelo).

## 3. EXPLORAR

| Qué es | Archivo o campo | Quién | Roma | Lanzarote |
|---|---|---|---|---|
| Categorías y tarjetas de tema | `filter_category`, `tags`, `src/lib/placeCategories.ts`; Lanzarote además `src/lib/exploreLanzarote.ts` | Code | de los datos | lista propia |
| Sitios que solo salen en la lista | `lugares_solo_lista` | Code | 1 | 4 |
| Experiencias | `destination_config.experiencias_lista`, `experience_ids` | Code | sí | — |
| Buscador (otros nombres) | `search_aliases`, `search_en` | Code | sí | algunos |
| «Cerca de mí» | `data/pipeline_v2/banos/`, `fuentes/`, `gasolineras/`, `aparcamientos/` | Code | baños y fuentes | gasolineras y aparcamientos |
| Lugares de descanso | `_descanso.json` (`tercera_opcion`: parque o playa; con fuente) | Code | 8 parques | sí |
| Hoteles de la página del destino | `_hoteles.json` (con permiso de la foto) | Code | 7 | sí |
| Sitios al aire libre sin hora | `_de_dia.json` | Code | 0 | 16 |

## 4. Entradas y excursiones

| Qué es | Archivo o campo | Quién | Roma | Lanzarote |
|---|---|---|---|---|
| Qué entradas se compran | `_entradas.json`, `entradas_reservas`, `entradas_nombres_cortos` | Code | 22 sitios | sí |
| «¿Ya tienes alguna entrada?» | `src/data/entradasParaPreguntar.json` (se regenera con `generarEntradasPreguntar.mjs`) | Code | sí | sí |
| Puntualidad (estricta / margen / libre) | `_puntualidad.json` y `server/avisosViaje.js › DESTINOS_CON_PUNTUALIDAD` | Code | 23 sitios | sí |
| Webs oficiales | `_webs_oficiales_entradas.json` | Code | 9 | — |
| Civitatis: enlaces y datos de la API | `_enlaces_civitatis.json`, `_civitatis.json`, `data/civitatis/<d>.json` (+ `_resolver`) | Code | 22 entradas, 8 excursiones | 23 excursiones, 2 free tours |
| Civitatis: nombre del destino en 7 idiomas | `excursions.civitatis_nombres` + `generarDestinosCivitatis.mjs` | Code | sí | sí |
| Excursiones del día 4 | `_excursiones.json`, `_excursion_hoy.json`, `_actividades.json` (orden), `excursions.options` y `ejemplos_linea` | Code (fotos con licencia) | 8 excursiones y cómo llegar a 7 lugares | 3 opciones |
| Museos de pago por días de viaje | `museos_de_pago`, `curated_pool`, `curated_selection` | Code | sí | — |

## 5. Fichas e historias

| Qué es | Archivo o campo | Quién | Roma | Lanzarote |
|---|---|---|---|---|
| Fichas (descripción, qué ver, consejos, secretos, transporte) | `data/pipeline_v2/detalle/<d>/<zona>.json` | Code | 74 fichas en 7 zonas | 36 en 12 zonas (con `aparcar`) |
| «Escuchar historia» | campo `historia` de la ficha | Code | 31 | 13 |
| Historia al llegar en sitios juntos | `data/logros/<d>.json › historias_juntas` | Code | 1 (Vaticano) | — |
| Consejos del día | `_consejos.json` (`sitios`, `grupos`; cada uno con fuente) | Code | 6 sitios, 4 grupos, fuentes de agua | sí |
| Tips del viaje (la bombilla) | `_tips.json` (`local`: «un romano») | Code | 8 | — |
| Artículos de cada sitio («el Coliseo») | `data/logros/articulos.json` | Code | sí | sí |
| Fechas con aviso y cierres | `closed_on`, `closed_dates`, `special_hours`, `fechas_especiales`, `festivos`, horario de verano e invierno | Code (web oficial) | 20 fechas | festivos y `cortes_luz` |

## 6. Fotos

| Qué es | Archivo o campo | Quién | Roma | Lanzarote |
|---|---|---|---|---|
| Foto de cada parada, con autor y licencia | `public/fotos/<d>/` + `data/dias/<d>/_fotos.json` (`sin_foto`, `huecos`) | Code | 102 entradas, 56 MB | 47 entradas, 26 MB |
| Portada y pin del mapa, línea corta | `_mapa.json` (`portada`, `linea`) | Code | «La ciudad eterna» | sí |
| Portada del viaje | `src/lib/portadaViaje.ts` | Code | sí | sí |
| Tarjeta de la pantalla de entrar | `data/entrada/fotos.json` (`public/fotos/entrada/`) | Code | sí (propia en `MosaicoDeDestinos.tsx`) | no sale |
| Créditos | `data/creditos/*.json` (`_creditosDeFotos.mjs`) | Code | sí | sí |
| Imagen del libro del viaje | `data/libro/libro.json` (sin ella, la de Roma) | Code (foto) | sí | sí |
| Fondo de la página del destino | `pantallas/destino/formato.ts › FONDO_DE_DESTINO` | Code | sí | — |

## 7. Logros

| Qué es | Archivo o campo | Quién | Roma | Lanzarote |
|---|---|---|---|---|
| Archivo de logros y su alta | `data/logros/<d>.json` + `DESTINOS_CON_LOGROS` | Code | sí | sí |
| Sitios de logro (uno solo cada uno), con su punto en el mapa | `sitios`, `sitios_extra`, `sitios_de_parada` | Code | 37 | 34 y 5 extra |
| Imprescindibles y medalla en 4 grados | `sellos[].grados` (nombre y línea), `sello_principal` | Code (textos) | 2 medallas (Roma 4 grados, Vaticano 3) | 1 (4 grados) |
| Colecciones (3 sitios o más) | `colecciones`, `grupos_colecciones` | Code | 11 | 7 |
| Emblemas ocultos (sitio y momento) | `emblemas` | Code (datos) | 14 (12 de sitio, 2 de momento) | 11 (9 y 2) |
| Secretos y resumen del viaje | `textos.secretos`, `textos.resumen_viaje` | Code | sí | sí |
| Dorados (5, comprobados hoy en su sitio, con fuente) | `dorados` | Code + Design (dibujo) | 5 | 5 |
| Regalo de los imprescindibles | `regalo_imprescindibles` | Code | sí | sí |
| Primeras huellas (límite) y edición del año | `pionero`; `data/logros/ajustes.json` | Code + Design | sí | sí |
| Patrimonio y país | `patrimonios`, `pais_defecto`, `capital_defecto`, `excepciones_pais` | Code | 3 Patrimonios, capital | ninguno, no capital |
| Sitios únicos (atados al sitio, no al destino) | `sitios_unicos.json` | Code + Design | Pompeya | — |
| Conocedor (25 y 50, en proporción a los sitios) | `referencia_sitios` | Code (solo) | 93 de referencia | proporcional |

## 8. Piezas con dibujo

| Qué es | Archivo | Quién | Roma | Lanzarote |
|---|---|---|---|---|
| Medalla del destino (icono central) | piezas de `logros/dibujos/`, `pantallas.tsx › NOMBRES_SELLO`, `textosResumen.ts`, `HojaLogros.tsx › UNIDAD_DE_SELLO`, `textosHoja.ts` | Design → Code | Coliseo | volcán |
| Insignias de colección, una pieza por sitio (la app cuenta los pedazos) | `dibujos/Insignia*.tsx`, `InsigniaPorPartes.tsx`, `partes.ts` | Design → Code | 11 en metal | 7 pintadas (solo Lanzarote) |
| Emblemas en cristal (y su silueta «?») | `dibujos/cristal/<d>/emblemas-cristal.js` + `cristal.tsx`; `Emblema*.tsx` | Design → Code | 14 | 11 |
| Medida del cuerpo de cada dibujo (87 px) | `dibujos/cuerpos.ts` | Code (se mide) | sí | sí |
| Los 5 Dorados y su símbolo | `dorados/dibujos.ts`, `trazosDelSimbolo.ts`, `Escudo.tsx › SIMBOLO_DE` | Design → Code | laurel | volcán |
| Foto de cada Dorado | `public/fotos/dorados/` | Code (licencia) | 5 | 5 |
| Sello del pasaporte (forma y tinta fijas, uno por destino) | `sello/sello-pasaporte.js › MAPAS`; `mundo/selloDatos.ts` (silueta) | Design → Code | círculo azul, coliseo | óvalo lava, volcán |
| Primeras huellas (silueta del destino) | `dibujos/Chapa.tsx › SILUETA_DE_PRIMERAS_HUELLAS` + pieza `Exclusivo<D>Siluetas` | Design → Code | imprescindibles | Timanfaya, Verdes, Cactus |
| Edición del año (solo el destino elegido; sin dibujo, `ExclusivoHolo`) | piezas de exclusivos | Design → Code | `ExclusivoRomaGira` (2027) | genérica |
| Código de ciudad del billete | `trazo/cityCode.ts` | Code | ROM | ACE |

## 9. Sonidos y películas

| Qué es | Archivo | Quién | Roma | Lanzarote |
|---|---|---|---|---|
| Película de 40 s de cada emblema (`<canvas>` + `.mp3`, mismos `MOMENTOS`: 0 · 5,22 · 28,58 · 30,28) | `momentos/peliculas/<d>/*.js`, `public/peliculas/<d>/*.mp3`, `peliculas.ts` (`ARCHIVO_DE_PELICULA`, `CARGADORES`, lista de ids) | Design (+ sonido) → Code | 14 | 11 |
| Textos del final | `escenas/cine.tsx › TEXTOS` o `escenas/textos<D>.ts` | Code | sí | sí |
| Tarjeta de emblema en el estudio (una por destino) | `src/lib/sonidos/estudio.ts`, `data/sonidos/estudio.json`, `AdminSonidos.tsx › PASAN_A` | Code; el sonido lo elige Eric | sí | sí |

## 10. Fechas especiales

| Qué es | Archivo | Quién | Roma | Lanzarote |
|---|---|---|---|---|
| Fechas con ventana propia (una por viaje) | `destination_config.nota_temporada` y `temporada_navidad` | Code (fechas oficiales, cada año) | Navidad, Semana Santa, 21 de abril | Navidad, Carnaval, 15 de septiembre |
| Su dibujo (un icono sin dibujo pinta el cielo genérico) | `SeasonCard.tsx`, `fechas/escenasDeLanzarote.ts` (modelo) | Design → Code | sí | sí |
| Frases y líneas de Navidad, lo de temporada | `fechas_especiales`, `navidad_lineas`, `lineas_semana`, `seasonal` | Code | sí | parte |
| Aviso de tiempo | `data/hoy/avisos_tiempo.json` | Code | el común | propio |
| Fechas clave de viajeros españoles | `scripts/destino/fechasClave.mjs`, `revisionFechasClave.mjs` | Code | hecho | hecho |

## 11. Pase

| Qué es | Archivo | Quién | Roma | Lanzarote |
|---|---|---|---|---|
| Ejemplos del libro del pase, número de secretos y país | `src/components/pase/libro/ejemplosDelDestino.ts` (`PAIS_DE_DESTINO`) | Code (fotos y sitios) | sí | sí, en coche |
| Lo que incluye y listas | `data/pase/incluye.json`, `lista/listaDeCoche.ts`, `tarjetasDeHoy2.ts` | Code | sí | en coche |
| «Antes del viaje» (números) | salen de los datos | nada | — | — |
| Página del destino y mapa «¿A dónde te apetece ir?» | `data/primera_vez/destinos.json › salida` (y `suenos.json`) | Code | sí | sí |
| eSIM | `data/esim/roaming.json` | Code | sí | sí |
| Panel y reportes | `server/panel/reportes.js` (lista `['roma','lanzarote']`), `paginaDestino.js` | Code | sí | sí |

## 12. Pruebas

| Qué es | Cómo | Quién |
|---|---|---|
| Palabras y fotos del destino que no pueden salir en otro | `DE_…` en `scripts/destino/pruebaDestinos.mjs` | Code |
| Ruta «nuestra» y «la hago yo», fin de semana y entre semana, 1-7 días, 4 estaciones, con y sin Free Tour | `docs/METODO_DESTINOS.md` | Code |
| Todas las fechas y las fechas clave (0 avisos de verdad) | `prueba365.mjs`, `revisionFechasClave.mjs`, `pruebaNavidad.mjs` | Code |
| Motor: cada arreglo se comprueba también en otro destino | regla de CLAUDE.md | Code |
| Red de seguridad antes de subir | `npm run pruebaRepaso` | Code |

## Lo ÚNICO de cada destino

No se puede copiar de Roma; necesita su dibujo o su idea propia.

1. **El icono de la medalla** y los nombres de sus 4 grados.
2. **El sello del pasaporte:** su forma, su tinta, su icono y dónde cae en el mapa.
3. **Las insignias de sus colecciones:** qué colecciones tiene y el dibujo central de cada una.
4. **Sus emblemas ocultos:** qué secreto cuenta cada uno (con fuente), su dibujo y su versión en **cristal**.
5. **Una película de 40 s y su sonido** por cada emblema (incluidos Madrugador y Nocturno).
6. **Sus 5 Dorados:** qué son, su frase, sus fotos, sus dibujos y **el símbolo de la colección** (laurel, volcán…).
7. **La silueta de Primeras huellas.**
8. **Sus fechas especiales** y el dibujo de cada una.
9. **La edición del año**, solo si Eric lo elige ese año.
10. **Sus textos de voz:** ganchos, historias, consejos, «un romano», nocturnas, frases de Navidad.
11. **Sus ejemplos del libro del pase** y sus fotos.

## Tablas del código con los destinos escritos a mano

Lo que hoy **no** sale solo de los datos y hay que tocar con cada destino nuevo:
`server/logros/datos.js` · `server/avisosViaje.js` (puntualidad y centro) · `server/panel/reportes.js` · `server/index.js` y `server/routeAlgorithm.js` (alias) · `shared/avisos/avisosDelViaje.js` (sol) · `shared/routeEngine/transitLines.js` · `src/lib/` (`zonaHoraria`, `portadaViaje`, `puestaDeSolYManana`, `imprescindiblesGrandes`, `flagColors`, `sonidos/estudio`) · `src/components/logros/` (`cristal.tsx`, `Chapa.tsx`, `Escudo.tsx`, `peliculas.ts`, `sello-pasaporte.js`, `selloDatos.ts`, `pantallas.tsx`, `textosResumen.ts`, `HojaLogros.tsx`, `textosHoja.ts`, `formato.ts`) · `src/components/pase/libro/ejemplosDelDestino.ts`.

La lista sale de una búsqueda de `roma` y `lanzarote` en el código; conviene repetirla al dar de alta el destino.

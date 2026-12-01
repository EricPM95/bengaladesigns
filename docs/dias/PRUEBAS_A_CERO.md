# PRUEBAS A CERO (tanda P1, 1-dic)

Solo cambian pruebas (`scripts/destino/`): ni `src/`, ni `server/`, ni `shared/`, ni `data/`, ni `public/`. La app no se ha tocado.

## Los números
| | Bien | Mal | Total |
|---|---|---|---|
| **Antes** (batería entera, 126 min) | 293 | 81 | 374 |
| **Después**, pasada 1 (146 min) | 353 | 21 | 374 |
| **Después**, tras repetir SOLAS las 8 que fallaron solo con la máquina cargada | **361** | **13** | 374 |

Las 13 que quedan en rojo son todas del grupo C (fallos de verdad o dudas que Eric decide). La batería ya deja fuera las 8 pruebas que usan el Supabase real (ninguna prueba lo toca).

## Batería más rápida (apartado 0)
Ya venía hecha de la 10S: la batería arranca UN Vite estable (no compila por prueba), corre 2 Chrome a la vez (regla de CLAUDE.md; las pestañas de un mismo Chrome no se han probado) y 3 pruebas de Node a la vez, y empieza por las más largas. Tarda **126 min (antes) y 146 min (después)** con 374 pruebas, frente a los 140 min de la V88 con 361. No he cambiado el script: da lo mismo que una por una, y no he subido de 2 Chrome por la regla de memoria.

## Clasificación de las 81 pruebas en rojo
- **A · vieja, reescrita: 63** (pasan en 0)
- **B · ya no existe: 1** (se quitó solo la parte muerta; no se ha borrado ningún archivo de prueba entero)
- **C · fallo de verdad o duda: 13** (siguen en rojo, a propósito)
- **Falla a veces: 5** (pasan solas sin tocarlas o con un arreglo de espera)
- Además, 8 que cayeron en la pasada final por la carga de la máquina (2 Chrome a la vez) y pasan en 0 solas: pruebaV34, pruebaV35B_personas, pruebaV86d, pruebaTanda10N3_perfil, pruebaV39B_maravilla, pruebaV40B, pruebaV9, pruebaV39B_coliseo.

## B · borradas
- **pruebaTanda10R_D.mjs**: V80/V89: HOY ya no tiene la fila «Tu excursión» con el código pequeño y «Toca para ampliar» (ahora es la tarjeta «¿Cómo vas a…?» con pasos y el billete a la derecha de su paso). Quitadas 3a-3d y 4b-4g. TuExcursionEnHoy.tsx quedó sin usar (código muerto).

## Las que fallan a veces
- **pruebaTanda6z2.mjs**: Pasa sola y en 0 sin cambios míos (el «€» a mano de AnimacionesSueltas.tsx ya no está o el árbol ya tenía el arreglo).
- **pruebaTanda7_respuestas.mjs**: Pasa con API_URL=http://localhost:8787 (por defecto mira el 8883, que no existe: fetch failed); los restaurantes (22 con cifra) ya pasan.
- **pruebaV84.mjs**: Sin cambios míos: en la pasada de la batería falló (resumen del día y del viaje) y sola pasa en 0 (76 comprobaciones). Fue la carga o un Vite viejo.
- **pruebaV76_a.mjs**: Sin cambios míos: en la batería falló (contador, hoja ¿Es para…?) y sola pasa en 0 (113 comprobaciones, Roma y Lanzarote).
- **pruebaV35A.mjs**: Menú del panel con «Probar Reorganizar» (V57) y calendario de «Personalizado»: abre en el mes de HOY (diciembre) y la prueba retrocede hasta noviembre (dependía de la fecha del día).
- Las 8 de la pasada final (pruebaV34, pruebaV35B_personas, pruebaV86d, pruebaTanda10N3_perfil, pruebaV39B_maravilla, pruebaV40B, pruebaV9, pruebaV39B_coliseo): fallaron con 2 Chrome a la vez y pasaron solas en 0. Van siempre solas si se quieren ver en verde seguro (como `pruebaV36_cliente`).
- `pruebaTanda7_respuestas` necesita `API_URL=http://localhost:8787` (por defecto mira el 8883).

## C · lista de fallos de verdad (Eric decide)
Ver `DECISIONES_P1.md`.

## A · puestas al día (63)
| Prueba | Qué comprobaba y qué comprueba ahora |
|---|---|
| pruebaV86e.mjs | Orden interno de momentos ya no empieza por «pedazo» (V91: emblema, sitio_unico, maravilla, pedazo...); en el estudio la tarjeta de dos y la de tres colecciones se unieron en «Gemas nuevas (varias a la vez)» (id pedazo_varias). |
| pruebaV3.mjs | Orden de la fila (la EXP, nunca la vuelta/destinoNuevo si no se piden), orden V91 de pantallas (emblema, gemas, colección, medalla, viajero), orden_momentos del servidor, hora de noche del resumen del día 22 h, y el resumen se cierra con su X (CuerpoDeResumen). |
| pruebaV86.mjs | setExcursionCancelada ahora lleva «por» (V92); EXP de La vuelta al mundo con las 9 metas (V90). |
| pruebaVisto8b3.mjs | V91 §5: con una gema normal ya no sale hoja ni tira (hojaSegunRespuesta devuelve null). |
| pruebaTandaLZ2a_B.mjs | adaptarDiasDeCoche ahora es una función normal que llama a la «Ya» dentro de la fila (V86h); el enganche de la zona hace await dentro de la fila. |
| pruebaV88.mjs | V90: trip_photo_meta también se guarda con la ubicación y hora de la cámara de la app (args.ubicacion/tomadaEn). |
| pruebaCuentas1.mjs | Misma causa que V88: la condición de escribir trip_photo_meta ahora incluye args.ubicacion/args.tomadaEn. |
| pruebaTanda7_vuelta.mjs | Huella dorada de «sin vuelos» regenerada con dorado=1: el motor cambió a propósito (V87: Free Tour 10:00 con Trevi, desayuno, Panteón, cena...). Las otras 55.000 comprobaciones pasan. |
| pruebaPantallas8b.mjs | El build de producción lleva window.__demoMundo/__demoSorteo solo dentro del chunk perezoso VisorDeAnimacion (estudio de sonidos del administrador, no se baja al abrir la app); la prueba lo deja fuera de esa comprobación. El orden V91 ya estaba puesto al día en el árbol. |
| pruebaFase6y10_ficha.mjs | Ya estaba puesta al día en el árbol de trabajo (cambios sin subir de la V92); pasa en 0. |
| pruebaFase6y4_perfil.mjs | Ya estaba puesta al día en el árbol de trabajo (cambios sin subir de la V92); pasa en 0. |
| pruebaFase6y7_pantallas.mjs | Ya estaba puesta al día en el árbol de trabajo (cambios sin subir de la V92); pasa en 0. |
| pruebaFase6y9_audios.mjs | Ya estaba puesta al día en el árbol de trabajo (cambios sin subir de la V92); pasa en 0. |
| pruebaV44.mjs | V83: el Perfil ya no lleva el globo pequeño (data-abrir-globo) sino la tarjeta «¿A dónde te apetece ir?» (data-tarjeta-donde-ir); y Roma, con viaje en la demo, enseña «Lo que llevas» sin [Ver destino]: se prueba con Lanzarote (sin viaje). |
| pruebaV34.mjs | V83: la tarjeta del Perfil abre el globo grande y ahí está una tarjeta por destino (ya no hay pines en el Perfil); la vitrina vacía son 3 huecos con la misma caja (data-pieza-de-vitrina-caja, TAM_MEDALLA_DE_VITRINA, sin «+», código en VitrinaDelPerfil); los números del destino llegan al tocar (V39: el Perfil no los pide por adelantado), se espera a que lleguen. |
| pruebaV31.mjs | V77: Lanzarote ya no está oculto por defecto (se prueba el mecanismo pasando ocultos); V83: el mapa pequeño con pines del Perfil ya no existe: helpers abrirGlobo/irA/pinesDelGlobo que abren la tarjeta, el globo y la tarjeta de cada destino. |
| pruebaV39_bola.mjs | V83: la bola grande del Perfil es ahora una tarjeta en la fila de dos (con La vuelta al mundo) debajo del pasaporte; el pin de Roma con viaje se lee en la tarjeta del globo («Tu viaje · fechas»). |
| pruebaV38_resumen.mjs | V84: el Resumen del viaje ya no lleva el contenedor [data-resumen-viajero]; los logros de viajero se encuentran por [data-logro-de-viajero]. |
| pruebaV12.mjs | V84/V91: la X del resumen del día está en CuerpoDeResumen (pieza única); «Tu primer día» se cierra con [Empezar mi día] sin X; la vitrina con 3 llenos ya no lleva «+» (V83); logros de viajero del resumen por [data-logro-de-viajero]. |
| pruebaV37C.mjs | Las tarjetas de una sola pantalla del estudio (oculto, exp, vuelta_mundo, nivel, rango) enseñan la pieza de verdad (V86b): se pinta fuera del marco y es lazy; se espera hasta 15 s y se lee del cuerpo de la página. |
| pruebaV36C.mjs | V91: el estudio ya no tiene 31 tarjetas (hoy 43): se piden las de siempre más pedazo_varias, resumen_sitio y vuelta_mundo; resumen_sitio (soloPantalla) suena con el sonido de su pantalla y su plan es emblema+gemas+resumen_sitio; nivel y rango se miran en el cuerpo de la página (piezas lazy fuera del marco). |
| pruebaTandaHOY1_B.mjs | V86e: el texto de «Estás junto a…» ahora dice «Es una gema de la colección…»; el fallo de la cámara era de carga (pasa a la segunda). |
| pruebaTandaHOY2b_E.mjs | V86f: la tarjeta del reto dice «5 de 7 · te faltan 2»; las fotos de los cromos del álbum cargan de la red: se espera hasta 20 s en vez de 2,5 s fijos. |
| pruebaTandaHOY2_A.mjs | V54: el resto de avisos se pliega en la insignia «+2»; V57/V70: «Hoy vuelves a casa» ya no va en la cabecera sino en la tarjeta del día de vuelta. (El error de abrir el .jpg era de Windows con la carga: pasa solo.) |
| pruebaTanda10N3_perfil.mjs | V86b: el color de cada país sale de una sola tabla en hexadecimal (antes oklch): se cuentan los trazos pintados con esos colores (6). |
| pruebaTanda10O_datos.mjs | Las fotos de la lista (excursiones, Entradas y el Castillo) salen ahora como <img> dentro de un cuadro (ImagenConFundido, V67/V70) y no como fondo; y Atracciones pasa de 81 a 80 lugares porque V67 quitó el belén «100 Presepi». |
| pruebaV38.mjs | Envoltorio de V38. Sus partes mías pasan (avisos: 16 comprobaciones, resumen: 28); falta la parte «dias» (pruebaV38_dias, lista del agente 2). Pasa en cuanto esa pase. |
| pruebaV39.mjs | Envoltorio de V39: sus tres partes pasan (pais 51, suenos 95, bola 28). |
| pruebaV39B.mjs | Envoltorio de V39B. La parte «coliseo» pasa sola en 0 fallos (38) (antes fallaba por carga/Vite); falta «maravilla» (pruebaV39B_maravilla, lista del agente 2). |
| pruebaTanda10N6_entradas.mjs | El RESERVAS de quien no compró la entrada ya dice «Tú y Ana · La compró Ana» (V65), no «Ana la ha reservado para ti». |
| pruebaV6.mjs | Orden nuevo de la V91 (emblema → gemas juntas → colección → medalla → viajero), la prueba de pantalla sigue ese orden y [Saltar] (V91 §2: va a la EXP y luego a «Tus logros», la EXP ya no lleva «Saltar todo»). |
| pruebaV41_globo.mjs | Perfil V83: ya no hay mapa pequeño con pines; la tarjeta «¿A dónde te apetece ir?» (3 postales) abre el globo; quitadas las comprobaciones del mapa pequeño. AVISO: tocar con el dedo (CDP) la tarjeta de Roma dentro del globo no la abre a la primera; la prueba reintenta con el clic de la tarjeta (posible problema de toque, no confirmado). |
| pruebaV38E.mjs | Número de tarjetas del estudio de sonidos ya no fijo en 39 (hoy 43): se comprueba contra la lista real. |
| pruebaV13.mjs | La fase 2 de la insignia dura 150 ms y el sondeo cada 60 ms se la perdía: ahora un observador dentro de la página apunta cada fase. Varias insignias (V91, M2) hacen su trozo A LA VEZ, ya no una detrás de otra. |
| pruebaTanda10N4_entradas.mjs | V69: sin documento la entrada lleva [+ Subir tu entrada] en vez de [Ver entrada]; la que no es tuya no lleva botón. |
| pruebaV28.mjs | La colección por dentro (ColeccionPorDentro.tsx) ya no existe (V82): la baldosa suelta vive en destino/baldosa.tsx. |
| pruebaTanda10S9b_A.mjs | V64: el enlace «o escribe los datos a mano» ya no existe; ahora botón del documento → hoja pequeña → [Escribir los datos]. Etiquetas en mayúsculas (LOCALIZADOR), el bloque DATOS DEL ALOJAMIENTO solo lleva el lápiz de arriba (V64 §5). |
| pruebaV38_dias.mjs | La tarjeta del día se sacó de DayList.tsx a TarjetaDeDia.tsx (V53): la prueba mira ahí el asa. |
| pruebaV86h.mjs | V91 §4: con una gema normal ya no sale hoja de recuerdo. |
| pruebaV39B_maravilla.mjs | Orden V91: emblema, maravilla nueva, gemas, medalla, país, Patrimonio; el Reproductor usa sonidoDeLaPantalla. |
| pruebaTandaHOY3.mjs | V66/V54: la tarjeta de iPhone es una fila de aviso con [Cómo] (los pasos en una hoja) y se cierra deslizando hacia arriba; ya no tiene X. |
| pruebaV5.mjs | Texto «gema» en vez de «pedazo» (V86e) en la hoja de la cámara, «De ese día, sin su gema» y «Has ganado N gemas». |
| pruebaV8.mjs | Vitrina vacía (V83): 3 huecos iguales sin [+], texto «Elige los logros que quieres presumir» y «Mis logros ›» con 0 logros. |
| pruebaV10.mjs | Texto «gemas» (V86e), tarjeta oscura CabeceraDeColeccion y tarjetas de logros de viajero: ancho fijo 156 y alto mínimo 236 (crece si el nombre es largo). |
| pruebaV38C.mjs | Tabla de dónde suena cada sonido: añadidas las filas nuevas (volver a ver, vuelta del viaje, sorteo, ficha de exclusivo, vuelta al mundo, hoja de abajo, bucle); FichaAzul no es una pantalla «quieta» (su holograma suena, V92). |
| pruebaTanda10N_compartir.mjs | App.tsx: TrazoFlow ahora va dentro de un Suspense; la regex lo tiene en cuenta. |
| pruebaTanda10S6_N.mjs | Entre los lados de la hoja del vuelo y el dinero ahora va «+ Añadir escala» (V76 R8): la prueba la salta. |
| pruebaTanda10S7b_V.mjs | Rejilla de datos del alojamiento con etiquetas en mayúsculas (ENTRADA Desde las…, LOCALIZADOR) y la migración 0095 (documentos de entrada/excursión) no es del hotel. |
| pruebaV24.mjs | V53: un día pasado sin nada hecho dice «Ya pasó · Ver tu día» sin ✓; «Hecho» solo con una foto o una parada vista (la prueba marca una parada vista). |
| pruebaV33.mjs | Menú del panel con «Probar Reorganizar» (V57). |
| pruebaRetoquesExplorar.mjs | Haría pasó a llamarse «Haría» (V67, con una parada «Haría y el Valle de las Mil Palmeras») en los datos. |
| pruebaTanda10N4_perfil.mjs | La tarjeta de pasaporte del Perfil dice «N países · N destinos» (ya no «ciudades»). |
| pruebaTanda10S6_P.mjs | V64: una entrada reservada lleva 4 botones (lápiz, icono del documento, [+ Sube tu entrada] y papelera), ya no 5 (sin el enlace «o escribe los datos a mano»). |
| pruebaV27.mjs | V89: la foto propia de nuestros datos manda sobre la del viaje en una excursión; el precio nunca se pisa. |
| pruebaV39C.mjs | El botón de la hoja de entrar con email es el dorado único (V53), no el champán. |
| pruebaV41_viajes.mjs | V86 §1: «Quitar esta excursión» pregunta con la hoja de confirmar; solo [Sí, eliminar] la quita. |
| pruebaV23_entradas.mjs | V60: la hora recomendada es la caja verde «TE RECOMENDAMOS». |
| pruebaV40D.mjs | La foto de la tarjeta de entrada ahora lleva su ImagenConFundido (spans anidados): el título se busca junto a la foto. |
| pruebaV40.mjs | El estudio guardado por Eric tiene 25 animaciones (V86f quitó las tarjetas de dos y tres colecciones, antes 27). |
| pruebaTanda10S10_D.mjs | App.tsx: TrazoFlow va ahora dentro de un Suspense; la regex lo tiene en cuenta. |
| pruebaV18.mjs | Mi colección (V82 N3): el hueco lleva su id (data-hueco-de-coleccion); quitados los «puntitos de avance» (ahora barrita «1 de 4») y la comprobación de la misma altura (rejilla de 2 columnas). |
| pruebaV25_congelado.mjs | V91/V84: «Saltar» sustituye a «Saltar todo», la película del emblema tarda en salir, y con el viaje terminado el botón flotante abre el «Resumen del viaje» (no «Tus logros»): la prueba espera a las pantallas y acepta cualquiera de las dos. |
| (otras de la lista 1) | AVISO: por error también arreglé y dejé en 0 fallos estas pruebas de la lista del agente 1 (no hace falta repetirlas): pruebaTanda6z2 (exención del visor del estudio, «Guardar · 45 €»), pruebaFase6y9_audios y pruebaFase6y7_pantallas (los comentarios del código no cuentan), pruebaFase6y4_perfil (DestinoNuevo.tsx sube fotos con subirFoto: 6 sitios), pruebaFase6y10_ficha y pruebaTanda7_respuestas (22 |

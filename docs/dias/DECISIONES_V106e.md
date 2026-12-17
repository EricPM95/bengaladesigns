# DECISIONES V106e · Respuestas de Eric a las dudas de la V105

Prueba: `scripts/destino/pruebaV106e.mjs` (código, datos, motor, servidor con base de datos de mentira y EXPLORAR en Roma y Lanzarote). Capturas a 390 px en `docs/dias/V106e_capturas/`.

## 1. EXPLORAR con mapa: sin el hueco del final
- Causa: la lista dejaba `suelo + alto de la pestaña + aire` = 247 px de relleno abajo (para que la pestaña oscura no tapara el último sitio) y el último sitio acababa escondido arriba, bajo el buscador.
- Ahora el relleno es solo lo que mide el menú de abajo (`suelo + 16` = 104 px). Como la pestaña NO se pliega, las últimas tarjetas (las que quedan a su altura: `ceil((hueco antiguo − nuevo) / 98)` = 2) se estrechan 46 px (`data-explorar-estrecha`) y acaban justo antes de ella: 328 px frente a los 336 px donde empieza la pestaña. Así no pierden el «+» ni el corazón.
- Vale igual en Roma y en Lanzarote (los dos dan 104 px y el último sitio entero, de 652 a 740 px). No se toca la pestaña ni su pliegue.
- Capturas: `1_explorar_roma_antes.png` y `1_explorar_roma_final.png` / `1_explorar_lanza_final.png`.

## 2. Piazza Navona sin noche (2 de 486 viajes) — SE ACEPTA
- Se reprodujo con `pruebaTanda10S11_A`: solo falla el viaje que empieza el 25-mar-2027 (4 días y 5 con excursión), siempre su día 2, el viernes 26-mar-2027. En el registro del motor la causa es «hora límite de la noche»: ese día (con la tarde apretada por los cierres) la segunda nocturna, Piazza Navona, empezaría después del límite y se quita; queda el Panteón. Ese mismo día de la semana en otras fechas sale bien.
- No es fácil de arreglar sin tocar el orden del día (y arriesgar las otras 484 rutas): se acepta, como dijo Eric. La prueba `pruebaTanda10S11_A` sigue marcando esos 2 (ya los marcaba antes de esta tanda; no los causa nada de la V106e).

## 3. «Vas tarde» con el aviso de arriba en verde
- Si la tarjeta de la parada dice «Vas tarde…» (`avisoDeSalida` = 'tarde'), el aviso «Tranquilo, tienes margen» (verde) ya no sale: sale el ámbar «Vas con retraso · … puedes entrar más tarde; hoy quizá no llegues a todo» con su botón [Ver cómo queda el día].
- Cómo: `src/lib/salidaTarde.ts` (solo memoria; 0 consultas). `ParadaHoy` apunta la parada que va tarde y `AvisoDeEntradas` (`PeligroHoy.tsx`) lee ese dato. No se tocó ningún otro aviso.
- Lanzarote: igual (la tarjeta de la parada y el aviso son los mismos con el coche). Probado por código; la situación necesita una hora fija y llegar tarde a ella, así que no se capturó.

## 4. La frase de la escala
- «Es posible que llegues justo a tu siguiente vuelo en Milán» (en grupo: «Es posible que lleguéis justo a vuestro siguiente vuelo en Milán»). Va en `avisoDeEscalaJusta` (`PiezasDeEscalaHoy.tsx`); desaparece «Con esa hora no llegas… · Habla con tu aerolínea».

## 5. «Te recomendamos madrugar» en HOY
- No se ha tocado (`src/lib/diaCompleto.ts`, `TEXTO_DIA_COMPLETO`). La prueba comprueba que sigue.

## 6. Fuera los minutos de taxi del motor
- `shared/routeEngine/listasTrip.js`: `transitMin` solo calcula transporte público (`metros/250 + 8`, mínimo 12; antes el taxi era `metros/350 + 6`, mínimo 8). Un tramo de más de 25 min andando va en «transporte público» (ya no «un taxi»); un traslado escrito como `taxi` en los datos de Roma (54 en `listas.json`) se dice «transporte público» con esos minutos, y «bus 40 o taxi» es «el bus 40». La nocturna lejos de la cena (v3) va «Transporte público, unos N min».
- Para que NO cambie qué sitios se eligen, el criterio «cerca de la cena» sigue siendo el mismo que antes, ahora por distancia (3.150 m = lo que eran 15 min en taxi): `cerca_de_la_cena_m`. (Mi primer intento, con los minutos nuevos, rompía la noche del día 5 en cientos de viajes; lo corregí.)
- Se queda: el taxi del aeropuerto (datos de llegada) y, en festivos en que no circula ni el bus ni el metro, el texto «en taxi» de `holidayTransit.js` (es lo único que hay a esa hora; si Eric lo quiere fuera, se cambia por «andando»).
- También `shared/archivo/motor_v4/writtenTrip.js` (usado por `server/engine/index.js`): el tramo largo sin transporte escrito dice «transporte público».
- Comprobado: `pruebaV100_rutas` (Roma y Lanzarote) 70 bien, 0 fallos; en 60 rutas de Roma ningún tramo sale «en taxi» (antes salía en 40 de 60). Lanzarote no usa este código de tramos (va en coche, motor de coche).

## 7. Borghese y Sant'Angelo
- Los enlaces EXACTOS ya estaban en los datos (`data/dias/roma/_enlaces_civitatis.json`, comprobados el 19-nov-2026, confianza «alta»): Galería Borghese `…/es/roma/entradas-galeria-borghese/` y Castillo de Sant'Angelo `…/es/roma/entrada-castillo-sant-angelo-audioguia/`. No salían porque el carrusel solo cogía sitios de nivel 1 y estos dos no lo son.
- Arreglo (`server/paginaDestino.js › entradasEnBruto`): también entran los sitios que el destino pide por su id en `orden_actividades` (`_actividades.json`). Roma ahora enseña las 6 actividades ordenadas (+ Pompeya) con su página exacta. El enlace sale con `aid` y `cmp` (punto 10). No he podido volver a abrir las dos páginas de la web de reservas en esta tanda (sin navegador abierto a webs de terceros): valen las del 19-nov.
- Lanzarote no cambia (no usa `orden_actividades` de esta forma).

## 8. La foto del desayuno
- Guardada en nuestro servidor: `public/fotos/desayuno/desayuno_cappuccino.jpg` (800 px, 85 KB, la misma foto de Iman Permana en Unsplash; licencia de Unsplash). `BREAKFAST_PHOTO_URL` apunta a `/fotos/desayuno/…`; el autor y la fuente se siguen diciendo.
- **Otras fotos que se cargan hoy desde webs de otros** (lista, sin tocarlas):
  1. `data/dias/roma/_fotos.json`: ~28 direcciones de Unsplash (campos `small`/`regular` de las fotos de reserva de Roma).
  2. `data/dias/roma/_llegada.json`: 2 de Unsplash y 5 de `upload.wikimedia.org` (aeropuertos y estaciones de llegada).
  3. `data/dias/lanzarote/_civitatis.json`: ~27 fotos de actividades en `f.civitatis.com`.
  4. `data/pipeline_v2/roma.json` (excursiones): 16 fotos en `cdn2.civitatis.com`.
  5. En ejecución, `src/lib/placePhoto.ts` y `server/index.js` aún piden a Unsplash/Wikipedia cuando una parada no tiene foto propia (la regla V93c dice que toda parada lleva la suya; este es el último recurso).
  6. `data/dias/roma/_fotos_candidatas_6y2.json`: ~54 direcciones de Unsplash, pero es un archivo de trabajo, no se enseña.
  Las de hoteles ya van guardadas. Propongo bajarlas todas a `public/fotos/` en una tanda aparte (son ~80 fotos; las de Civitatis, ojo con su licencia).

## 9. La migración del «me gusta» (V104e)
- Escrita, SIN aplicar: `supabase/migrations/0097_avisos_programados_anadir.sql` (+ `docs/dias/COMPROBAR_0097.sql`). Qué crea, en 3 líneas: (1) la columna `dinamico` en `avisos_programados` (aviso puesto en el momento, no del plan del viaje); (2) la función `avisos_programados_anadir` (pone UN aviso a una hora; como mucho 1 de «me gusta» al día y viaje); (3) rehace `avisos_programados_guardar` (partiendo de su última versión, la de la 0077) con UNA diferencia: no borra ni pisa los avisos `dinamico`. Cuelga del viaje, no de una cuenta: no toca `empezar_de_cero`.
- Servidor listo: `POST /api/avisos-viaje/me-gusta` (en `RUTAS_DE_ENVIO`: en desarrollo no escribe) → `programarMeGusta` pone el aviso a los 10 min de [He terminado] con el texto de la V104e y el botón «❤ Me ha gustado»; la tarea de cada 5 min (`tick`) lo manda con sus datos (`megusta`). La app llama una vez por [He terminado] y comida (`programarMeGustaEnElServidor`), solo con las notificaciones permitidas.
- **Si la 0097 no está aplicada, nada falla:** el servidor contesta `{ ok: true, programado: false, motivo: 'sin_migracion' }` y la tarjeta de dentro de la app sale igual. Probado con una base de datos de mentira con y sin la función.
- Consulta a Supabase (V36): 1 fila y 2 columnas del viaje (`traveler_id` y el destino, nunca la ruta) + 1 llamada a la función; una vez por [He terminado] (máx. 3 al día); < 0,1 KB. La tarea de cada 5 min no hace nada nuevo (ya leía `avisos_programados_debidos`).

## 10. Todo enlace a la web de reservas, marcado como JUTRIP (`cmp`)
- `shared/affiliate/civitatis.js › stampCivitatis` (la única pieza que pone el `aid=5206` y el `cmp`): con viaje, `cmp=<código del viaje>`; **sin viaje, `cmp=jutrip`** (antes no llevaba nada); un enlace que ya trae su `cmp` no se pisa. Nuevos `CAMPAIGN_SIN_VIAJE = 'jutrip'` y `CAMPAIGN_PATTERN = /^(jutrip|app|v)-[A-Z0-9]{5}$/` (una sola copia).
- Códigos de viaje nuevos: `jutrip-8F3K2` (`src/lib/bookings.ts › newCampaignCode`; `CAMPAIGN_CODE_PATTERN`). Los viajes que ya tenían `app-8F3K2` lo conservan (se lee de lo guardado y no se regenera).
- `server/index.js`: `CAMPAIGN_PATTERN` acepta `jutrip-`, `app-` y `v-`; y la entrada de ventas (`/api/sales/ingest`) acepta además `cmp=jutrip` a secas (venta desde un enlace sin viaje: se guarda, aunque no se una a ningún viaje).
- **Sitios tocados:** `shared/affiliate/civitatis.js`, `src/lib/bookings.ts`, `server/index.js`, comentarios de `src/lib/affiliateLinks.ts` y `src/store/useRouteStore.ts`. **Cubiertos sin tocarlos** (todos pasan por `stampCivitatis`/`withCampaign`): el carrusel «Actividades» y «Ver todas» de la página del destino (`DestinationDetailModal.tsx`, `withCampaign(…, null)` ×2), el sellador de clics de toda la app (`CampaignLinks.tsx`, para cualquier `<a>` a la web de reservas: carrusel, TodasLasActividades, ficha de la parada, EXPLORAR, HOY, excursiones…), `openTicketShop` (`EntradaCard.tsx`: [Reservar] de entradas, Free Tour, traslados, excursiones), `buildActivitySearchUrl`/`civitatisSearchUrl` y los enlaces que manda el servidor (`server/civitatis/mapeo.js`). La prueba comprueba que ningún archivo escribe el `aid` a mano.
- No se tocan (no son esa web): Stay22 (mapa de alojamientos; lleva su `campaign`: ahora `jutrip-…` en los viajes nuevos) y DiscoverCars (`a_aid=JUTRIP`).

## 11. La línea del pase, siempre en la tarjeta azul noche
Todas con la misma tarjeta (`AZUL_PASE`, `SOMBRA_PASE`, candado dorado `CandadoRedondo` de 30 px, texto crema con «Pase Roma» en oro):
- **Página del destino** («Los logros vienen con el Pase Roma: cada sitio que ves suma.»): `LineaDelPase` (`Candado.tsx`) ahora ES la tarjeta oscura (también al tocarla abre la lista del pase). Captura `7_destino_pase_roma_gratis.jpg` y `…_lanzarote_gratis.jpg`.
- **Cámara de viaje** (HOY: «Sin pase, una foto por sitio y solo para tu álbum. Las recompensas, con el Pase Roma.»): era una tarjeta crema con borde.
- **Tus recuerdos** (ficha de la parada: «Guarda recuerdos ilimitados con el Pase Roma»): era una línea suelta dorada.
- **Día de vuelta en DÍAS** (la variante clara de `TarjetaTuUltimoDia`): era una línea gris con candado pequeño.
- Ya eran la tarjeta oscura (no se tocan): `Candado` (caja con título: HojaLogros, cómo llegar al alojamiento, punto de encuentro), `TarjetaOscuraDelPase` (alojamiento, vuelo), el bloque del día de vuelta compacto y el de la Pestaña de logros.
- **Se quedan como están (no son una línea suelta):** el candado dentro de un botón o una tarjeta bloqueada (EXPLORAR baños/fuentes, «Escuchar su historia», [Reclamar con tus fotos], el icono de un documento, las opciones de `Elegir`, el compañero) y la línea de HOY «Con el Pase Roma, te decimos hasta qué hora tienes el día» (`VueltaH14.tsx`), que ya va sobre la tarjeta azul oscura de «Hoy vuelves a casa». 🟡 Si Eric la quiere también como tarjeta aparte, se cambia.

## 12. SaleCards
- «Hemos visto que has reservado **{actividad}** el {día} a las {hora}. ¿La ponemos en tu ruta?» con [Sí] (dorado) y [Ahora no] (claro). Solo el texto y los botones; la tarjeta es la misma. (Sin día en el viaje, sigue «Es una fecha fuera de las de tu viaje.» y solo [Ahora no].)

## 13. Las migraciones pendientes
- Eric comprobó el 26-nov (V74) que estaban aplicadas todas hasta la 0095. Lo que se ha escrito desde entonces y puede estar sin aplicar: **0096** (`supabase/migrations/0096_fechas_del_viaje.sql`, marcada «la aplica Eric»), **0097** (nueva) y, fuera de la carpeta, `docs/dias/MIGRACION_UNETE1.sql` (tabla `inscripciones` de /unete) y `docs/dias/MIGRACION_V97a_pionero.sql` (función de Primeras huellas). No puedo saber cuáles ha pegado ya Eric sin tocar producción: con cada una va su `COMPROBAR` (solo lee) para saberlo. SQL completo en `INFORME_V106.md › Migraciones pendientes`.

## Sin consultas nuevas a Supabase
Solo las del punto 9 (comentadas y medidas arriba). La app no hace nada en bucle; `pruebaV36` no se ve afectada (no se tocó nada de lo que pregunta a Supabase salvo esa llamada puntual, que solo corre con notificaciones permitidas y fuera de desarrollo).

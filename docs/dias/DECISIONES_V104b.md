# V104b · Decisiones

## P2 · «¿Hay algún dato mal? Cuéntanoslo» fuera de TODAS las pantallas
Era UN solo botón, dentro de la ficha de un sitio (`StopDetailSheet.tsx`, `data-cuentanos-dato-mal`). Como esa ficha es la misma en toda la app, salía en estas pantallas (para cualquier parada que no fuera un descanso):
1. **DÍAS** (al tocar una parada).
2. **EXPLORAR** (ficha de un sitio).
3. **Añadir una parada** (ficha antes de añadir).
4. **HOY** (ficha de una parada del día).
5. **RESERVAS** (ficha de la entrada de un sitio).
No había otro texto igual ni variantes en `src/` (se ha buscado «dato mal», «Cuéntanoslo» y «Hay algún dato»). **No se ha tocado** el ⚠ de la pestaña oscura ni el reporte «Cuéntanos» (`abrirCuentanos` sigue existiendo para ellos y para `pruebaV28b`).
Prueba vieja actualizada: `pruebaV20` (pedía que el botón saliera; ahora pide que NO salga). `generarRepasoV20.mjs` es un informe antiguo en HTML: no se ha tocado.

## P1 · Free Tour (pestaña Resumen) como Design
Orden: «NUESTRO CONSEJO» → «Con este Free Tour verás» (ticks verdes) → «EL TOUR TERMINA EN {sitio}» (tarjeta naranja; con «Te hemos buscado la comida por esa zona» si el día lo dice) → «Punto de encuentro» (con su metro). Piezas de `dayDetail/FichaPiezas.tsx` (V103g); nuevas piezas: `FichaListaConTicks`, `FichaTerminaEn`, `leerFinDelFreeTour`; `FichaComoLlegar` admite título, icono y «solo metro» para el punto de encuentro.
- **Todo sale de los datos** (`default_free_tour`: `tip`, `covers`, `ends_at`, `meeting_point`), por la misma petición del catálogo que ya existía (+3 campos, unos 150 bytes; sin consulta nueva). **Sección sin dato, no sale:** Lanzarote (Teguise) solo enseña «Con este Free Tour verás · Teguise (villa)» (no tiene consejo, ni punto de encuentro, ni dónde termina).
- **Fuera la banderita** junto al título.
- **Quitado de este Resumen (no estaba en Design):** el párrafo de descripción genérico, la frase en cursiva «Volverás a visitar algunos…», la tarjeta «Horario» genérica («Los free tours suelen tener salidas…») y la línea suelta «Dónde acaba» (la sustituye la tarjeta naranja). Se ha apuntado aquí porque «no quitar nada que funcione sin decirlo».
- **Cambio de aspecto respecto a antes:** la lista numerada «Lugares que verás durante el tour» (círculos dorados con número) pasa a «Con este Free Tour verás» con ticks verdes, como Design.
- **Se ha mantenido el enlace «Reservar»** (Google) al final: el dibujo no lo enseña. **Pregunta para Eric:** ¿lo quitamos? Es el único enlace de reserva del Free Tour en esta pestaña (la compra está en «Entradas»).

## P3 · Misma foto en la tarjeta y en la ficha
- Se ha comparado la foto de la tarjeta (`stop.photoUrl`) con la de la ficha en TODAS las paradas de la ruta de prueba de Roma y de Lanzarote (`scripts/destino/pruebaV104b.mjs`). Solo el **«Desayuno romano»** (descanso) era distinto: la tarjeta usa la constante `BREAKFAST_PHOTO_URL` y su ficha no tenía foto. Ahora la ficha usa la misma.
- Regla nueva, general: si la parada trae su foto (`stop.photoUrl`), la ficha usa ESA (`mismaFoto` en `capasDeFoto.ts` decide si ya es la misma); solo si no la trae, pide la suya como siempre (`/api/place-photo`, que sirve la foto guardada, V93c).
- Comidas, cenas, llegada: no tienen foto ni en la tarjeta ni en la ficha (son consistentes). Paseo de noche y atardecer: no salen en la ruta de prueba (sin parada que comparar); si una parada de ese tipo no trae foto, la ficha usa la que ya tiene su tarjeta.
- 🟡 **El desayuno usa una foto de Unsplash enlazada** (`breakfastPhoto.ts`), no una foto guardada en el proyecto (regla V93c). No la he cambiado por no inventar una: **Eric, ¿qué foto guardamos para «Desayuno»?** (Mientras, la ficha y la tarjeta enseñan la misma.)

## P4 · Pestaña «Logros»: el hueco de ESE sitio, a media luz
- Fuera el recuadro dorado que se pintaba encima (`BrilloDeGema`, en la tarjeta pequeña). Ahora la propia pieza pinta el hueco de este sitio (`eco` = id del sitio) como al ganar la gema, a media luz (opacidad ~0,55) con un latido suave (2,6 s). Con «reducir movimiento»: quieto, sin latido. Si el sitio ya se ha visto no se marca nada (la gema ya está pintada de verdad).
- Se ha hecho en las dos familias de piezas que dibujan colecciones por partes: `InsigniaPorPartes` (cuñas, baldosas, burbujas) e `InsigniaPieza` (las 8 baldosas de «imprescindibles» y los 4 cuartos de «las joyas»). Son archivos generados desde Design (con `@ts-nocheck`): se han editado a mano, con una línea de aviso arriba; si se vuelven a generar hay que repetirlo.
- `BrilloDeGema` se queda en la pantalla grande de la colección (`FichaGrande`), donde sí se usa.
- 🟡 En **Caravaggio** (Roma) y **Pueblos con alma** (Lanzarote) mi script de capturas no pudo abrir la ficha del sitio de la ruta de prueba (el sitio no se deja tocar en la lista de DÍAS de esa ruta), así que esas dos no tienen captura; la pieza es la misma que las demás (`eco` llega igual). Las otras 15 sí, y en todas el hueco late en su sitio.
- Capturas de las colecciones de Roma (9 de 11) y de Lanzarote (6 de 7) en `docs/dias/V104b_capturas/logros_roma/` y `logros_lanzarote/`.

## P5 · «Actividades» de la página del destino (GRAVE)
**Causa:** Roma no tiene `data/dias/roma/_civitatis.json`, así que `server/paginaDestino.js` tiraba de las excursiones de `data/pipeline_v2/roma.json` y el carrusel salía solo con excursiones (con la regla de nota ≥ 8,5, a veces quedaba casi vacío).
**Regla nueva (la misma para todos los destinos):** «Actividades» = lo que más se vende:
1. las **entradas de los imprescindibles** del destino (sitios de nivel 1 de sus datos que tienen entrada con enlace en `_entradas.json`; si el enlace está en `_enlaces_civitatis.json` con nota, opiniones y precio comprobados —confianza media o alta—, salen esos datos);
2. el **Free Tour**;
3. una **excursión solo si el destino la apunta** en `data/dias/<destino>/_actividades.json` › `excursiones_entre_lo_mas_visitado` (sin el archivo, ninguna).
Sin repetir tipo, como mucho 7, y **de más a menos vendido**.
- **Orden:** por número de opiniones del enlace (es el único dato de ventas que tenemos). Lo que no trae ese dato (las entradas de Lanzarote, de CACT, no tienen opiniones) va detrás, por la prioridad que ya tiene el destino (el orden de «Entradas y Free Tour» de RESERVAS y, si no, el orden de sus sitios). **No se inventa ninguna nota, opinión ni precio** (sin dato, no se pinta la nota).
- **Roma queda:** Free Tour por Roma (52.607 opiniones) · Panteón · Pompeya y Sorrento · Coliseo, Foro y Palatino · Museos Vaticanos y Capilla Sixtina · Terrazas del Altar de la Patria. Con foto nuestra guardada para las entradas (`_p.jpg`, V93c).
- **Lanzarote queda:** Free tour de Arrecife · La Graciosa · Free tour de Teguise · Timanfaya · Jameos del Agua · Cueva de los Verdes · Mirador del Río.
- «Ver todas» (`todas`) sigue enseñando también el resto de excursiones y actividades, y los hoteles no cambian.
- Los nombres de Booking/Civitatis/Stay22 no salen en los textos del viajero (los títulos que vienen de Civitatis se usan tal cual, sin el nombre de la empresa; la prueba lo comprueba).
- 🟡 **Para que Eric confirme:**
  1. El orden «más vendido» es por opiniones donde las hay y por prioridad del destino donde no: no tenemos cifras reales de ventas. Si hay una fuente (el panel de afiliado), se cambia solo el orden.
  2. **Roma: ¿Pompeya sí?** (sí por tu encargo, «Pompeya como mucho»). **Lanzarote: he puesto La Graciosa** (2.332 opiniones; la segunda de la isla por opiniones, tras «Lanzarote completo», con 3.018, que es un tour por varios sitios que ya salen como entradas) como única excursión entre lo más visitado; no es decisión tuya todavía: se cambia en `data/dias/lanzarote/_actividades.json`.
  3. **Notas bajas:** al no filtrar ya por nota 8,5, salen notas reales más bajas (Coliseo 6,1, Altar de la Patria 6,2 con solo 13 opiniones). Si Eric prefiere no enseñar la nota por debajo de cierto valor, es un ajuste de una línea.
  4. Las entradas de Roma con enlace de confianza «baja» o sin enlace (Fontana de Trevi, Cúpula de San Pedro…) no salen.
- Cada cuánto y cuánto baja (V36): igual que antes, `/api/destino-pagina` se pide UNA vez por destino y se guarda en memoria del móvil; lee archivos del servidor, no Supabase. El peso sube unos 1-2 KB.

## P6 · Cómo se actualiza la app al abrirla
**Cómo funciona hoy (comprobado con `curl` en jutrip.app, solo lectura):**
- `index.html` y `sw.js` van con `Cache-Control: public, max-age=0, must-revalidate`: el navegador siempre pregunta si hay una versión nueva. Los archivos de `/assets/` llevan huella en el nombre (no hay mezcla de versiones). Fotos: 1 año `immutable`; sonidos: 30 días con revalidación (V93c / V97g): no se tocan.
- El service worker (`public/sw.js`, `skipWaiting` + `clients.claim`) pide la página a la red PRIMERO (la copia solo vale sin cobertura) y guarda `/assets/` con huella. Eso está bien.
- **El fallo estaba en la propia app abierta:** en el móvil (iPhone sobre todo) la app no se cierra, se queda dormida en memoria; al volver a abrirla NO se recarga, así que seguía horas con el código viejo. `AvisoDeVersionNueva` miraba si había versión nueva, pero solo cada 10 minutos y, si la había, solo enseñaba la franja «Hay una versión nueva · Actualizar» (decisión de Eric, 19-nov, para no perder lo que se está haciendo).
**Qué cambia (`src/components/AvisoDeVersionNueva.tsx`):**
- Al volver a la app tras estar escondida **30 s o más** (se abrió de verdad), se mira SIEMPRE si hay versión nueva (una descarga de la página, ~14 KB de nuestra web, no de Supabase; solo con la pantalla visible; nunca en segundo plano ni en bucle).
- Si la hay **y la persona no está haciendo nada** (sin hoja ni pantalla abierta y sin escribir en un campo), **la app se recarga sola, una vez**; nunca más de una recarga automática cada 5 minutos. Si está haciendo algo, sale la franja de siempre (se respeta la decisión del 19-nov: nunca se pierde lo que se hace).
- Lo demás (aviso al fallar una pieza que ya no existe, `vite:preloadError`) sigue igual. El caché de fotos y sonidos no se toca.
- 🟡 **No he podido probarlo en un iPhone ni un Android reales.** Lo probado: las cabeceras de producción (arriba), la lógica con la prueba `pruebaV104b` (tsc y build limpios) y que en desarrollo no hace nada. Hay que mirarlo en un móvil: publicar, abrir la app instalada, mandarla al fondo 1 minuto, publicar otra versión, volver a abrir.

- **Fallo encontrado por `pruebaV93c` y arreglado:** las entradas sin opiniones (Lanzarote) enseñaban «null opiniones»; ahora la línea solo sale si hay número (`DestinationDetailModal.tsx`; `ActividadDeDestino.nota/opiniones` pueden ser `null`).

## Pruebas viejas actualizadas
- `pruebaV20`: el botón «¿Hay algún dato mal?» ya no sale (ahora comprueba que NO esté).
- `pruebaV21`: «Actividades» ya no se filtra por nota 8,5, ni todas son de Civitatis, ni todas con foto de Civitatis (ahora: nota real si sale, enlace https, foto https o nuestra guardada).
- `pruebaV28`: las fotos pequeñas de las actividades también valen si son nuestras (`/fotos/…_p.jpg`).
- `pruebaV45`: pasa los datos reales de Lanzarote (antes `null`: ahora «Actividades» sale de los datos del destino).
- `pruebaV103h`: la tarjeta del Free Tour de Roma dura «2 h» (desde la V103l; la prueba pedía «2 h 30»: era una prueba vieja, no un fallo de la app).

## Pruebas que no pasan por el entorno (no por esta tanda)
- `pruebaV20`, parte «U2h» (el mapa del reporte con el pin): necesita el Mapbox de verdad y aquí corre con una clave falsa. La parte tocada (la ficha ya no lleva el botón) está en la sección 2 de esa prueba y pasa.

# V121a: dudas de la V120, final del viaje y el pase

En sencillo: en Mis viajes ya no sale el círculo de fotos antes de empezar y, al acabar sin fotos, se pide añadirlas. Quien va en otro vuelo ve el suyo en DÍAS y HOY. Si de la vuelta solo se sabe la salida, el viaje acaba 2 horas después. El pase se explica las 3 primeras veces y desde la 4.ª van los precios. Sin migración, sin consultas nuevas aparte de las que se dicen abajo.

Marcas: ✅ HECHO · 👀 HECHO SIN VER EN PANTALLA · ❌ NO HECHO · ❓ DUDA

## 1. Respuestas a las dudas de la V120a
- ✅ Duda 1: en Perfil › Mis viajes, antes de empezar no sale el círculo de la galería con el «+»; sale desde el primer día (`TarjetaDeViaje.tsx`, `AlbumDelViaje`).
- ✅ Duda 2: viaje acabado sin fotos: la tarjeta «Aquí irán…» con «Añade las fotos de tu viaje» y [Añadir fotos] (`PaginaDelViaje.tsx`).
- ✅ Duda 3: con pase, la parada sin marcar y no mandada a Pendientes sale en el mapa. Ya era así desde la V120a (`lib/mapaDelViaje.ts`); no he cambiado nada.

## 2. La ruta vieja `read-booking`
- ✅ Ya estaba cerrada desde la V108b (`POST /api/read-booking` responde 410 y no llama a la IA): lo comprobado en vivo con la API. La duda de la V120b venía de ver sus instrucciones todavía escritas en `server/index.js`: las he borrado. La ruta se queda respondiendo 410 para un móvil con la app vieja.

## 3. Respuestas a las dudas de la V120c
- ✅ Duda 1: DÍAS y HOY enseñan a cada uno SU vuelo (o tren, autobús, ferry): el billete, el día de llegada y el de vuelta, la tarjeta de llegada, «Hoy vuelves a casa», la hora de salir, el código/asiento y el final del viaje (`lib/miVuelo.ts`, `hooks/useRutaConMiVuelo.ts`, `useBillete`, `VueloDeReservasEnDias`). Es solo lo que se ve: el vuelo del viaje no se toca. «Vuelo retrasado» de quien va aparte cambia solo su hora.
- 👀 «Vuelo retrasado» de quien va aparte y el billete de HOY con su código: hechos sin verlos en pantalla.
- ✅ Dudas 2, 3 y 4: se quedan como estaban.
- ❓ Ver DECISIONES_V121a, puntos 1 a 3 (lo que sigue siendo del grupo).

## 4. Cuándo acaba el viaje sin la hora de llegada
- ✅ Con la hora de salida de la vuelta y sin la de llegada, acaba a la salida + 2 horas (antes a las 00:00). Con escalas sin la última llegada, desde la última hora que se sabe. Lo demás (60 min, 9:00, libro 24 h) sigue igual. Vale en la app y en el servidor (`shared/viaje/finDelViaje.js`).
- ✅ Sin ninguna hora de la vuelta, sigue a las 00:00.

## 5. El pase: 3 veces explicado, luego los precios
- ✅ Las 3 primeras veces que se abre el pase se abre su libro; desde la 4.ª, directo «¿Cuántos sois?» con «Ver todo lo que incluye» (`lib/botonDelPase.ts`, `ListaDelPaseHost.tsx`, `ListaDelPase.tsx`).
- ✅ Igual desde todo lo que abre el pase (botones, candados, pastilla de RUTA): todos pasan por la misma función. El texto es «Ver el Pase X» mientras toca libro y «Comprar el Pase X» después, también en «Hasta N recompensas te esperan».
- ✅ Arreglado de paso: la barra de abajo del libro quedaba encima de la hoja de precios y tapaba el botón de pagar.

## Aparte
- «Texto pendiente» sale en la hoja de precios: es la línea legal de `data/pase/textos.json`, que está sin escribir. No la he tocado.

## Pruebas
Antes de subir: tsc sin errores, `npm run build` bien, pruebaJutrip 130/0, pruebaDestinos 215/0, pruebaV121a 76/0 (con la app, Roma y Lanzarote, nuestra ruta y «la hago yo»).

Las afectadas: V111i 440/0, V113l 38/0, V113m 76/0, V116a_app 0 fallos, V117b 33/0, V118a 144/0, V119a 0 fallos, V120a 118/0, V120c 0 fallos (solo código). Puse al día V111i, V113m, V116a_app, V117b, V118a y V120a por las reglas nuevas.

Fallos que quedan y no son de esta tanda (no los he tocado):
- pruebaV108b 45/1: «orden-en-pantalla» del Coliseo en la ficha de entradas (no lee las notas).
- pruebaV112b 62/1: pide 6 lunas en el alojamiento; desde la V113d son 4.

No he pasado la batería completa ni pruebaV36_cliente: van en la V120h. No he usado el Supabase real. Sin migración.

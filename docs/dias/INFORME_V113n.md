# Informe V113n · reservas sueltas, horas y dirección

## Qué se ha hecho
1. **DÍAS, reserva suelta (tren, autobús, ferry, «otra», coche):** la tarjeta lleva debajo, tras una línea de puntos, la fila fina «Datos de tu reserva», siempre cerrada. Abierta: «+ Añade tu billete» (o «tu reserva») con el QR gris a la derecha y su candado azul noche sin pase. El LUGAR sale entero. El coche abre [Ver tu reserva].
2. **Sin franja blanca:** «+ Añadir» de las reservas sueltas va sobre el mármol (`StopConnector sobreMarmol`). La prueba lo vigila.
3. **RESERVAS › Tren, Autobús, Ferry, Otra:** ahora son el mismo billete que el vuelo y la entrada (talón de fecha, horas grandes, estaciones, QR, lápiz, papelera y «Datos de tu reserva» cerrada).
4. **Mordiscos de los billetes:** 13 px (antes 9) y con filo fino, así el de la derecha de la línea de puntos se ve. Valen para vuelo, entrada, alojamiento (ahora usa `BilleteMarmol sinTalon`), excursión y transporte.
5. **«Revisa las horas» con línea en los 4 casos:** choque con una parada, cerrado a esa hora, hora al revés y varias cosas (con la lista debajo).
6. **Dirección del hotel con el mapa:** nunca «Punto elegido en el mapa». El botón dice «Buscando la dirección…» (3 s como mucho); sin calle se guarda «Cerca de {ciudad}» y se sigue buscando por detrás. Lo guardado antes se arregla al abrir el viaje. La tarjeta verde del alojamiento en DÍAS no se ha tocado.

## Pruebas pasadas (reales)
- `pruebaV113n` (nueva): 350 comprobaciones, 0 fallos (Roma y Lanzarote, nuestra ruta y «la hago yo», con y sin pase, 390 y 360 px en las capturas).
- V113d 247/0 · V113f 216/0 · V113g 204/0 · V111b 0 fallos · V108d 313/0 · V106c 66/66 · V106d 85/0 · V108e 305/0.
- `tsc -p tsconfig.app.json` limpio y `npm run build` completo bien.
- `pruebaJutrip` 130/0 · `pruebaDestinos` roma 104/0 y lanza 104/0.

## Pruebas NO pasadas o con fallos que no son de esta tanda
- `pruebaV111d`: 2 fallos, «360x640-pagina-3» («Ver cómo», página 3: sobran 62 px de scroll en 360 × 640 en Roma y Lanzarote). Es la ventana del pase (`VentanaDelPase`), que no se ha tocado; viene de la tarjeta añadida en la V112b.
- `pruebaV102d`: falla al crear viajes con el asistente («la ruta existe, con días y paradas», 0 paradas); necesita que el servidor genere la ruta. No toca lo de esta tanda; no se ha podido confirmar si falla también sin ella.
- No se han pasado: la batería completa, `pruebaV36`, `pruebaV45`, `pruebaV93a`.
- La reparación automática de direcciones llama a Photon (internet); la prueba comprueba el código y la función pura (`direccionDeFeatures`), no la llamada de red.

## Migraciones
Ninguna.

## Dudas para Eric
Ver `docs/dias/DECISIONES_V113n.md` (coche, tren unido a «Llegada y vuelta», LUGAR cortado y choques con V113p y V113q).

## Supabase
No se usó `PERMITIR_SUPABASE_REAL`. Ninguna consulta nueva a Supabase (la dirección usa Photon).

## Procesos
Se abrió un solo Vite (puerto 5173) y se cerró al acabar; un solo Chrome de prueba cada vez, cerrado al terminar cada prueba. No se tocó `server/` ni los datos, así que la API (puerto 8787, un solo proceso, sin Civitatis) sigue como estaba. Al final: 1 proceso node (la API), 0 esbuild y 0 Chrome de prueba (los Chrome que quedan son el navegador normal de Eric).

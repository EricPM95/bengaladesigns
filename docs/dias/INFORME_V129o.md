# V129o (con su ampliación) — «La reserva» y los QR de las entradas

Marcas: ✅ hecho · 👀 hecho sin verlo en pantalla · ❌ no hecho · ❓ duda.

## Prompt V129o

**1. El bloque «La reserva», UNA pieza para todas las reservas**
- ✅ Pieza nueva `reservas/DocumentoDeReserva.tsx`: miniatura, ojito y papelera. Tocar la miniatura o el ojito abre el documento a pantalla completa (PDF con sus páginas o foto, con zoom), también sin internet.
- ✅ La usan hotel, coche, vuelo, tren/bus/ferry/«otra», seguro y sus tarjetas de RESERVAS. Fuera [Ver], [Cambiar], «Quitar» y la flechita.

**2. Los QR de las entradas, como los de los vuelos**
- ✅ Tocar un QR de entrada abre la misma tarjeta grande: se desliza entre quienes van; a quien le falta, «Aún sin entrada» con [Subir entrada] (o el aviso de permisos).
- ✅ Cada fila de entrada: QR · ojito · papelera. La flechita queda solo en las tarjetas de embarque.

**3. Pruebas**
- ✅ Sin pase, el PDF del hotel se ve en grande con y sin internet. El QR grande del Coliseo se desliza entre las 3 personas.
- 👀 El papel del coche y el de una entrada sin internet: usan la misma pieza; en pantalla solo se ha mirado el del hotel.

## Ampliación

**1. El orden de todas las hojas** (datos → la reserva → quién va → … → más datos → precio)
- ✅ Vuelo, hotel y entradas (visto en pantalla). 👀 Coche, «otra» y seguro (mismo cambio, sin mirar en pantalla).

**2. El bloque «LA RESERVA»**
- ✅ El vuelo, tren, bus y ferry de «Llegada y vuelta» tienen ya su bloque «La reserva», con el icono de un documento.
- ✅ Sin pase solo guarda; con pase guarda, lee y rellena. Subir desde [Subir reserva] o desde el botón junto a la X también la guarda ahí.
- ✅ Una sola reserva: si se sube otra, la sustituye, con [Deshacer].
- ✅ Fuera «+ Guardar el papel de la reserva»; en la tarjeta de fuera solo sale si está guardada.
- 👀 Guardar con pase (lectura con IA) no se ha probado: las pruebas no llaman al servidor de lectura.

**3. El botón de abajo de cada tarjeta**
- ✅ «+ Sube tu tarjeta de embarque / tu billete / tus entradas / tu reserva».
- ✅ Fallo del hotel arreglado: sin pase abre el selector y solo guarda. Igual el coche (👀). Ningún botón abre ya la hoja pequeña «Subir / Escribir»: escribir a mano, con el lápiz.
- ✅ Ya subida, en su sitio sale la reserva (miniatura · ojito · papelera).

**4. El QR o el archivo, gris o blanco** (corregido por Eric en el chat)
- ✅ Sin subir: gris con el «+» dorado, y abre directo el selector. ✅ Ya subido: blanco, como estaba.
- ✅ Fallo arreglado: el QR gris de un billete cerrado no hacía nada (el selector solo existía con la tarjeta desplegada). Vale en RESERVAS y DÍAS.
- 👀 HOY ya abría el selector; no se ha vuelto a mirar.

**4b. En las filas por persona de fuera, el QR pequeño en vez del ✓** (mensaje de Eric)
- ✅ Entradas y excursiones (visto en pantalla). 👀 Tarjetas de embarque y billetes: el QR abre la tarjeta grande en esa persona.
- Quien tiene datos pero ningún código (o va «En brazos») sigue con ✓.

**5. Nunca «papel»**
- ✅ «Actualizado con la reserva / la tarjeta de embarque / la entrada»; «Esta reserva / tarjeta de embarque / entrada no es de tu viaje»; y los demás textos.

**6. Pruebas**
- ✅ `pruebaV129o` (nueva): Roma y Lanzarote, «nuestra ruta» y «la hago yo», con y sin pase: 187 comprobaciones, 0 fallos.

## DECISIONES
- Fuera la hoja pequeña [Subir] / [Escribir los datos] de los botones de las tarjetas (el prompt pide abrir directo el selector). Escribir a mano sigue en el lápiz.
- Los selectores de hotel, coche y «otra» siguen admitiendo un solo archivo (es una reserva); los de tarjetas y entradas, varios.

## Para volver a mirar en el repaso
- El corregido de `PROMPT_V129o_AMPLIACION.md` no estaba en la carpeta (seguía la versión de las 13:21): he seguido lo dicho en el chat.
- Subir la reserva con pase (que lea y rellene) en un móvil de verdad.
- RESERVAS › Entradas › «Ya las tienes»: [Sube tus entradas] sigue sin salir sin pase.

## Migración
Ninguna.

## Pruebas pasadas
- `tsc`, `npm run build`, `pruebaDestinos` (215, 0 fallos) y `pruebaV129o` (187, 0 fallos).
- `pruebaRepaso`: 31 de 32 puntos a la primera (39 min). Los dos fallos: uno de `pruebaV126b_tarjetas` (buscaba el nombre viejo de una función; puesta al día, 21 y 0 fallos) y el punto F3 de personas, que pasa después de unir lo del otro Code (V130f).

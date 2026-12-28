# V129r — Respuestas y el pase al abrir

## 1. El pase, antes de saber si lo hay
- ✅ Qué era: mientras la app no sabía si había pase, trataba la subida como «con pase» (salía «Leyendo…») y el servidor no la leía: parecía leer y no rellenaba. Ahora, sin saberlo, no sale nada del pase: solo escribir a mano (ventanita de añadir), y lo que se sube solo se guarda.
- ✅ Revisadas las ventanas de añadir (vuelo, hotel, coche, entradas, excursión, «otra»), el botón junto a la X y los billetes.
- ✅ ¿Le puede pasar a una persona normal? Sí, pero solo la primera vez que abre un viaje en un móvil y durante unos segundos (después se recuerda). Con «Sin pase (prueba)» pasaba más: ahora también eso se guarda en el móvil.
- ✅ ¿Se llamó a la IA para una cuenta sin pase? Para una cuenta sin pase, no: el servidor ya la rechazaba. Con «Sin pase (prueba)» y una cuenta que SÍ tiene pase, el servidor sí podía leer: cerrado.
- 👀 El correo reenviado no mira «Sin pase (prueba)» (solo la subida de archivos).

## 2. Respuestas
- ✅ (V129e) Se queda «Hemos ajustado el día 1 a tu coche».
- ✅ (V129f) Entrada o excursión en foto sin QR: se guarda a 1.200 px.
- ✅ (V129g) Quien dice [Sí, voy en el coche] entra en el gasto, también con «Recomendar»; los niños no pagan.
- ❓ (V129j) El embarque 07:50 desde el lápiz › fila de ALI: en el código, la hora leída se guarda al pulsar [Guardar el vuelo]. No lo he podido repetir sin la lectura de verdad. Ojo: ese dato se guarda en el móvil de quien sube la tarjeta.
- ✅ (V129n) Se queda el [Deshacer] pequeño bajo «Pagado».

## 3. Las caras
- ✅ Las filas de billetes y entradas, «¿Quién va?», vuelos aparte, coche y hotel y los nombres de un papel usan el color de la persona.

## 4. Pruebas
- ✅ `pruebaV129r`: servidor, el coche y las pantallas en Roma y Lanzarote, «nuestra ruta» y «la hago yo», sin saber, sin pase y con pase (16 comprobaciones, 0 fallos).
- 👀 El coche con dos cuentas: probado el cálculo, no las pantallas de las dos.

## Para volver a mirar en el repaso
- El embarque 07:50 con `15_tarjeta_ALICIA_completa.png`.

## Pruebas pasadas

- `tsc`, `npm run build`, `pruebaDestinos` (215, 0 fallos), `pruebaV129r`, `V129p`, `V129q`, `V114a` y `V130b` en 0 fallos.

## Repaso final
- ✅ Repaso (`pruebaRepaso`, 28-dic): 32 puntos; el único que fallaba eran tres pruebas antiguas que esperaban el botón grande y el texto de antes (V129s); puestas al día y en 0 fallos.

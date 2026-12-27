# Informe V127b · Con pase: tarjeta entera, reserva, capturas y bebé

No hay migración. No se usó el interruptor del Supabase real. **Hay que subir también el servidor** (Vercel lo hace solo con el push): sin él no llegan nombres, precio ni varias capturas.

## Arreglos de la V127a que dije hechos y no lo estaban
- El botón redondo junto a la X **no enseñaba** los avisos «Este papel no es de tu viaje» ni «Esto es una tarjeta de embarque». Arreglado y ahora sí probado en el navegador.
- Al corregir el número de vuelo no salía «Actualizado con el papel». Arreglado.

## 1. Con pase, la tarjeta se lee entera en TODOS los sitios
- ✅ HECHO — Botón de abajo, fila, tarjeta grande, DÍAS/HOY y la hoja leen terminal, embarque, puerta y equipaje (probado con el lector simulado).
- ✅ HECHO — Lo leído manda, con «Actualizado con el papel: …».
- ✅ HECHO — El localizador de la reserva en «Más datos»; el de cada tarjeta, en su fila, solo si es distinto; sin localizador de la reserva, el de la primera tarjeta; tocarlo lo copia con «Localizador copiado».
- ❌ NO HECHO — Comprobar en producción que el servidor devuelve hora_embarque y equipaje con tu tarjeta: no toco producción. Súbela tú una vez.

## 2. Prueba con una reserva REAL (Vueling, PDF de Gmail)
- ❌ NO HECHO — La lectura real de tu PDF: hace falta el lector con pase (producción). Súbelo tú y mira: los dos números de vuelo, quién va marcado, el bebé, el precio, el embarque y el equipaje.
- 👀 HECHO SIN VER CON TU PDF — Lo que hace la app con esos datos (simulados con su forma): ida y vuelta, un nombre compuesto va a su persona, bebé, un solo precio.

## 3. Subir la reserva cuando llega por CORREO
- 👀 — Varias capturas a la vez, leídas como UNA reserva y contando UNA lectura. Míralo en tu iPhone y en un Android: que deje marcar 2 o 3 fotos.
- ✅ HECHO — «Capturas del correo o PDF. Te rellenamos todos los datos.» y [Escribir los datos a mano]; sin «Pegar el texto».

## 4. Dudas de Code, contestadas
- 👀 — El botón redondo rellena las escalas (sin probar en pantalla).
- ✅ HECHO — Y el precio.
- ✅ HECHO — «Ya hemos leído muchos archivos de este viaje. Escribe los datos a mano.»
- ✅ HECHO — Un nombre que solo encaja con una persona va a ella sin preguntar, con cualquiera de sus nombres.
- ✅ HECHO — Lo que «se queda como está», sin tocar.
- ✅ HECHO — Bebé: si está en el viaje se marca solo; si no, el bloque con [+ Añadirlo] y [No viaja]; «¿Cómo se llama?»; «NIÑO» en «¿Quién lo ha pagado?»; no cuenta en «N de M»; [No viaja] no vuelve a preguntar en ese vuelo.

## 5. Los dos botones de la ventanita, alineados como antes
- ✅ HECHO — Los dos a la izquierda, mismo ancho.

## ❓ Dudas
- Un niño que no es bebé (más de 2 años) y la reserva dice «bebé»: se pregunta igual. ¿Vale?

## Pruebas
`tsc` y `npm run build` sin errores · `pruebaV127b` 60/0 (Roma y Lanzarote, nuestra ruta y «la hago yo») · `pruebaV127a` 68/0 · `pruebaV121b` 64/0 · `pruebaDestinos` 215/0.

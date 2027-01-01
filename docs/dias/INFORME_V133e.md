# V133e · Reservas: lo que quedó de las V132e a la V132h

## En pocas palabras
- El tren tiene «Altura / Piso» en «Más datos».
- «¿Va en este tren?» sale también en «Llegada y vuelta» y quita a esa persona solo de ese tramo.
- Varios archivos: el billete de una persona los junta en uno y el ojo los pasa de lado. Subir desde la tarjeta guarda el archivo.
- Además, las cinco puertas que faltaban de la V133d están abiertas en pantalla (ver INFORME_V133d).
- No hay migración. No se ha hecho commit ni push. No se ha tocado nada de DÍAS ni de Personas, ni los botones flotantes.

## 1. Tren
- ✅ HECHO — **«Más datos» del tren: «Altura / Piso» (el viajero lo escribe).** En «Llegada y vuelta» y en el tren suelto; se guarda. Probado con y sin pase.
- 👀 HECHO SIN VER EN PANTALLA — **Si el papel lo trae, se rellena.** El lector pide la altura y la app la pasa a la hoja. No se ha probado con una lectura de verdad (cuesta dinero y pide cuenta).
- 👀 HECHO SIN VER EN PANTALLA — La altura también sale al tocar el billete (código en grande) y en «Datos de…» de la tarjeta.
- ✅ HECHO — **«¿Va en este tren?» también en «Llegada y vuelta».** Subiendo en la vuelta un billete de dos de tres personas, pregunta por la tercera; con «No», sale de la vuelta y sigue en la ida.

## 2. Varios archivos y el ojo
- ✅ HECHO — **Subir desde la tarjeta guardada guarda el ARCHIVO, no solo el código.** Visto en DÍAS, con un tren suelto.
- 👀 HECHO SIN VER EN PANTALLA — Lo mismo desde HOY (usa la misma pieza) y desde «+ Subir otra reserva» de una entrada o excursión.
  - ❓ DUDA: si la lectura del papel falla (sin cuenta, o el servidor no contesta con un aviso), desde la tarjeta no se guarda nada, ni el código ni el archivo. Ya era así. ¿Quieres que el archivo se guarde igualmente?
- ✅ HECHO — **El billete de una sola persona admite varios archivos a la vez.** Visto en «Llegada y vuelta», tren, viajando solo.
- 👀 HECHO SIN VER EN PANTALLA — **El billete del invitado admite varios archivos a la vez.** También «Subir reserva», los vuelos con escala, los billetes unidos a una excursión y «Los billetes».
- ✅ HECHO — **El ojo abre todos, se pasan de lado.** Tocando el billete sale el código en grande y, abajo a la izquierda, el ojo: «1 de 2 · desliza».
- ❓ DUDA — **Una miniatura.** No he hecho una miniatura nueva: el billete queda como siempre (una sola fila, un solo código) y dentro está el ojo. ¿Querías además una fotito del papel en la tarjeta?
  - Si son varios archivos de UNA persona y hay como mucho un código, se juntan en un billete. Con dos códigos distintos se reparten como antes.
- Arreglado de paso: al subir varios archivos a la vez en «La reserva», podían quedar filas repetidas.

## 3. Pruebas
- ✅ HECHO — **Tren con «Altura», «¿Va en este tren?» en la vuelta, varios archivos en el billete de una persona.** `scripts/destino/pruebaV133e.mjs`: 57 comprobaciones, 0 fallos. Papeles inventados en `docs/pruebas/v133e_*`.
- ✅ HECHO — **Roma y Lanzarote, con y sin pase.** Las dos ciudades, con nuestra ruta y «la hago yo». «Altura» con y sin pase; «¿Va en este tren?» y los archivos solo se han probado con pase.
- ✅ HECHO — **Añadida a `pruebaRepaso`.**

## Lo demás que he pasado
- `tsc` y `npm run build`: bien.
- `pruebaDestinos`: 215 comprobaciones, 0 fallos.
- Red de seguridad (`_repaso.mjs`, los puntos de reservas, billetes, entradas, vuelos, hotel, coche y presupuesto; sin D-P, D-C2 ni R-S): 88 puntos, 0 en fallo. En esa pasada salieron 2 comprobaciones en MAL de `pruebaV124b` (ver abajo); arreglado y repetida: 0 fallos.
- No he hecho pull, commit ni push: queda para tu revisión. El servidor de pruebas (API) que arranqué está apagado.

## Un fallo que salió al cambiar de año (arreglado)
- Una tarjeta de embarque no lleva el año. Leída en enero, un vuelo de noviembre o diciembre pasado se fechaba en el año SIGUIENTE, y el aviso de «no es tu nombre» se cambiaba por «no es de tu viaje». Ahora se mira también el año anterior (hasta 60 días atrás), en `billeteLeer.ts`.
- Después de arreglarlo: `tsc`, `build` y las pruebas de tarjetas (V124b, V125b papelera, V125c, V125e, V127a, V127b, V127d, V129y, V131b, V131c): 0 fallos.
- ❓ DUDA — Dos pruebas antiguas que no están en el repaso, `pruebaV123e` (8 en MAL) y `pruebaV123f` (3 en MAL y se para), buscan textos y formas de la hoja que tandas posteriores cambiaron («Este papel», «Subir» en una fila). No las he puesto al día ni las he pasado con el código de antes de esta tanda.

## Para volver a mirar en el repaso
- «Altura / Piso» con un billete de tren de verdad (que se rellene sola).
- «¿Va en este tren?» en la ida y en la vuelta.
- Dos capturas del mismo billete subidas a la vez, y el ojo.
- Subir un billete desde HOY y desde una entrada («+ Subir otra reserva») y ver que el archivo queda en «La reserva».

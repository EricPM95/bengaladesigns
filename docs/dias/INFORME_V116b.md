# Informe V116b: billete por dentro, «* Obligatorio» y presupuesto

No hace falta migración. No hay SQL que pegar.

✅ = hecho y comprobado en el Chrome de prueba (pantalla de móvil). 👀 = hecho en el código, sin mirar en pantalla: revísalo tú.

## 1. Billete abierto: las 3 cajas SIEMPRE, también sin pase

- ✅ HECHO. Las 3 cajas salen siempre (TERMINAL · VUELO · ASIENTO), con «—» si falta un dato. Billete abierto del vuelo, en RESERVAS. En vuelos con escala, cada vuelo lleva las suyas.
- ✅ HECHO. Con pase y sin pase. Del pase sigue siendo solo el documento, su QR y la tarjeta de embarque.
- ✅ HECHO. Fuera la caja EMBARQUE; la hora de embarque va en «Más datos».
- 👀 HECHO SIN VER EN PANTALLA. Tren (COCHE · TREN · ASIENTO), autobús (COCHE · AUTOBÚS · ASIENTO) y ferry (PUERTO · BARCO · ASIENTO), en RESERVAS y en DÍAS. He añadido a la hoja los campos que faltaban (nº de tren o autobús, coche, barco, asiento). El vuelo de DÍAS es la misma pieza que en RESERVAS.
- 👀 HECHO SIN VER EN PANTALLA. «Más datos» con una rayita fina encima y otra debajo, como el dibujo 8.2.
- ✅ HECHO. La lista ya no repite Terminal, Vuelo ni Asiento, y el precio va el último. 👀 El resumen de la fila cerrada nombra solo lo que hay dentro: sin mirar en pantalla.
- 👀 HECHO SIN VER EN PANTALLA. Fuera «Falta su billete / entrada / reserva» en «Los de cada uno» (billetes, alojamiento, coche, entradas y excursiones). Queda el nombre y [+ Añadir el de…].

## 2. Encima de [Guardar]: fuera «Elige la hora de…»

- 👀 HECHO SIN VER EN PANTALLA. Fuera la frase en «Tu vuelo» y en las demás hojas (tren y «otra», hotel, coche, entradas y excursiones).
- ✅ HECHO. Debajo del botón, solo «* Obligatorio» en las hojas con campos obligatorios. 👀 Al tocar el botón apagado se marca en rojo suave lo que falta y la hoja baja hasta allí: esto no lo he mirado en pantalla.

## 3. Precio en la hoja de la reserva

- ✅ HECHO. Fuera «Entra directo en el presupuesto». Queda «… cada uno · Va a la cuenta conjunta» (visto en la hoja de añadir gasto). Si toca, sigue saliendo «Se lo enviamos a X».

## 4. Presupuesto

- ✅ HECHO. Aspecto nuevo: Mi cuenta y Cuenta conjunta por categorías, con «tu parte» / «pagó X» / «solo tuyo», tarjeta de una línea, «¿Quién debe a quién?» y «Estáis en paz» con «Pagos hechos». Visto con 2 y con 4 personas. 👀 Con 5 personas y la hoja del precio de una reserva, sin mirar en pantalla.
- ✅ HECHO. La tarjeta «¿Quién debe a quién?» es siempre una línea con lo tuyo. La lista entera, solo dentro.
- ✅ HECHO. En paz: tarjeta verde «Estáis en paz», «Pagos hechos» con [Deshacer] y sin la lista de saldos. 👀 La fecha de cada pago («· 23 dic») no la he visto: los datos de prueba no la llevan. 👀 Que al añadir un gasto nuevo vuelva lo de siempre sale de la misma cuenta, pero no lo he probado aparte.

## Las dos formas de crear el viaje y los demás destinos

Los cambios están en piezas comunes, sin nada de un destino concreto. `pruebaDestinos` recorre Roma y Lanzarote con «nuestra ruta» y «la hago yo». Las pantallas nuevas no las he mirado una a una en las dos formas.

## Para mirar (dudas)

- ❓ En el ferry he puesto PUERTO · BARCO · ASIENTO. ¿Te vale?
- ❓ El dibujo lleva la categoría «Comida», que no existe en nuestros datos. He usado las nuestras. ¿La quieres?

## Cosas que no salen en el dibujo

Se han quitado la línea amarilla «Tu parte de la cuenta…» (ahora es «tu parte» en cada cosa) y el total repetido de abajo. Se mantienen la ✕ de borrar un gasto, «Moneda» y «Entra solo desde RESERVAS». Detalle en `DECISIONES_V116b.md`.

## Pruebas

tsc y npm run build: bien. La batería completa NO se ha pasado. (V111b, V111c, V113d, V113n, V114b, V114d, V115a_billete y 10N2 a 10N7 se pasaron antes de algún retoque pequeño posterior.)

**Pasan:** pruebaDestinos, pruebaJutrip, V36_cliente, V111b, V111c, V113d, V113n, V113q, V113v, V113x, V113z, V114b, V114d, V115a_billete, V116a, Tanda10N_presupuesto, 10N2, 10N3_cuentas, 10N4_perfil, 10N5_cadauno, 10N5_gastos, 10N7_presupuesto, 10N10_cuentas, 10S4_F, Fase6y4_presupuesto.

**No pasan (no vienen de esta tanda):**
- pruebaV36_servidor: ya fallaba en la V115b.
- pruebaV105a (4 fallos): busca en la hoja «Tu vuelo» cosas que V113p/V113q movieron.
- pruebaTanda10N6_cuentas: se para con el mismo error en el código de antes de esta tanda (comprobado). Lo que va detrás de ese punto no se ha llegado a comprobar.
- pruebaTanda10N7_moneda (2 fallos): habla de la ficha de llegada y de las excursiones de DÍAS, que no he tocado. No lo he comprobado con el código de antes.
- pruebaCorr6z6_reservas (44 fallos): busca el aspecto antiguo de RESERVAS (tarjeta oscura y textos «Falta» / «0 de N reservadas»), que no he tocado. No lo he comprobado con el código de antes.

Unas cuantas pruebas antiguas más leen el presupuesto y no se han pasado: saldrán, si fallan, en la batería de la noche.

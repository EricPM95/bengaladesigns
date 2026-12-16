# V105b · Decisiones

Sin migración. Vale para todos los destinos. Solo AVIÓN: el tren, el autobús y el barco siguen como estaban.

## DÍAS (Llegada a Roma A4, A4b, A4c)
- Con escalas, el billete es el del viaje entero (de la salida del primer vuelo a la llegada del último), con un punto por escala («MXP · 1 h 30») y «+1» si llega al día siguiente.
- Arriba se pone el aeropuerto («LLEGADA · FIUMICINO»), no un número de vuelo (con varios vuelos confundiría).
- Una tarjeta de embarque por vuelo. QR dorado solo con todas; al tocarlo, la lista «Tus tarjetas de embarque» (hoja de opciones de siempre). Sin pase y sin ninguna guardada, el candado lleva al pase, como antes.
- Con escalas, la letra del pie es un punto más pequeña para que «Añade tus tarjetas de embarque (2)» quepa en una línea y la tarjeta no crezca.

## HOY, la llegada (L1e, L2e, L3e)
- Antes de salir: billete del viaje entero y el QR del PRIMER vuelo.
- En la escala: «En Milán», a qué hora sale el siguiente y cuánto queda, billete y QR de ese vuelo. Cambia sola al pasar la hora de llegada, o al pulsar [He aterrizado] (se recuerda en el móvil, por viaje y día).
- En la escala solo queda [Vuelo retrasado]: no hay [He aterrizado], ni [Cómo llegar al centro], ni la frase del compañero (no hay ninguna escrita en la guía para ese momento).
- El QR gris de un vuelo de escala en HOY lleva a RESERVAS a añadirlo, como antes (regla V62). La lista de tarjetas es solo de DÍAS.
- Terminal y asiento solo se conocen del vuelo «de siempre»; de un vuelo de escala se enseña su compañía y localizador. No se inventan.
- La llegada al destino es la del último vuelo de la ida.
- Se quita en avión la línea de texto «Escala en X · 1 h 30»: ahora es el punto de la línea. En tren y autobús se mantiene.

## Retrasos, por vuelo
- En la escala: «¿A qué hora sale ahora?». Volando hacia una escala: «¿A qué hora llegas a Milán?». El último de la ida y el primero de la vuelta, como antes.
- Se guarda en la reserva (la misma de RESERVAS) y la escala queda marcada como cambiada a mano.

## L3e, escala justa
- Sale con menos de 45 min Y solo si la hora de uno de esos vuelos se ha cambiado a mano (una escala corta comprada así no avisa).
- Si ya no llega: «Con esa hora no llegas al siguiente vuelo en Milán · Habla con tu aerolínea». **Frase nueva, fuera de la guía: la tiene que aprobar Eric.**

## HOY, la vuelta (VL1e, VL2e)
- La hora de salir hacia el aeropuerto y el QR son los del PRIMER vuelo.
- En la escala: solo la tarjeta, con la cabecera «Buen viaje de vuelta», sin paradas ni lugares pendientes.
- El viaje acaba con la salida del ÚLTIMO vuelo («Buen viaje de vuelta», y el resumen 2 h después, nunca en plena escala). Antes se contaba con el primero.

## Punto 4 (nada apretado)
- Medido a 390 px: huecos de 8 px o más entre bloques, al menos 12 px sobre el menú de abajo, con scroll y sin nada aplastado. No se ha cambiado ningún espaciado.

## Visto y no tocado
- «Hoy vuelves a casa» sale dos veces (cabecera y tarjeta); ya pasaba.

## Pruebas
- Fallan igual en el commit anterior (50a7e38b, probado en una copia aparte): `pruebaV86h` («¿Adaptamos tus días a tu vuelo?») y `pruebaV94a` (`palabras-prohibidas`, `peligro-con-tope-lleno`).
- Fallan sobre archivos que esta tanda no toca: `pruebaV86` (`ExcursionBlocks.tsx` y la hoja de confirmar) y `pruebaTanda7_ficha` (3: traslado sin enlace y «Civitatis» en `ArrivalReturnSheet.tsx`). No se han probado en la copia.
- No se ha usado el Supabase real.

## Pendiente
- `git pull` no se ha hecho y no hay commit ni push (así lo pidió quien lanzó la tanda).

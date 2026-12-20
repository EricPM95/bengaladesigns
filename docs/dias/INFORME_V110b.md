# Informe V110b · Alojamiento: «+ Otro hotel», tarjeta sin foto, asteriscos y arreglos

## Qué se ha hecho
1. **Ficha «Tu alojamiento» (A1-A3).** Sin [Buscar alojamiento]. Debajo de las fechas, «+ Otro hotel»: con noches sin hotel guarda este y abre el siguiente con esas noches; si este ya cubre todo el viaje, marca la salida en dorado y dice «Este hotel ya cubre todo tu viaje…». Línea naranja «Las noches del 18 y 19 se quedan sin hotel. Toca + Otro hotel para completar el viaje» bajo «Noches». Al guardar no sale ninguna ventana extra. Arreglado de paso: el siguiente hotel salía con el nombre del anterior.
2. **Asteriscos.** `*` rojo en lo obligatorio y «· opcional» en lo demás, con piezas únicas (`MarcaDeCampo.tsx`), en alojamiento, vuelo, tren/ferry/autobús/«otra», coche, entrada y excursión. «Precio · opcional» en todas.
3. **Zona con pase.** Sigue con pase (candado y bloque del pase sin pase). Mientras no se sabe si hay pase, sale con candado (antes, un momento sin él).
4. **RESERVAS › Alojamiento (B).** Tarjeta del hotel sin el cuadro de la cama; nombre, franja de fechas y pastilla de noches más grandes; el documento, el lápiz y la papelera como estaban. El aviso naranja lleva [+ Añadir] como botón naranja pequeño y, debajo, el enlace «Buscar alojamiento» para esas noches. Vuelos: con solo la ida guardada ya se podía seguir buscando la vuelta (no hizo falta cambio; la prueba lo vigila).
5. **Mapa «¿Dónde te alojas?» con teclado.** Mientras está abierto se esconde todo lo demás de la pantalla (también el botón dorado de la ficha), se bloquea el scroll del fondo y se vuelve arriba si el navegador desplaza la página. No se puede simular el teclado del iPhone en las pruebas: **hay que mirarlo en un iPhone de verdad**.

## Pruebas (sin batería; sin Supabase real)
- `pruebaV110b` (nueva): Roma, Roma «la hago yo», Lanzarote y Lanzarote «la hago yo», con y sin pase: 49 comprobaciones y 0 fallos en cada una; código 11 ok; WebKit 390×844 (mapa): 2 ok. 
- `pruebaJutrip`: 130 comprobaciones, 0 fallos.
- Tocadas por la tanda: `pruebaV109b` 363/0 · `pruebaV109e` 86/0 · `pruebaV75` 194/0 · `pruebaV107b` 126/0 · `pruebaTanda10N11_a` 36/0.
- Actualizadas por esperar lo anterior: `pruebaTanda10N11_a` (ya no espera [Buscar alojamiento] dentro de la ficha ni su sitio en el orden) y `pruebaV109b` (el aviso naranja ahora termina en «+ Añadir» y «Buscar alojamiento»).
- `pruebaTanda6v`: 2 fallos de «2 zona» que **ya estaban antes** (esperan un texto `!pago && <TarjetaOscuraDelPase` que ya no existe en `AlojamientoReservas.tsx` desde la V109b; no es de esta tanda y no se ha tocado).
- `npx tsc -p tsconfig.app.json --noEmit` y `npm run build`: bien.
- Capturas en `docs/dias/V110b_capturas/` (`design_alojamiento_APROBADA.png` junto a las de la app: `*_a1_*`, `*_a2_*`, `*_a3_*`, `*_b_reservas_*`, `*_b_ficha_siguiente_*`, `*_asteriscos_*`, `webkit_mapa_teclado.jpg`).
- Supabase real: no se usó el interruptor.

## Migración
Ninguna.

## Dudas para Eric
- ¿Mirar el mapa con el teclado en un iPhone real? (no se puede reproducir aquí).
- «Otro hotel» sin nombre escrito: ahora no guarda nada y lleva el cursor al nombre.
- Las fichas de Free Tour y la de datos de billete no se han tocado (no estaban en la lista).

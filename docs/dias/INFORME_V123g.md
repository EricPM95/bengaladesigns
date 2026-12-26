# Informe V123g · Llegada y vuelta: el medio dentro de la hoja y el bloque vacío

Sin migración nueva. Sin Supabase real (no se usó el interruptor). Visto en pantalla en Roma y en Lanzarote, en «nuestra ruta» y en «la hago yo».

## 1. «¿Cómo llegas?» / «¿Cómo vuelves?»: dentro de la hoja, no fuera (captura 03)
- ✅ HECHO · Fuera de la hoja, nada: el bloque vacío queda «¿Ya tienes vuelo? [Añadir mi vuelo]» y «¿Aún no? [Buscar vuelos]» (`LlegadaYVuelta.tsx`).
- ✅ HECHO · Dentro de la hoja, debajo de Ida | Vuelta, Avión · Tren · Bus · Otro en una fila; en la Ida, el medio del viaje; en la Vuelta, el de la ida. Al cambiarlo la hoja pasa a ser la de ese medio. [Otro] abre Barco o ferry, Coche, Autocaravana (`ModoDeLeg.tsx`, `HojaDelVuelo.tsx`, `src/lib/medioDelTramo.ts`). El cambio se guarda con [Guardar], no al tocar la chapita.
- ✅ HECHO · Cada tramo guarda su medio y el billete sale con su icono en RESERVAS.
- ✅ HECHO · El botón de fuera usa el medio del viaje: [Añadir mi vuelo / tren / autobús / ferry].
- ✅ HECHO · Buscar solo en avión ([Buscar vuelos]) y coche. Fuera [Buscar trenes] y los demás de Google. Coche: [Añadir mi coche] (hoja corta, solo la hora de salida) y [Buscar coche] (DiscoverCars), sin preguntar si es propio o de alquiler. Autocaravana: solo [Añadir mi autocaravana]. Autobús y ferry vacíos: 👀 HECHO SIN VER EN PANTALLA (misma pieza que tren).
- ✅ HECHO · El bloque «Coche» de RESERVAS ya tenía [Añadir mi coche] y [Buscar coche] con DiscoverCars; no se ha cambiado (`pruebaV113f`).
- ✅ HECHO · Como T1–T7: el medio del viaje marcado en las dos pestañas; tras [Otro], la cuarta chapita dice lo elegido.
- ✅ HECHO · Iconos de barco, coche y autocaravana de la familia de avión, tren y bus.
- ❓ DUDA · [Añadir mi vuelo] abre antes la puerta de siempre («Subir reserva / Añadir a mano», V109e) y las chapitas están en la hoja de «Añadir a mano». El dibujo T2 pasa directo a la hoja. ¿Quitamos la puerta aquí?

## 2. Con la ida puesta y la vuelta vacía (captura 06)
- ✅ HECHO · El billete de la ida y debajo «VUELTA · + Falta añadir la vuelta», sin chapitas. El medio de la vuelta se cambia dentro de la hoja.

## 3. «¿Vas en el mismo vuelo que…?» y el bloque vacío (captura 08)
- ✅ HECHO · Tarjeta solo de texto, sin caras, con su línea y [Sí] [No]; igual en tren y alojamiento (`VuelosDelGrupo.tsx`, `AlojamientoReservas.tsx`). La de alojamiento, 👀 HECHO SIN VER EN PANTALLA en esta tanda.
- ✅ HECHO · Debajo, el bloque vacío de siempre, uno solo; fuera «Ida ·» y «Vuelta · ¿Ya tienes vuelo?».
- ✅ HECHO · Caras: con el nombre en la frase, sin cara; las líneas «llega en otro vuelo» siguen con cara.
- ✅ HECHO · Con ida y vuelta, una sola tarjeta «¿Vas en los mismos vuelos que ERIC?» con dos líneas; [Sí] la mete en los dos, con un solo aviso y un [Deshacer]. Con uno solo, la de antes.

## Cómo queda en Lanzarote
Igual que en Roma: vacío en avión, hoja con chapitas, vuelta en tren o en coche, viaje en coche con [Añadir mi coche] y [Buscar coche], y la tarjeta de los mismos vuelos.

## Pruebas
Todas una a una, sin cortar.

- `tsc` y `npm run build`: bien.
- `pruebaDestinos` 215/0 · `pruebaJutrip` 130/0 · `pruebaV123g` (nueva) 102/0.
- Afectadas, en 0 fallos: V107b, V111b, V113f, V120b, V120c, V120d, V120f, V121b, V123a, V123b, V123c, V123d, V123e, V123f, Tanda10N10_reservas.
- Las que se cortaron en la V123f: V113g 204/0 · V111k 0 fallos · V111c 0 fallos · Tanda10N10_cuentas 81/0. No había nada que arreglar.
- Puestas al día por el cambio pedido: V121b (chapitas dentro de la hoja, sin [Buscar trenes]) y V120c (con ida y vuelta, una sola pregunta).

## Para CLAUDE.md (propuesta; cambia el §6 de la V121b)
## V123g (Eric, 26-dic): el medio de cada tramo se elige DENTRO de la hoja
- Fuera de la hoja no hay chapitas. Avión · Tren · Bus · Otro (Barco o ferry, Coche, Autocaravana) van debajo de «Ida | Vuelta» (`ChipsDeMedio`); el medio se guarda al pulsar [Guardar] (`lib/medioDelTramo.ts`).
- Botón de buscar solo con enlace nuestro: avión y coche. Nunca buscadores de Google.
- Las preguntas «¿Vas en el mismo…?» van sin caras; con ida y vuelta, una sola tarjeta; debajo, el bloque vacío de siempre.

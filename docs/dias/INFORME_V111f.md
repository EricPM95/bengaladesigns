# Informe de la V111f («Mármol y oro», 6 de 6: logros y resúmenes)

## Qué se hizo, punto por punto

1. **«Tus logros en Roma» (X1 y X2).** Pastilla blanca «● ANTES DEL VIAJE · 21–24 DIC» (el rango sale de las fechas del viaje) y tres tarjetas blancas con el número grande. Los números salen de los datos del destino, no escritos a mano (Roma: 4 medallas, 11 colecciones, 12 emblemas secretos según sus datos; Lanzarote: 4, 7, 11). El bloque del pase es azul noche con checks dorados, la lista de Design y el botón dorado «Conseguir el pase · 6,99 €» (el precio es el del servidor).
2. **J y K.** Todas las pantallas claras de logros pasan al mármol de una vez (`Capa`, `FONDO_PAPEL`); en «Todos mis logros» lo de abajo es blanco y el bloque oscuro de arriba no cambia. En la ficha de la parada, la pestaña «Logros» usa la tarjeta blanca, el pase sigue dorado y el reproductor «Escuchar historia» flota en azul noche. Las cuatro pestañas de la ficha pasan a píldora blanca con la elegida en la pastilla dorada.
3. **Resúmenes y logros de viajero (RES_A a RES_D2).** Resumen del día, del viaje y del viaje sin logros sobre el mármol, con la tarjeta blanca común. Lo de la V110c y V110d no cambia. «¡Tu colección crece!» se queda oscura.
4. **Vuelta al mundo.** Orden nuevo al cerrar el viaje: resumen del viaje, pantalla grande de «La vuelta al mundo» y «¡Tu colección crece!», una detrás de otra. La vuelta pequeña sigue en la última fila.
5. **«¡Tu colección crece!» nunca vacía.** Sin medalla nueva, la fila sale con la medalla que ya tienes y la barra («Países: 2 · 2 de 3 para Trotamundos»). Si no sube nada, «Países: 4 · 1 más para Alma viajera». Siempre países, destinos y capitales, más la vuelta al mundo debajo. Probado con primer viaje, segundo país y Roma repetida.
6. **Comprobación.** `pruebaV111f` pasa Roma y Lanzarote, con y sin pase, «nuestra ruta» y «la hago yo» (8 casos, un Chrome cada vez, cerrado al acabar). Capturas en `docs/dias/V111f_capturas/` (de los casos roma_pago_ruta, roma_gratis_ruta, lanza_pago_mano, lanza_gratis_ruta y otros; X1, X2, J, K, las tres pantallas del cierre y los resúmenes).

Los cambios de decisión (el orden de la V86i/V93c, las pestañas de la ficha, el fondo por defecto de `Capa`, etc.) y las dudas están en `DECISIONES_V111f.md`.

## Pruebas (resultados reales)

| Prueba | Fallos |
|---|---|
| `pruebaV111f` (pura 20, servidor 6, app 8 casos) | 0 |
| `pruebaV110d` (82) | 0 |
| `pruebaV110c` (39) | 0 |
| `pruebaV86i` (59) | 0 |
| `pruebaV86b` (61) | 0 |
| `pruebaV86d` (36) | 0 |
| `pruebaV84` (74) | 0 |
| `pruebaV82` (55) | 0 |
| `pruebaV97d` (45) | 0 |
| `pruebaV97e` (35) | 0 |
| `pruebaV98b` (35) | 0 |
| `pruebaV99` (105) | 0 |
| `pruebaV96e` (82) | 0 |
| `pruebaV103h` (89) | 0 |
| `pruebaV103g` (59) | 0 |
| `pruebaJutrip` (130) | 0 |
| `pruebaV93c` (120), `pruebaV110a` (85), `pruebaV25` (89) | 0 (en la primera pasada fallaron por el orden y los textos nuevos; actualizadas y repasadas) |
| `tsc -p tsconfig.app.json` y `npm run build` completo | limpios |

Hubo 3 fallos en la primera pasada de `pruebaV111f` (la prueba contaba también la marca «NUEVO» de la vuelta al mundo); corregida la prueba, 0 fallos.

**No pasé:** `pruebaV90`, `pruebaV3` y las pruebas viejas de logros que no tocan lo cambiado, ni la batería completa. `pruebaV45` y `pruebaP2b` son conocidas y no son de esta tanda (no las he tocado ni arreglado).

`PERMITIR_SUPABASE_REAL`: no se usó.

## Resumen corto de las seis tandas del mármol

- **V111a, la base:** fondo de mármol, iconos de mármol, menú blanco con pestaña dorada, cruces y flechas en azul noche, candado en azul noche.
- **V111b, RESERVAS y billetes:** un solo billete con talón (vuelos, entradas, excursiones, DÍAS y HOY), alojamiento con lunas, estado en el icono, «Ya no está en tu ruta».
- **V111c, ventanas y formularios:** todas las hojas de abajo con mármol, filas elegidas en azul noche, campos blancos, y nunca dos ventanas apiladas.
- **V111d, avisos y «Ver como»:** «Revisa las horas» con línea de tiempo, franja del pase pegada a su parada, «Ver como» a pantalla completa.
- **V111e, DÍAS, RUTA, Explorar e Inicio:** el menú flota con hueco al final de cada lista, día abierto con cabecera azul noche, tarjeta del destino con tres cifras.
- **V111f, logros y resúmenes:** pantallas de logros y resúmenes sobre el mármol, «Tus logros en…» con tarjetas blancas y el pase, orden nuevo al cerrar el viaje y «¡Tu colección crece!» nunca vacía.

## Dudas para Eric (no las he decidido)

- X pequeñas de avisos y tarjetas en azul noche; «Por reservar» como billete; más de 6 noches = 6 lunas + número; títulos de hoja en Geist o serif; «Ver cómo» V3 con 4 tarjetas; fila de botones de RUTA a dos líneas con nombres largos de pase.
- Nueva: Design dice «14 emblemas secretos»; la app dice el número de los datos (Roma: 12, Lanzarote: 11). ¿Faltan emblemas en los datos o es solo el ejemplo del dibujo?
- Nueva: con un segundo país sin medalla nueva, la fila dice «Países: 2» (como RES_D2) y deja de decir «Tu país nº 2: Francia». ¿Está bien?
- Nueva: la vuelta al mundo sale en la última fila de «¡Tu colección crece!», no fija aparte como en RES_D2.

## Procesos

Arranqué un Vite en el 5173 (cerrado al acabar; ya no queda nada en 5173/5199). Chrome de prueba: uno cada vez, todos cerrados. API: una sola en el 8787 (la de antes); se reinicia tras el push porque cambió `server/logros`.

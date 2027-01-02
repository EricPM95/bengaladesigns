# Informe V136b — Billete BCN → FCO, guardar el archivo aunque falle la lectura y limpiar las pruebas viejas

## Punto 1 — El billete de avión, solo los códigos (Eric, 2-ene)
- ✅ HECHO — El billete de avión (RESERVAS, DÍAS y HOY) dice solo «BCN → FCO». Se cambia en `ladoCortoDeBillete` (`src/lib/aeropuertosCiudad.ts`). Los botones de elegir aeropuerto no cambian.
- ✅ HECHO — Tren, bus, ferry o un vuelo sin código: sigue el nombre corto de la ciudad.
- ✅ HECHO — `pruebaV111k` y `pruebaTanda7_ficha` al día (0 fallos). Mirado a 360 px: «BCN → FCO» va en una línea.
- ❓ DUDA — Al mirarlo a 360 px he visto que la hora de llegada («11:15», «21:45») y la papelera de la vuelta quedan cortadas por la derecha. No es de hoy (ya se veía en las capturas del 21-dic) y no lo he tocado. ¿Lo arreglo en la próxima tanda?

## Punto 2 — Si la lectura de un papel falla, el archivo se guarda igual
- ✅ HECHO — Desde una tarjeta guardada de entrada, excursión, tren, autobús, ferry u «otra», desde RESERVAS, DÍAS, HOY y «+ Subir otra reserva»: si la lectura falla, el archivo se guarda en «La reserva», con su ojo. No rellena ni borra nada.
- ✅ HECHO — Aviso de arriba «Guardado. No hemos podido leer los datos», sin ventana.
- ✅ HECHO — Un papel que no es del viaje sigue sin guardarse.
- ✅ HECHO — `pruebaV136b` (Roma y Lanzarote, nuestra ruta y «la hago yo»): 56 comprobaciones, 0 fallos.
- ❓ DUDA — La tarjeta de embarque no entra aquí: su código se lee en el móvil, sin servidor, y solo se guardan tarjetas de verdad. ¿La dejas así?
- 👀 HECHO SIN VER EN PANTALLA — Los papeles de las escalas usan el mismo camino; no he probado ese caso.

## Punto 3 — Las pruebas viejas
No se ha borrado ninguna: no he podido asegurar que otra más nueva cubriera TODO lo suyo.

| Prueba | Borrada o al día | Por qué | Resultado |
|---|---|---|---|
| `pruebaTanda10S5_L` | Al día | Billete del mismo viaje y mismo nº de vuelo (V123e), códigos (V136b), subir es gratis sin pase (V120b) | 69, 0 fallos |
| `pruebaTanda10N9_vuelo` | Al día | V132h: botones de aeropuerto con nombre debajo | 29, 0 fallos |
| `pruebaTanda10N10_reservas` | Al día | V132h y V132c | 50, 0 fallos |
| `pruebaTanda10S10_C` | Al día | V133b: la hoja se abre donde estás | 141, 0 fallos |
| `pruebaV75` | Al día | V133d: horas de ejemplo | 174, 0 fallos |
| `pruebaV76_a` | Al día | V133d y V132a | 113, 0 fallos |
| `pruebaV76_b` | Al día | El «+» gris abre los archivos | 147, 0 fallos |
| `pruebaV80_a` | Al día | Igual | 133, 0 fallos |
| `pruebaV124a` | Al día | V133d: hoja compartida | 10, 0 fallos |
| `pruebaV114d` | Al día | V133d: hoja «Otra reserva» | 0 fallos |
| `pruebaV119a` | Al día | V133d: la hora de llegada lleva papelera | 0 fallos |
| `pruebaV102e` | Al día | V133a: función propia con el mismo nombre | 73, 0 fallos |
| `pruebaTanda10S8_A` | Al día | V133e: varios archivos | 38, 0 fallos |
| `pruebaTanda6z2` | Al día | V133c: «€» en reglas de lectura | 53, 0 fallos |
| `pruebaTanda7_ficha` | Al día | V136b: códigos | 1295, 0 fallos |
| `pruebaTanda7_reservas` | Al día | V136b: códigos | 161, 0 fallos |
| `pruebaTanda10S3_C` | Al día | V136b: códigos | 65, 0 fallos |
| `pruebaV111k` | Al día | V136b: códigos | 0 fallos |
| `pruebaV132h` | Al día | V136b: códigos | 0 fallos |
| `pruebaV109c` | Al día | V132c: pantalla de carga | 65, 0 fallos |
| `pruebaTanda10N4_menus` | Al día | V131e: «Añadir a alguien» es un botón dorado | 64, 0 fallos |
| `pruebaV123b` | Al día | Igual | 0 fallos |
| `pruebaTanda10N6_entradas` | Al día | V132c: «Tienen entrada a las…» | 12, 0 fallos |
| `pruebaTanda10N6_explorar` | Al día | V130n: «···» sin [Deshacer] | 19, 0 fallos |
| `pruebaTanda10N6_cuentas` | Al día | V130l: sin bloques «Ruta» y «Extras» | 64, 0 fallos |
| `pruebaTandaHOY2_A` | Al día | V130n: a pendientes solo lo que puso la persona | 85, 0 fallos |
| `pruebaV77_motor` | Al día (hasta el final) | V130n | 227, 0 fallos |
| `pruebaV111e` | Al día (hasta el final) | V130p: archivo borrado | 249, 0 fallos |
| `pruebaTanda10N5_gastos_enLaApp` | Al día (hasta el final) | V130i y V130l: «Cuenta común», sin etiqueta de debajo | 4, 0 fallos |
| `pruebaTanda10N_reservas` | Al día (hasta el final) | V129q: la misma entrada es una sola reserva; V132c | **2 fallos: son de la app** (abajo) |
| `pruebaV113g` | Al día | Eric: [Subir entrada] sin pase, con candado | 204, 0 fallos |
| `pruebaV123e` | Sin tocar | Ya pasaba | 5, 0 fallos |
| `pruebaV123f` | Sin tocar | Ya pasaba | 7, 0 fallos |
| `pruebaTanda10N2` | ❌ **Sin hacer** | Casi todas sus comprobaciones (unas 40) son de las cuentas de antes (V129n, V130h, V130i, V130l): hay que reescribirla entera | Falla. No la he tocado |

- ❌ NO HECHO — `pruebaTanda10N2`. Haría falta una tanda corta: reescribirla, o borrarla tras comparar una a una con `10N3_cuentas`, `V124g`, `V129n` y `V130h`.
- ✅ HECHO — `pruebaV102b` sola 3 veces: falla **a veces** (1 de 3), en «Tarjeta para presumir». La prueba mira la pantalla de carga justo a 1,5 s y esa vez no estaba. Lo más probable es que los datos ya estuvieran guardados; no lo he confirmado.

## Fallos de verdad de la app (no arreglados, como pide la tanda)
1. **Quien solo puede «Recomendar» y compra la misma entrada que ya está en el viaje, no la ve como suya.** Pasa si no hay precio (o contesta «Sí, juntos»): la app la une a la que ya había, pero en RESERVAS le sigue saliendo «Por reservar» («Tienen entrada a las 10:00») y en DÍAS sin el ✓. Causa: en las entradas solo cuenta la lista de «para quién», que esa persona no puede cambiar (en hotel y coche sí cuenta su propia fila). Con «Puede editar» (lo normal) según el código sí se le añade; no lo he probado.

## Para volver a mirar en el repaso
- El billete de avión en RESERVAS, DÍAS y HOY.
- Subir un papel desde una tarjeta guardada sin conexión con el lector.

## Comprobaciones antes de subir
- `npm run pruebaRepaso` (red de seguridad): 94 puntos, 0 fallan.
- `tsc`: sin errores. `npm run build`: bien. `pruebaDestinos`: 215, 0 fallos.
- No hay migración. No se ha usado el Supabase de producción ni Mapbox real.

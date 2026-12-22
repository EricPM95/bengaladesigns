# DECISIONES V113q — una hoja y un lápiz

## Hecho
- Vuelo, tren, autobús y ferry de «Llegada y vuelta»: UNA hoja («Tu vuelo», `HojaVueloDelAdmin`) y UN lápiz (el de arriba del billete). Fuera el lápiz de «Datos del vuelo», fuera el bloque suelto «Precio» con su lápiz y fuera `HojaDatosDelBillete` (borrada). Sus campos están en «Más datos».
- «Tu vuelo» con secciones EL VUELO · SALIDA Y LLEGADA · MÁS DATOS (plegable, abierto si hay algo escrito o si viene de [Escribir los datos]) · PRECIO. Fila fina «Vuelo directo» con «+ Añadir escala»; al tocarla sale el bloque de escala de siempre.
- [Escribir los datos] (gratis, sin candado) abre esta hoja con «Más datos» abierto y bajada a ese bloque. Subir un documento (pase) rellena ESTA hoja y sale como «Revisa los datos» con [Guardar]; nada se guarda antes.
- Entrada: la hoja de siempre (`AddReservationSheet`) lleva «Más datos · opcional» plegable; [Escribir los datos] y el lápiz de la tarjeta de RESERVAS la abren con «Más datos» abierto. Fuera el lápiz extra de la ficha (`entrada-datos`).
- Campos nuevos del vuelo (embarque, puerta/andén, equipaje) van en el billete del móvil (`useBilleteStore`), como terminal y asiento. SIN migración.

## Dudas para Eric
1. **Sin hacer: «Más datos» de excursión, alojamiento, coche y «otra»** (la tabla del punto 4 del prompt). La excursión sigue con su hoja de datos aparte (`HojaDatosDeLaExcursion`); alojamiento y coche, con las suyas. Solo están hechos vuelo/tren/bus/ferry y entrada. Dime si lo quieres en la siguiente tanda.
2. Equipaje, embarque y andén solo salen en vuelo/tren/bus/ferry; la entrada solo tiene localizador y personas (su hoja ya los tenía).
3. Las pruebas de la hoja de datos antigua (`pruebaTanda10S6_N`, `10S8_C`, `10S9b_A`) probaban solo esa hoja que ya no existe: borradas y quitadas de sus envoltorios. Las cubre `pruebaV113q`.

## Pruebas viejas
- «Sube tu entrada» → «Añade tu entrada» cambiado en 9 pruebas (texto de V113p).
- `pruebaV45`: apuntaba a `HojaDatosDelBillete`; ahora a `LlegadaYVuelta`. Le quedan 6 fallos, todos de V113d/V113n/V113p (billete cerrado: el botón está dentro de la fila que despliega, la prueba no la abre; botón «Añade tu entrada» del vuelo/alojamiento). No actualizada.
- NO puestas al día (siguen buscando atributos quitados en V113p/V113q y probablemente fallan): `pruebaTanda10S5_L`, `10S10_D`, `10S4_G`, `10N3_editar`, `10N8_reservas`, `10N9_vuelo`, `10N_reservas`, `pruebaV107a`, `V107b`, `V108c`, `V108d`, `V75` (`data-falta-tarjeta`, `data-billete-ampliar`, `data-precio-vuelo`, `data-extra-codigo`, `data-datos-billete*`).

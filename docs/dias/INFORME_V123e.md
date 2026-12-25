# Informe V123e · Subir papeles: comprobar que son del viaje

No hace falta migración (la 0108 y la 0109 siguen como estaban). No se ha usado `PERMITIR_SUPABASE_REAL`.

## Pruebas
- `tsc` y `npm run build`: bien.
- `pruebaV123e` (nueva; Roma y Lanzarote, «nuestra ruta» y «la hago yo»): 53 comprobaciones, 0 fallos.
- `pruebaJutrip` 130/0 · `pruebaDestinos` 215/0 · V107b 126/0 · V121b 64/0 · V120b, V120c, V120e, V123a, V123b, V123c, V123d: 0 fallos.
- Puestas al día: V121b (título nuevo) y V120b (ya no hay «Gratis»).

## 1. El bloque para subir un papel, nuevo
- ✅ HECHO — Tarjeta con el QR enmarcado, «Foto o archivo», «La tendrás también sin conexión» y el [+] dorado, sin «Gratis»: pieza nueva `BloqueSubirPapel.tsx`. («Gratis» se queda solo donde habla de precios de sitios o historias.)
- ✅ HECHO — Una sola pieza en «Las entradas», «Tu billete de tren» (bus, ferry), «La póliza» y «La reserva» de hotel y coche (`LaReservaEnHoja.tsx`). En pantalla he mirado la del hotel; las demás, sin captura.
- ✅ HECHO — La tarjeta de embarque del avión no usa el bloque (sigue en la hoja del vuelo).

## 2. Título de «Subir el billete»
- ✅ HECHO — «¿Quién va en este billete?» en todas las fases (`HojaNombresDelBillete.tsx`).
- ✅ HECHO — En gris, «1 persona · 1.webp» / «3 personas · …».
- ✅ HECHO — Lo demás, igual.

## 3. Aviso cuando el billete subido no es de este viaje
- ✅ HECHO — Compara ciudad (Ida: el destino; Vuelta: el origen; vale cualquier tramo) y fecha (un día de margen); el nombre no cuenta (`lib/papelDelViaje.ts`).
- ✅ HECHO — Hoja «Este billete no parece de tu viaje» con lo leído y lo del viaje, [Subir otro] y [Rellenar a mano]; no se rellena nada.
- ✅ HECHO — Sin «Guardarlo igualmente».
- 👀 HECHO SIN VER EN PANTALLA — La misma comprobación al subir el billete de otra persona, el propio del invitado y varias tarjetas a la vez.
- 👀 HECHO SIN VER EN PANTALLA — Una tarjeta de embarque que pasa se guarda también como tarjeta de la persona (lo de siempre).

## 4. Tarjeta de embarque: comprobar que es de ese vuelo y esa persona
- ✅ HECHO — Se lee en el móvil, sin IA ni consultas (`ComprobarTarjeta.tsx`).
- ✅ HECHO — Otro vuelo: «Esta tarjeta no parece de tu vuelo», [Subir otra] y [Cancelar]; no se guarda.
- ✅ HECHO — Otro nombre: «Esta tarjeta es de MIGUEL GUINDO, no de ERIC PEÑA», [Subir otra] (viajando solo, [Cancelar]).
- 👀 HECHO SIN VER EN PANTALLA — [Es de otra persona del viaje: elegir] (solo sale en grupo).
- ✅ HECHO — Si todo coincide, se guarda y pone el asiento.
- 👀 HECHO SIN VER EN PANTALLA — Sin código legible: se guarda y dice «No hemos podido leer el código. Revisa que sea la de este vuelo.»
- ✅ HECHO — Pruebas con una tarjeta buena, una de otro vuelo y una de otra persona.
- ❓ DUDA — En grupo, una tarjeta de otro vuelo subida desde «Subir reserva» o desde «el billete de otra persona» sigue preguntando «¿Vas en otro vuelo?» (V120c). ¿Lo dejamos así?
- ❓ DUDA — Viajando solo, al subirla desde «Subir reserva» (no desde «Tarjeta de embarque») se comprueba el vuelo pero no el nombre. ¿También el nombre ahí?

## 5. Lo leído del papel manda sobre lo escrito
- ✅ HECHO — Lo leído sustituye lo escrito.
- ✅ HECHO — Lo que no se lee no borra lo que había (corregido también en el billete del invitado, que sí podía borrarlo).
- 👀 HECHO SIN VER EN PANTALLA — Línea gris «Actualizado con el papel: …» en vuelo, mi billete de invitado, hotel, coche, entrada y excursión; se va al tocarla o al salir. No sale al subir el billete de OTRA persona.
- ✅ HECHO — Todo se puede cambiar a mano.
- ✅ HECHO — Los avisos a los demás salen por el camino de siempre (no se ha tocado).

## Límite conocido
El código de una tarjeta no lleva el año: una antigua del mismo trayecto y el mismo día del año pasaría.

## Propuesta para CLAUDE.md
> ## V123e: subir papeles
> - Un solo bloque para subir un papel: `reservas/BloqueSubirPapel.tsx` (no lleva «Gratis»). Una subida nueva lo usa.
> - Toda puerta que suba un billete comprueba con `lib/papelDelViaje.ts` que es del viaje ANTES de rellenar; toda tarjeta de embarque, además, con `useComprobarTarjeta`.
> - Lo leído de un papel manda sobre lo escrito; lo no leído no borra nada; se dice con `apuntarActualizado` + `LineaActualizadoConPapel`.

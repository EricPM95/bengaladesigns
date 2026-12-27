# Informe V129b · Quitarse de una reserva y el bloque JUBOOK

No hace falta migración. Probado en el móvil de prueba (Chrome, 390 px), en Roma y Lanzarote, con nuestra ruta y «la hago yo», sin tocar Supabase de verdad. La captura `capturas_V129.zip` no estaba en la carpeta: el bloque sigue la descripción del texto.

## 1. Quitarse de una reserva = quitarse TODO lo suyo
- Fuera de «¿Quién va?», su QR o tarjeta, su papel y su parte del precio → ✅ HECHO — en entradas, vuelo y hotel. El precio total no cambia: se reparte entre quienes quedan. 👀 Excursiones, coche, tren, bus y ferry: hecho igual, sin mirar en pantalla.
- También con «Recomendar» → ✅ HECHO — en entradas ya no quita solo el QR: te saca de la visita.
- Con «Recomendar», solo la pregunta de lo suyo, nunca [Para todos] → ✅ HECHO — «¿Seguro que quieres quitar tu entrada del Coliseo?» (y la suya en hotel, coche y vuelo).
- [Para todos] solo administrador y «Puede editar»; la parada sigue en la ruta → ✅ HECHO — comprobado en entradas. 👀 «Puede editar» sin mirar en pantalla.
- La papelera pequeña de una fila sigue quitando solo el papel → ✅ HECHO — sin cambios.
- Siempre al momento y con [Deshacer] abajo → ✅ HECHO — [Deshacer] lo devuelve todo.
- Que con «Recomendar» se guarde de verdad → ✅ HECHO — comprobado contra una copia de la base de datos: su «ya no voy» se guarda y el dueño lo lee.
- Las cuentas en el móvil del dueño → ✅ HECHO — se rehacen cuando su app trae los cambios (como mucho cada 5 minutos al mirar las reservas).
- ❓ DUDA — «Puede editar» ahora puede borrar para todos el hotel y el coche (antes solo quien lo puso o el administrador). ¿Es lo que quieres?
- ❓ DUDA — si «Puede editar» borra para todos una entrada, el QR que otra persona subió solo para sí puede quedarse guardado sin verse; si se vuelve a reservar la misma entrada, le reaparecería. ¿Lo cierro con una migración?

## 2. El JUBOOK en la página del destino
- Bloque al final, entre los emblemas secretos y [+ Crear mi viaje a …] → ✅ HECHO — portada del libro del destino, «JUBOOK», «PRÓXIMAMENTE», «Al volver, tu viaje se convierte en un libro» y ›.
- Toda la tarjeta abre la ventana del libro de ese destino → ✅ HECHO — visto en Roma y Lanzarote.
- No se apunta como visto (la de 24 h sigue saliendo) → ✅ HECHO.
- Desde RUTA → ✅ HECHO. Desde «¿A dónde te apetece ir?» → 👀 HECHO SIN VER EN PANTALLA (es la misma página).
- [Avísame] como siempre → ✅ HECHO — es la misma ventana, sin cambios.

## 3. Pruebas
- Dos cuentas, «Recomendar», [Deshacer], vuelo y hotel → ✅ HECHO — `pruebaV129b`: 73 comprobaciones en la app y 5 de código y permisos, 0 fallos.
- El bloque JUBOOK en Roma y Lanzarote y su ventana → ✅ HECHO. La ventana de 24 h después → ✅ HECHO (se comprueba que no queda marcada como vista).
- Pruebas antiguas → ✅ HECHO — pasan V127c (al día: el precio ya no baja), V113v, V120e, V123d, V126b y V129a, además de `tsc`, el build y `pruebaDestinos` (215, 0 fallos).
- ❌ NO HECHO — no pude repetir V122, V120d y V113x después de ponerlas al día: no llegan a arrancar con el PC cargado. V119b es antigua (no está al día desde antes) y falla; no la he cambiado.

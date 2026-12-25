# Informe V123a · Presupuesto

Sin migración y sin SQL. No se ha usado el Supabase de producción ni `PERMITIR_SUPABASE_REAL`.

Aparte (commit propio, 0111bd44): la hoja de compra del pase dice «Al comprar aceptas los Términos y la Política de privacidad.», con los dos enlaces.

## 1. FALLO: los gastos de las reservas no siguen su precio

Causa: al quitar del viaje a una persona se guardaba una foto de sus gastos con el importe de entonces, y esa foto seguía contando aunque la reserva ya no tuviera precio. Además, lo marcado como «lo pagué yo» seguía contando sin precio del grupo.

- ✅ HECHO — Precio vacío o 0: no hay línea, ni parte, ni deuda (Presupuesto y «¿Quién debe a quién?»). `lib/salieron.ts`, `lib/presupuesto.ts`, `useCuentasDelGrupo`.
- ✅ HECHO — Al cambiar el precio cambian el gasto y las partes, también las de quien salió: se conserva entre quién iba, no el importe.
- ✅ HECHO — Al quitar la reserva se va su gasto.
- ✅ HECHO — Al volver a poner 200 € vuelven el gasto y las cuentas; lo que ya iba sumado de otra persona no se cuenta dos veces.
- ✅ HECHO — «Lo que te costó» y el seguro de quien va invitado siguen la misma regla. 👀 El seguro del invitado, sin ver en pantalla.
- ✅ HECHO — Los huérfanos que ya había dejan de contarse solos, sin SQL: no se borra ningún dato.
- ✅ HECHO — Comprobado que el total, las líneas y «¿Quién debe a quién?» cuadran.
- ❓ DUDA — La tarjeta «ERIC te debe 70 €» que ve quien ya salió del viaje es una foto del momento en que salió. ¿Quieres que también se recalcule si luego cambias el precio?

## 2. FALLO: sale «Extras» y es un vuelo

- ✅ HECHO — Vuelo, tren, autobús, ferry y coche: «Transporte». Hotel: «Alojamiento». Entradas y excursiones: «Ruta», como antes. Seguro: «Seguro», categoría nueva. La eSIM sigue en «Útil».
- ✅ HECHO — «Extras» es solo lo que se apunta con [Añadir gasto].
- ✅ HECHO — La barra y su leyenda siguen a la categoría.

## 3. Dos bloques: «Ruta» y «Extras»

- ✅ HECHO — Siempre los dos, en «Mi cuenta», en «Cuenta conjunta» y viajando solo.
- ✅ HECHO — «Ruta» vacío: «Aquí se irán añadiendo todos los gastos de tu ruta.»
- ✅ HECHO — «Extras» vacío: «Comidas, recuerdos, taxis… lo que añadas tú.»
- ✅ HECHO — [Añadir gasto] debajo de los dos.

## 4. Cambiar el precio desde el presupuesto

- ✅ HECHO — Tocar una línea de reserva abre la ventanita del precio de RESERVAS y guarda en el mismo sitio. Antes, en entradas y hotel abría la hoja entera.
- ✅ HECHO — Su billete aparte: solo esa persona.
- 👀 HECHO SIN VER EN PANTALLA — Reserva de varios: quien la añadió, el administrador y quien va en ella con «Puede editar». Probado en las cuentas, no con una segunda cuenta de verdad guardando en la nube.
- ✅ HECHO — Dos grupos con vuelos distintos: cada uno el suyo.
- ✅ HECHO — Sin permiso: la misma ventanita con precio, quién va y quién lo pagó, bloqueada, con «Necesitas permiso para editar».
- ✅ HECHO — Los gastos de [Añadir gasto] se editan como antes.
- ❓ DUDA — La entrada que reservó un invitado está en sus datos privados, así que ni el administrador puede cambiar su precio (la ve bloqueada). ¿Lo dejamos así? Para lo contrario haría falta una migración.
- ❓ DUDA — La eSIM de la ruta solo la cambia el administrador (cada uno tiene la suya). ¿Bien?

## 5. FALLO: la cruz de eliminar no hace nada

Causa: el «Vuelo» huérfano salía como «Extras» con cruz, y [Sí, eliminar] intentaba borrar un gasto que no existía. Además, los toques de la confirmación llegaban a la línea de debajo y abrían «Editar gasto».

- ✅ HECHO — Las líneas de reservas no llevan cruz.
- ✅ HECHO — En «Extras», [Sí, eliminar] borra «Cena», sale de las cuentas y la ventanita se cierra. Viajando solo ahora también pregunta antes de borrar.
- ✅ HECHO — La cruz solo la ve quien añadió el gasto o el administrador. Antes la veía también quien tiene «Puede editar».

## Pruebas

- `tsc` y `npm run build`: bien.
- `pruebaV123a` (nueva: cuentas y app, Roma y Lanzarote, «nuestra ruta» y «la hago yo»): 0 fallos.
- En 0 fallos: pruebaDestinos (215), pruebaJutrip (130), V111b, V113v, V113z, V120b, V120c, V120d, V120e, V120g, V121b, V122, Cuentas1, 10N3, 10N6, 10N7, 10N8, 10N10, 10N_presupuesto y Fase6y4_presupuesto.
- `pruebaCuentas3`: 1 fallo que ya estaba (la descarga al abrir pesa 384,6 KB; el tope es 340).
- Puestas al día por lo que pide esta tanda: 10N6 (los textos pasan a otro archivo) y 10N_presupuesto (la cruz y el permiso).

## Sección propuesta para CLAUDE.md

> ## V123a (Eric, 25-dic): el presupuesto
> - El gasto de una reserva es SIEMPRE copia de su precio: sin precio, a 0 o borrada, no hay gasto. De quien salió del viaje se conserva entre quién iba, nunca el importe (`conLoCongelado` + `precioDeAhora`).
> - La categoría sale de la reserva (`lib/lineasDelPresupuesto.ts`); «Extras» es solo lo apuntado con [Añadir gasto]. Dos bloques siempre: «Ruta» (sin cruz) y «Extras».
> - Tocar una línea de reserva abre `HojaPrecio` (`PrecioDeLaLinea`); sin permiso, bloqueada. La regla es `puedeCambiarElPrecio`.
> - La cruz de un gasto: solo quien lo añadió o el administrador. `pruebaV123a` lo vigila.

Las decisiones: `docs/dias/DECISIONES_V123a.md`.

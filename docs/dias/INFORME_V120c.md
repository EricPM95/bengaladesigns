# Informe V120c · Vuelos: los casos raros

## En pocas palabras
- Quien no va en tu vuelo ya se ve: tarjeta «Aún no tiene vuelo», pregunta «¿Vas en el mismo vuelo que ERIC?» y línea «Llega en otro vuelo».
- Quien compró su billete aparte se une sin mezclar dinero; si luego dices que lo pagaste tú, se suma solo.
- **No hay SQL que pegar en esta tanda.** (La 0102 de la V120b sigue siendo tuya.)
- No se ha usado el Supabase de verdad. Probado con Roma y Lanzarote, «nuestra ruta» y «la hago yo».
- La batería completa y `pruebaV36_cliente` NO se han pasado (van en la V120h).

Las dudas y decisiones: `docs/dias/DECISIONES_V120c.md`.

## Punto por punto

### 1. Ida y vuelta, y quién no tiene vuelo
- 👀 HECHO SIN VER EN PANTALLA — Ida y vuelta independientes; la vuelta nueva viene con los mismos de la ida (`LlegadaYVuelta.tsx`, `lib/vuelosDelGrupo.ts`).
- ✅ HECHO — Sin «+ Otro vuelo»; la tarjeta «PEPE · Aún no tiene vuelo de ida/vuelta» con [Va en este] y [+ Su vuelo] solo si alguien falta (`VuelosDelGrupo.tsx`).
- ✅ HECHO — [Va en este] lo mete en el vuelo y la tarjeta desaparece.
- ✅ HECHO — [+ Su vuelo]: la hoja vacía «Vuelo de ALI», solo ALI marcada. El bloque «VUELO DE ALI», visto con un vuelo puesto de prueba. 👀 El guardado desde esa hoja no se ha probado en pantalla.

### 2. «¿Vas en el mismo vuelo que ERIC?»
- ✅ HECHO — La tarjeta con su cara, el trayecto y [Sí] [No], encima del bloque vacío, con el mismo estilo que la otra y sin ✓.
- 👀 HECHO SIN VER EN PANTALLA — Una tarjeta por vuelo con sus caras, como mucho 2.
- 👀 HECHO SIN VER EN PANTALLA — Gana el primero que toca; en el otro móvil desaparece al sincronizar (no se puede probar con un solo móvil).
- ✅ HECHO — [No]: queda el bloque vacío y a ERIC se le quita «Aún no tiene vuelo». 👀 Quien va sin la app no tiene [No].
- 👀 HECHO SIN VER EN PANTALLA — Poner su vuelo sin contestar cuenta como [No]; si es el mismo de ERIC, entra en él.
- 👀 HECHO SIN VER EN PANTALLA — Igual en tren, bus y ferry (misma pieza, con su palabra).

### 3. Las líneas de «otro vuelo», con caras y en los dos sentidos
- ✅ HECHO — «Llega en otro vuelo · 09:30» con su cara, debajo de tu vuelo. 👀 «Sale en otro vuelo» en la vuelta. ❓ «Fiumicino» en vez de «FCO» (duda 5).
- ✅ HECHO — En los dos sentidos: ALI ve el suyo y la línea de ERIC.
- 👀 HECHO SIN VER EN PANTALLA — El QR desliza solo entre los de ese vuelo; cada vuelo, su gasto.

### 4. El billete leído manda (con pase)
- 👀 HECHO SIN VER EN PANTALLA — «Cambiado a Ciampino, como pone tu billete · Deshacer» al guardar lo leído; la ruta se adapta como hasta ahora con pase. Sin pase, cambiar a mano no adapta. ❓ Duda 2.
- 👀 HECHO SIN VER EN PANTALLA — El billete de otra persona que no coincide no cambia el vuelo del grupo: «¿ALI va en otro vuelo?», y queda apuntado que va en otro.

### 5. Si alguien se equivoca
- ✅ HECHO — Aviso con [Deshacer] al tocar [Sí] / [Va en este] («ALI va en tu vuelo»). 👀 El de [No].
- 👀 HECHO SIN VER EN PANTALLA — Marcar y desmarcar en «¿Quién va?»; manda lo último; sin «¿Estás seguro?».
- ✅ HECHO — Marcada por el administrador: entra sin pregunta y le llega «ERIC te ha añadido a su vuelo VY400» al abrir la app. 👀 La fila «TÚ · — · [+ Añadir]».

### 6. Caso 3 · Mismo vuelo, billete comprado aparte
- 👀 HECHO SIN VER EN PANTALLA — Los marcados son los del billete y su precio; el texto gris es el de la V120b.
- ✅ HECHO — Quien se une después entra sin mezclar dinero: «Ya vas en el vuelo de ERIC · Poner lo que te costó · Deshacer» → «¿Cuánto te costó tu billete?» → gasto suyo (cuenta comprobada: ERIC debe 2,50 € a ALI).
- 👀 HECHO SIN VER EN PANTALLA — El campo «Lo que te costó» en su «TU BILLETE», solo para quien se unió aparte.

### 7. Caso 4 · Marcar después a quien ya puso su precio
- ✅ HECHO — Al marcarla sale «¿Lo pagaste tú? · ALI ya puso lo que le costó su billete: 105 €» con [Sí, lo pagué yo] [No, lo pagó ALI].
- ✅ HECHO — [Sí]: la hoja pasa a 205, al guardar «Sumados los 105 € de ALI · Deshacer» y ALI te debe 102,50 € (cuenta conjunta). 👀 Amigos (105 €) y el aviso a ALI. ❓ Duda 4.
- 👀 HECHO SIN VER EN PANTALLA — [No]: ALI queda sin marcar y nada cambia.

### 8. Los avisos con «Deshacer»
- ✅ HECHO — Todos son el aviso de siempre (`UndoToast`), con un segundo botón cuando hace falta.

## Pruebas
- `tsc` y `npm run build`: bien.
- `pruebaV120c` (nueva; código y app con Roma y Lanzarote, «nuestra ruta» y «la hago yo»): 0 fallos.
- `pruebaDestinos`: 215 comprobaciones, 0 fallos. `pruebaJutrip`: 130, 0 fallos.
- Afectadas: `pruebaV120b` (app), `pruebaV111b`, `pruebaV113q`, `pruebaV113z`, `pruebaV119b`: 0 fallos.
- No se han pasado la batería completa ni `pruebaV36_cliente` (V120h).
- Consultas nuevas a Supabase: ninguna (se usan las filas que ya se bajaban). No se usó `PERMITIR_SUPABASE_REAL`.

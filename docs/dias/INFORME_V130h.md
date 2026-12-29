# Informe V130h · el presupuesto nuevo

Sin migración. Probado en Roma y Lanzarote, en «nuestra ruta» y «la hago yo», con el ejemplo del dibujo.

## Punto por punto

### 1. Nunca se nombra a quien mira
- ✅ HECHO — «Pagaste tú» / «Pagó ALI» en cada gasto; «PEPE te debe 110 €»; «Debes … a ALI»; en las listas y casillas de personas, la mía dice «TÚ». Los billetes aparte salen como «Tu billete», no «Billete de ERIC».

### 2. La línea de un gasto
- ✅ HECHO — nombre, debajo «200 € entre 4» y la pastilla; a la derecha, el importe. Icono según lo que es (coche, avión, cubiertos, cama…).
- ✅ HECHO — Mi cuenta: «Ruta · Lo que te toca de cada gasto» y «Extras», tu parte y el total de cada bloque.
- ✅ HECHO — Cuenta del grupo: total, barra, UNA fila «¿Quién debe a quién? · 5 pagos pendientes» (en verde «Estáis en paz»), «Ruta» y «Extras» con los importes enteros.
- ✅ HECHO — un gasto del grupo que es solo tuyo (la «Cena grupo» de 10 €) ya sale en Mi cuenta.

### 3. «¿Quién debe a quién?»
- ✅ HECHO — una fila por persona con su cara y el importe en rojo; a todo pagado, «está en paz».
- ✅ HECHO — fuera «Entra solo desde reservas» y [Para quién es].

### 4. La ficha de una persona
- ✅ HECHO — «Debe 135 € a 2 personas».
- ✅ HECHO — un bloque por persona («A TI» / «A ALI») con una sola lista; lo que pagó la otra persona resta con «−», al final; abajo «Total». [Ya está pagado] como estaba.

### 5. Las hojas de añadir
- ✅ HECHO — Mi cuenta: candado y «Solo lo ves tú»; sin la caja amarilla.
- ✅ HECHO — grupo: «Lo ve todo el grupo», «¿Para quién es?» con todos marcados, «¿Quién lo ha pagado?» (niños en gris); sin «Solo para algunos».
- ✅ HECHO — caras con el color de cada persona.
- ❓ DUDA — al escribir el precio en la hoja del grupo sigue saliendo la caja que dice cuánto toca a cada uno. El dibujo no la enseña, pero hacía algo útil y no la he quitado. ¿La quito?

### 6. Pruebas
- ✅ HECHO — `pruebaV130h` (nueva): 112 comprobaciones, 0 fallos (135 €, te deben 305 €, grupo 540 €, 5 pagos, ALI debe 85 €).
- ✅ HECHO — `pruebaV123a`, `pruebaV129n`, `pruebaV130g` y el repaso (32 puntos, 0 fallos).

## Pruebas pasadas
0 fallos: V130h, V123a, V129n, V124g, V120g, V120c, V121b, V122, V130g, V46, pruebaJutrip (130), pruebaDestinos (215), repaso (32), `tsc` y `npm run build` (324 KB; el tope es 340).

Varias pruebas antiguas pedían los textos de antes y las he puesto al día (V120g, V122, V123a, V123f, V124g, V129n).

`pruebaTanda10N3_cuentas` (muy antigua) busca «Entra solo desde reservas», que ya no existe: no la he puesto al día.

`pruebaV123f` sigue con fallos en la hoja del vuelo de RESERVAS (textos de «Tarjetas de embarque» y «Más datos»). No he tocado esa zona: es del primer Code.

El otro Code había tocado a la vez la ventana «Para quién es» del presupuesto (su V129w). Esa ventana desaparece con esta tanda, así que la he dejado fuera.

## Para volver a mirar en el repaso
- La pestaña oscura de los botones flotantes tapa a veces el total de «Extras» y la cruz de un gasto. No se mueve porque lo pide el prompt; se puede plegar con la flecha.
- Un pago parcial («me ha pagado 50 de 100») no tiene [Deshacer]: solo sale cuando está todo pagado. Ya pasaba antes.
- Las categorías no cambian: la cena cuenta como «Extras» en la barra, no como «Comida» (el dibujo pone «Comida»). ¿Quieres una categoría «Comida»?

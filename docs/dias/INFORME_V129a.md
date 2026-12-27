# Informe V129a · Un botón para subir, varias a la vez y el equipaje a la vista

No hace falta migración. Probado en el móvil de prueba (Chrome, 390 px), en Roma y Lanzarote, con nuestra ruta y «la hago yo», sin tocar Supabase de verdad.

## 1. El botón de abajo dice lo que falta
- Ninguna subida → ✅ HECHO — «Sube todas las tarjetas de embarque» (tarjeta del vuelo en RESERVAS).
- Faltan 2 o más → ✅ HECHO — «Faltan 2 tarjetas de embarque».
- Falta 1 → ✅ HECHO — «Falta la tarjeta de embarque de ABUELO». Si eres tú: «Falta tu tarjeta de embarque».
- Todas → ✅ HECHO — sin botón; el ✓ dorado del contador no se ha tocado.
- Línea gris «Desde aquí puedes subirlas todas de golpe.» → ✅ HECHO — bajo el botón, con 2 personas o más. En billetes dice «subirlos todos».
- Fuera la línea de dentro del desplegable → ✅ HECHO — también la igual de la hoja de entradas.
- Entradas → ✅ HECHO — «Sube todas las entradas» / «Faltan 2 entradas» / «Falta la entrada de ABUELO» con la misma línea. 👀 En excursiones está igual, sin mirar en pantalla.
- Tren, bus y ferry («billetes») → 👀 HECHO SIN VER EN PANTALLA.

## 2. El botón de abajo se ve siempre
- ✅ HECHO — con el desplegable abierto sale debajo de la lista de personas.

## 3. Elegir varios archivos de golpe
- Varias fotos o PDF desde el botón o desde una fila → ✅ HECHO — en vuelos, billetes y entradas. 👀 Falta que Eric lo pruebe en un iPhone y en un Android de verdad.
- Cada tarjeta a su persona por el nombre; las de nadie, el aviso de siempre → ✅ HECHO (mismo reparto que ya había). Un solo aviso: «2 tarjetas guardadas: …».
- Sin pase, gratis y sin contar lecturas → ✅ HECHO (solo se lee el código).
- En la hoja del vuelo (lápiz) el aviso dice «3 tarjetas puestas», porque ahí se guardan al pulsar [Guardar].

## 4. En RESERVAS, cada fila con [↑ Subir]
- Va directo a elegir el archivo, sin la hoja «Tu billete» → ✅ HECHO — en el vuelo y en las entradas (antes «+ Añadir»).
- Asiento y equipaje a mano desde el lápiz → ✅ HECHO (ya estaban en la fila de cada persona).
- Lo que solo se podía hacer en «Tu billete» → ✅ HECHO — «Va en brazos» (bebé) está ahora en el lápiz, en la fila del bebé. El coche del tren ya estaba en la fila de cada persona del lápiz. 👀 Sin ver en pantalla.
- Fila con tarjeta: tocar la ✓ para verla o cambiarla → ✅ HECHO — sin cambios.

## 5. El equipaje a la vista
- «Equipaje» en «Más datos», con «Ej. 1 maleta de 23 kg por persona» → ✅ HECHO — en la hoja del vuelo y en la tarjeta de RESERVAS. 👀 En tren, bus y ferry, sin mirar en pantalla.
- Lo rellena la lectura de la reserva (con pase) → 👀 HECHO SIN VER EN PANTALLA (hace falta leer un documento de verdad).
- Lo de cada persona sigue en su ⌄ y en su fila solo si es distinto → ✅ HECHO.
- Lo leído manda, con «Actualizado con el papel» → 👀 HECHO SIN VER EN PANTALLA.
- ❓ DUDA — en un vuelo apartado («VUELO DE …», alguien que va en otro) no sale la casilla «Equipaje» de toda la reserva. ¿La quieres también ahí?

## 6. Pruebas
- V127a y V127d al día → ✅ HECHO — pasan (68 y 24 comprobaciones, 0 fallos). También al día: V120e y V125e (texto «↥ Subir»), y pasan V120e, V121b, V124a, V124b, V125b, V125c, V125e, V126b, V127b, V127c, V128a y V128b. `tsc`, `npm run build` y `pruebaDestinos` bien.
- Prueba nueva → ✅ HECHO — `pruebaV129a`: 59 comprobaciones, 0 fallos.

# V125c · Tarjetas de embarque y subir la reserva con la ida puesta

## 1. HUECO: con la ida puesta no se puede subir la reserva
- ✅ HECHO · «+ Falta añadir la vuelta» abre la puerta [Subir reserva] / [Rellenar a mano]. En RESERVAS ya la abría en mi prueba; donde abría la hoja directamente era en el billete de DÍAS, y ahí [Rellenar a mano] además no hacía nada. Las dos cosas arregladas.
- ✅ HECHO · Dentro de la hoja, al cambiar un vuelo (tren, bus, ferry) ya puesto, arriba sale «Subir reserva» (con candado sin pase). Sin pase no se ha probado en pantalla el candado (👀).
- 👀 HECHO SIN VER EN PANTALLA · Una reserva con ida y vuelta rellena las dos (es la lectura de siempre; no he subido un PDF de ida y vuelta desde el enlace).

## 2. FALLO: al tocar el QR pequeño sale un QR diminuto
- ✅ HECHO · Ya estaba arreglado en la V125b; comprobado otra vez (`pruebaV125b_qr`, 45 sin fallos).

## 3. Tarjeta de alguien del viaje subida en el recuadro de otro
- ✅ HECHO · Va sola a su recuadro, con «Tarjeta de ALI guardada en su recuadro · Deshacer». «ALICIA GARCIA» es ALI (mismo nombre acortado, y solo si una persona lo cumple). El apellido solo no basta.
- ✅ HECHO · La pregunta «Esta tarjeta es de…, no de…» queda para nombres que no son de nadie o que no se saben.
- ✅ HECHO · Todo es por viaje: se compara con las personas de ese viaje y lo aprendido se guarda con el número del viaje, en el móvil.
- ❓ DUDA · Un viaje sin guardar en la nube no tiene número y compartiría lo aprendido con otro sin guardar. Con cuenta no pasa. ¿Lo dejo así?
- ❓ DUDA · Esto vale en los recuadros de la hoja y en la tarjeta grande. «Subir reserva» (un PDF con varios nombres) sigue preguntando como antes. ¿Quieres la misma regla ahí?

## 4. La tarjeta grande: todas las personas del vuelo
- ✅ HECHO · Una tarjeta por cada persona marcada, TÚ primero, deslizando, con puntitos. Arriba «Tu tarjeta de embarque · día» y el trayecto, como en el dibujo (fuera «N personas» y los nombres de abajo).
- ✅ HECHO · Quien no la tiene: «Aún sin tarjeta de embarque» y [Subir tarjeta de embarque] (en tren, bus o ferry, [Subir reserva]).
- ✅ HECHO · El número de vuelo, en mayúsculas.
- ✅ HECHO · Icono de ampliar abajo a la derecha: el QR en blanco, y un toque vuelve. Sale también en entradas y excursiones, que usan el mismo visor.
- ✅ HECHO · Con «Recomendar», el botón de otra persona sale apagado con «Necesitas permiso para editar».
- 👀 HECHO SIN VER EN PANTALLA · La misma tarjeta grande en HOY (llegada, vuelta y billete del día) y en DÍAS.
- ❌ NO HECHO · En los vuelos CON ESCALA sigue la tarjeta de antes (solo lo subido): cada vuelo de la escala guarda una sola tarjeta, no una por persona. Haría falta cambiar cómo se guardan.

## Pruebas
`pruebaV125c` (nueva): Chrome 70 y Safari (iPhone emulado) 38, 0 fallos. `pruebaV125a`, `V125b`, `V125b_qr`, `V125b_papelera`, `V123f`, `V120b`: 0 fallos. `pruebaDestinos`: 215, 0 fallos. `tsc` y `npm run build`: bien.

Sin migración.

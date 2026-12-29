# Informe V131b · Varias fotos, la alerta del papel, la red de seguridad y la batería

## 1. «Sube tu reserva» con varias fotos o archivos
- ✅ HECHO — El selector deja elegir varios en vuelo, tren, bus, ferry, hotel, coche, «otra» y las hojas de «Sube tu reserva».
- ✅ HECHO — Se ve igual: una miniatura, una papelera y el ojito (visto en el vuelo).
- ✅ HECHO — Al abrirlo, todos seguidos hacia abajo (visto en el vuelo).
- ✅ HECHO — Con pase, una sola lectura con todos (visto con 3 capturas y un lector de mentira).
- ✅ HECHO — Como mucho 10.
- ❓ DUDA — «Sube tus entradas» y «Sube tu reserva» de excursiones, el billete suelto y el del invitado se han dejado como estaban (ya admiten varios donde repartían QR). ¿Los quieres también en un solo documento?

## 2. Si el papel no cuadra en el día o la hora, se pregunta
- ✅ HECHO — Hoja «Tu reserva / Tu entrada dice otra…», con [No] y [Sí], sin X, sin tirador y sin cerrarse fuera (vista en el vuelo; hotel, entradas y excursiones, en el código).
- ✅ HECHO — Los textos de los ejemplos.
- ✅ HECHO — Con dos o más, una sola alerta con la lista.
- ✅ HECHO — Con [No] no sale nada; con [Sí] se cambia sin línea gris.
- ✅ HECHO — Fuera la línea naranja y [Es correcta]. También salía al «Guardarla igualmente» de una entrada con otra hora: fuera igualmente.
- ✅ HECHO — Terminal, asiento y embarque, como antes.
- ✅ HECHO — Diseño de mármol sin tirador.
- ✅ HECHO — Bajo las tarjetas solo se quedan los bloques de «¿Vas en los mismos vuelos…?» (no se han tocado).

## 3. La red de seguridad
- ✅ HECHO — 33 puntos «R-…» añadidos a `pruebaRepaso`.
- 👀 HECHO SIN VER EN PANTALLA — Cada punto se vigila con las comprobaciones que ya existían; no todo lo que dice su «DEBE SALIR» tiene comprobación propia (por ejemplo, los colores de las caras o el tope de 15 lecturas).

## 4. La batería completa
- ❌ NO HECHO — La paré a mitad: la tanda V131c dice que la pasa el segundo Code al final de la noche. Hasta parar: 19 bien y 3 con fallos (`pruebaTandaHOY1_B`; `pruebaV124b`, que sola da 0 fallos; `pruebaV108d`, 44 fallos, sin mirar).

## Comprobaciones
- Antes de subir: `pruebaRepaso` 65 puntos, `tsc`, `build` y `pruebaDestinos` en verde. Sin migración.

## Para volver a mirar en el repaso
- Subir varias capturas en vuelo y hotel; la alerta del papel en vuelo, hotel y entrada.

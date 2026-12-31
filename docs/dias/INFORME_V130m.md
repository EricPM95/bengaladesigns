# V130m · Personas del viaje, presupuesto y cabecera

Sin migración.

## Punto por punto

### 1. Personas del viaje
- ✅ HECHO — Fuera el lápiz de la derecha; la fila se toca para abrir su menú.
- ✅ HECHO — Ninguna edad a la vista: los niños nuevos se llaman «Niño», «Niño 2»; en los viajes ya creados se quita «(N años)» del nombre (se guarda solo al abrirlos). El resumen del formulario dice «2 niños», sin edades. La edad se sigue guardando por dentro.
- ✅ HECHO — Debajo del nombre, «Niño · Sus billetes los lleváis vosotros» (bebé y adulto, lo suyo); «Va sin la app», sola a la derecha. En el móvil de 390 px esa línea ocupa dos renglones: no cabe en uno con la etiqueta al lado.
- ✅ HECHO — «Añadir a alguien», donde estaba.

### 2. Presupuesto
- ✅ HECHO — La tarjeta de la Cuenta común, sin «Has pagado» ni «Te toca». Mi cuenta, igual.
- ✅ HECHO — El total de cada tipo, más grande y todos a la derecha en la misma columna.
- ✅ HECHO — Hoja de añadir gasto: fuera «10 € cada uno».
- 👀 HECHO SIN VER EN PANTALLA — «Quitar este gasto» abre la confirmación común de la app.

### 3. Cabecera
- ✅ HECHO — Cartera y campana más grandes (27 px).
- 👀 HECHO SIN VER EN PANTALLA — Que queden centradas con el avatar no lo he medido: mirarlo en el móvil.

### 4. Pruebas
- ✅ HECHO — `pruebaV130k` (88, 0 fallos), `pruebaV130l` (137, 0), `pruebaV130b` (0). Añadido a `pruebaRepaso`: ninguna edad en Personas y la Cuenta común sin «Has pagado / Te toca».
- ✅ HECHO — `pruebaRepaso`, `pruebaDestinos` (215, 0), `pruebaJutrip` (130, 0) y `npm run build`. En la pasada del repaso, de madrugada, fallaron varias pruebas de billetes; repetidas solas pasan todas con 0 fallos.
- ❓ DUDA — Los botones «Niño · 2 a 17 años» y «Bebé · menos de 2» de «¿Quién es?» los he dejado: explican cada opción, no dicen la edad de nadie. ¿Los quito?
- Aviso: entre las 00:00 y la 01:00 de España `pruebaV130l` falla en Lanzarote porque allí aún es el día anterior. No es de la app; se arregla en la V130r.

## Para volver a mirar en el repaso
- Personas del viaje (filas de quien va sin la app), tarjeta de arriba del Presupuesto y cabecera (cartera y campana).

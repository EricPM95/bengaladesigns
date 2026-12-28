# Informe V129w · Viaje compartido: lo que hace una persona lo ven todas

No hace falta migración.

## 1. «Quién va» en un solo sitio: manda la última acción
- **Coche:** ✅ HECHO — la causa era que el coche solo apuntaba cuándo se marcaba a alguien, no cuándo se desmarcaba; el «sí» de antes ganaba. Además, el lápiz enseña ahora lo mismo que la tarjeta. Probado en `pruebaV129w`.
- **Hoja de reparto de la cartera:** 👀 HECHO SIN VER EN PANTALLA — también apunta a quién se marca y a quién no.
- **Vuelo, tren, bus, ferry y hotel:** ya lo apuntaban; no los he cambiado. **Entradas y excursiones:** no los he cambiado.

## 2. Quitar a alguien reparte el dinero al momento
- **Coche:** 👀 HECHO SIN VER EN PANTALLA — al salir ALI de la lista del coche, el reparto la deja fuera. La prueba mira la lista, no la cartera.

## 3. Lo común se ve igual para todos los que van
- **Localizador y «Duración» del vuelo:** 👀 HECHO SIN VER EN PANTALLA — el localizador y el código del aeropuerto de fuera (con el que sale la duración) viajan en las filas. Solo rellenan lo que a cada persona le falta.
- **Nº de reserva del hotel:** 👀 HECHO SIN VER EN PANTALLA — si estaba solo en el móvil de quien lo puso, pasa a la reserva común al abrir RESERVAS en ese móvil.
- **Zona:** 👀 HECHO SIN VER EN PANTALLA — la zona elegida se ve con y sin pase.
- **Desplegable vacío:** va en la V129x §4.
- **Archivo de la reserva de hoteles y coches guardados antes de la V129o:** ❌ NO HECHO — no he mirado dónde quedó guardado el archivo antiguo. Mientras, volver a subirlo lo enseña a todos.

## 4. Entradas: «Tu grupo ya las tiene» no llega
- **La causa:** la entrada «solo para mí» de otra persona llega como sitio, día, hora y quién, y esa lista no la miraba. ✅ HECHO — probado en `pruebaV129w`.
- **Orden nuevo en Entradas** (Reservadas → Ya las tienes → Tu grupo ya las tiene → Por reservar → Solo por fuera): ✅ HECHO.
- **Orden en Excursiones:** ya iba Reservadas → las del grupo → el resto; sin cambios.
- ❓ DUDA — una excursión que otra persona compra solo para sí no llega a los demás (la base de datos solo manda las entradas). Para que salga haría falta una migración. ¿La hago?

## 5. El hotel se pierde al borrar, deshacer y volver a subir
- **Volver a subir marca a quien lo sube y entra en la misma reserva:** ✅ HECHO — probado en `pruebaV129w` (hoja del hotel con la reserva leída).
- **Nombre vacío al leer:** ✅ HECHO — se queda el nombre que había.
- **«Monti» sin nombre ni archivo tras [Deshacer]:** ❌ NO HECHO — no lo he reproducido. El [Deshacer] de la papelera desaparece en la V129x §1.

## 6. Volver a subir la reserva del vuelo no marca a ERIC
- ❓ DUDA — probado (ida borrada, ERIC con un «no voy» viejo, ALI sube el PDF) y ERIC vuelve a la ida, así que no he cambiado nada. Si te vuelve a pasar: ¿ERIC salía en gris o solo sin marcar?

## 7. El pase que se recuerda en el móvil
- 👀 HECHO SIN VER EN PANTALLA — se vuelve a preguntar al volver a la app (no solo al abrirla), como mucho una vez por minuto. Si no contesta, se queda lo que había.

## 8. Respuestas a tus dudas de la V129v
- **La misma frase en hotel, coche, entradas y excursiones:** 👀 HECHO SIN VER EN PANTALLA.
- **La pregunta en entradas nombra solo a quien compró:** 👀 HECHO SIN VER EN PANTALLA.

## 9. Pruebas
- `pruebaV129w` (nueva): ✅ 31 comprobaciones, 0 fallos. Roma y Lanzarote, «nuestra ruta» con pase y «la hago yo» sin pase. Casos 1, 4, 5 y 6 en pantalla (con dos cuentas simuladas) y el dato común del vuelo en código.
- `pruebaV129v` (45), `pruebaV129o` (187), `pruebaV129s` (199), `pruebaV129t` (51), `pruebaV129q` (14), `pruebaV129p` (12), `pruebaV129u` (68), `pruebaV129n` (40), `pruebaV125d` (41), `pruebaV127d` (24), `pruebaV120c`: ✅ 0 fallos.
- `pruebaRepaso`: ✅ 32 puntos; la primera pasada dio 2 fallos (un billete vacío que volvía tras [Solo el mío]); corregido y `pruebaV125d` repetida: 0 fallos.
- `pruebaV120d` y `pruebaV129b` fallan en comportamientos que cambiaron antes (V129u «Más datos» plegado y V129h sin pregunta): se miran tras la V129x.
- `tsc`, `npm run build`, `pruebaDestinos` (215): ✅.

## Para volver a mirar en el repaso
- Coche: quitar a ALI dos veces, y la cartera.
- Vuelo y hotel: localizador, duración, nº de reserva y zona en los dos aparatos.
- Entradas: la que añade ERIC solo para él, en el ordenador de ALI.
- Volver a subir el hotel tras [Solo el mío].
- Apagar «Sin pase (prueba)» y volver al móvil.

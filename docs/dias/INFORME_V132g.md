# V132g · Reservas: entradas, excursiones, actividades, Free Tour y «otra»

Resumen: §1 y §2 hechos sin ver en pantalla; §3 hecho en el código, sin ver; §4 a medias (solo pruebas sin navegador). Sin migración.

Marcas: ✅ hecho y comprobado · 👀 hecho sin ver en pantalla · ❌ no hecho · ❓ duda.

## Punto por punto

### 1. Entradas, excursiones, actividades y Free Tour
- 👀 Sin reserva subida: solo «Sube tu reserva», sin filas (V132c). Ahora «sin nada» es sin códigos y sin archivos.
- 👀 Un QR por persona: «Entradas · N de M», filas con QR y papelera, sin flecha, y la frase gris (V132c). Encima va «La reserva» con los archivos subidos.
- 👀 Un QR para todos: una fila con las caras, «N plazas» y el QR, sin papelera ni título (V132c). «La reserva» de encima es ahora el archivo con su nombre, ojo y papelera (`ReservasSubidas.tsx`). En una reserva guardada antes, sin archivo, sigue la fila con el código y la papelera.
- 👀 Free Tour u otra visita sin QR: «La reserva» y debajo solo las caras, también en la hoja. Sin ningún archivo subido siguen las filas por persona.
- 👀 Niños: «+ Añadir la suya», sin «Falta», fuera del contador (V132c).
- 👀 El adulto que no sale en el papel: [No] [Sí] y, con [Sí], su fila (V132c). Solo con pase.
- 👀 La papelera de una fila quita solo esa entrada, con confirmación y sin [Deshacer].
- 👀 «+ Subir otra reserva»: varios archivos guardados, cada uno con ojo y papelera (la papelera pregunta antes; sin [Deshacer]). Lo leído de cada uno reparte los códigos como desde una fila.
- ❌ «+ Subir otra reserva» en las tarjetas guardadas (fuera de la hoja): subir desde la tarjeta de una entrada o excursión sigue guardando solo el código, no el archivo.

### 2. «Otra» reserva, como una entrada
- 👀 Nombre, día, hora y lugar; [Cómo llegar] en la tarjeta guardada (V132c).
- 👀 Luego «¿Quién va?», «La reserva» con las reglas del punto 1 (`ReservaDeOtra.tsx`: filas por persona, niños, un QR para todos, nombres del papel, adulto que no sale, archivos), «Más datos» y el precio.
- ✅ El precio de «otra» va a «Extras»: no se ha tocado.
- ❓ Los rótulos son los de las entradas («Las entradas», «Entradas · N de M», «Tu entrada»), también en un tour en kayak. ¿Se quedan o ponemos «Las reservas»?
- ❓ Si el papel trae el precio y va menos gente de la que sale en él, en «otra» no se reparte el precio (en las entradas sí). ¿Lo quieres también?

### 3. La ficha › pestaña Entradas
- 👀 El hueco bajo «Entradas · 3 de 5»: el selector de archivos escondido dejaba 12 px de más; ya no ocupa sitio (`src/index.css`). No comparado a ojo con RESERVAS.
- 👀 Las actividades se piden al abrir la ficha, con pantalla de carga y nunca a medias (V132c), ahora también cuando ya hay una reserva («Otras formas de visitarlo»). Si no llegan en 60 s, se enseña lo que haya.
- ❓ En producción, ¿salen 4 del Coliseo y 4 del Vaticano? No se puede comprobar desde aquí. El servidor usa el Civitatis de pruebas (`sandbox`) salvo que `CIVITATIS_API_ENV=production`; el sandbox no responde de 2:00 a 7:00. No he abierto ningún `.env` ni tocado claves.

### 4. Pruebas
- ✅ `pruebaV132g` (lógica y lectura del código): 14 comprobaciones, 0 fallos. `pruebaV132c`: 19, 0 fallos. `tsc` bien.
- ❌ Con `10` a `14` de los documentos de prueba: sin probar (hace falta navegador, y en esta parte no se podía arrancar).
- ❌ En pantalla, Roma y Lanzarote, con y sin pase, familia con un niño: sin probar.
- ❌ Añadir a `pruebaRepaso`: no hecho.

## La pieza «+ Subir otra reserva» (para tren, bus y ferry)
```tsx
const archivos = useReservasSubidas('tren', refId)   // refId: el id de la reserva ('' si es nueva)
<ReservasSubidas uso={archivos} onElegir={(files) => { void archivos.anadir(files); /* y leer los códigos */ }} puedeAnadir={puede} />
// En el [Guardar] de la hoja:
archivos.guardar({ yoId, para: idsDeQuienVa, refDeLaReserva: reserva.id })
```
- Sin `onElegir`, solo guarda los archivos. Sin archivos, pinta solo el botón (si no lo quieres en E0, no la montes hasta que haya uno).
- Cada archivo es una fila de `documentos_de_entrada` con `ref_id` «papel:<refId>»; sin migración.
- Al borrar la reserva hay que quitar también las filas de `refDeArchivos(refId)` (`quitarFilasDeLaReserva` y `quitarVisita.ts` ya lo hacen para entradas y excursiones; en «otra», `OtrasReservas.tsx`). Para tren, bus y ferry, falta.

## Para volver a mirar en el repaso
- RESERVAS › entrada del Vaticano: sin nada; con 3 QR (10_…); con un bono (11_…); con un niño; «+ Subir otra reserva» dos veces, ojo y papelera de cada archivo.
- El PDF de Sant'Angelo (13_…) con pase: PEPE LOPEZ y la pregunta de quien no sale.
- Catacumbas (bono) y Free Tour sin QR.
- «Otra» nueva y ya guardada, solo y en familia, desde «Subir reserva» y a mano; que la tarjeta enseñe el QR; borrarla y [Deshacer].
- Ficha del Coliseo y del Vaticano › Entradas: la carga, las 4 actividades en producción y el hueco.
- Con dos cuentas: que el invitado vea los archivos de la reserva en la que va.

## Comprobaciones antes de subir
Después (con la V132h): `npm run build`, `pruebaRepaso`, `pruebaDestinos`, `pruebaJutrip` y `pruebaV36_servidor` pasadas. `pruebaV109c` no se ha pasado.

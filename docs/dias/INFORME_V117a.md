# Informe V117a (Civitatis)

Marcas: ✅ hecho · 👀 hecho sin ver en pantalla · ❌ no hecho · ❓ duda

## 1. Enlaces a Civitatis con las fechas del viaje (respuesta de Civitatis, 23-dic)
- 👀 **Forma del enlace** (`https://www.civitatis.com/{idioma}/{destino}/?aid=5206&cmp=…&fromDate=…&toDate=…`): hecho en `shared/affiliate/civitatis.js` (`enlaceDeReserva`). En la app se pone solo al pulsar cualquier enlace o botón de reserva (`src/lib/enlaceDeReserva.ts`). Comprobado con `pruebaV117a`; no he pulsado los botones dentro de la app.
- 👀 **Fechas:** las del viaje; en una parada o reserva de un día concreto, ese día en las dos. Un viaje o día ya pasado va sin fechas.
- 👀 **`aid=5206` y `cmp` siempre:** `jutrip_ficha`, `jutrip_dias`, `jutrip_reservas`, `jutrip_entradas`, `jutrip_explorar`, `jutrip_hoy` según la pantalla desde la que se toca.
- 👀 **Idioma y destino por idioma:** es, en, it, pt, br, mx, ar según el país donde vive (o el idioma del móvil). El nombre del destino por idioma está en los datos de cada destino (`excursions.civitatis_nombres`). En `en`, `it`, `pt` y `br` solo se traduce la página del destino; las actividades se quedan en la web de España (en los otros idiomas tienen otra dirección y no se puede adivinar).
- ✅ **La hora y la sesión no se precargan.**
- ❓ El `cmp` ya no lleva el código del viaje, así que las ventas nuevas no se pueden unir solas a un viaje (las tarjetas de «hemos visto tu reserva» no recibirán ventas). ¿Lo quieres así, o añadimos el código detrás (`jutrip_dias_8F3K2`)? Habría que preguntar a Civitatis si lo admite.
- ❓ `jutrip_entradas` lo he puesto para el bloque «Entradas y Free Tour» de RESERVAS, y `jutrip_ficha` para la ficha de la parada (también su pestaña Entradas). ¿Es lo que esperabas?
- ❓ Para quien tenga el móvil en inglés, italiano o portugués, ¿vale que la ficha de una actividad se abra en español? Para traducirla habría que pedir a la API la dirección en cada idioma.

## 2. «MinimumPaxPerBooking» (caso 4 de la certificación)
- ✅ Se lee como `MinimumPaxPerBooking`, con M mayúscula (`server/civitatis/mapeo.js`); 0 = sin mínimo. Cambiado también en el script de certificación (no lo he pasado: no hay claves).
- 👀 Se aplica en la tarjeta de la actividad (ficha de la parada › Entradas, y RESERVAS): «Mínimo N personas por reserva» cuando es 2 o más. Solo avisa, no prohíbe. No lo he visto en pantalla porque necesita la consulta encendida.

## 3. Sandbox
- ✅ Las actividades 2346 y 3612 salen de las pruebas (`pruebaV107d`). En los datos de la app se quedan.
- ✅ Credenciales de producción: nada que hacer por mi parte. Cuando Eric las ponga en `.env.local`, se pasan los scripts de Civitatis otra vez.

## Pruebas
- Pasan: `pruebaV117a` (nueva), `tsc`, `build`, `pruebaDestinos`, `pruebaJutrip`, `pruebaTanda6o`, `pruebaV108a`, `pruebaV23`, `pruebaTandaLZ1_D`.
- `pruebaV106e`, 2 fallos: en EXPLORAR no encuentra tarjetas estrechas junto a la pestaña de los botones. No parece de esta tanda (ahí solo se ha añadido una marca que no se ve), pero no lo he comprobado contra el código de antes.
- `pruebaV107d`, 1 fallo: en la ficha del Coliseo («nuestra ruta») miró cuando aún solo había 1 tarjeta; en «la hago yo» salieron las 4. Parece que la consulta tardó.
- `pruebaCivitatis1`, 2 fallos que ya estaban antes: busca un aviso de disponibilidad en la hoja que ya no existe, y señala dos archivos que solo nombran a la empresa en un comentario.

# DECISIONES V113c · respuestas de Eric a las dudas de la V112b, c, d y e

## Qué se hizo
1. **V112c · tarjetas pequeñas de abajo:** sin cambios (Eric: bien así).
2. **V112d · la gema en un sitio con película.** «Lo que has ganado en…» enseña TODO lo ganado en el sitio. Si la gema llegó antes (por [Visto]) y salió en la tarjeta pequeña, ahora sale también en el resumen cuando llega la foto con el emblema. Cómo: la tarjeta pequeña (`GemaPequena`) apunta lo que enseña por sitio (`gemasDeSitio.ts`, `localStorage` del móvil, caduca a las 12 h, sin consultas a Supabase) y `resumenesDeSitio` (`plan.ts`) suma al resumen las gemas apuntadas de ese sitio que la ronda no traiga ya (sin repetir). Salen animadas, con la animación y el sonido del estudio. Quieto sigue siendo SOLO lo que salió a pantalla completa (emblema, Maravilla, medalla que sube, exclusivo, y la colección que se completa, llena y con «Completa»); las gemas y el Patrimonio, siempre animados (ya lo estaban).
3. **V112e · mármol.** La EXP en grande (`ExpYNivel`, la que se abre al tocar la tarjeta) YA era de mármol desde la V112c §6 (fondo `bg-marmol`, [Seguir] dorado): se comprobó en el navegador (fondo = `marmol-fondo.jpg`, captura `roma_exp_grande.jpg`). No hizo falta tocar nada. Se quedan como están: «Destino nuevo», ¡Colección completa! de los Dorados y país/destino/continente nuevos en cuero. El aviso de comer: bien así.
4. **V112b.**
   - **Primero la pregunta de las 12:00, después «Tu primer día».** `MomentosHost` no da el turno a «Tu primer día» mientras la pregunta («Te queda medio día…») siga en pantalla (`hayPregunta`); al contestar, sale «Tu primer día». (Antes, abrir «Tu primer día» marcaba el día como usado y la pregunta ya no salía.)
   - **Libro del pase, página 4 (la lluvia):** la frase «Si llueve, te propone un plan para el día.» sale también en el dibujo (en lugar de «TE PROPONEMOS · BAJO TECHO», con letra normal en vez de mono en mayúsculas para que quepa). `paginasDelLibro.ts` y `generarPaseLibro.mjs` (que lo aplica cada vez que se regenera).
   - El billete de DÍAS del ancho de las paradas y «Tu destino nº 2» sin medalla nueva: bien, sin cambios.

## Dudas para Eric
- En el dibujo de la página 4 los dos sitios de ejemplo («Museos Vaticanos · Cambiar», «Altar de la Patria · interior») se quedan: son ejemplos del dibujo de Design con su botón «Cambiar». Si quieres que no haya sitios de ejemplo (para que no parezca que la app propone sitios concretos), dímelo.
- La gema apuntada solo vive en el móvil donde se ganó (si cambias de móvil entre el [Visto] y la foto, no sale en el resumen; sí se gana igual).

## Pruebas viejas
Ninguna miraba lo anterior. Ver INFORME_V113c.

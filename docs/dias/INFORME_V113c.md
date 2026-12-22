# INFORME V113c · respuestas a las dudas de la V112

En palabras sencillas.

## Qué se ha hecho
1. **Tarjetas pequeñas de abajo (V112c):** nada que tocar, quedan como están.
2. **La gema en un sitio con película (V112d):** «Lo que has ganado en el Coliseo» ya enseña también la gema que salió antes en la tarjeta pequeña (por [Visto], antes de la foto). La tarjeta pequeña apunta en el móvil lo que enseña; al llegar el emblema, el resumen la suma (sin repetirla) y sale animada, con su sonido del estudio. Quieto solo queda lo que salió a pantalla completa; gemas y Patrimonio, siempre animados.
3. **Mármol (V112e):** la EXP en grande ya era de mármol (desde la V112c); se ha comprobado con captura. «Destino nuevo», ¡Colección completa! de los Dorados y país/destino/continente nuevos siguen como están.
4. **V112b:** si coinciden la pregunta de las 12:00 y «Tu primer día», sale primero la pregunta y después «Tu primer día». En el libro del pase, página 4, la frase «Si llueve, te propone un plan para el día.» sale también en el dibujo.
5. **Comprobado:** Coliseo con [Visto] antes de la foto, gema abajo y luego en el resumen la misma gema animada (capturas en `docs/dias/V113c_capturas/`: `roma.jpg`, `roma_mano.jpg`, `lanzarote.jpg`, `roma_exp_grande.jpg`).

## Pruebas (resultados reales)
- `tsc` limpio y `npm run build` limpio.
- `pruebaV113c` (nueva): 11 puras + 13 de Roma (nuestra ruta y «la hago yo») + 3 de Lanzarote, 0 fallos.
- `pruebaJutrip` 130/0, `pruebaV112d` 95/0, `pruebaV112c` 84/0, `pruebaV91` 102/0, `pruebaV111i` (libro del pase) 440/0.
- `pruebaDestinos` roma 104/0; lanza 104 comprobaciones, 0 fallos.
- No pasadas: el resto de la batería (no se pide).

## Migración
Ninguna. Supabase real: no se usó. Sin consultas nuevas a Supabase (lo apuntado vive en el móvil).

## Dudas para Eric
Ver `docs/dias/DECISIONES_V113c.md` (los dos sitios de ejemplo del dibujo de la lluvia, y que la gema apuntada solo vive en el móvil donde se ganó).

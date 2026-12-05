# V95c · Decisiones y fuentes (5-dic)

Los Dorados que faltaban (la Veleta de Arrieta y las dos fotos de Eric) y los avisos del tiempo fuera del tope. Sin migración y sin consultas nuevas a Supabase (la foto viaja en las respuestas que ya había, desde los datos fijos).

## 1. Para que decidas
1. **«Foto: Eric Peña · con permiso para Jutrip».** Lo he puesto como pedía el encargo (autor Eric Peña, con permiso para Jutrip), en la pantalla del Dorado, en las dos fichas y en «Créditos» › «Fotos cedidas». Una regla antigua (6z6e, en `src/lib/creditos.ts`) decía que las fotos tuyas no llevan crédito. Si prefieres que estas tampoco, se quita.
2. **La foto del Abate Luigi es pequeña** (436 x 704). Se ve bien en el cuadrito y en las fichas. Si tienes el original más grande, pásamelo.
3. **Veleta, el año:** casi todas las fuentes dicen 1990; un artículo de septiembre de 2025 dice 1992. He puesto 1990.
4. **El dibujo de la Veleta** (el escudo, de la V95a): la cola de la izquierda llega a tocar el borde del escudo. No lo he cambiado porque no lo pedía el encargo; ahora se ve por primera vez.

## 2. La Veleta de Arrieta
- En la V95a quedó fuera porque se dañó hacia el 30-sep-2025 y no había noticia de arreglo. Tú la viste puesta en noviembre de 2026: se ha quitado la marca de pendiente. Ya sale, se gana y completa la colección con 5.
- Texto: «Fue el primer juguete del viento que se puso en la isla: en 1990, César Manrique levantó en Arrieta esta gran veleta roja de hierro, que gira despacio y señala la dirección del viento. A construirla le ayudó el soldador Salvador Hernández.»
- «Dónde está»: «En la rotonda de entrada a Arrieta (municipio de Haría).» Coordenadas 29.13343, -13.464463 (OpenStreetMap, las mismas de la V95a).
- La foto sigue siendo la libre que ya estaba (H. Zell, CC BY-SA 3.0). Su trofeo quieto en el mapa es el escudo, como los otros Dorados. La hoja `V95b_TROFEOS.html` y la `V95a_DORADOS_FOTOS.html` se han puesto al día.

Fuentes:
- Fue el primero de la isla (1990): https://lanzaroteinformation.co.uk/manrique-wind-toys/ · https://www.livinglanzarote.com/es/2026/11/07/juguetes-del-viento-cesar-manrique-lanzarote-donde-verlos/ · https://gazettelife.com/news/arrieta-wind-toy-returns/ (de esta no se usa su frase de que fue el único que Manrique vio: no es cierta)
- 1990 y el soldador Salvador Hernández: https://ociolanzarote.com/vuelve-arrieta-juguete-viento-veleta-cesar-manrique · https://www.biosferadigital.com/articulo/sin-categoria/juguete-viento-veleta-manrique-vuelve-arrieta-restauracion/20180216143623077926.html · https://www.lavozdelanzarote.com/actualidad/politica/arrieta-recupera-su-juguete-del-viento-de-cesar-manrique-totalmente-restaurado_124702_102.html
- La que dice 1992: https://gazettelife.com/news/cesar-manriques-arrieta-wind-toy-returns/
- Coordenadas: https://www.openstreetmap.org/node/13190397498
- Foto: https://commons.wikimedia.org/wiki/File:Wind_Toy_-_C%C3%A9sar_Manrique_-_Arrieta.jpg

## 3. Tus dos fotos
- Miradas sus propiedades: no llevan datos de cámara, ni lugar, ni nombre de otro autor ni derechos de terceros. Las dos traían un sello de procedencia (C2PA) de «Anthropic Files», que dice que Claude entregó el archivo y que pudo crearlo o cambiarlo; no dice quién la hizo. Se añade al pasar por Claude. Las copias de la app van sin ningún dato.
- Guardadas en `public/fotos/dorados/`: `abate_luigi_eric.jpg` (436 x 704) y `robalo.jpg` (900 x 1200). La del Abate lleva nombre nuevo porque la app guarda las fotos un año: con el nombre viejo, quien ya la vio seguiría viendo la de 2005. La de 2005 se ha borrado y su crédito (Lalupa) también.
- Para que no se corten: en el cuadrito de «¡Has encontrado un Dorado!» cada una se encuadra hacia arriba; en las fichas se ve entera.
- La ficha en grande y la ficha del mapa de un Dorado no tenían foto: se les ha puesto (a todos los Dorados que tienen foto), debajo del nombre, con su autor. En el mapa, la chincheta sigue siendo el escudo quieto. En la ficha en grande, [Compartir] puede pedir deslizar un poco.
- Los textos de Pasquino y Madama Lucrezia no se han tocado.

## 4. Los avisos del tiempo y el tope
- Lluvia, nubes, viento y calor ya no miran el tope ni gastan sitio. Siguen en su zona, de uno en uno, y cada uno una vez (su cruz).
- Las notificaciones del móvil sobre el tiempo no se han tocado.
- Solo el día que se actualice: un aviso del tiempo que ya hubiera salido antes de actualizar puede seguir contando ese día.
- La guía nueva está en `docs/GUIA_DEL_COMPANERO.md` (solo cambia la línea del §1.9).

## 5. Pruebas puestas al día
- `pruebaV95a`: contaba la Veleta como pendiente (4 Dorados) y pedía enlace de Commons a todas las fotos. Ahora cuenta 5 y admite las tuyas.

## Después de la tanda (Eric, 5-dic): fuera la línea de crédito de sus fotos
- El Abate Luigi y El Róbalo ya no dicen «Foto: Eric Peña · con permiso para Jutrip» en la pantalla del Dorado, en la ficha en grande ni en la ficha del mapa.
- Por la misma regla (6z6e), tampoco salen en «Créditos»: se quita el apartado «Fotos cedidas», que solo tenía esas dos.
- Los datos siguen guardando autor y permiso. Las fotos de Wikimedia Commons llevan su crédito como siempre.

# V116a · Informe (23-dic)

Marcas: ✅ hecho · 👀 hecho sin ver en pantalla · ❌ no hecho · ❓ duda. «Visto en pantalla» = en el Chrome de prueba a tamaño de móvil (390 px), no en un móvil de verdad.

**Migración:** no hace falta ninguna. (Sigue pendiente de pegar la 0100 de la V115b.)

## 1. Mis viajes: el «+» dorado también sobre las fotos
- ✅ Perfil › Mis viajes: el mismo «+» dorado sobre la foto (o las dos), en la misma esquina y del mismo tamaño que sin fotos. Sale desde el primer día del viaje (punto 2).

## 2. Añadir fotos desde el viaje del Perfil (y desde cuándo)
- ✅ El «+» (o las fotos) de la tarjeta abre el álbum directamente; el bloque «Álbum» también. Dentro, [+ Añadir fotos] sube de la galería: en «Ver todas» va a «Sin lugar»; en «Ver por lugar» se puede añadir a cualquier parada («+ Añadir fotos en otra parada»). No he subido una foto de verdad en la prueba.
- ✅ Desde el primer día, durante y después. Antes del viaje no salen ni el «+» ni [+ Añadir fotos], y el álbum vacío dice «Tus fotos del viaje saldrán aquí».
- ✅ Al tocar un viaje en «Mis viajes» se abre su página con [Abrir el viaje], [Ver el resumen del viaje], «Álbum» y «Tu viaje en el mapa», uno al lado del otro como en el dibujo. La V115b lo tenía hecho, pero desde «Mis viajes» no se llegaba.
- ❓ En el bloque «Álbum» pone «+ Añadir fotos» solo cuando está vacío; con fotos pone «12 fotos», como en el dibujo, y el botón está dentro del álbum. ¿Quieres el botón también a la vista en el bloque cuando ya hay fotos?

## 3. «¿A dónde te apetece ir?» con 2 viajes al mismo destino
- ✅ Hoja del destino con 2 o más viajes: «Tienes N viajes a X», una fila por viaje con sus fechas y su flecha (el que está en curso o el próximo, primero), y debajo [Ver destino] y [+ Otro viaje]. Fuera la línea gris. Con un solo viaje, como antes. Si ya has estado en el destino, el botón blanco es [Ver mis logros], como antes.
- ✅ «LO QUE TE PUEDES LLEVAR»: cuarta caja con un «?», las cuatro en una fila y del mismo tamaño.
- ✅ Copiado del dibujo (captura 02). El botón dice «+ Otro viaje», como en el dibujo (el texto del punto decía «+ Otro viaje a Roma»).

## 4. «Añadir a alguien» › «Invitar al viaje»: no volver a la misma pantalla
- 👀 «Invitar al viaje» abre directamente el «Compartir» del móvil, sin cerrar «Personas del viaje» y sin pantalla intermedia. El Chrome de prueba no tiene «Compartir» ni puede crear invitaciones (no toca Supabase): pruébalo en tu móvil.
- 👀 Los [Invitar] de cada fila hacen lo mismo, con el enlace de esa persona. En iPhone, si la conexión va lenta al crear ese enlace, el móvil puede no abrir «Compartir»: entonces se copia el enlace o sale la hoja de antes. Mira que se abra a la primera.
- ❓ Has puesto dos textos distintos: «Te invito a mi viaje a Roma · 24–27 dic» (punto 4) y «Te invito a mi viaje a Roma 🇮🇹» (punto 5). He puesto el del punto 5; las fechas ya van en la tarjeta. ¿Vale?

## 5. La vista previa del enlace de invitación
- 👀 El enlace es `jutrip.app/i/CÓDIGO` y el servidor devuelve la tarjeta: imagen 1200 × 630 con la foto del destino, su nombre, las fechas en dorado y «JUTRIP», y el título «Eric te invita a su viaje a Roma». Probado aquí con Roma y Lanzarote; falta ver que sale en WhatsApp con la app ya publicada (mándate un enlace NUEVO).
- ✅ Se hace para cada viaje, con el nombre de pila de quien invita, el destino y las fechas; ningún otro dato. Un código anulado o que no existe enseña una tarjeta genérica.
- ✅ Texto al compartir: «Te invito a mi viaje a Roma 🇮🇹» + el enlace. Los enlaces ya enviados (`?invitacion=`) siguen valiendo, pero no enseñan tarjeta.

## Pruebas
`tsc` y `npm run build`: bien. Batería completa: no.

- En 0 fallos: `pruebaV116a` (nueva, 19), `pruebaV116a_app` (nueva, Roma y Lanzarote), `pruebaDestinos` (215), `pruebaJutrip` (130), `pruebaV36_cliente`, `pruebaV36B`, `pruebaV32`, `pruebaV115b`, `pruebaV115b_app`, `pruebaV113l` (la parte del Perfil, tras ponerla al día).
- Con fallos que ya estaban o que no son de esta tanda:
  - `pruebaCuentas1` (1): pide fotos a 2.500 px; la V115b las subió a 3.500.
  - `pruebaV109a` (2): espera el aviso «Viaje eliminado», que se quitó en la V113y. Lo demás, en 0 tras ponerla al día.
  - `pruebaTanda10N_compartir` (2): «Viaje de Eric» y el orden de la tarjeta de RUTA; no he tocado esa tarjeta.
- Sin pasar: `pruebaV12`, `pruebaV8`, `pruebaV39_bola` y otras antiguas del Perfil que abrían la ruta al tocar un viaje; puede que alguna falle por eso (ver decisión 1).

## Para Eric
1. Manda una invitación nueva por WhatsApp y mira la tarjeta.
2. Prueba [Invitar] en el iPhone.
3. Contesta las dos dudas. Las decisiones están en `DECISIONES_V116a.md`.

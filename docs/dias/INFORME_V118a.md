# V118a · Informe

**En pocas palabras:** la página de un viaje de «Mis viajes» está rehecha como el dibujo, y la tarjeta enseña una sola foto redonda junto a la copa. Sin migración y sin consultas nuevas.

Visto en pantalla con `pruebaV118a` (Roma y Lanzarote, nuestra ruta y «la hago yo», a 390 y 360 px).

## 1. Mis viajes › un viaje: «Álbum» y «Tu viaje en el mapa» solo cuando tienen algo

- ✅ HECHO — **Cada bloque sale solo con contenido** («Álbum» con 1 foto del viaje; el mapa con 1 parada hecha de un día acabado; se va construyendo día a día). `PaginaDelViaje.tsx`.
- ✅ HECHO — **Antes del viaje no sale ninguno; con uno solo, a todo el ancho.**
- ✅ HECHO — **Todos los destinos.** ❓ DUDA — **Sin pase**, en el mapa solo cuentan las paradas con foto (regla de la V115b: sin pase no hay HOY). Tampoco cuentan las vistas el día de prueba. ¿Lo dejamos así?
- ✅ HECHO — **[Ver el resumen del viaje] solo con el viaje acabado** (regla de la V117b).
- ✅ HECHO — **Cabecera:** foto del destino, etiqueta («Faltan 3 días» / «HOY · Día 1 de 6» / «✓ Viaje hecho»), nombre, fechas y, pegado, el botón principal ([Abrir el viaje] azul noche o el resumen dorado). Sin flecha «›» en los botones.
- ✅ HECHO — **«Aquí irán las fotos de tu viaje y tu ruta en el mapa.»** antes y durante mientras no haya fotos; sin botón.
- ✅ HECHO — **Álbum:** 1 foto grande, 2 iguales, 3 o más como en el dibujo; «Álbum · N fotos ›».
- ✅ HECHO — **Álbum y «En el mapa»** («6 días · 18 paradas»): lado a lado y del mismo alto, o uno a todo el ancho. 👀 En las capturas el mapa de prueba es un solo punto (los datos de prueba ponen todas las paradas en el mismo sitio): el recorrido dibujado no lo he visto aquí.
- ✅ HECHO — **Después:** [Abrir el viaje] debajo, solo borde.
- ✅ HECHO — **«Tus días» en 2 columnas** en los tres momentos; tocar un día abre DÍAS en ese día.
- 👀 HECHO SIN VER EN PANTALLA — La página **sin los logros encendidos** (`FichaDeViaje.tsx`) usa la misma pieza; la prueba solo recorre la de con logros.

## 2. Tarjeta de Mis viajes: álbum + copa/medalla en la misma fila

- ✅ HECHO — **Botón del álbum:** sin fotos, la galería con «+» dorado; con fotos, solo la última en redondo con el mismo «+». `TarjetaDeViaje.tsx`.
- ✅ HECHO — **La copa o la medalla, al lado**, solo en viajes acabados; abre el resumen.
- ✅ HECHO — **La copa con el mismo círculo** que el álbum (tamaño, fondo, contorno y color). 👀 Con medalla ganada sale la medalla en el mismo círculo: no la he visto en pantalla.
- ❓ DUDA — Con dos viajes o más, los dos círculos van juntos en su fila, **debajo** de «6 días · 18 paradas» (como ya estaba desde la V113y). Con un solo viaje va todo en una fila. ¿Te vale?
- ✅ HECHO — **Fuera «Lo que ganaste en este viaje»** de la página.

## Dudas
1. ❓ Mantengo el «+» dorado del bloque «Álbum» (lo pediste en la V117b). Después del viaje hay entonces dos cosas doradas: el botón del resumen y ese «+». ¿Lo quito?
2. ❓ Sin fotos ya no hay «+ Añadir fotos» en la página (se añaden desde el «+» de la tarjeta). ¿Vale?
3. ❓ Durante el viaje, con paradas hechas pero sin fotos, salen la tarjeta «Aquí irán…» y el mapa a la vez (he seguido el texto al pie de la letra). ¿Vale?

Lo quitado y lo mantenido, en `docs/dias/DECISIONES_V118a.md`.

## Migración
Ninguna.

## Pruebas
- tsc y npm run build: bien.
- En 0 fallos: pruebaV118a (nueva, 144), pruebaDestinos (215), pruebaJutrip (130), pruebaV113l (38), pruebaV93c (120), pruebaV115b y _app, pruebaV116a y _app, pruebaV117b (33), pruebaV117c (17), pruebaV36_cliente (33), pruebaV36B (41).
- Con fallos en cosas que esta tanda no toca:
  - pruebaV86: 2 (el resumen a las 2 h del vuelo; parece una comprobación vieja, anterior a la regla de la V117b).
  - pruebaV36C: 1 (tres tarjetas del estudio de sonidos enseñan lo mismo).
  - pruebaV36_servidor: 1 (las tareas programadas de vercel.json).
- Puestas al día porque miraban la página o la tarjeta de antes: pruebaV86, pruebaV113l y pruebaV116a_app.
- La batería completa no se ha pasado (va al final de las 4 tandas).
- El api-server no se ha reiniciado: no se ha cambiado nada en server/ ni en data/.

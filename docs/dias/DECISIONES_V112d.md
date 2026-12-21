# DECISIONES V112d (HOY con menos pantallas, 2.ª parte: la película y «Lo que has ganado en…»)

## Qué se hizo
- **Parada con película** (la que tiene emblema oculto): película → grandes momentos (maravilla nueva, final de las 7, ¡Colección completa!, medalla que sube, Dorados, exclusivos) → **«Lo que has ganado en…» SIEMPRE**, el último. Las gemas de esa parada y el Patrimonio ya NO tienen pantalla propia: van dentro.
- **Parada sin película:** sin resumen. La gema sigue como tarjeta pequeña de abajo (V112c).
- **«Lo que has ganado en…»** (Design 01, 02, 03): mármol, foto del sitio en círculo, bloques que entran de uno en uno (emblema · gema con sus colecciones · maravilla · Patrimonio · medalla), [Seguir] dorado fijo abajo con un degradado de mármol detrás; si no cabe, se desliza y baja sola al último bloque. Cada colección de la gema usa la animación del estudio «Gema que entra en su círculo» y su sonido; una que se completa sale quieta, llena y con «Completa». Las etiquetas «QUIETO · YA SALIÓ» y «ANIMADO» NO salen.
- **La moneda de «Una maravilla nueva» gira antes de colocarse:** la keyframe `m7Join` daba 720° en el mismo tiempo (dos vueltas muy rápidas, que se ven como «directa»); ahora 360° (una vuelta clara). Se midió con fotogramas seguidos: la moneda baja girando y se coloca.

## Archivos tocados (para la V112e, que pasa los grandes momentos a mármol)
- NUEVO `src/components/logros/momentos/LoQueHasGanado.tsx` (la pantalla; ya en mármol).
- `src/components/logros/momentos/plan.ts` (orden y qué va dentro; `hayPelicula`; `resumenesDeSitio`).
- `src/components/logros/momentos/pantallas.tsx` (`PantallaResumenSitio` ahora solo envuelve `LoQueHasGanado`; `NOMBRES_SELLO` exportado y con Lanzarote).
- `src/components/logros/dibujos/MedallaSiete.tsx` + `MedallaSiete.css` + `index.tsx` (moneda destacada y giro).
- `src/components/logros/momentos/demoMomentos.ts` (`serieLoGanado` para pruebas y capturas; el emblema y la maravilla del Coliseo llevan `sitio`).
- `src/lib/sonidos/estudio.ts` (las 3 tarjetas de emblema del estudio llevan `soloPantalla: 'emblema'` para que el estudio enseñe solo la película, como antes).
- Pruebas: `pruebaV112d` (nueva), `pruebaV91` y `pruebaV36C` (ajustadas).
- **Fondos:** NO se ha cambiado el fondo de ninguna pantalla existente. Los grandes momentos (maravilla nueva, medalla, colección completa, Dorados, exclusivos) siguen en su fondo; la V112e los pasa a mármol.

## Decisiones y dudas para Eric
1. **«¡Eh! Aquí hay algo… · Descubrirlo» (captura 09) se queda** en la web. En la app de las tiendas se quitará y la película saldrá directa (apuntado; sin tocar). La hoja «¡Aquí se esconde un Emblema Oculto!» sigue en azul noche.
2. **Título y subtítulo del emblema:** el título usa el nombre del sitio (el catálogo: «Coliseo», «Panteón») y la línea de abajo la frase del emblema («Una maravilla del mundo»). El Patrimonio no trae su sitio en el servidor: va con el primer emblema de la ronda.
3. **Una gema que llega ANTES de la foto** (por [Visto], sin emblema todavía) sale como tarjeta pequeña de abajo (V112c): solo se ve el resumen si en la misma respuesta viene el emblema. Si Eric prefiere que esa gema espere a la foto en los sitios con emblema, es otra tanda (cambia cuándo se enseña la gema en `VistoFlujo`).
4. **El tipo de momento sigue llamándose `resumen_sitio`** (no se renombra: el estudio de sonidos guarda su sonido y animación con ese id). Su tarjeta del estudio y su texto de ayuda dicen aún «Resumen del sitio»; el viajero no los ve.
5. **Lanzarote:** igual que Roma (Montañas del Fuego: emblema + 2 colecciones); no tiene maravilla del mundo ni Patrimonio en esa parada, así que esos bloques no salen.
6. Sin migración. Sin tabla nueva. Sin consulta nueva a Supabase (la foto del sitio sale de la parada de la ruta y de `/api/place-photo`, el servidor propio). Supabase real: no se usó.

## Pruebas viejas que se ajustaron
- `pruebaV91`: el orden esperado (el resumen va el último; gemas y Patrimonio dentro), «sin película no hay resumen» (aunque haya maravilla) y la parte de pantallas (ya no enseña el resumen viejo `data-resumen-*`; eso lo vigila `pruebaV112d`).
- `pruebaV36C`: los planes de emblema ahora acaban en `resumen_sitio`; las tarjetas de emblema del estudio llevan `soloPantalla`, así que enseñan solo la película.

## EXTRA (pruebas rotas de antes): ver INFORME_V112d.md

## Las 4 pruebas rotas de antes (EXTRA)
- `pruebaV95a` · `ficha-sin-donde`: **era un fallo de la APP** (lo habría visto el viajero). En la página de un destino, si acabas de encontrar un Dorado y lo ganado guardado es de antes, tocar ese Dorado no abría nada (la ficha buscaba el Dorado en una lista vieja). Arreglo: `PaginaDeDestino.tsx` pide lo ganado de nuevo SOLO si la pieza tocada no está (una petición de ~15-40 KB, comentada V36) y la ficha sale.
- `pruebaV96e` · `volver-emblema`, `volver-sitio`: **era la prueba** (V111h: el emblema con película suena con el .mp3 de la película, no con un sonido del estudio, así que la lista de sonidos pedidos va vacía). La prueba espera ahora «ninguno» para esos dos.
- `pruebaV86c` · `repetir-suena`: **era la prueba** (la V111h añadió un tercer dato a `sonarAlVolverAVer`; la expresión buscaba la llamada con dos).
- `pruebaV103i` · `primera-vez`: **era la prueba** (la hora simulada abre «Hoy ya no da tiempo a todo» encima de la hoja de la cámara y, por la regla V111c de una sola hoja, la esconde). La prueba cierra esa hoja antes, como ya hacía en otros pasos (`sinHojasDeHoy`).

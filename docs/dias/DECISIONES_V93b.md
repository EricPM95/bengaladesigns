# V93b · Decisiones (2-dic)

Lo que el prompt no decía y se ha decidido así. Si algo no te cuadra, se cambia.

## La tarjeta de fin del día

1. **Un solo dorado:** con el día acabado el dorado es [Volver al alojamiento]. [Ver resumen del día] va claro (el dibujo lo enseña dorado).
2. **Sin dirección guardada del alojamiento** no hay botón dorado (no hay a dónde llevar): sale la fila de siempre, con el nombre del hotel o con «Pon tu alojamiento para volver con un toque» [Añadir].
3. **[Ver resumen del día]** abre el mismo resumen de siempre. Si ese día no se ganó nada nuevo, el resumen no sale (tu regla del 30-nov) y el botón parece no hacer nada. Pasaba igual con la franja de antes. **Eric decide** si ahí el botón debe esconderse o si el resumen debe salir.
4. Las pastillas con cero no salen. «Todo visto» solo si de verdad se ha visto todo, sin saltadas, sin colecciones que avanzan y sin atardecer. [Deshacer] y [Más visitas] se mantienen.
5. Con el atardecer visto: naranja con un sol. No se han dibujado las colinas del dibujo.
6. Las fotos: las tuyas de hoy (hasta 3) y lo que falte, la foto de la app de lo más importante visto. Sin nada visto, fondo cálido liso.
7. «Colección completa» = una colección de hoy a la que no le falta nada. «Con la lluvia» = hoy se usó el plan de lluvia. «Primer día» = el primero del viaje. «Penúltimo» solo en viajes de más de dos días.
8. Los «ganchos» de la guía §2.4 no se han puesto (el prompt no los pide).

## Ideas para esta noche

1. Con el día acabado, este botón sustituye a «¿Qué hago ahora?». Por eso ahí ya no se ofrece «Tomarse un descanso» ni «Añadir una parada». La lista de lugares pendientes sigue abajo.
1b. Antes, con el día acabado y aún con luz, «¿Qué hago ahora?» abría una hoja con varios sitios para ver el atardecer y la cena. Esa hoja ya no sale. Se queda la tarjeta del atardecer de HOY, con su sitio y su botón. **Eric decide** si quiere recuperar la hoja.
2. Si el día tiene sitio para cenar y aún no ha pasado, sale como «TU CENA» (para no perder cómo llegar). Si no tiene, «Cenar cerca», solo de 18:30 a 22:30, abierto y con horario seguro.
3. Un paseo solo si quedan 2 o más paradas nocturnas sin usar y empieza a 30 min como mucho. Si no, una experiencia suelta. Aparte, un mirador.
4. Los miradores que son «solo antes de cenar» no salen después de la cena ni de las 21:00.
5. [Añadir a esta noche] pone las paradas al final del día, a partir de las 20:00 (o 90 min después de la cena). No se mueve nada, así que no sale «Así queda tu tarde».
6. **Lanzarote no tiene experiencias nocturnas en sus datos:** solo puede salir la cena, o nada.
7. Un día de excursión también enseña las ideas si ya se ha acabado.

## «Mañana»

1. Debajo del título, una frase de la guía §2.5. Con reserva a primera hora, la frase lo dice todo (hora y llegar 30 min antes) y no se repite abajo.
2. «Dormir pronto» solo si se sale antes de las 10:00. Si lo primero es un Free Tour, no hay frase y queda su fila.
3. Si el título del día es igual que la primera parada (pasa en Lanzarote), el nombre se lee dos veces. No se ha cambiado.
4. La fila de «lluvia mañana» se ha cambiado por el consejo del paraguas.
5. Como mucho 3 entre filas y consejos, pero lo obligatorio nunca se cae.
6. Las fuentes de la calle solo se nombran en días de ciudad. «Gorra y protector» de un sitio, solo con máxima de 25 °C o más y sin lluvia.

## Los avisos del tiempo

1. La tarjeta con ambiente sustituye a la fila de una línea para lluvia, nubes y viento. «Ha parado de llover» y «Estás usando el plan de lluvia» no se han tocado (la V94a quita el primero).
2. X arriba a la derecha (y deslizar hacia arriba, como antes). Nunca «Ahora no».
3. Títulos: «Previsión de lluvia» (70 % o más), «Puede llover» (50-69 %), «Está lloviendo», «Muchas nubes», «Viento fuerte». No se ha copiado «Va a llover» del dibujo porque no es seguro.
4. «¿Cambiamos X por Y, que es a cubierto?» solo en Lanzarote, con lluvia segura y los dos sitios reales. En Roma, «¿Quieres que busquemos otros planes?».
5. «Está lloviendo. ¿Nos refugiamos…?» solo con tu ubicación y lloviendo en ese momento.
6. La frase de las nubes de la guía habla de La Graciosa: solo se usa para el Mirador del Río. En los demás miradores, el texto de siempre.
7. Viento y nubes en la misma parada: una sola tarjeta (la X cierra los dos).
8. La hoja que abre el botón sigue diciendo «Va a llover esta tarde. Te proponemos un plan a cubierto.» (no se ha cambiado).
9. Sonido de las tres tarjetas: provisional, en el estudio. Suena una vez por viaje, día y aviso.

## Pruebas antiguas puestas al día (la app cambió a propósito)

- `pruebaV77_b`: «lo mejor» se mira ahora en la tarjeta de cierre.
- `pruebaV2Hoy`: «…está abajo, en «Lugares pendientes»» se mira en la tarjeta de cierre (el texto es el mismo).
- `pruebaV76_a`, `pruebaTandaHOY1_A`, `pruebaTanda10P_hoy`: «Empiezas por…» lo dice ahora la frase de «Mañana».
- `pruebaTandaHOY1_C`, `pruebaTandaHOY2_C`: textos y botones nuevos de los avisos del tiempo, con su X.
- `pruebaTandaHOY2b_E`: con el día acabado ya no sale «¿Qué hago ahora?»; se comprueba la tarjeta del atardecer.
- `pruebaV92` y `pruebaV38B`: el estudio tiene 46 tarjetas (3 nuevas).

El sonido del aviso del viento repetía el mismo archivo dos veces (lo vigila `pruebaV38D`): ahora es un vuuush y un brillo.

Las fotos de mentira de las pruebas se ponen con `window.__listaDeFotosDePrueba` (solo en desarrollo), para no pisar el `window.__fotosDePrueba` que ya usaban otras pruebas.

## El icono de «Cómo llegar»

Icono nuevo `comoIr` (la flecha de los mapas) en todos los [Cómo llegar], [Ir], [Ir a…] y «Cómo ir»:
descanso (DÍAS y HOY), hoja de logros, ficha grande de logros, menús del invitado, botones de cómo llegar al alojamiento, bloque de alojamiento de DÍAS, ficha de la parada, ficha de la comida, HOY de la versión anterior, llegada y vuelta, avisos de HOY, comer ahora, «¿Cómo vais?», excursión (4 sitios), atardecer (bloque y sitio), ideas para esta noche, tarjeta de la parada (2), «¿Qué hago ahora?» (4), tarjeta de llegada (2), transporte, vuelta (2), volver al alojamiento, ficha del restaurante y excursión con billete.

### Usos que quedan de la diana (`localizar`), uno por uno

1. `UbicacionDeHoy.tsx`, primer botón [Usar mi ubicación].
2. `UbicacionDeHoy.tsx`, segundo botón [Usar mi ubicación].
3. `PlaceExplorerScreen.tsx`, el botón redondo del mapa de EXPLORAR que te centra en «dónde estás».
4. `lib/exploreStyle.ts`, `locate`: la misma diana, guardada con ese nombre en los iconos de EXPLORAR.

### Lo que no lleva ninguno de los dos (se deja como está)

Títulos «Cómo llegar: A → B» de una ficha, los botones «Apple Maps / Google Maps», «Abrir en Maps», «Abrir en Google Maps», «Ir a comprar» y un «Ir» apagado de la versión anterior.

## Los consejos de Roma y Lanzarote (para que los revises)

Fuentes leídas el 2-dic. Cada una está entera en `data/dias/<destino>/_consejos.json`.

### Roma

| Sitio | Consejo | Obligatorio | Fuente |
|---|---|---|---|
| Museos Vaticanos | Hombros y rodillas cubiertos | sí | museivaticani.va, «Useful tips» |
| Basílica de San Pedro | Hombros y rodillas cubiertos | sí | La misma norma (museivaticani.va) |
| Cúpula de San Pedro | Hombros y rodillas cubiertos | sí | basilicasanpietro.va, «The dome» |
| Santa María la Mayor | Hombros y rodillas cubiertos | sí | basilicasantamariamaggiore.va, «Consigli utili» |
| Coliseo | Lleva tu documento (entrada con nombre) | sí | colosseo.it, reglamento (**solo leído como extracto del buscador, la web no dejó abrirlo**) y finestresullarte.info |
| Museos Vaticanos | Calzado cómodo (kilómetros de galerías, sin cifra) | | nostrofiglio.it (guía, no oficial) |
| Cúpula de San Pedro | Calzado cómodo (cientos de escalones) | | basilicasanpietro.va |
| Foro Romano | Gorra y protector (con sol) | | walksofitaly.com (guía) |
| Catacumbas de San Calixto | Algo de abrigo (unos 16 °C y humedad) | | catacombesancallisto.it, reglamento |
| Fuentes de la calle | «nasoni» (con calor) | | turismoroma.it |

### Lanzarote

| Sitio | Consejo | Cuándo | Fuente |
|---|---|---|---|
| Cueva de los Verdes | Calzado cómodo | siempre | cactlanzarote.com |
| Jardín de Cactus | Calzado cómodo | siempre | cactlanzarote.com |
| Timanfaya | Gorra y protector | junio-septiembre, con sol | cactlanzarote.com |
| Jameos del Agua | Gorra y protector | con sol | cactlanzarote.com |
| Timanfaya | Algo de abrigo (viento) | octubre-abril | cactlanzarote.com |
| Mirador del Río | Algo de abrigo (viento) | octubre-mayo | cactlanzarote.com |
| Volcán del Cuervo | Algo de abrigo (viento) | siempre | turismolanzarote.com |

Los de excursión de antes (Pompeya, Florencia, Tívoli, Ostia, La Graciosa, Papagayo) siguen igual.

### No se ha puesto, por no poder comprobarlo

Ropa en San Juan de Letrán y en las iglesias del Panteón y Trastevere; temperatura de la Domus Aurea; documentos en Vaticano, Domus Aurea y catacumbas; Via Appia; Caldera Blanca, Los Hervideros y el Charco de los Clicos; fuentes de agua en Lanzarote.

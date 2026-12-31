# V132c · Entradas, excursiones y «otra»

Resumen: §1, §4 y §5 hechos sin ver en pantalla; §2 a medias; «+ Subir otra reserva» sin hacer. Sin migración.

Marcas: ✅ hecho y comprobado · 👀 hecho sin ver en pantalla · ❌ no hecho · ❓ duda.

## Punto por punto
**1. Cómo se ven las entradas**
- 👀 E0: sin nada subido, la hoja enseña solo «Sube tu reserva», sin filas.
- 👀 E1: filas sin flecha, cada una con su QR y su papelera; se queda la frase de «una a una o todas de golpe».
- 👀 E2/E3: un QR para todos, una sola fila con caras, «N plazas» y QR, sin papelera; más de 4 caras, segunda línea.
- ❓ E2: la «La reserva» de encima enseña el código y la papelera, no el PDF con su nombre y el ojo del dibujo (las entradas solo guardan el código).
- 👀 E4: Free Tour sin QR, en la tarjeta: «Quién va», caras y plazas. En la hoja de añadir no se ha cambiado.
- 👀 Niños: sin «Falta», con «+ Añadir la suya», fuera del contador si no salen en el papel; el botón de abajo tampoco los reclama. En el carrusel del QR en grande sí aparecen con [Subir entrada].
- 👀 E5: «ALI no sale en la reserva. ¿Va a esta visita?» [No] [Sí]. Solo con pase (es cuando se leen nombres).
- 👀 La papelera de una fila quita solo la de esa persona, con confirmación y sin [Deshacer] (la de la hoja).
- ❌ «+ Subir otra reserva» (varios archivos guardados, cada uno con su ojo y papelera): no hecho; tampoco está en tren, bus y ferry (V132b §3).
- ✅ «Más datos» no se ha tocado.

**2. «Otra» como una entrada**
- 👀 «¿Quién va?» antes de «La reserva»; «Cómo llegar» junto al lugar en la tarjeta guardada.
- ✅ «Más datos» y precio al final, como estaban.
- ❌ Las reglas del §1 (filas por persona, niños, un QR para todos): «Otra» sigue con un solo papel, el de quien lo sube.

**3. Textos**
- 👀 «Tiene(n) entrada a las 13:00» y «Tiene(n) reserva a las 13:00».

**4. El desplegable**
- 👀 «Entradas · 3 de 5» y «Tu reserva» con las caras.
- 👀 Ficha: quitado un hueco vacío bajo la fila (12 px de más). Falta compararlo a ojo con RESERVAS.
- ❌ Filas de billetes y tarjetas de embarque: sin revisar (archivos que no podía tocar).

**5. Actividades**
- 👀 Se piden al abrir la ficha, se guardan mientras la app esté abierta y, hasta que están, pantalla de carga (nunca una lista a medias). Si no llegan en 60 s, se enseña lo que haya.
- ❓ Cuántas salen en producción: el servidor usa el Civitatis de pruebas (`sandbox`) salvo que `CIVITATIS_API_ENV=production`; no he mirado los `.env`. El sandbox además no responde de 2:00 a 7:00, así que que en pruebas salga 1 o varíe puede ser eso. No comprobado.

**Varios archivos a la vez (V132d §5, entradas y excursiones)**
- 👀 Tarjetas, hoja, HOY/DÍAS: se pueden elegir varios; los códigos se buscan en todos.
- ❌ «Siempre UNA miniatura, una papelera y el ojo abre todo»: en entradas no se guarda el archivo, así que no hay miniatura del documento. Lo que sube un invitado (billetes) no se ha revisado.

**6. Pruebas**
- ✅ `pruebaV132c` (lógica, sin navegador): 19 comprobaciones, 0 fallos. `tsc` bien.
- ❌ Sin probar: PDF 10 a 14, Lanzarote, «la hago yo», sin pase. No añadidos los casos a `pruebaRepaso`.

## Para volver a mirar en el repaso
- RESERVAS › una entrada del Vaticano: sin nada subido; con 3 QR (10_…); con un bono (11_…); con un niño en el viaje.
- El PDF de Sant'Angelo (13_…) con pase: PEPE LOPEZ y la pregunta de quien no sale.
- Ficha del Coliseo › Entradas: la pantalla de carga y el hueco bajo «Entradas · 3 de 5».
- «Otra» reserva con lugar: «Cómo llegar».

## Comprobaciones antes de subir
Falta pasar `npm run build`, `pruebaRepaso`, `pruebaDestinos`, `pruebaJutrip`, `pruebaV36` (cambia cuándo se pintan las actividades) y `pruebaV109c`.


## Comprobaciones de la segunda parte (tren, V132c y V132d juntas)

- `tsc` y `npm run build` bien; `pruebaRepaso`: 76 puntos, 1 en fallo, que era una prueba anticuada (un QR para todos ahora es UNA fila con caras y «4 plazas», como pide la V132c E2): puesta al día, `pruebaV124b` en 0 fallos.
- `pruebaDestinos`: 215, 0 fallos. `pruebaJutrip`: 130, 0 fallos. `pruebaV36` (cliente y servidor): 0 fallos.
- La primera pasada de `pruebaV36` falló por consultas de más (990 de 700): la V132d pedía los datos del grupo y los papeles con el reloj de 5 min. Ahora solo al llegar un cambio y al volver a la app.

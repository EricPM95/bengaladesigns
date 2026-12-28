# Informe V130c · DÍAS: «por fuera» en ···, la línea de salida, el buscador y la ficha

Hecho en la copia aparte. No se ha tocado `reservas/*`. No se ha abierto ningún `.env` y ninguna prueba ha tocado producción. Sin migración.

## Punto por punto

### 1. «Solo lo veré por fuera» en el menú ··· de la parada
- ✅ HECHO · DÍAS: junto a «Cambiar parada». Si ya va por fuera, «Quiero entrar». El botón frambuesa sigue igual. Mismas reglas: no en sitios de solo por dentro ni sin permiso para editar; el día se recoloca. Si la entrada se comparte (Coliseo y Foro), pregunta «¿También por fuera?».

### 2. Títulos de los días
- ✅ HECHO · DÍAS: 1 px más pequeños.

### 3. Fuera de DÍAS «Sal de tu alojamiento a las 9:00»
- ✅ HECHO · Fuera de DÍAS; en HOY se queda. Cambia la V103e (apuntado en DECISIONES).

### 4. El buscador de «+ Añadir», a todo el ancho
- ✅ HECHO · Las tarjetas van a todo el ancho y la pestaña oscura flota por encima. No se han tocado los botones flotantes.
- ❓ DUDA · Al flotar por encima, la pestaña puede tapar el «+» de una tarjeta (se ve plegándola con su flecha o deslizando). ¿Te vale así?

### 5. La ficha es la misma desde cualquier sitio
- ✅ HECHO · La causa estaba en el Free Tour: se abría como un sitio cualquiera. Ahora trae «Entradas», sus consejos y lo que verás, como en la ruta.
- ❓ DUDA · El Coliseo y el Panteón **ya me salen con «Entradas»** desde EXPLORAR, sin cambiar nada. Si en tu móvil siguen sin ella, dime con qué viaje y desde dónde la abres.

### 6. Pruebas
- ✅ HECHO · Roma y Lanzarote, «nuestra ruta» y «la hago yo» (`pruebaV130c`, con pase).
- 👀 HECHO SIN VER EN PANTALLA · Sin pase: estos cinco cambios no dependen del pase, pero no los he mirado sin él.

## Pruebas pasadas
`tsc`, `npm run build`, `pruebaV130c` (0 fallos), `pruebaDestinos` (215, 0 fallos), `pruebaV103b` (152), `pruebaV103e` (80) y `pruebaRepaso` (31 puntos, 0 fallan).

`pruebaV105a` pasa lo de la hora de salir, pero tiene 4 fallos en hojas de reservas y alojamiento (`directo-aerolinea`, `aloj-candados`) que no tocan lo de esta tanda; no los he comprobado con la versión anterior.

## Para volver a mirar en el repaso
- DÍAS: tres puntos de una parada, títulos de los días y el día sin la hora de salir.
- DÍAS › «+ Añadir» › buscar.
- La ficha del Free Tour desde el buscador y desde EXPLORAR.

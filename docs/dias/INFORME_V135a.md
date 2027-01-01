# Informe V135a · Destinos: el inventario y dónde está Madrid (1-ene-2027)

Solo documentos. No se ha cambiado nada de la app y **no hay migración**.

El prompt y los borradores venían dentro de `Descargas\hoy\TANDA_DESTINOS_MADRID.zip`. He trabajado en una copia aparte (`_wt_v135a`, rama `v135a-destinos`) para no tocar la carpeta de los otros Code.

## En palabras sencillas
- **Inventario:** todo lo que lleva un destino, en 12 bloques, con lo de Roma y Lanzarote, y la lista de lo único de cada uno.
- **Madrid:** está escrito en borrador y dibujado en parte, pero no tiene ni un dato en la app. Faltan los Dorados, el cristal, las películas de 40 s, casi todas las fichas (hay 2), restaurantes suficientes y las fotos de las paradas.
- **Plan:** 10 tandas de datos y 9 con Design. Para esconder Madrid basta una línea.

## Punto por punto

### 1. El inventario de un destino (`docs/destinos/INVENTARIO_DE_UN_DESTINO.md`)
- ✅ HECHO — **Recorrer Roma y Lanzarote entero:** datos, días, logros, detalle, civitatis, fotos, piezas con dibujo y tablas escritas en el código. Es una revisión por estructura y recuento: no he releído texto a texto ni contrastado ningún dato con su fuente.
- ✅ HECHO — **Una tabla por bloque** con qué es, archivo o campo, Code o Design, Roma y Lanzarote. Hay 12, más una del interruptor del destino. Las casillas con «sí» dicen que existe, sin contarlo.
- ✅ HECHO — **Lista de lo único de cada destino**, al final, más las tablas del código con los destinos escritos a mano.

### 2. Madrid: qué hay y qué falta (`docs/destinos/madrid/ESTADO.md`)
- ✅ HECHO — **Copiar los borradores tal cual:** los 8 `.md` en `docs/destinos/madrid/`, comparados byte a byte con el zip.
- ✅ HECHO — **Inventario pasado por Madrid, fila por fila**, con las reglas que han cambiado desde noviembre. Algunas filas van agrupadas (por ejemplo, fotos).
- ✅ HECHO — **Horarios y precios marcados para volver a comprobar.** El aviso va en `ESTADO.md`, arriba; los borradores no se han tocado.

### 3. El plan
- ✅ HECHO — **Tandas de 2-3 puntos, «datos» y «con Design»**, en `ESTADO.md`.
- ✅ HECHO — **Cómo se esconde Madrid:** explicado allí. No lo he aplicado (esta tanda no cambia la app).
- ❓ DUDA — ¿Existe la variable `DESTINOS_OCULTOS` en Vercel o donde corra el servidor? Si existe, manda sobre el código y hay que añadir `madrid` ahí.

### Al terminar
- ❌ NO HECHO — **`npm run pruebaRepaso`:** el prompt dice arriba «sin navegadores de prueba» y esta prueba usa Chrome. Como solo hay documentos, no puede romper nada de la app.
- ✅ HECHO — **`git pull`, commit y push** sin `--force`.
- ✅ HECHO — **Cerrar servidores y navegadores de prueba:** no he abierto ninguno. Hay un servidor y un Vite de prueba en marcha desde las 17:52 que no son míos y no los he tocado.
- ❌ NO HECHO — **Reiniciar el api-server:** no ha cambiado nada de la app y el que está en marcha puede estar usándolo otro Code.
- ✅ HECHO — **Informe**, este.

## De paso (no se ha cambiado)
- En los datos de Roma, ninguno de los 74 restaurantes lleva `tipos`, que pide la regla V130q (`docs/METODO_DESTINOS.md`). No he mirado en pantalla qué filtros salen.

## Decisiones para Eric
Están en `ESTADO.md`, «Cosas que decide Eric»: aprobar los logros de Madrid antes de pedir dibujos, los nombres de clubes y marcas, y cómo llamar a la excursión del Valle.

## Para volver a mirar en el repaso
Ninguno.

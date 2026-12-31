# V130o · DÍAS: el coche de alquiler junto al vuelo, y la comida y la cena más claras

No hay migración.

## Punto por punto

### 1. El coche de alquiler en DÍAS (opción B de Design)
- ✅ HECHO — Dibujo B: DÍAS, día de llegada y último día, en Roma y Lanzarote (`TarjetaDeCocheDelDia`, `DayDetailPanel`).
- ✅ HECHO — Día de llegada: el billete del vuelo y, debajo, el billete pequeño del coche (hora, «Recoges tu coche», lugar, compañía y coche, cómo llegar y documento), unidos por la línea dorada.
- ✅ HECHO — Último día: el coche («Devuelves tu coche») arriba y el billete de vuelta debajo.
- ✅ HECHO — La pastilla «30 min después» / «2 h 30 antes del vuelo»; sin una hora o en negativo, solo la línea (`cocheJuntoAlVuelo.ts`).
- ✅ HECHO — Recogida en otro sitio u otro día: en su hueco por hora, con su billete pequeño y el día.
- ✅ HECHO — Quitado «Para llegar con 2 horas de margen, el día es tuyo hasta las…».
- ✅ HECHO — Vale para todos los destinos con coche.

### 2. La comida y la cena, más claras
- ✅ HECHO — Una sola forma para comida y cena, con su icono y su tono (DÍAS, `MealCard`).
- ✅ HECHO — Sin restaurante: título entero, «Te recomendamos restaurantes a pocos minutos.» y [Ver restaurantes]. En un día con excursión de medio día, la frase es la suya de siempre.
- ✅ HECHO — Con restaurante: «COMIDA», el nombre en grande, cómo llegar en líneas (solo con datos reales) y [Cambiar de restaurante].
- ✅ HECHO — El bloque ya no se toca entero; la pantalla «Hora de comer en …» ya no existe. Botón nuevo de cómo llegar arriba a la derecha, solo con restaurante.
- 👀 HECHO SIN VER EN PANTALLA — El aviso «Tu cena queda a N min · Cambiar» sigue dentro de la tarjeta.
- ✅ HECHO — Roma y Lanzarote, «nuestra ruta» y «la hago yo».

### 3. Pruebas
- ✅ HECHO — Lanzarote con vuelos y coche (en el aeropuerto y en otro sitio otro día) y Roma sin coche: `pruebaV130o`, 66 comprobaciones, 0 fallos. Puntos D-C1 y D-C2 en `pruebaRepaso`.

## Resultados
- `pruebaV130o` 66/0 · `pruebaRepaso` 78 puntos, 0 fallan · `pruebaDestinos` 215/0 · `pruebaJutrip` 130/0 · compila.
- Relacionadas, 0 fallos: V130n, V130d, V108e, V112e, V114c, Tanda10S11_C, RetoquesTarjetas.
- `pruebaV106c`: 2 fallos que ya tenía en la batería de ayer (el coche va en «Más datos»). Puesta al día en lo demás (desde la V129e no se salta a DÍAS).
- `pruebaV113o`: 1 fallo que ya tenía en la batería de ayer («Ver cómo» en Lanzarote).

❓ DUDA — En la cabecera del último día, «libre hasta» sale de la hora del vuelo y no mira la hora de devolver el coche (en la prueba: devolver a las 17:00 y «libre hasta 17:15»). ¿Quieres que mande la devolución cuando es antes?

## Para volver a mirar en el repaso
- DÍAS: el día de llegada y el último (con coche y sin él), el bloque de comida y cena, y el coche recogido otro día.

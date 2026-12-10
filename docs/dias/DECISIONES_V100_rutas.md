# Decisiones V100, Parte A (rutas)

## Arreglos (5)

1. **Sitios repetidos al poner el vuelo de llegada** (`src/lib/reorganizarMinimo.ts`). La nocturna del día 1 se contaba como la visita de día, y la visita de ese mismo sitio no salía de su otro día. Ahora día y noche se miran también por separado.
2. **Horario partido** (`src/lib/reorganizarMinimo.ts`, `enUnTramo`). Al juntar horas o meter una parada en otro día se miraba solo la primera apertura: se podía poner una visita en el cierre de mediodía.
3. **Desayuno y paseo de noche** (mismo archivo). Nada se adelanta encima del desayuno, lo que se mete «al principio» va después de él, y la tarde acaba antes de la primera nocturna.
4. **Foto de la Plaza de España y del Free Tour** (`server/engine/index.js`, `src/lib/placePhoto.ts`). Compartían foto el mismo día y la parada del sitio se quedaba sin ella. Ahora la lleva la parada del sitio y el Free Tour usa la de otro sitio de los que enseña.

5. **El Coliseo sin foto** (`src/lib/placePhoto.ts`). «El Coliseo desde la terraza» toma prestada su foto; si ese día está también el Coliseo, la terraza cede y usa la suya.

Eric: las rutas de 1 día no se miran; se generan de 2 a 6 días.

Cada uno se comprueba en `scripts/destino/pruebaV100_rutas.mjs` con las rutas donde se vio.

- Se ha tocado `src/` (dos archivos): los arreglos 1 a 3 están en el cliente.
- Cambia `server/`: hay que reiniciar la API.
- Los viajes ya creados no cambian.
- Lanzarote: los arreglos 1 a 3 valen para cualquier destino; su problema propio (días mezclados) queda en preguntas.

## Lo que no se ha arreglado y por qué

Todo lo de la lista de preguntas de `REVISION_RUTAS_V100.md`: o choca con una regla escrita antes (noches que repiten, fotos de Navidad, camino del Free Tour) o pide decidir qué se quita o se mueve.

## Cosas que el comprobador daba por falsas

- `{dia}`, `{dias}`, `{porcentaje}`: los rellena la pantalla.
- Lanzarote, tramo sin trayecto con la comida en medio: el trayecto va por el restaurante.
- «Cúpula de San Pedro y Basílica por dentro» es también la Basílica.
- El mismo sitio con otro título puede compartir foto.
- Llegada a Lanzarote desde las 17:00: el día 1 sin paradas es lo previsto.

## Visto de paso

`pruebaFotos6z3` no arranca (su Supabase falso no tiene `fetchDeDesarrollo`, de la V97g2). No es de esta tanda y no se ha tocado.

Supabase real: no se ha usado. Servicios de pago: no se han llamado.

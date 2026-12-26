# V125a · La papelera de las tarjetas de embarque

**La causa:** la pregunta «¿Seguro…?» se abría en una capa por debajo de la hoja del vuelo (90 frente a 110) y la app esconde las hojas que quedan debajo. Se abría, pero no se veía.

## 1. FALLO GRAVE: la papelera de las tarjetas de embarque
- ✅ HECHO · La papelera abre su pregunta por encima de la hoja (`BotonesDeReserva.tsx`, capa 340).
- ✅ HECHO · La causa de verdad, encontrada y arreglada (arriba).
- ✅ HECHO · «¿Quitar la tarjeta de ALI?» o «¿Quitar tu tarjeta de embarque?», con [Sí, quitar] y [Cancelar]. Se va solo la de esa persona y su recuadro vuelve a «Aún sin tarjeta». La frase de debajo dice «Se quita al pulsar Guardar.», porque así funciona la hoja.
- 👀 HECHO SIN VER EN PANTALLA · Las demás papeleras dentro de una hoja (entradas, hotel, coche, escala, gastos): usan la misma pregunta, así que quedan arregladas, pero solo se ha probado la de las tarjetas. El «Quitar» del papel y de la póliza no abre ninguna pregunta y no tenía este fallo.
- ✅ HECHO · Prueba nueva `scripts/destino/pruebaV125a.mjs` (Roma y Lanzarote, nuestra ruta y «la hago yo»).

## Pruebas
- `tsc` y `npm run build`: bien.
- `pruebaV125a`: 41 comprobaciones, 0 fallos.
- ❌ NO HECHO · `pruebaDestinos`: Eric pidió saltarla en esta tanda.

Sin migración.

# INFORME V112d: HOY con menos pantallas (2.ª parte)

## Qué se hizo
1. **Parada sin película:** sin cambios (gema pequeña abajo, V112c) y sin resumen.
2. **Parada con película:** película → grandes momentos → «Lo que has ganado en…» siempre, el último (`plan.ts`). Las gemas y el Patrimonio van dentro, ya sin pantalla propia.
3. **Grandes momentos a pantalla completa:** maravilla nueva, final de las 7, ¡Colección completa!, medalla que sube, Dorados y exclusivos: siguen como estaban (sus fondos no se tocan; los pasa a mármol la V112e).
4. **«Lo que has ganado en…»** nueva (`LoQueHasGanado.tsx`), en mármol, como las capturas 01, 02 y 03; sustituye al resumen viejo. Animación y sonido del estudio. Sin etiquetas «QUIETO» ni «ANIMADO».
5. **La moneda de «Una maravilla nueva» gira** una vuelta entera antes de colocarse (medido con fotogramas).
6. Capturas en `docs/dias/V112d_capturas/` (Coliseo, Foro, Panteón, San Pedro con colección completa, solo emblema y Lanzarote; 390 y 360; nuestra ruta y la hago yo).

## Pruebas (todas en 0 fallos)
`pruebaV112d` nueva (pura 12; Roma nuestra ruta y la hago yo 75; Lanzarote 8), `pruebaV91` (102), `pruebaV36C` (sin fallos tras el ajuste), `pruebaV38B` 65, `pruebaV112c` 84, `pruebaV86f` 76, `pruebaV93c` 120, `pruebaV110c` 39, `pruebaV111f` 146, `pruebaV111h` 331, `pruebaV94b` 78, `pruebaJutrip` 130, y las 4 de antes: `pruebaV95a` 48, `pruebaV96e` 82, `pruebaV86c` 44, `pruebaV103i` 90.
**No pasadas** (no tocan esta tanda): `pruebaV45`, `pruebaP2b`, `pruebaV3`, `pruebaV40B`, `pruebaV40D`, `pruebaPantallas8b` (conocidas, no mías) y el resto de la batería completa. `tsc` y `npm run build` limpios.

## EXTRA
`pruebaV95a` era un fallo de la APP (tocar un Dorado recién encontrado en la página del destino no abría nada): arreglado. Las otras tres eran de la prueba. Detalle en DECISIONES_V112d.md.

## Dudas para Eric
Ver DECISIONES_V112d.md (gema que llega por [Visto] antes de la foto, título del emblema, Patrimonio sin sitio, «Descubrirlo» en las tiendas).

## Supabase real, migración
No se usó el interruptor `PERMITIR_SUPABASE_REAL`. Sin migración ni tabla nueva.

# Informe V113m · «Hasta N recompensas te esperan»

## Qué se ha hecho
- Pantalla nueva al cerrar el viaje, **solo sin pase** y **la última de todas**: resumen del viaje → vuelta al mundo → «¡Tu colección crece!» → «Hasta N recompensas te esperan». Una vez por viaje; si no queda nada por ganar en su ruta (o ya pasaron los 30 días), no sale.
- Lleva lo de Design (mármol): «LO QUE TE ESPERA EN {DESTINO}», título con N en dorado, hasta 3 fichas con su pieza apagada y una cuarta oscura «+N más», el texto del Pase, la pastilla «Tienes N días», [Ver el Pase {destino}] (único dorado) y «Ahora no». Singular cuando es 1. Añadí la cruz (regla V93c).
- Los números salen del servidor (`estado.esperan`), de la ruta y de lo ganado; sin consultas nuevas a Supabase (viaja en la respuesta de `estado`, que el resumen ya pide).
- Funciona igual en «nuestra ruta» y «la hago yo», Roma y Lanzarote.
- Sin migración.

## Pruebas pasadas (reales)
- `pruebaV113m` completa: 9 puras, 7 servidor (Roma y Lanzarote, lo ganado sale de la cuenta), 12 de código, 24 de navegador (Roma ruta/mano, Lanzarote ruta/mano; muchas, pocas, ninguna, con pase; [Ver el Pase] y «una sola vez») → 0 fallos.
- `pruebaJutrip`: 130 / 0. `pruebaDestinos` roma: 104 / 0 y lanza: 104 / 0.
- `pruebaV110d` 82 / 0; `pruebaV111f` pura 20 / 0 y app (Roma, gratis, nuestra ruta) 16 / 0; `pruebaV113k` pura 24 / 0.
- `tsc -p tsconfig.app.json --noEmit` limpio y `npm run build` completo limpio.

## NO pasadas / avisos
- `pruebaV3` se rompe en su parte de las escenas de Lanzarote (`repetir('timanfaya')`, escenas viejas sustituidas en la V112f). No tiene que ver con esta tanda; no la he rehecho.
- No he pasado la batería completa (no se pedía) ni las demás pruebas de la V111f (solo un caso de app).

## Dudas para Eric
Están en `docs/dias/DECISIONES_V113m.md` (cuentas de gemas, Dorados dentro del «+N más», piezas apagadas, cruz, sin sonido).

## Capturas
`docs/dias/V113m_capturas/` (Roma y Lanzarote, muchas y pocas).

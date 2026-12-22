# Informe V113j: el regalo del día de prueba

## Qué se hizo (palabras sencillas)
- **Qué día es el regalo.** El día de llegada vale si queda libre como tarde a las 15:00 y esa tarde tiene 3 paradas o más, con 1 imprescindible con emblema y 2 con gema. Si no, el día siguiente entero (como antes). Si el regalo es esa tarde, no sale «Te queda medio día…».
- **Cómo se avisa, desde 3 días antes:** ventana grande una sola vez (R1 día 1, R2 otro día), la campana arriba del todo (R3) y la notificación del móvil con solo el título y el regalo a la derecha (R4). La ventana espera a la fecha especial y a los cierres.
- Todo sale de lo último que dijo el servidor: ninguna consulta nueva a Supabase en el móvil. Sin migración.

## Pruebas
Pasadas (0 fallos): `pruebaV113j` (Roma y Lanzarote, nuestra ruta y «la hago yo», con y sin pase, 390 y 360 px; código 11, servidor 18, navegador 84 + 84), `pruebaLogros1` (472, puesta al día: 10 casos nuevos del día de prueba), `pruebaV94b` (78), `pruebaV111g` (51), `pruebaV112a` (86), `pruebaV113b` (54), `pruebaV113i` (127), `pruebaV113h` (la parte de código, 9; 2 fallos que ya traía eran de la prueba, no de la app: «suelta/suelto» y un `.from(` de `Array.from`; arreglados).
Ver el resultado de `pruebaJutrip`, `pruebaDestinos`, `tsc` y `build` al final de este archivo.
No pasadas: la batería completa y el resto de pruebas de otras tandas.

## Capturas
`docs/dias/V113j_capturas/` (ventana del primer día, de otro día y campana, en Roma y Lanzarote, a 390 y 360 px).

## Procesos
Ver el final.

## Resultados finales
- `pruebaJutrip`: 130 comprobaciones, 0 fallos. `pruebaDestinos roma`: 104/0. `pruebaDestinos lanza`: 104/0.
- `npx tsc -p tsconfig.app.json --noEmit`: limpio. `npm run build`: limpio (solo el aviso de tamaño de siempre).
- API: reiniciada (una sola en 8787). Vite de la tanda: cerrado. Sin Chrome de prueba abiertos.

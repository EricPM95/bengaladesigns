# Informe de la V111d · Mármol y oro (4 de 6): avisos y «Ver cómo»

## Qué se ha hecho
1. **«Revisa las horas» con línea de tiempo (T y T2).** Nueva pieza `LineaDeTiempoDelDia` en `HojaRevisaLasHoras.tsx`: el día, «No cuadra» / «Coinciden», las dos horas en pastillas, la barra con la franja naranja («2 h antes de aterrizar») o la visita en oscuro y «+ N min de trayecto», las horas del eje y la leyenda. Debajo «¿Qué quieres cambiar?» y los dos botones ([El vuelo] dorado / [La entrada]; con dos entradas, el nombre de cada una) y «Guardarla igualmente». Con varias cosas que no cuadran, la lista sigue debajo. La llevan todos los casos con dos horas: entrada antes de aterrizar, después de la salida, dos entradas que chocan, hora rara de un billete, y el aviso de RESERVAS de dos reservas ya guardadas. Solo una ventana a la vez (se comprueba).
2. **La franja «Puedes ahorrarte X min» pegada a su parada (U).** `ConFranjaDelPase` envuelve cada parada y pinta la pestaña detrás y debajo de la tarjeta de la parada de la entrada. Solo sin pase y en «nuestra ruta», como antes.
3. **«Ver cómo» a pantalla completa (V1, V2, V3).** Mármol, X arriba a la derecha y flecha de volver desde la 2.ª. V1 «Así está tu día» con mapa sencillo (hotel si se sabe, «Centro» con «N paradas» y el sitio de la entrada con su hora) y km y horas debajo; V2 con el interruptor Ahora / Con el pase (ruta roja ↔ dorada, «−3,7 km · −51 min»); V3 «Y no solo hoy» con tarjetas blancas. [Ver el Pase …] único dorado y «Ahora no». Cifras reales del día, sin consultas nuevas.

## Pruebas (todas con 0 fallos)
- `pruebaV111d` (nueva): 92 comprobaciones, 0 fallos. Roma y Lanzarote, «nuestra ruta» y «la hago yo», con y sin pase, y 360×640.
- `pruebaJutrip`: 130 / 0.
- Actualizadas y pasadas: `pruebaV105d` 61 / 0, `pruebaV103j` 122 / 0 (miraban el título y los botones de la ventana vieja).
- Pasadas por si tocaban lo mismo: `pruebaV106d` 85 / 0, `pruebaV111c` 0 fallos, `pruebaV107b` 126 / 0, `pruebaV76_a` 113 / 0, `pruebaV76_b` 152 / 0.
- `tsc -p tsconfig.app.json --noEmit` limpio y `npm run build` completo limpio.
- **NO pasadas:** `pruebaV45` y `pruebaP2b` (conocidas, no relacionadas), `pruebaV103l`, `pruebaV100_rutas` (no se tocó el motor) y la batería completa (no se pide).
- No se usó `PERMITIR_SUPABASE_REAL`. Sin consultas nuevas a Supabase. Sin migración.

## Capturas
`docs/dias/V111d_capturas/`: T (antes de aterrizar), T2 (dos entradas), U (franja en su parada), V1, V2 (con el pase y ahora), V3 y V1 a 360×640, de Roma, más T y T2 de «la hago yo» y las de Lanzarote.

## Dudas para Eric (en DECISIONES_V111d.md)
Títulos de hoja en Geist frente a la letra de revista de las capturas; si queremos de vuelta «El orden de tus paradas» (se quitó de la pantalla 2); si se pinta «Gana todas tus gemas» en la pantalla 3 (no está comprobado que sea del pase); las X pequeñas de avisos (sigue abierta de la V111a).

## Procesos
Se abrió 1 Vite de pruebas (puerto 5173) y 1 Chrome de prueba cada vez, uno detrás de otro; todos cerrados al acabar. En el 8787 queda la API que ya estaba (no se tocó el servidor, no hizo falta reiniciarla).

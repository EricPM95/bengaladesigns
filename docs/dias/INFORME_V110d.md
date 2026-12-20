# INFORME V110d · «¡Tu colección crece!» y la vuelta al mundo solo con las idas

## Qué se ha hecho
1. **Pantalla «¡Tu colección crece!»** (Design «Resumenes» D1 y D2), en lugar de «Tus logros de viajero». Sale al final del viaje, después del resumen, una vez por viaje. Una fila por cada logro de viajero que avanza con ese viaje (países, destinos, capitales, Patrimonios, maravillas, viajes): medalla actual, texto («Tu país nº 1: Italia», «Capitales: ya son 5»), barra que sube en directo y «1 de 3 para Trotamundos». Medalla nueva: salta, brilla y cae el sello «NUEVO». Los escalones son los reales de `viajero.json`. La vuelta al mundo va siempre la última, sin hueco (12 px como entre filas), con «+3 % en este viaje · 7 % del total». Solo [Seguir] queda fijo; si hay muchas filas se desliza. Sin medallas nuevas (D2): solo suben las barras. Capturas en `docs/dias/V110d_capturas/`.
2. **La vuelta al mundo cuenta solo las idas.** Barcelona → Roma pasa de ≈1.720 a ≈860 km. Una excursión suma solo destino → lugar. La bola ya no dibuja la vuelta a casa. Misma cuenta en logro, Perfil, pantalla grande, pantalla de los km, resumen y la pantalla nueva. Los totales se recalculan solos (no se guardan); lo que ya se hubiera ganado no se quita.
3. **Comprobado** en Roma y Lanzarote, «nuestra ruta» y «la hago yo», con medallas nuevas y sin ninguna.

## Pruebas (una detrás de otra, 1 Chrome)
`pruebaV110d` (nueva) 82 comprobaciones, 0 fallos · `pruebaJutrip` 130/0 · `pruebaV110a` 56/0 · `pruebaV83` 92/0 · `pruebaV86b` 61/0 · `pruebaV90` 87/0 · `pruebaV97a` 67/0 · `pruebaV93c` 120/0 · `pruebaV110c` 39/0. `tsc -p tsconfig.app.json` limpio y `npm run build` completo. Sin batería. No se usó `PERMITIR_SUPABASE_REAL`.
Actualizadas por esperar la vuelta a casa: V83, V86b, V90, V97a, V93c y V110a (ver DECISIONES_V110d).

**Migración:** ninguna. **Consulta nueva a Supabase:** `GET /api/logros/coleccion-crece`, una vez por viaje al salir la pantalla (una carga de la cuenta, ~30-60 KB; resultado ~1 KB).

Dudas para Eric en `DECISIONES_V110d.md` (puntos 3 y 9): qué logros llevan fila y si se quita la pantalla de los km que sale antes del resumen (ahora la vuelta sale dos veces).

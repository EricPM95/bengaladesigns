# INFORME V113d · los billetes: la fila de abajo, las lunas y la ficha

**Migración:** ninguna. **Interruptor `PERMITIR_SUPABASE_REAL`:** no se usó.

## Qué se hizo
1. **Fila de abajo a la mitad** (56 → 36 px, flechita de 24 px) en todos los billetes (vuelo, escala, entrada, excursión, tren, autobús, ferry). Textos: «Datos del vuelo», «Datos del alojamiento», «Datos de la entrada». El alojamiento usa la misma fila con la línea de puntos encima.
2. **Lunas:** como mucho 4 y «+N» (3 noches = 3 lunas; 8 noches = 4 lunas «+4»).
3. **Ficha › Entradas con tu entrada puesta:** ahora es exactamente el billete de RESERVAS (`ReservaPlegable billete`), cerrado, con la fila «Datos de la entrada» que se despliega; dentro, los mismos datos, código y botón. Debajo, «Otras formas de visitarlo». El Free Tour usa la misma pieza.
4. **Nombre corto** en el billete (RESERVAS y ficha): «Coliseo», «Timanfaya».
5. Comprobado en RESERVAS (vuelo, hotel de 3 y de 8 noches, entrada con y sin QR) y en la ficha, a 390 y 360 px. Capturas en `docs/dias/V113d_capturas/`.

## Pruebas (todas en 0 fallos)
- `pruebaV113d` (nueva): roma 80, roma-a-mano 40, lanza 80, lanza-a-mano 40 (con y sin pase, nuestra ruta y «la hago yo»).
- `pruebaJutrip` 130/0. `pruebaDestinos` roma 104/0 y lanza 104/0.
- Pruebas viejas actualizadas y pasadas: `pruebaV111k` (roma, lanza), `pruebaV111b`, `pruebaV108d` (roma 77/0, lanza 77/0). `pruebaV108c` se marca obsoleta (ver DECISIONES §11).
- `tsc -p tsconfig.app.json` y `npm run build` limpios.
- NO pasadas (no tocadas): V109b, V107b, V105a/b, V108a/b (solo cambia el alto de la fila y los textos; sus selectores no cambian).

## Dudas para Eric
- La entrada de la ficha ya no sale abierta (V108d): hay que tocar la fila, como en RESERVAS.
- Abierto el alojamiento enseña dos líneas de puntos seguidas (la de la fila y la del contenido): ¿quitamos la de dentro?

## Procesos
Se abrió 1 Vite (5173) y los Chrome de prueba de uno en uno; todos cerrados (0 Chrome de prueba, 0 Vite). Queda la API del 8787 de antes (no se tocó `server/` ni los datos, no hizo falta reiniciarla).

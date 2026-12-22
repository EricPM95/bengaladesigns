# Informe V113h: HOY antes del viaje

## Qué se hizo
- **A, sin pase** (`HoySinPase.tsx`): fondo azul noche, «Tu modo HOY se activa dentro de N días con el Pase X» (con el día 1: «Hoy empieza tu viaje a X»), «HOY, tu guía del día», «Adelanto · Tu día 1» con las primeras paradas reales, «Todo lo que hace HOY», tarjeta dorada «El sábado 17, HOY completo y gratis» (desde 3 días antes, con el día real), botón fijo [Ver el Pase X] y «Ahora no». La primera vista no deja tarjetas cortadas detrás del botón.
- **B, con pase** (`HoyConPaseAntes`): «Faltan N días» y fechas, «Tu día 1 está preparado» (paradas, km y horas reales, primera parada con «Entrada» si la tiene), «Lo que te queda por preparar» (entradas, alojamiento, vuelos; ✓ si está hecho) y [Ver tu día 1].
- Piezas nuevas: `src/components/route/hoy/v2/AntesDelViaje.tsx`, `src/hooks/useLoQueQuedaPorPreparar.ts`, `src/lib/diaUnoDeAntes.ts`.

## Pruebas (todas con la API en 8787 y un solo Vite)
- `pruebaV113h` (nueva, Roma y Lanzarote, nuestra ruta y a mano, 12/3/1 días, día 1, día 2, con y sin pase, 390 y 360): 82 + 82 + 0 fallos por destino (Roma 82/0, Lanzarote 82/0, tras ajustar la medición de lo cortado).
- `pruebaJutrip`: 130/0. `pruebaDestinos` (todo): 215/0.
- `pruebaTanda7_mover` 142/0, `pruebaV111g` 51/0, `pruebaV113b` 54/0, `pruebaV112a` 86/0, `pruebaTanda10H` 50/0.
- `npx tsc -p tsconfig.app.json --noEmit` limpio; `npm run build` completo limpio.
- **NO confirmadas**: `pruebaTandaHOY2_A` (se cortó por tiempo sin salida; no se pudo ver su resultado). No se pasó la batería completa (no se pide).

## Migraciones
Ninguna.

## Dudas
Ver `DECISIONES_V113h.md`. Capturas en `docs/dias/V113h_capturas/`.

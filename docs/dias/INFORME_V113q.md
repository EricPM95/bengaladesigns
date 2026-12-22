# INFORME V113q
Qué se hizo y las dudas: ver `DECISIONES_V113q.md`.

## Pruebas
- `npx tsc -p tsconfig.app.json --noEmit`: 0 errores. `npm run build`: bien.
- `pruebaV113q` (nueva, sin capturas): Roma, Roma a mano, Lanzarote y Lanzarote a mano, con y sin pase; 39 comprobaciones + 9 de código, **0 fallos** (tras arreglar la propia prueba, no la app).
- `pruebaV45`: 6 fallos (de V113d/n/p, ver DECISIONES).
- NO pasadas (modo rápido): batería, `pruebaDestinos`, `pruebaJutrip`, y las pruebas viejas listadas en DECISIONES como «NO puestas al día».
- Supabase real: no se usó el interruptor.

## Migración
Ninguna (los campos nuevos van en el móvil).

## Procesos
Se arrancó un Vite en 5173 (cerrado al acabar). Chrome de prueba: uno cada vez, cerrado por la prueba. API 8787 sin tocar.

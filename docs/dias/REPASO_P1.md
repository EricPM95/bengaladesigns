# REPASO P1 (1-dic) — las pruebas a cero (parte 1)

**Solo pruebas: la app no se ha tocado** (ni `src/`, `server/`, `shared/`, `data/`, `public/`). Sin migración. Quedan 13 pruebas en rojo: son los fallos de verdad (C) que Eric decide (`DECISIONES_P1.md`). Una línea por punto: ✅ hecho · 🟡 a medias · ❌ no hecho.

**Batería, ANTES → DESPUÉS (374 pruebas):** antes **293 ✅ / 81 ❌** (126 min) → después, pasada 1, **353 ✅ / 21 ❌** (146 min) → repetidas solas las 8 que cayeron solo por la carga, **361 ✅ / 13 ❌**.

- 🟡 **0. Batería más rápida.** Ya venía hecha de la 10S (un solo Vite estable, 2 Chrome y 3 de Node a la vez, las largas primero). No la he cambiado ni subido de 2 Chrome (regla de memoria de CLAUDE.md). Tarda 126 min antes y 146 min después (con 374 pruebas; la V88 tardó 140 con 361).
- ✅ **1. La batería entera.** Antes: 293 bien / 81 mal. Una primera pasada se cortó al reiniciarse el PC y se repitió entera; cada resultado se guarda al momento (`_bateria_p1_antes.md`).
- ✅ **2. Cada rojo en A, B o C.** 63 A reescritas (Perfil y vitrina V83, estudio de sonidos V91/V92, orden de lo ganado V91, «gema», entradas, panel de administrador, las 9 metas…), 1 B (la parte de HOY «Tu excursión» de `pruebaTanda10R_D`, que ya no existe; ningún archivo borrado entero), 13 C, 5 que fallaban a veces.
- ✅ **3. Las que fallan a veces.** Las de siempre (`pruebaV36_cliente`, HOY2_B, HOY2_C) pasaron en las dos baterías. `pruebaTanda7_respuestas` necesita `API_URL=http://localhost:8787`. Ocho cayeron solo en la pasada final con 2 Chrome a la vez y pasan solas en 0.
- 🟡 **4. La batería otra vez.** Hecha: 353/21; con las 8 «de carga» repetidas solas, 361/13. No pasé una tercera batería entera (2,5 h): lo que queda en rojo son solo las C.
- ✅ **5. Entregables.** `PRUEBAS_A_CERO.md`, `DECISIONES_P1.md`, `P1_puntos.json` y la sección P1 de `CHECKLIST_P1_V92b.md`.

## Las 13 C (resumen; detalle y propuesta en DECISIONES_P1.md)
Motor de Roma: `Tanda7_llegada` (reserva grande de tarde sin su bloque el día 1) y `Fase6y4_listas` (Castillo a las 15:45 en vez de 15:00). App: `V25` (una fila de fotos sin `overflowY`), `6z3` (icono copiado en `PrimerDia`), `V79_a` (en Lanzarote el resumen del viaje sale a las 1 h 59), `V35B_campana` (el resumen del día no pide su sonido con el atajo), `V38D` (el «estallido» del emblema sale 4 veces en el estudio), `10S4_H` (línea gris del pase en DÍAS), `10S7_R` (no sale «Reorganizar» tras pasar una parada de día), `RetoquesTarjetas` (Lanzarote: trayectos, Haría, Playa Blanca). Datos/pruebas: `Pantallas8c` (el demo de logros en `src/lib` está viejo), `Fase6y5_pantallas` (una fila de la caché de fotos del Supabase real), `10S3_D` (Free Tour, sin reescribir).

## Qué no he comprobado
- Producción en modo iPhone y reinicio de la API: ver el informe final.
- Pestañas de un mismo Chrome (el prompt las pedía): no, por la regla de 2 Chrome como máximo.

# CHECKLIST P1 y V92b

## P1 · Las pruebas a cero (1-dic)
- [x] Batería entera antes: 293 ✅ / 81 ❌ de 374 (126 min).
- [x] 81 rojas clasificadas: 63 A reescritas, 1 B (parte muerta), 13 C, 5 «a veces».
- [x] Batería entera después: 353 ✅ / 21 ❌; con las 8 de carga repetidas solas, 361 ✅ / 13 ❌ (solo las C).
- [x] La app no se toca (solo `scripts/destino/`); sin migración.
- [ ] Eric decide las 13 C: `docs/dias/DECISIONES_P1.md`.
- Entregables: `PRUEBAS_A_CERO.md`, `REPASO_P1.md`, `DECISIONES_P1.md`, `P1_puntos.json`.

## V92b · Modo viajes de prueba para el administrador (1-dic)
- [x] 0. La EXP de Eric contra la tabla de niveles de la V90: 330 en TOTAL = nivel 1; nivel 3 con 330 DENTRO del nivel (total 1.730). Eric mira cuál es (DECISIONES_V92b, 1).
- [x] 1. Interruptor «Modo viajes de prueba» en el panel, apagado de entrada; solo administradores (también en el servidor); en `app_metadata`, sin migración; pastilla «Modo pruebas».
- [x] 2. Con el modo: calendario con días pasados; fotos sin mirar la fecha (sí la ubicación); reclamar sin los 30 días; fecha simulada también en jutrip.app. Extra: el [Visto] tampoco mira la fecha.
- [x] 3. Con el modo apagado y para cualquier viajero: como antes (probado).
- [x] 4. `pruebaV92b` (nueva) y `pruebaV86`, `V78`, `V84`, `V90`, `Jutrip` en 0; build sin errores. Números en REPASO_V92b.md.
- [x] Sin migración; sin consultas nuevas a Supabase; ninguna prueba toca producción.
- [ ] Eric: decidir lo de DECISIONES_V92b.md (EXP 330, viaje pasado en el servidor, [Visto], lo ganado al apagar, álbum).
- [ ] Eric, en el iPhone: ver REPASO_V92b.md («Guía de 5 líneas»).
- Entregables: `REPASO_V92b.md`, `DECISIONES_V92b.md`, `V92b_puntos.json`, `V92b_capturas/`.

# INFORME V113i — ventanas de fechas especiales y de cierres

Detalle y dudas: `docs/dias/DECISIONES_V113i.md`. Capturas: `docs/dias/V113i_capturas/` (fecha especial, cierre 1 y 2, HOY con transporte; Roma y Lanzarote, «nuestra ruta» y «la hago yo», 390 y 360 px).

## Hecho
- Orden: fecha especial sola → cierres con calendario de oro (todos, con flechas, puntos, [Siguiente]/[Entendido]).
- Nochebuena, Navidad con transporte y mercadillo fuera de la ventana; el transporte útil, en HOY ese día.
- Roma: Navidad, Semana Santa, cumpleaños (línea de arriba y título separados). Lanzarote: Navidad, Carnaval, Virgen de los Volcanes, cada una con su dibujo; el motor de coche de Lanzarote ya da fecha especial y cierres (el 1 de enero: Fundación y Casa-Museo César Manrique).

## Pruebas (resultados reales)
- `pruebaV113i`: 127 comprobaciones, 0 fallos (código, motor, Roma/Lanzarote, nuestra ruta/la hago yo, con y sin pase, 390 y 360).
- `pruebaJutrip` 130/0 · `pruebaDestinos roma` 104/0 · `pruebaDestinos lanza` (ver entrega) · `pruebaV100_rutas` 70 bien/0 fallos.
- Puestas al día y pasadas: `pruebaTanda10M_motor` 46/0, `pruebaTanda10M_app` 69/0, `pruebaV38_avisos` 16/0, `pruebaTanda10L` 23/0, `pruebaTanda7_respuestas` 264/0, `pruebaV102c` 54/0, `pruebaV88` 62/0, `pruebaTanda10N4_campana` 55/0, `pruebaTanda10N4_franja` 130/0.
- `tsc -p tsconfig.app.json` limpio y `npm run build` completo limpio.
- NO pasadas: la batería completa, `pruebaNavidad` (auditoría, no pasa/falla; solo se ejecutó), `pruebaV38_resumen`, `pruebaV112a`, `pruebaV12`.

## Migraciones
Ninguna. Sin consultas nuevas a Supabase. `PERMITIR_SUPABASE_REAL` no se usó.

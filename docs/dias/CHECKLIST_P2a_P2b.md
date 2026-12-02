# CHECKLIST P2a y P2b

## P2a · Los 13 fallos de verdad de la P1 (2-dic)
- [x] 1. Fase6y5: la parte «en vivo» pasó a `pruebaFase6y5_envivo_real.mjs` (la batería la deja fuera); la fila «100 Presepi in Vaticano» y el SQL, en DECISIONES_P2a (lo hace Eric).
- [x] 2. Castillo a las 15:00: ya sale a su hora y con su marca (`useRouteStore`; 643/0).
- [x] 3. `PrimerDia.tsx` usa el icono «estrella» de `iconos.ts` (6z3 en 0).
- [x] 4. Reserva grande de tarde el día de llegada: el bloque se queda entero el día 1 (motor de Roma; 7_llegada 61.080/0; barrido de 365: ver REPASO_P2a).
- [x] 5. Demo de logros regenerado (8c en 0).
- [x] 6. `overflowY: 'hidden'` en la fila de fotos del resumen (V25 en 0).
- [x] 7. V79_a: la app ya cuenta 2 h para todos; la prueba fija el minuto de «Ya en el aeropuerto» (80/0).
- [x] 8. V35B_campana: era el atajo (sin viaje no se enseña el resumen); ahora deja un viaje de ejemplo (47/0).
- [x] 9. RetoquesTarjetas: nombre corto en la nota de la comida (app) y espera a los días (prueba); «En coche/A pie» es el diseño de la V67 (52/0).
- [x] 10. Línea gris del pase en DÍAS: quitada (ya no puede darse desde la V68) con sus comprobaciones.
- [x] 11. 10S3_D: horas reales del Free Tour leídas de `freeTourHoras.js` (32/0).
- [x] 12. «Reorganizar» tras mover una parada: la app ya funcionaba; la prueba usaba fechas pasadas y ahora el viaje va a 30 días vista (10S7_R 37/0).
- [x] 13. V38D: el estallido ya no se pide dos veces en el estudio (39/0).
- [x] 14. Borrado `TuExcursionEnHoy.tsx` (nadie lo usaba).
- [x] `npm run build` sin errores; `pruebaJutrip` en 0 (130).
- [x] Batería entera (375 pruebas, 129 min): 366 ✅ / 9 ❌; las 9 repetidas solas o puestas al día: 375 ✅ / 0 ❌ (detalle en REPASO_P2a.md). Barrido de 365 fechas de Roma: 792.888 viajes, 0 fallos.
- [ ] Eric: la fila de `place_photo_cache` (punto 1) y lo de DECISIONES_P2a.md (7, 9, 10).
- Entregables: `REPASO_P2a.md`, `DECISIONES_P2a.md`, `P2a_puntos.json`, esta sección.

## P2b · (la añade el agente de la P2b)

## P2b · Los fallos del iPhone (2-dic)
- [x] 1. App pillada: red común `capasSeguras.ts` (sin causa única; sin probar en un iPhone de verdad).
- [x] 2. Sonido antes que la pantalla: `sonar()` espera al primer fotograma.
- [x] 3. Fechas: libres antes, bloqueadas durante y después (salvo administrador con modo de pruebas); «Actualizando tu ruta…» más visible. Servidor/base de datos: NO (hace falta una migración; la decide Eric: `P2b_PROPUESTA_MIGRACION_FECHAS.sql`, sin aplicar).
- [x] 4. «Tu primer día»: sale al crear un viaje que empieza hoy, ya con todo puesto; ya no tapa otras pantallas en las demos.
- [ ] 5. EXP de Eric: Perfil arreglado (330 de 1.300 · 1.730 en total); su cuenta real no se ha podido leer (Eric: mira `/admin` › Logros).
- [x] Pruebas finales con el código final (sola cada una): pruebaP2b 0 · pruebaV92b 0 · pruebaV91 0 · pruebaJutrip 0.
- [x] `npm run build` sin errores.
- [x] Las 37 caídas de la batería, repetidas solas: 34 pasan en 0 (eran carga: Chrome compitiendo y esperas largas), 3 salen igual que ya salían antes de la P2b (OK* en la batería de la P2a, no son de la P2b: `pruebaFotosLanzarote` 238/0 con cierre raro de node; `pruebaTanda10H` y `pruebaTanda10I`, texto viejo de la V66 y de Design). 0 regresiones de la P2b. Detalle: `docs/dias/_p2b_repeticion.json`.
- [ ] Eric: decidir la migración de fechas (DECISIONES_P2b 1 y 2).

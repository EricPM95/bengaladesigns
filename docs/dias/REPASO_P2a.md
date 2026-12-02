# REPASO P2a (2-dic) — los 13 fallos de verdad de la P1

Sin migración de Supabase. En producción no se ha escrito nada. Detalle y dudas en `DECISIONES_P2a.md`.

**Batería entera (375 pruebas; las 9 del Supabase real se saltan solas) en 129 min:** 366 ✅ / 9 ❌. Las 9, repetidas solas: 4 caídas por la carga (pasan en 0), 1 mía (el atajo del punto 8, arreglado), 2 rojas desde la V92b (puestas al día) y 1 espera a ojo de la prueba (arreglada) y 1 que me obligó a deshacer un cambio mío (V86h): **375 ✅ / 0 ❌**. **Barrido de 365 fechas de Roma** (4 trozos): **792.888 viajes, 0 fallos**, 0 pendientes del motor. `npm run build` sin errores; `pruebaJutrip` 130/0.

## Los 14 puntos
- ✅ **1. Fase6y5 (fila «100 Presepi in Vaticano»).** La parte «en vivo» está en `pruebaFase6y5_envivo_real.mjs` (la batería la deja fuera). Sigue dando 1 fallo, que es verdad (la fila está en producción): **la limpia Eric** (la fila y el SQL, en DECISIONES_P2a). `pruebaFase6y5_pantallas`: 235/0.
- ✅ **2. Fase6y4 (Castillo 15:00 → 15:45 sin marca).** Causa en `useRouteStore.addReservation` (el sitio iba solo por fuera): ahora lo pide al motor y sale por dentro, a su hora y con su marca, en todos los días y destinos. 643/0. Comprobado también en Lanzarote (Jameos del Agua a las 15:30: a su hora, con marca, un solo día).
- ✅ **3. Tanda6z3.** `PrimerDia.tsx` usa `ICONOS.estrella`. 94.458/0.
- ✅ **4. Tanda7_llegada.** Motor de Roma (`listasTrip.js`): el bloque de la reserva grande (Coliseo + Arco + Foro; Museos + Plaza + Basílica) ya no pasa detrás de la reserva ni sale por cierre: se queda el día 1 entero. 61.080/0 y barrido de 365 en 0. Lanzarote no cambia (motor de coche).
- ✅ **5. Pantallas8c.** Regenerado solo `src/lib/logrosDemo_ganados_datos.json`. 1.641/0.
- ✅ **6. V25.** `overflowY: 'hidden'` en la fila de fotos del resumen. 89/0.
- 🟡 **7. V79_a (resumen a 1 h 59 en Lanzarote).** La app ya cuenta 2 h para todos los destinos desde «Ya en el aeropuerto»; la prueba creía que ese momento eran siempre 30 min tras salir. Prueba al día (fija el minuto): 80/0 en Roma y Lanzarote. Marcado 🟡 porque no he cambiado la app: Eric decide si quiere unificar la cuenta del trayecto (DECISIONES 7).
- ✅ **8. V35B_campana.** Era el atajo (sin viaje abierto el resumen no se enseña nunca): ahora deja un viaje de ejemplo en desarrollo. Con él, el resumen se abre y suena (`dia_completo`). 47/0.
- ✅ **9. RetoquesTarjetas (Lanzarote).** Arreglo en la app: la nota de la comida pintaba el nombre de dentro («Haría y el Valle de las Mil Palmeras»); ahora el corto. «En coche/A pie» que falta: es el diseño de la V67 (sin sitio, icono + minutos) y la prueba lo acepta; Eric decide si quiere la palabra siempre. 52/0.
- ✅ **10. 10S4_H y 10S3_D (línea gris del pase).** Ya no puede darse desde la V68 (la franja la decide la hora): quitada la línea, su texto y sus comprobaciones. 10S4_H 41/0.
- ✅ **11. 10S3_D (hora del Free Tour).** La prueba lee las horas reales de `freeTourHoras.js` y usa los botones de la hoja. 32/0.
- ✅ **12. 10S7_R (Reorganizar).** La app ya lo hace con un viaje de fechas futuras; la prueba usaba un viaje de octubre, ya «pasado». Prueba al día (viaje a 30 días vista), app sin tocar. 37/0.
- ✅ **13. V38D.** El estallido del emblema se pedía dos veces solo en el estudio de sonidos (visor y reproductor). Quitado el duplicado. 39/0.
- ✅ **14. Código muerto.** Borrado `TuExcursionEnHoy.tsx` (buscado antes: nadie lo usa).

## Qué no he podido comprobar
- **Producción en iPhone:** se comprueba tras el push (ver el informe final).
- **Barrido en Lanzarote:** el cambio del motor (punto 4) es solo de Roma; el de la reserva (punto 2) es del almacén común y lo he visto con un caso de Lanzarote, no con un barrido.
- **`pruebaFase6y5_envivo_real`** sigue en rojo hasta que Eric limpie la fila de producción.
- Con el «Modo viajes de prueba» (día simulado) Reorganizar sigue contando con el reloj real (decisión de Eric, DECISIONES 12).

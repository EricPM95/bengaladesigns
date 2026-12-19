# Informe V108e — el teclado, el lápiz de DÍAS y «Coincide con tu visita a…»

**1. Hoja que salta con el teclado (iPhone).** Arreglado en la pieza común `src/lib/tecladoDeHojas.ts` y `src/index.css`: los saltos de Safari al deslizar ya no cuentan como «teclado cerrado» (se espera 300 ms), deslizar no pelea con `scrollIntoView`, la página de detrás no se desliza y, si los campos suben y el título sale, una copia del título se queda arriba (la cruz ya iba fija). Probado en WebKit 390×844 con teclado simulado (con los saltos de Safari) en: coche, ferry, tren, «otra reserva», alojamiento, entrada y vuelo: título y cruz a la vista, la hoja no cambia de alto, [Guardar] se ve (o al final de los campos). No se pudo probar en un iPhone de verdad: hay que confirmarlo (ver DECISIONES, punto 2).

**2. Lápiz en las reservas sueltas de DÍAS.** Coche (recogida y devolución), tren, autobús, ferry y «otra» siguen con su tarjeta de siempre y ganan el mismo lápiz de RESERVAS (`LapizDeReserva`), que abre la misma hoja de editar (`EditorDeSueltoEnDias`). Con otra hora, la tarjeta se recoloca en DÍAS. Igual sin pase y con pase.

**3. Aviso «Coincide con tu visita a…».** Una sola función pura, `src/lib/reservasQueCoinciden.ts` (`reservasQueCoinciden`), la usan DÍAS (franja naranja con triángulo dentro de la tarjeta suelta: «Coincide con tu visita al Coliseo» / «Entras a las 9:15 y acabas hacia las …»; con otra suelta «Coincide con tu ferry · 10:00») y RESERVAS (línea pequeña al final de la tarjeta: «Coincide con tu visita al Coliseo (9:15)»; en entradas, excursiones, coche, ferry, tren, autobús y «otra»). Solo reservas ya hechas y con hora; sin pastilla «ENTRADA · 9:15»; nunca prohíbe y se va sola al cambiar la hora o borrar la otra reserva.

**Archivos:** `reservasQueCoinciden.ts`, `CoincideConTuVisita.tsx`, `EditorDeSueltoEnDias.tsx`, `DayDetailPanel`, `TarjetaDeCocheDelDia`, `TarjetaDeTransporteHoy`, `ReservaPlegable` (prop `pie`), `OtrasReservas`, `CochesDeAlquiler`, `CocheDeViaje`, `EntradaConBillete`, `ExcursionConBillete`, `EntradasYFreeTour`, `ExcursionesReservas`, `reservationOverlaps` (exporta `durationOf`), `tecladoDeHojas.ts`, `index.css`.

**Capturas:** `docs/dias/V108e_capturas/` (Roma y Lanzarote, nuestra ruta y «la hago yo»: aviso en DÍAS, en RESERVAS, hoja de editar, coche, aviso que se va; y WebKit con el teclado antes y después de deslizar).

**Pruebas:** `pruebaV108e` nueva: pura 6, Roma 48, Roma «a mano» 39, Lanzarote 39, Lanzarote «a mano» 39 (sin pase y con pase en cada una), WebKit 134: 0 fallos. Otras: ver abajo. `npx tsc -b` limpio. Sin batería.

**Migración:** ninguna. **Supabase real:** no se usó.
**Dudas:** ver `DECISIONES_V108e.md` (no se encontró el dibujo de Design; el Coliseo reservado dura en nuestros datos 2 h 45, no 1 h 15; confirmar el teclado en un iPhone).

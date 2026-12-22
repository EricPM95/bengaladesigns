# DECISIONES V113x · Entradas, excursiones y free tour en grupo

## Lo que se decidió
1. **Sin migración.** Todo sale de `paraQuien` de la reserva y de los documentos que ya existen (`documentos_de_entrada`, V65; la V113t ya añadió sus tipos). Nada nuevo a Supabase: 0 consultas nuevas.
2. **Una pieza común** para las tres cosas: cuentas puras en `src/lib/entradaEnGrupo.ts` (`textosDeLaEntradaEnGrupo`, `rotuloDeTalon`, `rotuloDelBloqueDeOtro`, `pieDelQrGrande`) y pintura en `EntradaEnGrupo.tsx` (`useTextosEnGrupo`, `CuerpoEnGrupo`, `CodigoGrande`, `RotuloDeBloqueDeOtro`). `TarjetaEntradaDesign` (entrada y free tour) y `TarjetaExcursionDesign` solo la montan. Piezas reutilizadas: `MasDatosPlegable`, `Check` y `HojaCambiarMiBillete` (V113t), `CarasDeLaReserva` (V113v), `CodigoPantallaCompleta` con `otros` (V113t).
3. **Un QR por persona:** fila cerrada «✓ Tu entrada · 3 de 4»; abierta, «Más datos» plegado, «LOS DE CADA UNO» (los demás, nunca tú: ✓ o «Falta su entrada» + «+ Añadir la de Leo») y «Cambiar mi entrada» en gris (hoja con Subir otra / Corregir los datos / Quitar mi entrada). «+ Añadir la de Leo» abre «Las entradas de cada uno» (V65), donde se sube o se escribe a mano (gratis; del pase solo va el documento).
4. **Un QR para todos o sin documento (excursión, free tour):** «✓ Tu reserva · 4 personas», «Más datos» plegado y las caras («EN ESTA EXCURSIÓN» / «EN ESTE FREE TOUR» / «EN ESTA ENTRADA»). Free tour solo apuntado: igual, con el ✓ aunque no haya documento. Una excursión o entrada con varias personas y NINGÚN código aún: «Datos de la excursión» como siempre y debajo las caras (no se pinta una lista de «Falta» para todos).
5. **Quien no va no sale:** no está en `paraQuien`, así que no tiene entrada ni cuenta («3 de 3»); sin franjas ni textos.
6. **Quien va a otra hora:** es otra reserva suya; sale con su título «ENTRADA DE MARTA» (o «EXCURSIÓN DE…», «FREE TOUR DE…») encima de su tarjeta, que entra ABIERTA con «Reserva de Marta» y su cara.
7. **El simbolito de la tarjeta** pasa de «TU ENTRADA / TU EXCURSIÓN / TU FREE TOUR» a «ENTRADA / EXCURSIÓN / FREE TOUR» (tal cual el dibujo).
8. **QR en grande:** el título dice «Coliseo · 4 personas» (con grupo); empieza en el tuyo (o en la persona que se toca) y se desliza; si es un solo QR, el pie dice «Un solo QR para los 4». Es la pantalla de la V113t (blanca), no la azul noche del dibujo B/C: la V113t ya fijó esa pantalla para los billetes y no se ha hecho otra.
9. **F · en DÍAS:** en la parada con entrada o free tour, SOLO las caras pequeñas de quien va (foto del perfil o inicial; sin nombres; tú primero), en una línea bajo el horario (`CarasPequenas`, `useCarasDeLaParada`). Es la unión de las personas de todas las reservas de ese sitio. Con un viaje de una persona, nada.
10. **Viajando solo (H):** la de siempre; la tarjeta sigue entrando cerrada (regla V111k/V113d), no abierta como en el dibujo H (que muestra la lista abierta para enseñarla).

## Lo que se quitó (apuntado)
- En grupo, la fila «PERSONAS» («Tú y Eric · La compró Eric») de la lista ya no sale (las caras y «Los de cada uno» dicen quién va). Viajando solo no cambia.
- En grupo, el bloque oscuro del QR que se desliza dentro de la tarjeta (`BloqueDelCodigo`) ya no se pinta: lo sustituyen «Los de cada uno» y el QR grande. El componente sigue en el proyecto (se usa sin grupo).

## Dudas para Eric
- ¿Quieres el QR grande azul noche del dibujo (B y C) para entradas y excursiones? Hoy usan la pantalla blanca de la V113t.
- En el móvil de quien NO es administrador, la fila «Falta su entrada» + «+ Añadir la de Leo» solo sale si esa persona puede subir la de Leo (`puedeSubir`).
- «La compró Eric» se pierde en grupo (ver arriba). ¿Se vuelve a poner en «Más datos»?

## Pruebas
- PASADAS: `npx tsc -p tsconfig.app.json --noEmit` (0 errores), `npm run build` (ok), `node scripts/destino/pruebaV113x.mjs` (9 comprobaciones de las cuentas puras, 0 fallos).
- NO PASADAS (modo rápido por orden de Eric): batería, `pruebaDestinos`, capturas, pruebas viejas de entradas y excursiones (algunas buscan «TU ENTRADA» o el bloque oscuro), nada probado en pantalla con dos cuentas.

## Procesos
No se arrancó Vite ni Chrome de prueba; no se tocó `server/` (la API de 8787 sigue como estaba, PID 25860, sin Civitatis).

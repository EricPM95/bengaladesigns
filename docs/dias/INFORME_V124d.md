# V124d · DÍAS: la noche solo para lo nocturno y la lista de días

## Punto por punto

### 1. REGLA NUEVA: «NOCHE» solo para experiencias nocturnas (captura 05)
- ✅ HECHO — Caso de la captura (Free Tour 17:00, cena, Pirámide Cestia): la Pirámide se queda en la tarde y la cena va detrás. Una parada de día nunca abre ni entra en «Noche», ni por la hora ni por la franja guardada (`DayDetailPanel.tsx`, `lib/franjaDelDia.ts`). Visto en pantalla en Roma y Lanzarote.
- ✅ HECHO — «La noche es solo para experiencias nocturnas»: una sola cuenta, `esNocturna` (de noche, mirador de noche, atardecer, Free Tour desde las 19:00, algo reservado desde las 20:00).
- ✅ HECHO — Sin pase no se mueve nada de franja: sigue cada cosa en la suya aunque el día se alargue; solo cambia dónde va la cena.
- ✅ HECHO — Con pase, al Reorganizar: si cabe con la cena como mucho a las 21:30 (la hora de cada destino, `cena_horas`; 22:00 en tardes largas), va antes de la cena; si no, pasa a un día posterior donde quepa o, si no cabe en ninguno, a «Lugares pendientes» (`lib/antesDeCenar.ts`). Visto en pantalla en Roma.
- ✅ HECHO — Qué hacía antes Reorganizar con una parada de día en la NOCHE: el motor ya la trataba como de día, pero al guardar solo repartía las horas por posición; si el orden no cambiaba (lo normal tras un Free Tour fijo), no hacía nada y la parada seguía en la NOCHE. Ahora, además, mira si cabe antes de cenar.
- ✅ HECHO — Viajes ya creados con paradas de día en la NOCHE: al abrirlos vuelven a su franja, sin quitar ni cambiar horas (`conLaNocheSoloDeNoche`).
- ✅ HECHO — Genérico para todos los destinos, «nuestra ruta» y «la hago yo». En coche (Lanzarote) no se mueven paradas sueltas entre días (cada día es una zona).
- 👀 HECHO SIN VER EN PANTALLA — La misma regla en HOY (`ParadaHoy.tsx`, `hoyParada.ts`).
- ❓ DUDA — Al RESERVAR una hora con pase, la app sigue sin pasar nada a otro día (regla V100e «nada desaparece»): eso lo hace el botón Reorganizar. ¿Lo dejamos así?
- ❓ DUDA — Al otro día solo se mira hacia delante (nunca un día anterior). ¿Bien?

### 2. La lista de días cerrados (captura 14)
- ✅ HECHO — Títulos en Instrument Serif, de 20 a 25 px (23 en móviles estrechos) (`TarjetaDeDia.tsx`). Visto a 390 px.
- ✅ HECHO — Debajo del título solo «Barcelona → Roma · Día de viaje» o «Día de excursión»; en un día normal, nada.
- ✅ HECHO — Fuera «Hecho · N fotos» (también «Ya pasó · Ver tu día») y «● Sin reservar», en todos los días. El ✓ verde de la derecha se queda.
- ✅ HECHO — También salen de la lista cerrada las horas y la reserva de la excursión y «Añade tus sitios»; se ven al abrir el día.
- ❓ DUDA — «Añade tus sitios» (la hago yo): ¿lo quieres también con el día cerrado?

## Pruebas
- `npx tsc -p tsconfig.app.json --noEmit` y `npm run build`: bien.
- En 0 fallos: pruebaV124d (nueva, 52), pruebaDestinos (215), pruebaJutrip (130), pruebaV100_rutas (70; 1 ruta de 60 con su pendiente ya conocido), 10S10_A, 10S10_B, 10S10_D, 10S7_Q, 10S7_R, V18, V24, V27, V42, V68, V86h, V102c, V103e, V104c, V110a, V111e, V114c, V115a_vercomo, V124c, Fase6y_manual.
- Con fallos: V103j (6), V105d (2) y 10S10_C (1). Dan los mismos fallos, en el mismo número, con la app del commit anterior (V124c): no son de esta tanda. V103j y V105d fallan en la franja «Ver cómo» de Lanzarote; 10S10_C, en que no se abre la hoja de la excursión en RESERVAS.
- Pruebas puestas al día por los cambios pedidos: Fase6y_manual, 10S10_A (una parada de día detrás de la cena ya no es «Noche»), V102c, V18, V24, V27, V42.
- Sin batería completa (como se pidió).
- En `pruebaV124d`, «la hago yo» se simula marcando los días del viaje como manuales; el recorrido real de «la hago yo» lo cubre `pruebaDestinos`.
- No se ha usado `PERMITIR_SUPABASE_REAL`. Nada tocó producción.

## Migración
Ninguna.

## Sección propuesta para CLAUDE.md (no editado)
## V124d (Eric): la noche solo para lo nocturno
- **Una parada de día NUNCA sale bajo «Noche»** (ni por hora, ni por franja del motor, ni detrás de la cena). Qué es nocturno lo dice `esNocturna` (`lib/franjaDelDia.ts`); la cena va detrás de la última parada de día salvo que el viajero la ponga a mano antes (`cenaAMano`).
- **Reorganizar (con pase):** la parada de día va antes de cenar si cabe con la cena como mucho a la hora tardía del destino (`cena_horas`); si no, a otro día o a pendientes (`lib/antesDeCenar.ts`). Un destino nuevo pone su `cena_horas`.
- **Lista de días cerrados:** título en Instrument Serif; debajo solo «X → Y · Día de viaje» o «Día de excursión».

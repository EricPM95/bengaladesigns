# Informe V130g · colores de las caras, aerolíneas y fallos de la batería

No hay migración. No se ha usado el Supabase de producción (ni el interruptor). No se ha tocado `src/components/route/reservas/*`.

## Punto por punto

### 1. Los colores de las caras
- El administrador, azul noche — ✅ HECHO — visto en «Personas del viaje».
- Los niños, verde pastel — ✅ HECHO — igual que antes.
- Los demás adultos, lila, naranja y rosa por turnos (el 4.º, lila) — ✅ HECHO — visto en «Personas del viaje» (Roma y Lanzarote).
- Cada persona con SU color fijo, el mismo en todos los móviles — 👀 HECHO SIN VER EN PANTALLA en dos móviles — probado con dos cuentas imitadas. El color se guarda en el viaje (`turnosDeColor`).
  - «Personas del viaje»: ✅.
  - «¿Quién va?», DÍAS y la cartera («¿Quién debe a quién?», «¿Cuánto te ha pagado?»): 👀.
  - RESERVAS: ❌ NO HECHO en tres círculos que pintan su propio color dentro de la carpeta de reservas: `LasEntradas.tsx` (`cara`), `TarjetasDeEmbarque.tsx` (`cara`) y `PiezasDesignReservas.tsx` (`ParaQuienDesign`). Para el primer Code: usar `tonoDePersona` de `lib/ninos.ts`. El resto de círculos de RESERVAS ya lo usan.
- Una sola función en `lib/ninos.ts` (`tonoDePersona`) — ✅ HECHO.

### 2. «Paga solo» fuera
- Fuera «Paga solo» — ✅ HECHO — «Personas del viaje».
- Solo se dice algo cuando alguien paga con otra persona — ❓ DUDA — hoy se ve el recuadro «ALI y ERIC · Pago compartido». ¿Te vale, o quieres además «Paga con ALI» debajo de cada nombre?

### 3. La lista de aerolíneas
- Añadidas NT, YW, LS, W4, W9, PC, DE, X3, BY, 3O, AT y otras 38 que vuelan a esos destinos — ✅ HECHO — `lib/aerolineas.ts` (👀 no miradas una a una en pantalla).

### 4. Fallos de la batería del 28-dic
- Último día con vuelo a las 15:00 — ✅ HECHO — tras «Adaptar», nada acaba después de la hora de salir; lo que sobra va a «Lugares pendientes». Probado en Roma. En Lanzarote la hora la da el motor de coche, que no se ha tocado; ese caso no se ha probado.
- Teguise y el Castillo de Santa Bárbara juntos — ✅ HECHO — «van juntos» vale ya en coche (`lib/vanJuntos.ts`).
- `van_juntos` en `_a_mano.json` — ✅ HECHO.
- Peso al abrir — ✅ HECHO — 324 KB comprimidos (antes 398, tope 340) y 938 KB de código sin comprimir (tope 1.024); con los estilos, 1.042 KB en total.
- «Te avisaremos» sin emoji — 👀 HECHO SIN VER EN PANTALLA.
- Dos niños sin nombre de la misma edad — ✅ HECHO — «N1», «N2», y en las listas el segundo lleva un 2.

### 5. DÍAS: «Solo por fuera» no pierde su botón
- Conserva el botón y la etiqueta «Por fuera» con el ojo — ✅ HECHO.
- La hoja: Reservar entrada · Ya la tengo · Quiero entrar — ✅ HECHO.
- Reservar o «Ya la tengo» la devuelve por dentro — ✅ «Ya la tengo» y «Quiero entrar», vistos; reservar ya lo hacía (👀).
- Sigue sin contar como pendiente — ✅ no cambia.

### 6. Pruebas
- `pruebaV130g` — ✅ HECHO, 0 fallos: aerolíneas, colores, sin «Paga solo» y «Solo por fuera» (Roma y Lanzarote, las dos formas, con y sin pase). Los colores entre dos cuentas y N1/N2 van en `pruebaV130b`; las 15:00 en `pruebaTanda10S7c_Y`; Teguise en `pruebaV125g`.
- `pruebaV130f` — no existe ese archivo: lo de la V130f está dentro de `pruebaV130b`, que pasa.
- `pruebaV130b` — ✅ 0 fallos.
- `pruebaRepaso` — ✅ 32 puntos, 0 fallos. La última prueba se cortó por el límite de tiempo y se repitió sola: 0 fallos.

## Otras pruebas
`tsc`, `npm run build`, `pruebaDestinos` (215), `pruebaV100_rutas`, `pruebaJutrip`, `pruebaV87`, `pruebaV113g`, `pruebaV124g`, `pruebaV125g`, `pruebaV130c`, `pruebaV123d`: 0 fallos.

`pruebaV113g` pedía dos cosas que ya se cambiaron a propósito (la sección «Solo por fuera» sale abierta, V129m; sin pase no hay candado al subir, V126a): puesta al día.

## Para volver a mirar en el repaso
- «Personas del viaje»: colores y sin «Paga solo».
- DÍAS: una parada «Solo por fuera» y su botón.
- Presupuesto › «¿Cuánto te ha pagado?»: las dos caras.
- El último día tras «Adaptar» a los vuelos, y Teguise en Lanzarote.

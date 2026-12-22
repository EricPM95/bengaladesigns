# Decisiones V113k (exclusivos al final del día y 6 notificaciones)

Palabras sencillas. Lo que se decidió sin preguntar, y lo que Eric debería mirar.

## 1. Exclusivos

- **Dónde se apartan.** El servidor sigue dando los exclusivos y su EXP igual. Pero toda respuesta de logros pasa por `llamar` (`src/lib/logros.ts`) y ahí `apartarLogrosDeViajero` los saca antes de que lleguen a la parada (`src/lib/exclusivosDelViaje.ts`). Se guardan en el móvil, por viaje (`jutrip:exclusivos:<viaje>`). Ninguna consulta nueva a Supabase.
- **Los cuatro:** Viajero fundador, Edición Cero, Primeras huellas y la edición del año (`fundador`, `probador`, `pionero`, `edicion_anio`). Solo salen los que existen para esa cuenta y ese destino (los de persona, en cualquier destino; el del destino, solo si ese destino lo tiene).
- **Cuándo salen** (todo en `puedenSalir(viaje, motivo, conPase)`):
  - Sin pase: nunca, tampoco el día de prueba (se quedan guardados, marcados `_sinPase`).
  - Con pase, final del primer día que se usa HOY con pase: justo ANTES del resumen del día (turno `exclusivos` de la fila, antes de `resumenDia`). Si ese día no se ganó nada y no hay resumen, salen solos en cuanto el día se completa o se abre la app esa noche (el mismo momento en que saldría el resumen).
  - Comprar el pase: si ya se usó HOY en ese viaje (su día de prueba), salen a los 4 s de volver a la app con el pase (`SEGUNDOS_TRAS_COMPRAR`, entre los 3 y 5 s pedidos, solo con la pantalla a la vista). Si no se usó (o el pase se compró antes del viaje), esperan al final del primer día en que se use HOY.
  - Tras el viaje (30 días de reclamar): salen justo después de ver lo reclamado con fotos.
  - Si no se usó HOY en todo el viaje: al cerrarlo, antes del resumen del viaje.
- **«Usar HOY»** = tocar [Visto] / [He terminado] en una parada (aunque no dé nada) o subir una foto de la galería válida (del sitio y de la fecha). La pregunta de las 12:00 sin contestar no cuenta (el Visto no se ha guardado). **Duda para Eric:** una foto hecha con la cámara de la app (no de la galería) no cuenta como «usar HOY» en esta tanda, porque el prompt solo nombra la galería; si debe contar, es una línea en `anotarUsoDeHoy`.
- **La EXP** de los exclusivos no se enseña en la parada (se resta de la línea de EXP de esa parada); sí se cuenta en el servidor. Decisión mía: es lo más sencillo y evita enseñar «+40 EXP» de algo que aún no se ve. **Duda para Eric:** si prefiere que la EXP salga junto a los exclusivos al final del día.
- **«Saltar» dentro de los exclusivos** abre la hoja de logros (comportamiento de siempre del reproductor); no se ha tocado.
- **Borrar un viaje** olvida sus exclusivos guardados (`olvidarExclusivosDe`, en `eliminarViaje.ts`) y «Empezar de cero» no necesita tabla nueva (todo está en el móvil).

## 2. Notificaciones al móvil: solo 6

Se decide en un solo sitio: `TIPOS_AL_MOVIL` / `quedaAlMovil` (`shared/avisos/avisosDeEspera.js`). El servidor (`server/avisosViaje.js`) no guarda ni manda nada que no esté en la lista, y el `tick` marca como hechas las filas viejas de otros tipos que quedaran guardadas (nunca salen). No se ha borrado el código de los avisos quitados (llegada, atardecer, tiempo, vuelta, resumen del día, víspera, reservas, sorpresas, aniversario): solo se filtran, por si Eric cambia de idea.

| # | Notificación | Cuándo sale | Quién la recibe |
|---|---|---|---|
| 1 | 🎁 Te regalamos tu primer día / un día con HOY | 3 días antes del viaje, una vez (V113j) | con y sin pase |
| 2 | 🏅 Has ganado un emblema exclusivo | 20 min antes de la hora del resumen del día (21:40), UNA vez por viaje, solo si hay alguno sin ver | solo con pase |
| 3 | 📖 Tu resumen del viaje está listo | 2 h después de la hora del vuelo de vuelta (o del fin del viaje), una vez | con y sin pase, si hay algo que enseñar y no se ha visto |
| 4 | ⏳ Te quedan 15 días para reclamar tus recompensas de {destino} / Últimos 5 días… | a los 15 y a los 5 días que quedan de los 30 posteriores al viaje, a las 10:00 | con y sin pase, solo si aún le quedan cosas de su ruta sin ganar |
| 5 | ☀️ Buenos días | por la mañana, como ya salía | los de siempre |
| 6 | 🎟️ Sal ya para llegar a tu entrada de las 17:00 en el {sitio} | a la hora de salir hacia la entrada | solo una ENTRADA con hora y solo si se va justo de tiempo |

- **«Va justo»** (`vaJusto`, `JUSTO_DE_TIEMPO_MIN = 20`): entre el final de la parada de antes (su hora + su duración) y la hora de salir (la de la entrada menos el trayecto) sobran 20 min o menos. Sin parada de antes, no avisa (lo dice el buenos días). La puntualidad de la web oficial solo cambia la frase («Allí son muy puntuales…»). **Duda para Eric:** el prompt dice «solo si va justo de tiempo» sin dar el número; he puesto 20 minutos. Free Tour, barcos, trenes, autobuses y excursiones ya no avisan.
- **Ya NO van al móvil:** llegada, atardecer, tiempo de mañana, avisos de la vuelta, resumen del día, víspera, lo que falta en RESERVAS, sorpresas, aniversario y «¿Qué te ha parecido…?» (esta sigue dentro de la app; `programarMeGustaEnElServidor` ya no llama al servidor y el servidor contesta `ya_no_va_al_movil`).
- Los títulos llevan su emoji (los de Eric). La regla vieja «ningún dibujo en las notificaciones» (V94a) se cambió: solo valen esos seis (🎁 🏅 📖 ⏳ 🎟️ ☀️) y el ❤ del botón.
- **Consultas a Supabase (regla V36):** `espera_exclusivo` y `espera_plazo*` hacen, solo cuando toca mandarlas, una carga de logros de esa cuenta (30-60 KB, una vez por viaje y aviso); nada en bucle. `exclusivosPorVer` lee de esa misma carga.

## 3. Tres cosas que choqué o cambié de pruebas viejas
- `pruebaV94b` / `pruebaV94a` / `pruebaV106e` / `pruebaEstabilidad` / `pruebaV110a`: miraban cosas que Eric ha quitado (la víspera, el resumen del día, reservas, sorpresas, aniversario, «Sal ya» para todo tipo de reserva, «¿Qué te ha parecido…?» en el servidor) y que los exclusivos salgan en la parada. Se han puesto al día (ahora comprueban que YA NO salen).
- `pruebaTandaHOY3`: 13 comprobaciones eran de avisos quitados (llegada, atardecer, tiempo de mañana, tope de 4 al día con turnos…). Se saltan A PROPÓSITO (lista `OBSOLETAS_V113K` dentro del archivo) y las nuevas están en `pruebaV113k`.

## 4. Choques con V113p y V113q (billete por dentro, una hoja y un lápiz)
Ninguno: esta tanda no toca billetes, hojas ni lápices.

## 5. Migración
Ninguna. Todo vive en el móvil o en el plan de avisos que ya existe.

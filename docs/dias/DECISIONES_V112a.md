# DECISIONES V112a (21-dic) — arreglos del repaso: día de prueba, avisos al empezar, borrar

Todo vale para Roma y Lanzarote, «nuestra ruta» y «la hago yo», con y sin pase. Sin consultas nuevas a Supabase (todo vive en el móvil o usa llamadas que ya existían). Sin migración.

## 1. El orden al abrir el primer día
- **Fiestas (Navidad…) → lo cerrado → «Hoy es tu día de prueba» / «Tu primer día».**
- La franja «Hoy es tu día de prueba» pasa a prioridad 9 (`PRIO_DE_LO_ULTIMO`, `AvisosHoy.tsx`): `ZonaDeAvisos` la deja fuera mientras haya cualquier otro aviso de arriba (cerrado, urgente, tiempo…). Sale sola cuando la pantalla queda limpia.
- «Tu primer día» (pantalla grande, `MomentosHost`) espera a que se cierre la tarjeta de las fiestas (`seasonCardPending`), igual que ya hacían los avisos de fechas y las hojas de HOY.
- **Duda para Eric:** «Hoy empieza tu viaje a Roma» no existe como texto en la app. Lo he tomado como «Tu primer día» y la franja del día de prueba («Te regalamos tu primer día…» / «Hoy es tu día de prueba»). Si es otra pieza, dime cuál.
- **Duda para Eric:** «Tu primer día» es una pantalla a pantalla completa. Hoy solo espera a las fiestas; **no** espera a que se cierren los avisos de lo cerrado de HOY (algunos se quedan hasta que dejan de ser verdad y bloquearían la pantalla para siempre). Si quieres que también espere a esos, hay que decidir cuándo se da por «visto».

## 2. La X de «Hoy es tu día de prueba»
- `FilaDeAviso` tiene ahora la prop `cruz` (la X pequeña de siempre, `CruzDeAviso`, 44 px de toque). La franja la usa. Se acuerda en el móvil ese día (`trazo:hoy:avisos-cerrados:<viaje>:<día>`, lo que ya existía).

## 3. «Te queda medio día…» (`src/lib/usoDelDiaDePrueba.ts`)
- Se pregunta **una vez, al abrir HOY por primera vez ese día de las 12:00 en adelante**, antes de nada (`HoyV2`: si es el día de prueba pendiente de hoy, hay «mañana» en el viaje y no se ha usado el día). Antes solo la mandaba el servidor al primer [Visto] pasadas las 12:00, que es lo que salía a mitad de un día ya empezado.
- «Ha empezado a usar el día» se apunta en el móvil (`trazo:hoy:uso-del-dia:<día>`) cuando: abre «Tu primer día», toca [Ya he llegado] (parada, restaurante, excursión), manda un Visto, una foto o un Dorado (`mandarHecho`) o gana algo (`useLogrosStore.recibir`).
- Si aun así el servidor pregunta en un Visto y el día ya está usado: se contesta [Hoy] por detrás (`responderPregunta(tripId, 'hoy')`) y no sale la hoja. Si no se había empezado, sale como siempre (para no perder el Visto).
- El servidor **no cambia**: «una sola vez en la vida», `pregunta_hecha` y la respuesta (`/api/pase/prueba/responder`) son los de siempre.
- El último día del viaje no se pregunta (no hay «mañana» donde guardarlo).
- Solo en desarrollo, `window.__horaFalsa` (minutos del día) pone la hora para las pruebas.
- **Duda para Eric:** si la persona abre la app a las 15:00 el primer día, «Tu primer día» y esta pregunta salen a la vez; la pregunta sale primero (su efecto corre al montar HOY) y «Tu primer día» se apunta como usado al abrirse, así que no vuelve a preguntar. Si prefieres que «Tu primer día» espere a esta respuesta, hay que añadirlo a la fila de momentos.

## 4. El pase como libro
- La portada B1 («Tienes un día de prueba») solo sale desde 3 días antes del viaje (`DIAS_ANTES_DE_LA_PRUEBA`, la misma que HOY) o durante el viaje; antes, la portada A. Un viaje creado con 3 días o menos sale con B1 igual (la cuenta ya es ≤ 3).
- `pruebaV111i` miraba la B1 con el viaje a 7 días: ahora simula hoy a 3 días antes.

## 5. Borrar el último viaje
- Al borrar el viaje abierto sin que quede ninguno, el Perfil **ya no se cierra**: la persona se queda en él y «Mis viajes» sale como el de un viajero nuevo (`TarjetaPrimerViaje`, V102b). La app por debajo sigue en la primera pantalla (si cierra el Perfil, está ahí). Con otro viaje que abrir, se cierra como siempre.

## 6. Confirmación o [Deshacer], nunca las dos
Sitios que tenían las dos cosas (se quitó el [Deshacer]; el cambio se hace al momento):
1. **Eliminar un viaje** (hoja «¿Eliminar tu viaje?»): ya no hay «Viaje eliminado · Deshacer». Se borra al momento (antes esperaba 8 s) y sale un aviso de ARRIBA («Viaje eliminado» / «Has salido del viaje»), 5 s, sin botón. Si la nube falla, el viaje vuelve a la lista y se dice.
2. **Quitar un día** (DÍAS › «¿Quitamos el día…?»): sin «Día eliminado · Deshacer». El texto de la confirmación ya no dice «o con [Deshacer]».
3. **Recuperar un día como te lo preparamos** (DÍAS): sin «Día recuperado · Deshacer».
4. **Recuperar la ruta original** (RUTA › «¿Recuperamos tu ruta…?»): sin «Ruta recuperada · Deshacer».
5. **Cambiar un día por la excursión** (DÍAS › «¿Cambiamos el día por la excursión?»): sin «Día cambiado por la excursión · Deshacer».
6. **Pasar un día a la excursión** (RESERVAS › «Ponerla otra vez» › «¿Pasamos el día a la excursión?»): sin «Excursión de vuelta en tu ruta · Deshacer».

**Se quedan con [Deshacer] porque NO piden confirmación:** quitar una parada, quitar una excursión sin reserva, el descanso, «Añadir en un día nuevo», «Alojamientos ajustados», «Hemos montado tu día», el aviso de «Eliminar» de la campana, los avisos de HOY (saltar, pasar a otro día, quitar del viaje…). Las **hojas de propuesta de HOY** («Pasarlo al jueves» …) no son un «¿Seguro?» sino la propuesta del cambio, y siguen con su [Deshacer] (regla V43/V44). **Ya no tenían [Deshacer]** (V77): borrar una reserva, el alojamiento, el coche.
- Pruebas viejas actualizadas: `pruebaTanda10F` (borrar viaje), `pruebaV106d` (ya no mira los 8 s), `pruebaFase6y10_excursion` (cambiar un día por la excursión no deja aviso), `pruebaV111i` (la B1 con el viaje a 3 días).

## 7. El mármol en las hojas de abajo
- EXPLORAR › la lista: la hoja (`PlaceExplorerScreen`) pasa de `bg-bg` plano a `hoja-marmol`, y la barra de abajo del modo «elegir varios» se funde con un degradado del mismo crema, no con el `bg` plano.
- Hojas de abajo con fondo plano que ahora llevan `hoja-marmol`: el compañero (`Companero`), «¿De qué sitio es esta foto?» y «Reclamar» (`Reclamar`), la hoja del Visto (foto dentro y galería, `Hojas.tsx`), «Útil para el viaje» (`UtilParaElViaje`), el `Modal` genérico, «Elige tu título», «Elige un hueco», «Cuéntanos», la hoja del Resumen del viaje, la tarjeta del destino y el globo de la primera vez.
- **No se tocan:** el pasaporte (granate), las hojas oscuras (resumen de «Reclamar», el Visto de color), `FichaDorado` (fondo translúcido sobre la foto) y los botones flotantes.

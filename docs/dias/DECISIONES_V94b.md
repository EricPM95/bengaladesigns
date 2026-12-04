# V94b · Decisiones (3-dic)

El compañero de viaje (2 de 2): las piezas nuevas. **Sin migración nueva.**

## 1. La pastilla de la hora (T1)
- Va debajo de «Parada 2 de 4», con la hora y los grados («11:45 · sol 24 °C»), como dice tu encargo (el documento de diseño la pone al lado y solo con los grados).
- El icono es sol, luna, nubes o lluvia según la previsión de esa hora. Sin dato, solo la hora.

## 2. La historia al llegar (S1)
- Solo en los imprescindibles de cada destino (la lista que ya existía). El Vaticano, un solo mensaje: la marca está en los datos (`data/logros/roma.json` › `historias_juntas`). Lanzarote no tiene ningún conjunto.
- «Una vez por sitio y viaje» y «ya escuchada» se guardan en el móvil (sin migración).
- Con el mensaje, el nombre de la parada sobre la foto se acorta a una línea. El mensaje no empuja nada.
- En coche: «Nos quedan N min de carretera hasta…», desde 15 min, una vez al día, solo cuando se ve la tarjeta de la parada. Cuenta para el tope; el de la llegada, no.

## 3. ¿Te ha gustado? (G1)
- Usa los «me gusta» de siempre (la tabla `place_likes`, que ya existe). No hace falta migración.
- Solo sitios del catálogo que no tengan ya tu «me gusta», y la comida en un restaurante. Como mucho 3 al día.
- Del dibujo no se copia la línea «Toca el corazón si te ha gustado» (no está en la guía).

## 4. El calor
- «A mediodía» = lo más alto entre las 12 y las 14. El descanso se centra en la hora más calurosa entre las 13 y las 17, sin salirse de 13:00–18:00.
- **Primero se come.** Si la comida de hoy cae antes de que acabe el descanso, el descanso empieza al terminar de comer (se cuentan 75 min), aunque acabe algo después de las 18:00 (una comida a las 14:45 con niños acaba sobre las 19:00).
- En un día muy lleno, descansar 2 o 3 h deja muchos sitios en «Lugares pendientes». Se ve en «Así queda tu tarde» antes de guardar.
- Sale desde las 11:00 hasta 45 min después de la hora de comer. No sale en día de excursión, si ya hay un descanso o si hay una entrada, reserva o Free Tour entre las horas de calor y media hora después del descanso.
- Sin alojamiento guardado (o a más de 30 min) se propone la sombra; esa frase gana a la de familia. En Lanzarote, donde la tercera opción es la playa, se marca el café.
- Cuando la propuesta del calor ha salido, «¿Cómo vais?» ya no propone descanso en familia ese día.

## 5. El emblema oculto (4b)
- **Las tarjetas de arriba («Algo brilla cerca de aquí…» y «Más cerca…») se han quitado a propósito, por tu orden.** No se vuelven a poner: ese aviso será para los Dorados. Su dibujo y sus sonidos siguen en el estudio.
- La hoja al llegar sale esté o no el sitio en tu ruta. Al pasar cerca de uno que no está en la ruta, «Cerca de aquí» lo propone sin decir que hay emblema.

## 6. El sonido de los mensajes
- Suave: calor, atardecer, cerca, historia, reto a punto, ¿cómo vais?, ¿te ha gustado? y los demás mensajes del compañero.
- Que se nota más: entrada en peligro o pasada, retraso que no cabe, cambio de horario en directo, el vuelo que no deja tiempo y el último transporte.
- Los del tiempo siguen con su sonido de la V93b; el aviso de horarios de la mañana no suena. Buenos días, llegada, vuelta, fin del día y «Mañana», sin sonido.
- Una vez por mensaje y solo con la app abierta. Los tres sonidos nuevos son provisionales.

## 7. Las notificaciones
- **Sin tablas ni columnas nuevas.** «Ya mandada o ya vista» y «una al día» son marcas en `avisos_viaje_enviados` (la de siempre).
- Cuando la app enseña un resumen, lo dice al servidor (`POST /api/avisos-viaje/visto`, una vez por resumen).
- Horas que no venían en la guía: resumen del día a las 22:00 (30 min después de la última parada si ya está todo visto); sin hora de vuelta, el resumen del viaje al día siguiente a las 11:00; sorpresas a las 10:00, 25 días después; RESERVAS a las 11:00; aniversario a las 11:00 del primer día. Hora del destino.
- RESERVAS: 7 días antes, vuelo y alojamiento; las entradas y excursiones, otro día (si no hay nada del vuelo, ese mismo). Se reintenta hasta 2 días antes, nunca la víspera. Solo a quien hizo el viaje (lo de un invitado va aparte).
- En la lista, «Coliseo, Foro y Palatino» se dice «Coliseo». Con más de 3, el título da el número y la frase nombra tres.
- La víspera sigue la regla de los demás avisos del viaje (con el cobro encendido, con el pase). El vuelo solo se menciona si se puede poner.
- **La tarea diaria de Vercel** planifica ahora los viajes que empiezan en 8 días (si no, lo de RESERVAS no saldría). Baja, una vez al día, la ruta de cada viaje cercano con avisos encendidos (100-300 KB).
- Las sorpresas y el aniversario se dejan programados mientras dura el viaje: si nadie tenía los avisos encendidos entonces, no salen.
- No se ha hecho el aviso «Activar los avisos» (guía §1.17): no estaba en este encargo.

## 8. «Mañana»
En HOY antes del viaje, con 1 día se lee «Mañana» en vez de «1 día».

## 9. Migraciones
Ninguna nueva. Siguen como estaban las anteriores (la última del repo es la 0096). Las notificaciones usan lo de las migraciones 0074 a 0077: sin ellas aplicadas no sale ninguna, como las de antes.

## 10. Para que lo decidas
- **El tope del día y los avisos de lluvia.** El tiempo cuenta para el tope (el buenos días y 4 más, regla de la V94a). Ahora hay más mensajes (historia en coche, calor, ¿te ha gustado?), así que en un día movido un aviso de lluvia que llegue tarde podría no salir porque el tope ya está lleno. No se ha cambiado. Si quieres que la lluvia salga siempre, como lo urgente, es un cambio pequeño.
- **El último día llega un aviso más:** 2 horas después del vuelo, «El resumen de tu viaje a… está listo» (solo si no se ha visto en la app).

# Lista para mirar en el iPhone: P2c y V93

(V93a y V93b añaden su sección debajo.)

## P2c (las fechas del viaje y lo que venía de la P2b)

### Antes de mirar: la migración
- [ ] Pegar `supabase/migrations/0096_fechas_del_viaje.sql` en el SQL Editor de Supabase (cuando Claude la haya revisado en GitHub).
- [ ] Pegar `docs/dias/COMPROBAR_0096.sql`: una fila con `todo = true`.

### Las fechas (con el «Modo viajes de prueba» APAGADO)
- [ ] Viaje que aún no ha empezado: el calendario deja cambiarlo todo, como siempre.
- [ ] Viaje en marcha: al tocar las fechas, línea «El viaje ya ha empezado: el día de empezar no cambia…»; solo se elige la vuelta, desde hoy. Sin «Quitar fechas».
- [ ] Viaje en marcha: poner la vuelta un día más tarde: sale «Actualizando tu ruta…» y hoy y los días pasados siguen igual.
- [ ] DÍAS, viaje en marcha: «Añadir día» está; en los tres puntos de un día futuro sale «Eliminar día»; en los de hoy no.
- [ ] Viaje acabado: «El viaje ya ha terminado: las fechas no se pueden cambiar.»; sin «Añadir día» ni «Eliminar día».
- [ ] Con la migración puesta: en un viaje en marcha, marcar un Visto, subir una foto y guardar una reserva siguen funcionando (sin «Cambios sin guardar»).
- [ ] Con el «Modo viajes de prueba» ENCENDIDO: se puede cambiar todo.

### Lo que venía de la P2b
- [ ] Abrir y cerrar varias hojas (también con el teclado abierto): la app no se queda pillada.
- [ ] El sonido empieza cuando la pantalla ya se ve.
- [ ] Crear un viaje que empieza hoy: sale «Tu primer día», arriba y sin saltos.
- [ ] Perfil: «N de M EXP para el nivel X» y debajo lo que falta y la EXP en total.

### Vuelta
- [ ] El día de la vuelta, tras «Ya en el aeropuerto», el resumen del viaje sale a las 2 horas.

## V93a (el descanso, las hojas y tres cosas de RESERVAS)

### El descanso
- [ ] DÍAS, entre dos paradas: «+ Añadir». Al tocarlo, dos filas: «Añadir parada» y «Tomarse un descanso».
- [ ] «Un descanso»: café, alojamiento (con tu hotel y los minutos si lo tienes guardado) y parque. 30 min, 1 h, 2 h y 3 h.
- [ ] Al elegir el parque: «Cerca de ti» con 2 o 3 sitios; el más cercano, marcado. ¿Te cuadran los sitios y los minutos?
- [ ] Un descanso largo antes de algo que cierra: sale «Así queda tu tarde» antes de guardar. Uno corto sin cambios grandes: se guarda sin preguntar.
- [ ] El bloque en DÍAS: claro con borde discontinuo; [Ir] y [···] (cambiar, quitar). [Deshacer] devuelve las horas.
- [ ] HOY: «Después: un café o una pausa · 30 min» debajo de la parada, sin botones.
- [ ] Tras [He terminado]: el descanso es lo de ahora, con [Ir] y [Seguir] y «SIGUIENTE».
- [ ] «¿Qué hago ahora?»: arriba «Tomarse un descanso» y «Añadir una parada». Aviso «Descanso añadido ahora · Deshacer» y está también en DÍAS.
- [ ] «¿Cómo vais?» › [Cansados] (cuando no hay nada que quitar): solo «Un descanso».
- [ ] Lanzarote: la tercera fila es «La playa», con minutos en coche.

### Las hojas
- [ ] Menú de una parada (···): filas compactas con ›, «Quitar parada» en rojo. Todo sigue haciendo lo de antes.
- [ ] Cambiar plan, «¿Qué quieres contarnos?», «Cómo llegar», modo de transporte, la cámara del viaje, país y moneda: mismo aspecto.

### RESERVAS
- [ ] «Otras reservas» entra cerrado al volver a la pantalla.
- [ ] En una excursión con billetes unidos, la fila «Falta tu billete» solo lleva el «+». (Ojo: sin subir el billete no se puede cambiar ni borrar desde ahí. ¿Te vale?)
- [ ] Pompeya en tren con 2 billetes de ida y 2 de vuelta: en RESERVAS, DÍAS y HOY salen por hora, dos de ida y dos de vuelta.

## V93b (el final del día, las ideas para esta noche, «Mañana», los avisos del tiempo)

### El día acabado
- [ ] La tarjeta de fin del día con tus fotos de hoy («Tu foto»). Con una o ninguna, se completa con fotos de la app.
- [ ] La frase: ¿te gusta? El número de paradas es el de verdad.
- [ ] Con el atardecer visto: la tarjeta naranja.
- [ ] [Ver resumen del día] abre el resumen. (Si ese día no ganaste nada nuevo, no sale: dime si prefieres que el botón se esconda.)
- [ ] [Volver al alojamiento] dorado, con la cama (necesita la dirección guardada).

### Ideas para esta noche
- [ ] Antes de las 23:00: «¿Te quedan ganas? Ideas para esta noche». Después, no sale.
- [ ] En la hoja: la cena, un paseo y un mirador, con sus minutos. ¿Tienen sentido desde donde estás?
- [ ] [Añadir a esta noche]: las paradas salen al final del día en DÍAS y HOY las guía. [Deshacer] las quita.

### «Mañana» y los consejos
- [ ] La tarjeta «Mañana»: una frase, sin repetir lo de abajo. Con entrada a primera hora, dice la hora y a qué hora llegar.
- [ ] Los consejos: revisa la lista de `DECISIONES_V93b.md` (sitios y fuentes).

### El tiempo
- [ ] Un aviso de lluvia, de nubes o de viento: fondo con ambiente, un solo botón y la X. Con «reducir movimiento», quieto.
- [ ] Lanzarote: nubes sobre el Mirador del Río y viento.

### El icono
- [ ] [Cómo llegar] e [Ir] llevan la flecha; la diana solo en [Usar mi ubicación].

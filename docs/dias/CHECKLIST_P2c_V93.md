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

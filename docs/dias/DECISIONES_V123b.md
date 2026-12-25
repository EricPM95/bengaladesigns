# Decisiones de la V123b (personas, unirse y permisos)

- **Quitada la línea «Han cambiado el viaje»** (`src/lib/anfitrionDeCambios.ts`). El móvil la sacaba cada vez que cambiaba la fila del viaje, también al entrar alguien, y contradecía el «se junta a los 5 minutos». La ruta se sigue actualizando al momento; el aviso lo da la base de datos. Se queda «Ya no formas parte del viaje».
- **Juntar los cambios se hace en el móvil** (`src/lib/politicaDeAvisos.ts`), sin consultas nuevas: la base de datos sigue guardando un aviso por guardado y la campana los enseña como uno cuando han pasado 5 minutos. Lo guardado y lo que va al móvil no cambia.
- **Entran en el grupo:** cambios de la ruta (`viaje_cambiado`) y datos de un vuelo o alojamiento (`vuelo_cambiado`, `alojamiento_cambiado`). Hoy no hay aviso propio de «datos de una entrada cambiados».
- **«Te han quitado una reserva»** dice «ERIC ha quitado una reserva en la que vas: vuelo / alojamiento / coche / entrada: Coliseo» (el prompt no daba texto).
- **«Te han añadido»** solo para vuelo, alojamiento y coche; para entradas ya existía «ERIC ha reservado el Coliseo para ti», que ahora suena.
- **Al abrir una hoja con hueco de código** sale también en la tarjeta de la plaza del pase (misma pieza `CodigoDeLaPlaza`).
- **La hoja «Solo su nombre»** se llama ahora «Añadir sin la app», como su opción.
- **«Tus acompañantes verán tu ruta y podrán proponerte cambios»** pasa a «…y podrán cambiarla» (ahora se entra con «Puede editar»).
- **Sin tocar:** los sonidos que no son avisos de un viaje (sugerencias de HOY, el dinero que vuela, logros).

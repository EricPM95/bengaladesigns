# Decisiones y dudas V120d · Alojamiento y coche compartidos

## Preguntas para Eric
1. **«Con pase, la ruta de esos días sale del hotel nuevo».** He hecho que la hora de salir, los minutos hasta la primera parada, «¿Cómo vais?» y «Volver al alojamiento» salgan del hotel de esa noche. **El orden de las paradas NO cambia** (lo decide la zona del primer hotel, como quedó en la V109b). ¿Quieres que se reordene por hotel? Es una tanda aparte (motor).
2. **El localizador del hotel ahora lo ven todos los que se alojan** (antes era privado, 10S7b). Lo pide «todo lo de la reserva lo ven todos». El que ya estaba guardado en privado lo sigue viendo quien lo escribió hasta que se vuelva a guardar. ¿Bien así?
3. **«La reserva (PDF) [Ver]» solo se guarda al subirla con [Subir reserva] (con pase)**, y si pesa menos de ~500 KB (las fotos se reducen solas). Un PDF más grande se lee pero no se guarda. Guardarlo entero pediría espacio de archivos en Supabase. ¿Lo quieres?
4. **El alojamiento de quien no administra (PEPE)** se guarda como su fila propia: lo ve y lo cambia él, y los demás ven la línea «Se aloja en otro sitio». No pone la ruta ni el día en DÍAS de nadie. ¿Bien?

## Decidido por mí (dilo si no)
- **Fuera «Habitación»** (campo, fila y «Habitación 1 · …»): el prompt dice «sin habitación». Lo ya guardado no se borra.
- **Se quedan** en el desplegable Teléfono, Zona y Precio (alojamiento) y Seguro y Precio (coche): el dibujo no los enseña, pero funcionaban (regla V46). Las horas van bajo las fechas, como antes.
- En estas dos tarjetas la fila se llama **«Localizador»** (lo dice el prompt); el resto de la app sigue con «Nº de reserva».
- **Marcar a todos guarda la lista de nombres** (no «todos»): quien llega después no entra solo en el dinero; le sale la pregunta.
- Un [Sí] o [Se aloja aquí] mete a la persona **sin tocar el dinero** (caso 3); ella puede poner «Lo que te costó».
- Coche: «Compañía» no sale en el desplegable (ya es el título); sigue en la hoja.

## Sin la migración 0103
Las respuestas, los alojamientos propios y «La reserva» de hotel y coche se quedan en el móvil donde se hicieron y no llegan a los demás. La app no falla.

## Pruebas puestas al día (cambio querido)
- `pruebaV113v`: «COCHE DE LUIS Y MARTA» (antes «COCHE DE LUIS»).
- `pruebaV114d`: el alojamiento ya no lleva «Habitación».

# Decisiones de la V123d (25-dic)

- **Se quita la zona gris que envolvía todo «Llegada y vuelta» y todo «Alojamiento»** para quien tiene «Recomendar» (10N3, `ZonaGris`): con ella no podía tocar ni su propio vuelo. Ahora cada tarjeta decide: lo suyo se puede; lo de todos dice «Necesitas permiso para editar». Se quedan en gris «Coche» y «Más destinos».
- **El vuelo que puso una persona manda sobre las marcas del administrador:** quien tiene su vuelo aparte no entra en el del grupo aunque esté en la lista.
- **Una línea de precio de algo que otra persona puso solo para sí** no la cambia el administrador (antes sí).
- **Al quitar del viaje a alguien**, el hotel o el coche que puso solo para sí (y que nadie más ha pagado) se borra.
- **La cifra de quien salió** la rehace el móvil del administrador al abrir la app (no hay SQL nuevo): se apunta lo pendiente de hoy más lo pagado desde que salió, porque la base resta esos pagos.
- **Una fila de vuelo de otra persona que la base rechaza** (42501) ya no se queda guardada solo en el móvil de quien la escribió.
- **No se ha tocado** dónde vive el coche ni el alojamiento común (la ruta): quien tiene «Recomendar» no puede escribir ahí. Pendiente si Eric quiere (ver el informe).

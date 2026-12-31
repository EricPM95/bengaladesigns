# V132g · Decisiones

- **Los archivos de una reserva, sin migración:** fila de `documentos_de_entrada` con `ref_id` «papel:<refId>» y `clave` «papel:<id>», `datos.archivo`. Con otro `ref_id`, lo que mira quién tiene su QR no se entera.
- **Peso en Supabase:** cada archivo se guarda entero (con el tope de `archivoParaGuardar`) y lo descarga una vez cada persona que puede verlo (la sincronización solo baja las filas que cambian). Varios archivos por reserva suben el egress: conviene mirarlo (V36).
- **Con un QR para todos y un solo archivo,** quitar ese archivo quita también el código (es la reserva entera). Con varios, quita solo el archivo.
- **Sin QR** (Free Tour, o ningún código en ningún archivo): solo las caras, sin filas por persona. El título «Quién va» no se repite en la hoja porque ya está el selector encima.
- **Con varios archivos elegidos desde «Sube tu reserva» o la puerta,** se guarda cada uno.
- **«Otra»** guarda sus códigos como filas «excursion» (la tarjeta ya las leía). `PapelDeLaReserva` sigue para tren, bus y ferry.
- **`HojaReservaExtra.tsx`:** solo cambios de «otra». `TarjetasDeEmbarque.tsx` y `HojaDelVuelo.tsx`, sin tocar.

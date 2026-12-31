# Decisiones de la V133a

- **«¿De quién es cada uno?» (V132f, dibujo N1) desaparece.** La sustituye lo del dibujo nuevo: fila «1 billete sin dueño» y la hoja «¿De quién es este billete?», de uno en uno.
- **Tocar el QR o la fila de una persona ya no abre el QR grande directamente:** abre «¿De quién es?», y ahí, al tocar el QR, se ve en grande. Con una sola persona, o si no puedes cambiarlo, se abre en grande como antes. Fuera de la hoja (tarjeta guardada) no cambia.
- **Una foto o captura con un solo QR** sigue yendo a la persona desde cuya fila se sube (y con «¿Es la misma para todos?»). A «sin dueño» van cuando hay dos o más.
- **Los códigos sin dueño se guardan** como filas aparte de `documentos_de_entrada` (`ref_id` «suelto:…»). Sin migración.
- **Nombre leído sin pase:** se reconoce a la gente del viaje; a alguien de fuera, solo si el papel lo dice con «Nombre:», «Pasajero:», «Titular:»… Si no lo dice así, ese QR queda «sin dueño» sin nombre.

# V124a · Decisiones y cosas quitadas

## Quitado (lo manda el prompt)
- [Siguiente], la pantalla «Casi lista», la fecha repetida bajo el título y el «2 de 2» de la excursión.
- **«¿A qué cuenta lo sumamos?» ([Mi cuenta] / [Cuenta conjunta]).** Con ello ya no se puede apuntar como gasto «solo mío» algo de varias personas: la cuenta sale sola de quién va (marcado solo uno, es suyo). Vale en entrada, excursión, free tour, tren, autobús, ferry y «otra».

## Decidido aquí
- **«Entradas» es un recuadro por persona marcada** (`LasEntradas.tsx`). La pieza antigua «Las entradas» (un solo bloque con [Ver] [Cambiar]) ya no existe. «Cambiar el archivo» está al desplegar la fila.
- **Con un solo QR para todos**, cada fila enseña ese QR y la papelera lo quita para todos.
- **Sacar el código es gratis** (V120e): no cambia.
- **Tren, autobús, ferry y «otra» de «Otras reservas» ganan el bloque del papel** dentro de la hoja (antes solo desde la tarjeta). Se guarda en MI billete de esa reserva. No hay un papel por persona en estas reservas: la tarjeta guardada no lo sabe enseñar (ver DUDAS del informe).
- **Los títulos «La reserva», «La póliza» y «Tu billete de tren»** van en dorado con su línea (`BloqueSubirPapel seccion`), sin un segundo título encima.
- **«Recogida» y «Devolución»** del coche, con el mismo título de sección.
- **El seguro** tiene ya [Guardar el seguro] fijo abajo (antes se deslizaba con la hoja).
- **Las hojas que no tienen precio** (free tour y tours gratis) acaban en «Más datos».
- **Elegir la excursión** («¿Qué excursión tienes?») sigue siendo una lista previa: no es parte de la hoja de la reserva.
- **Free tour de «nuestra ruta»** («¿A qué día lo añadimos?») es solo elegir el día: no se ha tocado.

## Las caras (§4)
- Una sola pieza, `ui/PersonasCuadradas.tsx`: vale para todas las elecciones de personas. Siempre dos por fila (una si solo hay una persona).

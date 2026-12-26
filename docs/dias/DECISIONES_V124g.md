# Decisiones de la V124g (Presupuesto)

## Cambios sobre lo que ya había
- **Quién marca un pago:** ahora solo quien cobra (o quien lleva las cuentas si quien cobra no tiene cuenta). Antes también podía quien debía. Lo pide el punto 3 («Lo marca quien cobra»).
- **[Ya está pagado]** ya no marca de golpe: abre «¿Cuánto te ha pagado?».
- **El bloque «Cuenta»** que estaba en medio de la hoja de un gasto apuntado a mano se ha quitado: es el mismo interruptor, ahora arriba del todo.
- **Categoría «Entradas»** nueva en el presupuesto: las entradas reservadas salían como «Ruta» (punto 5).
- En la cuenta común, «¿Quién debe a quién?» enseña todas las deudas del viaje, las tuyas primero.

## Cómo se ha resuelto
- **Sin migración para el dinero:** «Mi cuenta» (`route.enMiCuenta`), «Pago compartido» (`route.pagoCompartido`) y quien estaba antes de que entrara alguien (`route.antesDeEntrar`) se guardan dentro del viaje. El pago de una parte es un pago normal por menos importe.
- **La única migración (0110)** es para el aviso «ERIC ha quitado a PEPE del viaje».
- **Quien entra más tarde:** al ver a una persona nueva, lo apuntado sin decir «¿entre quién?» se queda entre quienes estaban. Se puede marcar luego. Lo nuevo es de todos.
- **El billete del caso de Eric:** si un billete comprado aparte cuenta en tus deudas y no tiene línea en la cuenta común, ahora la tiene (`sinLineaEnLaComun`).

## Límites
- El interruptor está apagado si lo pagaron dos o más personas, y para quien va invitado con «Recomendar» en una reserva del viaje (no puede escribir en el viaje).
- Un gasto que ya es «solo tuyo» (personal) no se pasa a la cuenta común desde el interruptor: sale marcado «Mi cuenta» y fijo.
- Una reserva con todos marcados que se guardó como «sin decir» cuenta como sin decir: si entra alguien, se queda entre quienes estaban.
- La pastilla de la línea dice «Mi cuenta» (el prompt), no «Mi cuenta · ERIC» (el dibujo).

# Decisiones de la V124b (papeles por persona y dudas de reservas)

## Papeles
- **«¿Es la misma para todos?» se pregunta al SUBIR el papel** (antes se preguntaba al guardar la hoja). La pregunta de al guardar se queda solo como red por si no se contestó.
- **Las tarjetas de embarque de avión no preguntan «¿es la misma?»**: cada tarjeta es de una persona. La pregunta vale para entradas, excursiones, tren, autobús y ferry.
- Con nombres que no se saben de quién son, o con más papeles que personas, sigue saliendo la hoja de los nombres de siempre.
- **«Otras reservas»** sigue con un solo papel por reserva (no tiene recuadro por persona).

## Coche de quien «recomienda»
- Se guarda como reserva SUYA en `documentos_de_entrada` (tipo `coche`, la de la migración 0103), fuera de la ruta del viaje. Lo pone, cambia y quita él. No lleva «¿Para quién es?», «¿Vas en otro coche?» ni «Mi coche».
- El bloque «Coche» ya no va apagado en gris para quien «recomienda» (se quitó esa zona gris): así puede poner el suyo. Lo de los demás sigue sin poder cambiarlo.
- Su precio cuenta en su presupuesto y en sus cuentas como cualquier compra aparte.

## Hotel
- El hotel propio de quien «recomienda» ya existía (V120d); se escondía cuando el viaje no tenía ningún hotel puesto. Ahora sale.
- Solo puede haber un hotel propio. Un hotel que puso en la ruta ANTES de pasar a «Recomendar» no puede cambiarlo desde ahí.

## Base de datos
- Sin migración nueva. La fila del coche (como la del hotel, desde la 0103) la puede LEER a nivel de base cualquiera del viaje; la app solo se la enseña a su dueño.

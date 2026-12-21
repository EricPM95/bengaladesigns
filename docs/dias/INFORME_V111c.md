# Informe V111c: ventanas, formularios y ventanas apiladas

**Punto 1, ventanas de opciones (N, O, P):** todas las hojas de abajo tienen el fondo de mármol (`hoja-marmol`); la fila elegida va en azul noche con el check en círculo dorado; «Eliminar» en rojo; duraciones del descanso en azul noche. Vale para todas las hojas parecidas porque se hizo en las piezas comunes.

**Punto 2, formularios (R y S):** campos blancos con sombra, día elegido en azul noche, cabecera con círculo de mármol, botón dorado apagado y «Rellena lo marcado con * para guardar». Hecho en tren, bus, ferry, otra, coche, alojamiento, vuelo y entrada/excursión. En el vuelo, todos los campos con asterisco menos el precio. [Subir reserva] dorado, [Añadir a mano] blanco, candado azul noche.

**Punto 3, ventanas apiladas:** ahora, al abrir una segunda hoja, la primera se esconde y vuelve al cerrar la de encima, con lo escrito. Casos encontrados y arreglados con la misma pieza:
- Entrada/excursión › «Revisa las horas» y «Mover días».
- Tren, bus, ferry y otra › «¿Es para…?» (llegada y vuelta) y «Revisa las horas».
- Coche › «Revisa las horas».
- Vuelo, alojamiento y coche › confirmar borrar.
- Formularios › rueda de la hora.
- Aviso de solape.
«Revisar la otra entrada» abre ahora esa entrada.

**Punto 4, comprobado** en Roma y Lanzarote, con y sin pase, «nuestra ruta» y «la hago yo» (`pruebaV111c`). Capturas en `docs/dias/V111c_capturas/`. Las pruebas con el teclado del iPhone se hicieron a 390 px (no hay teclado real en el Chrome de pruebas); la hoja usa el mismo mecanismo de siempre para el teclado.

Dudas para Eric y decisiones: `DECISIONES_V111c.md`.

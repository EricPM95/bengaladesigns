# V130i · Decisiones

## Lo que he decidido yo (míralo)
1. **«Cuenta conjunta» ya no existe por dentro:** `cuentaDelViaje` solo contesta «solo» o «grupo». No he tocado `components/route/reservas/*`; allí las comparaciones con «grupo» ya funcionan.
2. **«Mi cuenta» en «Todo junto»** = solo lo apuntado con el candado. Una reserva que era solo de una persona (o pasada a «Mi cuenta») sale entera en la «Cuenta común». Al cambiar de modo vuelve a su sitio.
3. **«¿Quién va en este vuelo? / ¿Quién se aloja aquí?» se sigue preguntando en «Todo junto»** (decide quién ve la reserva, V46). Lo que no sale es «¿Para quién es?» de un gasto ni «¿Quién lo ha pagado?».
4. **Por parejas:** sin grupos todavía, se proponen parejas en el orden de la lista (tú con el siguiente adulto) y se cambian tocando una cara.
5. **Un grupo antiguo de 3 o más** sigue funcionando igual: sale en una fila de tres. Al cambiar una cara de ese grupo, los demás se quedan juntos.
6. **Un viaje antiguo con «Pago compartido»** entra ya como «Por parejas» (sin preguntar).
7. **`cuentaConjuntaCon`** (los dos de una cuenta conjunta antigua) se mantiene: sigue diciendo entre quién se reparte lo que no lo decía. Los importes ya apuntados no cambian. Consecuencias: en un viaje de pareja o familia antiguo ahora puede salir «¿Quién debe a quién?» (hasta que elijan «Todo junto»), y un vuelo comprado aparte en una cuenta conjunta antigua ya se reparte según lo guardado en él, no entre los dos.
8. **Con la 0120, lo que el administrador tenía apartado como «Solo para mí»** en un viaje de pareja o familia vuelve a la lista de reservas del viaje, como ya pasaba en los viajes de amigos.
9. **Categorías:** al escribir el nombre se marca sola la que suena («Cena…» → Comida) y se puede cambiar. Lo apuntado antes sale en «Extras». Lo apuntado a mano sigue en el bloque «Extras»; la categoría manda en el icono y en la barra de colores.
10. **Color de «Comida»:** rosa apagado, como el dibujo. No es el frambuesa de la marca (el control de `pruebaJutrip` sigue en 0).

## Quitado (porque el prompt lo pide)
- «Pago compartido» de Personas del viaje: la etiqueta de las cajas, la opción en la hoja de cada persona y `HojaPagoCompartido.tsx`. Los grupos guardados siguen valiendo, desde «Por parejas».
- Los nombres «Cuenta conjunta» y «Cuenta del grupo».

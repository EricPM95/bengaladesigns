# V103e · Decisiones

## Qué se ha copiado
- Design «Cabecera del dia», dibujos A (día de llegada) y B (día normal): la tarjeta de cabecera, las tres cifras y el bloque de la hora de salir.
- Design «Dia de vuelta», dibujos A (sin pase), B (con pase) y C (con vuelo).
- La tarjeta azul del pase usa las piezas que ya existen (`AZUL_PASE`, `CandadoRedondo`, `LineaConPase`); los botones, `BOTON_ORO` y `BOTON_CLARO`; la fecha, `CuadradoFecha`.

## Decidido por mí (lo más prudente)
1. **La tarjeta crema es solo del día abierto.** Plegados, los días siguen igual (el dibujo solo enseña el abierto).
2. **Tres cifras, ni una más.** En un día en coche que además tenía «km a pie» (un cuarto recuadro), ese cuarto ya no sale.
3. **Día de vuelta en coche propio o de alquiler hasta casa** (sin vuelo, tren ni barco): cifras y tarjeta de siempre.
4. **Tren, autobús y barco:** «Falta tu tren / autobús / barco de vuelta», «hacia la estación» o «hacia el puerto».
5. **El día de vuelta se llama «Vuelves a casa» en DÍAS también cuando tiene paradas** (como en el dibujo C y en «Mañana»), salvo que el viajero le haya puesto nombre o sea de excursión. HOY y lo demás no cambian.
6. **El bloque del vuelo sube** también en el último día con vuelo (antes iba al final). «Fin del viaje» y la despedida se quedan abajo.
7. **Día de vuelta con vuelo y paradas:** bajo la hora de salir, «Libre hasta las 15:45, luego al aeropuerto» (dibujo C), en vez de «Para disfrutar de tu día sin prisas».
8. **La hora de salir en HOY no cambia** (sigue siendo la línea de texto); el bloque es solo de DÍAS.
9. **La línea «Pon tu vuelo y te preparamos este día…» (con pase) se quita** porque lo dice el texto nuevo. La tarjeta con la hora del vuelo ya puesta se queda como estaba.
10. **Tamaños:** título del día 26 px (23 a 360; el dibujo dice 27-28) y la frase «Sal de tu alojamiento a las» 13,5 px (12 a 360) para que quepa en una línea.
11. **Nombres a 22 px** en las tarjetas de parada, «de camino» y en los grupos (dos líneas). A 390 px se corta con «…» «Piazza del Popolo, con el obelisco y las iglesias gemelas»; a 360, además «Escalinata y Trinità dei Monti», «Foro Romano desde el Campidoglio» y «Casa-Museo César Manrique (Haría)». Ninguna palabra se parte.

## No hecho (no lo pide el prompt)
- Los dibujos C y D de «Cabecera del dia» (añadir una entrada con hora, el aviso «Hemos ordenado tu día…», ventanas de venta).

## Dudas para Eric
- Con el vuelo ya puesto, «Vuelves a casa» sale dos veces: en la cabecera y en la tarjeta de debajo (la de siempre). ¿Le quito el título a la tarjeta?
- ¿Quieres la tarjeta crema también en los días plegados?
- ¿Te vale que en Lanzarote desaparezca el recuadro «km a pie» de los días en coche que lo tenían?

## Pruebas antiguas actualizadas (comprobaban lo que este encargo cambia)
`pruebaV103b` y `pruebaV103f` (la hora de salir en DÍAS es un bloque), `pruebaV102c` (22 px), `pruebaFinde6_probador`, `pruebaTanda10B`, `pruebaTanda10S11_C` y `pruebaTanda7_reservas` (textos del día de vuelta sin vuelo).

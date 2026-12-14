# V103g · La ficha de la parada por dentro

**Pantalla copiada:** Design «Ficha de parada» (`docs/diseno/proyecto/Ficha de parada.dc.html`), cuadros 1 (ficha), 2 (tarjeta de entrada) y 4 (entrada por dentro). El cuadro 3 (Free Tour «Gratis») y el 5-8 (Logros) son de la V103h.

## Decisiones
1. **Etiqueta del consejo.** «EL MEJOR MOMENTO» si el texto que se enseña dice: a primera/última hora, temprano, primer turno, (al) atardecer, anochecer, al caer la tarde/noche/luz, de noche, por la mañana/tarde/noche, a mediodía, puesta de sol, amanecer, mejor momento o «a esta hora»; si no, «NUESTRO CONSEJO». Se decide sola con el texto, así que un destino nuevo no necesita nada.
2. Si el consejo y «Por qué te lo recomendamos» son el mismo texto, sale una vez (en la tarjeta del consejo).
3. La descripción lleva la letra capital por CSS. Si además hay texto del lugar (sitios sin IA), va debajo en la misma letra, sin capital: no se quita.
4. Se mantienen encima del consejo, aunque Design no los dibuja: el aviso de temporada, el del paseo nocturno y la caja «Por fuera» con [Quiero entrar].
5. No se pone en dorado la última frase del consejo (es un adorno del dibujo y habría que elegir frase a mano).
6. **Pestañas.** El número va dentro de una entrada frambuesa (el rosa del botón de entrada de DÍAS) y solo si hay entradas (la Fontana de Trevi no tiene: «Entradas» sin icono).
7. **Metro.** Roma: A naranja `#F07D1A`, B azul `#0072BC`, C verde `#008D45`. Los buses y el tranvía, en pastillas grises. Lanzarote no tiene metro.
8. **Entradas.** Una sola tarjeta para entradas y actividades; solo una abierta cada vez, para que haya un solo botón dorado. El bloque verde «Te recomendamos» sigue encima de [Ver horas y reservar]. La caja roja «… no quedan plazas · Mira otros días al reservar» sale solo con el dato real de plazas de ese día.
9. «Cancelación gratis» y «Reserva rápida» solo si el texto de la actividad lo dice (gratis; el mismo día); si no, «Cancelación» y «Se reserva» con su texto.
10. **Lanzarote: el motor de coche ponía como «por qué aquí» la nota interna del día escrito** («Jardín de Cactus (Guatiza, ~15 min ⚠️) ~1 h»). Ya pasaba antes (salía en letra grande). En la ficha ya no se enseña. No he tocado el motor.

11. **Cambio en las actividades de un sitio:** antes cada una enseñaba [Reservar] y el punto de encuentro sin abrir nada; ahora van dentro de la tarjeta (se tocan para abrirla), como las entradas. Nombre, precio o «Gratis», nota y foto siguen a la vista.

## Pruebas que no quedan en verde
- pruebaTanda10N6_recuerdos (29, 11 fallos): sube fotos de verdad y necesita el Supabase real, que no se ha usado.
- pruebaV93d (59, 1): en DÍAS, «Hoy vuelves a casa» del día de vuelta sin vuelo; DÍAS no se ha tocado aquí (lo cambió la V103e).
- pruebaTanda10S10_D (38, 1): tiempo de la pantalla de carga al refrescar (425 ms); no es de la ficha.

## Sitios con «EL MEJOR MOMENTO» (según el texto que salga ese día)
Roma: Lungotevere, Mirador del Janículo, Terraza del Pincio, Terraza de Largo Gaetana Agnesi, Campo de' Fiori, Plaza del Quirinal, Plaza Trilussa, Fontana de Trevi, Museos Vaticanos (textos de primer turno y de tarde), Termas de Caracalla, Boca de la Verdad, Santa Maria del Popolo, Monti, Piazza Navona, Castillo de Sant'Angelo, Puente Sant'Angelo, Luces de Navidad del Tridente. El mismo sitio puede salir como «NUESTRO CONSEJO» otro día si su texto no habla de la hora (p. ej., el texto general de los Museos Vaticanos).
Lanzarote: ninguno (no hay consejos, ver abajo).

## Lo que falta en los datos (no se rellena)
- **Consejos de Lanzarote:** no hay ninguno. La tarjeta del consejo no sale en sus paradas.
- **«Por el camino»:** solo Fontana de Trevi, Plaza de España, Piazza del Popolo y el Tridente. Ninguno en Lanzarote.
- **Entradas sin el interruptor del socio:** los datos propios (`_entradas.json`) no tienen idiomas, duración, nota, punto de encuentro, cancelación ni plazas: la tarjeta sale con nombre, «desde», lo que incluye y el botón. Las banderas y la entrada por dentro completa se ven con los datos de la actividad.
- **Metro en el punto de encuentro:** la actividad solo da la dirección, no la estación; no sale cuadradito de línea ahí.

## Dudas para Eric
1. ¿Escribimos un consejo para cada parada de Lanzarote? Y la misma nota interna puede estar saliendo fuera de la ficha (la historia de «Escuchar» parte de ese texto): ¿lo arreglo en el motor en otra tanda?
2. Colores del metro: las webs oficiales confirman los nombres de color (naranja, azul, verde), pero no he podido leer el código exacto (ATAC no deja leer su mapa de forma automática y no lo he saltado). Los tonos son aproximados. Fuentes: https://romamobilita.it · https://060608.comune.roma.it/muoversi-in-citta/con-la-metropolitana/orari-metro-ferrovie-e-bus-atac-881 · https://www.atac.roma.it/utility/mappe
3. La disponibilidad («no quedan plazas») solo existe con el interruptor del socio encendido.

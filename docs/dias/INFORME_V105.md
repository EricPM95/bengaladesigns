# Informe V105 (16-dic)

Las cuatro tandas están publicadas en jutrip.app y comprobadas. La batería completa está pasada y revisada. No se ha usado el Supabase real (`PERMITIR_SUPABASE_REAL` sin usar), no hay migraciones y no se ha abierto ningún `.env`.

## Lo que tienes que decidir

1. **EXPLORAR y la pestaña de botones.** En EXPLORAR con mapa, al final de la lista queda un hueco en blanco y el último sitio se va por arriba. ¿Que la pestaña se pliegue sola ahí, que la lista se abra más alta, o quitar el hueco?
2. **Piazza Navona de noche.** En 2 de 486 viajes (los que empiezan el 25 de marzo de 2027) no sale de noche. ¿Se ajusta el motor o se acepta?
3. **«Vas tarde» con aviso verde.** Si la primera parada tiene entrada estricta y estás lejos, la tarjeta dice «Vas tarde» y el aviso de arriba sale en verde. Ya pasaba antes. ¿Lo arreglo?
4. **Frase nueva fuera de la guía** (V105b): «Con esa hora no llegas al siguiente vuelo en Milán · Habla con tu aerolínea». ¿La apruebas?
5. **Botones dorados de RESERVAS:** «Reservar excursión», «Reservar coche», «Buscar vuelos» y «Buscar alojamiento» siguen dorados. ¿También en claro?
6. **HOY** sigue diciendo «Hoy es un día completo: te recomendamos madrugar.» (en DÍAS ya no). ¿Se quita también?

## V105a · Alojamiento y vuelo

| Punto | Estado |
|---|---|
| 1. Hoja «Tu alojamiento», sin pase (candado) y con pase | ✅ |
| 2. «Sal de tu alojamiento a las…» solo con pase | ✅ |
| 3. Hoja «Tu vuelo» con Directo / Con escala | ✅ |
| 4. Tarjeta del vuelo guardado en RESERVAS | 🟡 No se ha probado a subir un archivo real de tarjeta de embarque a una escala: pruébalo en el móvil |

## V105b · Escalas en DÍAS y HOY

| Punto | Estado |
|---|---|
| 1. Bloque del vuelo en DÍAS con escalas | ✅ |
| 2. Llegada en HOY con escala y aviso de escala justa | ✅ (de un vuelo de escala no hay terminal ni asiento, porque no se guardan) |
| 3. Vuelta en HOY | ✅ |
| 4. Aire el día de vuelta | ✅ (medido: no hizo falta cambiar nada) |

## V105c · RESERVAS más limpia

| Punto | Estado |
|---|---|
| 1. Tarjetas blancas | ✅ Salían en crema desde la 10S5 (vuelo), la 10S8 (entradas, excursiones, alojamiento) y la V75 (ferry, tren, bus, otra) |
| 2. Bloques cerrados solo con su cabecera | ✅ |
| 3. «Reservar entrada» sin dorado | ✅ |
| 4. [+ Añadir una reserva] abajo y flecha de volver en el buscador de alojamiento | ✅ |
| 5. Ficha desde [Reservar entrada] | ✅ (en móviles muy bajos la pestaña tapa el final del primer precio) |
| 6. Excursiones sin entradas ni Free Tour | ✅ |

## V105d · Aviso del pase y batería

| Punto | Estado |
|---|---|
| 1. La ventana del pase ya no salta sola; franja en el día | ✅ |
| 2. Sin sonido en la ventana | ✅ |
| 3. Fuera «Hoy es un día completo…» de DÍAS (y «Hoy toca madrugar un poco…») | ✅ |
| 4. Más aire encima de Mañana, Tarde y Noche | ✅ |
| 5. Batería completa | ✅ 440 pruebas, 34 en rojo; 32 quedan en verde y 2 pendientes de ti |

### Batería

De las 34 rojas: **23 eran pruebas viejas, 4 por la fecha** (usaban días ya pasados), **4 inestables** (solas pasan) y **3 fallos de la app**. De esos tres, uno está arreglado (el botón de plegar la pestaña era bajo para el dedo) y dos son las decisiones 1 y 2. La prueba de las rutas (`pruebaV100_rutas`) está en verde. La tabla prueba por prueba está en `DECISIONES_V105d_bateria.md`.

## V104a a V104g

Las siete se subieron y comprobaron antes de esta tanda; su batería es la de arriba. Dudas que siguen abiertas:

- El motor sigue contando los minutos de taxi en los horarios, aunque ya no se ofrece entre paradas.
- En Roma salen 4 de las 6 actividades ordenadas (a Borghese y Sant'Angelo les faltan los enlaces).
- La notificación de «me gusta» necesita una migración.
- La foto del desayuno romano sigue siendo un enlace de Unsplash.

# V103j · decisiones (puntos 1 y 2)

## Lo que se ha hecho
1. **Reserva sin pase:** va al día elegido y a su hueco por hora (`src/lib/colocarEnSuHora.ts`). Las demás mantienen su orden; solo se corren hacia más tarde las horas de detrás que se pisarían. Lo de hora fija (otra reserva, el Free Tour) no se mueve. DÍAS baja a la parada y la resalta 2 segundos.
2. **Reserva con pase o con el cobro apagado:** como antes (V100e) y, si ha cambiado algo más que la propia reserva, abajo «Hemos ordenado tu día alrededor de tu entrada · Deshacer».
3. **Ventana del pase:** `src/components/pase/VentanaDelPase.tsx`. Cuentas en `src/lib/ventanaDelPase.ts`.

## Decisiones tomadas (la más prudente; Eric puede cambiarlas)
- **Sin pase, el Free Tour no quita nada** de lo que enseña (la regla nueva dice que no se quita nada). Puede quedar un sitio en el día y también en el tour.
- **Sin pase no sale aviso abajo ni [Deshacer]** (el prompt solo pide bajar y resaltar). Se puede quitar la reserva en RESERVAS.
- **Sin pase no se pregunta lo de «mover días»** (la hoja de RESERVAS ya no pide el plan al servidor) y la sugerencia «añadir de primera» entra también en su hueco por hora.
- **Sin pase, el aviso de cierre no se calcula de nuevo:** sale el que la parada o la app ya tengan (por ejemplo, «Ese día los Museos están cerrados»).
- **Con pase, si no cabe todo:** el mismo aviso añade «No cabe todo: hay visitas más cortas» y, si algo ha salido de la ruta, «Ya no están en la ruta: …». En Roma, al traer una reserva a otro día, salen paseos de noche repetidos (ya pasaba antes; ahora se dice).
- **Se conservan los avisos de la V68** cuando la reserva mueve un día entero («Tu entrada del Coliseo, el domingo 18. …») y el de [Solo mover la entrada]: ya dicen exactamente lo que ha pasado y llevan [Deshacer].
- **La insignia de la ventana compara solo el trayecto** (ir de un sitio a otro). Si las dos versiones no llevan los mismos sitios, la ventana no sale.
- **Los km y minutos de la ventana a pie son en línea recta con un rodeo (x1,3):** pueden no coincidir al metro con los de la cabecera de DÍAS (que usa las calles de Mapbox). En coche son los de la tabla de coche, como DÍAS.
- **«N h» de la página 1** es desde la primera parada hasta el final de la última.
- **El mapa de la ventana es un dibujo** con las posiciones reales (sin Mapbox y sin fotos): no baja nada.
- **El sonido `ventana_pase` es provisional** (dos sonidos que ya había: vuelo y brillo). Se cambia en el estudio.

- **A la misma hora que la reserva** (sin pase), lo que ya iba antes se queda delante: el orden de las demás no cambia (lo encontró pruebaTanda10N8_paradas).
- **Diseño:** el zip del 14-dic a las 11:06 no cambia los casos C, D ni VENTANA; solo añade E y F (avisos de cierre), que son de la V103k junto con el horario de la Cúpula. No se han hecho.

## Pruebas viejas arregladas
- pruebaV38B y pruebaV92: el estudio tiene ahora 61 tarjetas (la nueva es la ventana del pase).
- pruebaV6 y pruebaV91: según la hora a la que se pasen, HOY abre «Hoy ya no da tiempo a todo» encima de lo que miran; ahora la cierran. Fallaban igual sin los cambios de esta tanda.

## Lo que no se ha quitado
Nada de lo que funcionaba se ha quitado. Con pase todo sigue igual; lo único nuevo es el aviso.

## Dudas para Eric
1. ¿Sin pase quieres [Deshacer] al colocar la reserva?
2. ¿Sin pase el Free Tour debe quitar lo que ya enseña?
3. Con pase, al ordenar el día el motor a veces deja órdenes raros (por ejemplo, el desayuno detrás de dos calles en Roma). Ya pasaba con la V100e; conviene mirarlo en una tanda de motor.

# DECISIONES V111b (Mármol y oro 2/6: RESERVAS y billetes)

Regla de Eric: si algo difiere de las capturas aprobadas, manda la captura; de los prototipos solo se copia lo que el prompt o el LEEME dicen. Nuestros textos y datos mandan.

## Lo que se hizo distinto o por decidir

1. **Una sola pieza para el billete** (`src/components/route/reservas/BilleteMarmol.tsx`): talón azul noche con el día, línea de puntos con sus mordiscos, fila que se despliega. La usan el vuelo (ida y vuelta), el vuelo con escala, la entrada, el Free Tour, la excursión, el billete de DÍAS/HOY y la entrada de la ficha. Nadie escribe otro talón.
2. **El billete de DÍAS y HOY es el mismo**: `BilleteDeVuelo.tsx` se sirve en las dos pantallas, así que HOY también cambia de aspecto (talón con el día, puntos, QR dorado/gris igual que antes). Comportamiento y atributos `data-*` no cambian.
3. **Excursiones** usan también la variante billete (la más parecida a las entradas en las capturas; el prompt no las nombra). «Otras reservas» y «Coches» siguen con la tarjeta crema de siempre (no están en las capturas).
4. **Alojamiento con lunas**: una luna por noche (hasta 6; con más, se enseña el número en la píldora «N noches»). Dos hoteles = un bloque cada uno. La franja de fechas antigua se queda solo para lectores de pantalla y para las pruebas.
5. **Estado de bloque (Z)**: check dorado en la esquina del icono = Listo; punto rojo = Falta (naranja cuando lo que falta es de otra clase, como las noches del alojamiento); check + texto gris = «Ninguna en tu ruta». Vale en todos los bloques (cabecera común `CabeceraBloque`; los bloques de coche y «otras reservas», que solo guardan cosas, salen con check).
6. **Reserva fuera de la ruta**: nunca desaparece. Dentro de la tarjeta, banda dorada «Ya no está en tu ruta» con [Ponerla otra vez] (antes, una fila aparte debajo, con «Volver a ponerla en su día»). Mismo texto en «Excursiones y actividades». La cabecera dice «1 reservada · fuera de tu ruta» y la reserva fuera de ruta no cuenta para «X de N reservadas».
7. **Texto del pase dentro del vuelo**: «Con el Pase Roma adaptamos tu primer y tu último día a tus vuelos, para que aproveches al máximo tu viaje.» (sin la coma que llevaba antes; es el texto literal del prompt).
8. **F (cuenta atrás)**: pasa a blanco y oro (pieza local `TarjetaDeCuentaAtras`), el tiempo con el icono dorado, «N de M reservas listas» con barra dorada y fichas con check dorado. La tarjeta oscura de HOY (`TarjetaOscura`) no se toca.
9. **G/H (llegada a Roma)**: fondo de mármol, el botón «Editar» en azul noche con letra dorada, la caja de la reserva en blanco con borde dorado a rayas. El cuadro azul del avión se queda azul (como pide el prompt). Las líneas de metro A y B conservan su color.
10. **Y1/Y2 (ficha › Resumen)**: números de «Qué vas a ver» en perla con línea de puntos dorada; «Por qué te lo recomendamos» ya era dorado suave; el Horario y las notas de color (Fechas cerrado, Entrada gratis, Bueno saber) no se tocan.
11. **«Por reservar» (captura I)**: la tarjeta ya era blanca con foto a la izquierda; no se rehízo (queda por revisar si Eric la quiere con billete).

## Pruebas viejas actualizadas
- `pruebaTanda10N11_a.mjs` y `pruebaTanda10N12_a.mjs`: la frase del pase dentro del vuelo (sin coma).
- `pruebaTanda10N6_confirmar.mjs`: «Volver a ponerla en su día» → «Ponerla otra vez»; `data-volver-excursion` → `data-poner-otra-vez`.

## Dudas para Eric
- Las X pequeñas de los avisos (V111a): ¿azul noche o no? Sigue sin decidir.
- ¿La tarjeta «Por reservar» debe pasar a billete (capturas I)?
- Con más de 6 noches se enseñan 6 lunas y el número; ¿está bien o prefieres todas?

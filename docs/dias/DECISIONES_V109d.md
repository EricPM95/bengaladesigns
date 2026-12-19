# DECISIONES V109d (19-dic)

Regla de Eric: lo que difiera de las capturas aprobadas de Design se pone como las capturas; lo que Design dibuja y no se pidió, no se copia. Mandan nuestros textos y datos.

## Ajustado a Design
- **Luna (mapa de DIAS):** la luna mide la mitad del pin (13 px en el pin de 24, 11 px en el pequeño), azul noche `#1E2A52` (antes `#1C2230`), borde blanco de 1,5 px, sombra suave y pegada a la esquina (-5 px). El tamaño del pin y la línea del mapa no se tocan. La leyenda «De día / De noche» NO va (LEEME).
- **Reservas sueltas:** el lápiz ya era igual (30 px, oscuro, borde dorado). Franja naranja de DIAS: fondo `#FDEBD8`, borde fino naranja, título `#6A3206`, detalle `#8A4A14`, triángulo `#B4570F`. Línea de RESERVAS: raya discontinua dorada encima, texto `#8A4A14`, triángulo naranja. No se copian la tarjeta del coche, la tarjeta C de RESERVAS ni la pastilla «ENTRADA · 9:15» (LEEME).
- **Varios alojamientos:** ficha con las cajas ENTRADA / SALIDA (rótulo pequeño encima y borde dorado, sin icono de calendario; `DateField` nuevo prop `rotulo`) y pastilla «N NOCHES» oscura con letra dorada; tarjetas de RESERVAS con franja de fechas amarilla con borde dorado e icono de calendario y pastilla oscura de noches; estado «Falta N noche(s)» en naranja `#B4570F` (solo en Alojamiento, prop `naranja` de `CabeceraBloque`); franja del aviso melocotón con triángulo, texto marrón y «Añadir» naranja subrayado; en DIAS la línea «Lun 19 → Mar 20 · 1 noche» en la letra de espacio fijo dorada oscura de Design.

## Lo que se queda como estaba (apuntado)
- Las tipografías (la ficha usa nuestro título de hoja, no la serif del prototipo), los textos («Te falta alojamiento la noche del 18…» puede ocupar 2 líneas a 390 px), la dirección con nuestro mapa del pin, los datos y las fechas cortas.
- Botones flotantes: sin tocar.
- «Cómo llegar» en la tarjeta de HOY: se queda con pase (decisión de Eric).
- EXPLORAR sin hueco: bien así. **Nota:** a 390 px la cuadrícula cabe entera y la pestaña oscura queda pegada a la esquina de la tarjeta «Fuentes» (la roza unos píxeles al final de la lista); no se cambia. Si se desliza la lista con más categorías, volver a mirarlo.

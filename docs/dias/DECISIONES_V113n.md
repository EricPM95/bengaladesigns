# Decisiones y dudas · V113n

## Decisiones
1. **Coche en DÍAS** (`TarjetaDeCocheDelDia`): lleva la misma fila «Datos de tu reserva», cerrada. Como el coche no tiene un documento que añadir aparte, al abrirla sale [Ver tu reserva] (lleva a RESERVAS › Coche). Duda para Eric: ¿prefieres otra cosa dentro?
2. **Tren o autobús unido a «Llegada y vuelta»** (variante `rotulo`, dentro de esa tarjeta): se deja en la tarjeta verde de siempre. El diseño (C1-C3) habla de las reservas sueltas de RESERVAS › Tren, Autobús y Ferry.
3. **Mordiscos:** de 9 a 13 px y con un filo fino dorado en los dos lados de la línea de puntos. El de la derecha existía pero era blanco sobre blanco. Los usa también el alojamiento (ahora es `BilleteMarmol sinTalon`).
4. **LUGAR entero:** la caja de lugar ocupa más ancho (1,7 veces las otras) y parte las palabras largas. No se ha encontrado un texto cortado a propósito en el código: lo que se veía cortado («Santa», «Sur») era el valor guardado (solo la última palabra). Si en la app de Eric sigue pasando con un dato real, hay que mirar de dónde sale ese dato.
5. **«Revisa las horas» B2 (cerrado):** el texto del sitio concuerda en género y número por el artículo («el Coliseo abierto», «la Galería abierta»). El botón es [Cambiar la hora].
6. **B4 (varias cosas):** una sola línea con las dos marcas (la hora al revés y la parada) y «N cosas»; la lista «Lo que no cuadra» queda debajo.
7. **Dirección del hotel:** se busca con Photon (el mismo servicio del buscador), sin Supabase. Sin calle: «Cerca de {ciudad}», y se sigue buscando por detrás (hasta 3 intentos) para cambiarla. Lo guardado antes como «Punto elegido en el mapa» se arregla al abrir el viaje. La tarjeta verde del alojamiento en DÍAS no se ha tocado.

## Choques con V113p y V113q (leídas, no hechas)
- **Regla de Eric: los datos a mano son GRATIS; del pase solo va el documento.** En esta tanda, «+ Añade tu billete / entrada / reserva» sigue pidiendo pase para SUBIR el documento (candado), como dice el diseño. La V113p §3 pondrá dentro una hoja pequeña con [Subir…] (con candado) y [Escribir los datos] (sin candado): no se ha hecho aquí. Cuando llegue, el botón de la fila no tendrá candado propio, solo el [Subir…].
- La V113p quita [Ver] y deja el QR que abre la tarjeta grande: aquí el QR de la fila abierta es el icono del botón; no abre nada aparte.
- La V113q (una hoja y un lápiz por reserva) tocará el lápiz de estas tarjetas: no se ha cambiado.

## Pruebas no pasadas
Ver el informe.

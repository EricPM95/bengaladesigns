# Decisiones y dudas de la V120c (vuelos: los casos raros)

## Dudas para Eric
1. **DÍAS y HOY** siguen enseñando el vuelo del grupo también a quien va en otro. Esta tanda solo cambia RESERVAS (y el dinero). ¿Que DÍAS y HOY enseñen a cada uno su vuelo?
2. **El billete leído (§4):** el cambio se aplica al pulsar [Guardar] en «Revisa los datos», como siempre, y entonces sale «Cambiado a X, como pone tu billete». ¿Vale, o quieres que se cambie sin pasar por la hoja?
3. **«ERIC te ha añadido a su vuelo» (§5)** y «ERIC ha marcado que pagó tu billete» (§7) salen cuando ella abre la app (no son notificación del móvil; solo hay 7 aprobadas).
4. **La cartera tras «Sí, lo pagué yo» (§7):** el presupuesto enseña una sola línea de 205 € y las cuentas cuadran (102,50 € en cuenta conjunta), pero por dentro siguen siendo dos apuntes (el del grupo, 100 €, y «Billete de ALI», 105 €, pagado por ERIC). Así el [Deshacer] de cualquiera de los dos lo devuelve. ¿Vale?
5. **La línea de otro vuelo** dice el aeropuerto como en el resto de la app («Fiumicino»), no «FCO» como el dibujo.

## Decisiones tomadas
- Sin migración: lo de cada persona va en su fila de `documentos_de_entrada` (`datos`), y «quién va» en la ruta (`cuentasEntre` y `quienVaEn`). Manda lo último entre lo que dijo ella y lo que marcó el administrador.
- La lista de quién va se guarda entera (antes, vacía si iban todos), para que quien entra después salga como «Aún no tiene vuelo».
- «No, lo pagó ella» del dibujo lleva género: sale «No, lo pagó ALI».
- [No] a «¿Vas en el mismo vuelo…?» saca el aviso «No vas en ese vuelo · Deshacer» (texto nuevo).
- [No] a la tarjeta del vuelo de OTRO aparte solo esconde esa tarjeta mientras la app sigue abierta.
- Los vuelos aparte no tienen escalas.
- Si ERIC desmarca a alguien cuyo billete ya había sumado, el dinero sigue sumado (solo deja de ir en el vuelo).
- El [Deshacer] de «Cambiado a X» devuelve la ruta; el código y los datos privados del billete leído se quedan.
- El aviso de siempre ahora puede llevar un segundo botón y, en estos avisos, dos líneas para que no se corte el texto.

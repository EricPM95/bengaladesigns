# Decisiones V130j

1. **«Ha pagado algo»** = es quien pagó un gasto de la cuenta común (o una reserva), o sale en un «Ya está pagado» (como quien paga, quien cobra o quien lo marcó), o tiene algo pasado a «Mi cuenta». Con cualquiera de esas, se queda como hasta ahora.
2. **Quien no pagó nada** se apunta en la ruta (`quitadosSinPagos`, sin migración) y sale de todos los repartos, también de los gastos con la gente marcada a mano. No se reescribe ningún gasto guardado.
3. **Un gasto que era SOLO de quien se quita** (lo pagó otra persona) se queda en quien lo pagó: nadie debe nada.
4. **«¿Quién es?» sin edad exacta:** se guarda una edad de su grupo (bebé 1, niño 10, adulto 18) marcada como «sin edad», así no se enseñan años. Un niño de «¿Con quién viajas?» conserva su edad si no se cambia de grupo.
5. **Bebé** = menos de 2 años: cara vainilla, «Bebé» en Personas del viaje y en «¿Quién va?». Quien ya tenía 0 o 1 años puestos pasa a verse igual («Bebé» en vez de «1 año»).
6. Se quita la hoja del nombre solo (`HojaDeNombre`): «Añadir sin la app» abre «Nombre y apellidos». La frase «Para reconocer sus billetes y entradas.» se queda.
7. **«Va en brazos» ya marcada: NO hecho.** El interruptor vive en `src/components/route/reservas/`, que esta tanda no puede tocar. El cambio es que el valor de partida sea «sí» para menos de 2 años cuando nadie lo ha tocado (`TarjetasDeEmbarque.tsx`, `ComprobarTarjeta.tsx` / `HojaDelVuelo.tsx` y `SubirBilleteDeOtro.tsx`).
8. Pruebas puestas al día: `pruebaV121b` buscaba «Cuenta del grupo», que desde la V130i es «Cuenta común».

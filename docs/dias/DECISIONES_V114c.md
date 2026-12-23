# Decisiones V114c

1. **Franja blanca:** la causa era el fondo `bg-bg-card` del hueco sin trayecto (tapaba la línea punteada y sobre el mármol era una franja). Se quita el fondo; no se tapa la línea.
2. **Cabecera de los pasos de crear viaje:** una sola pieza (`CabeceraDePaso`). En el paso 1 y 2 la pinta `PrimeraPantalla` (y se esconde mientras se escribe en el buscador); la primera vez de la app (sin viaje) lleva la X al perfil en lugar de «Volver a mi viaje», sin cambios.
3. **Mis viajes:** 72 % (el prompt pedía 70-75 %).
4. **Billete de DÍAS:** se reutiliza el de RESERVAS con un contexto de «solo mirar». Se pierde (apuntado, ❓ en el informe): tocar el billete ya no abre la ficha de llegada, y el coche usa el billete de RESERVAS. `BilleteDeVuelo.tsx` queda solo para HOY.
5. **Interruptor de excursión:** solo dentro del día abierto; colores claros/oscuros en `DayInterruptorSwitch` con `sobreNoche`.
6. **Precio en la excursión de DÍAS:** quitado en `ExcursionDayPage` (V114a se lo había dejado) y en la lista de más excursiones.
7. **Cena lejos:** solo aviso naranja con el [Cambiar] de siempre; umbral 20 min a pie; [Cambiar] busca cerca de la parada de antes. No se cambia nada solo.
8. **«Ver cómo»:** el ahorro y el orden salen de `diasQueCambian` (Reorganizar). Las zonas salen del `zone_label` de los datos del destino. Se mantienen `compararConElPase` y `ventanaParaLaReserva` (pruebas viejas, ya sin uso en la app).
9. **No tocado:** el motor de Reorganizar (`shared/routeEngine/reorganizarDia.js`).

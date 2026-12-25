# Decisiones V123a

- Tocar en el presupuesto una línea de reserva abre ahora la ventanita del precio (`HojaPrecio`, la de RESERVAS). Antes, en entradas, excursiones, tren, autobús, ferry y alojamiento abría la hoja entera de la reserva: eso ya no sale desde el presupuesto (sigue en RESERVAS).
- Quien tiene «Puede editar» ya no ve la cruz en los gastos apuntados por otra persona (punto 5: quien lo añadió o el administrador). Puede seguir tocándolos para editarlos, como antes.
- Los gastos huérfanos no se borran de la base: se dejan de contar al calcular. Si el precio vuelve, vuelven. No hay SQL ni migración.
- Para que el precio que cambia quien «Puede editar» se guarde de verdad, su guardado sube también `reservations`, `insuranceBooking` y `otrosCoches` (antes solo vuelo/transporte, alojamiento y el primer coche).
- «Lo pagué yo» sin precio del grupo ya no marca nada como «sumado»: queda como el billete de esa persona, pagado por quien lo dice.
- La entrada que reservó un invitado vive en sus datos privados: su precio solo lo puede cambiar esa persona (el administrador la ve bloqueada).
- La tarjeta «ERIC te debe…» de quien ya salió del viaje (migraciones 0106/0107) es una foto del momento en que salió: no se recalcula si luego cambia el precio.

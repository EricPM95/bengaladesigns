# DECISIONES V113z (22-dic)

Modo rápido: solo `tsc`, `npm run build` y `pruebaV113z` (cuentas puras), sin capturas ni `pruebaDestinos`.

## Hecho
1. **Personas del viaje en dos partes** (captura 06/07). Todas las de la ruta están en «POR COMPLETAR»; renombrar no las mueve. Genéricas con lápiz; todas con [Invitar] y flechita; al tocar: Renombrar / Quitar del viaje. En pareja, «Persona 2».
2. **Precio total** y fuera «Tu parte» / «La compró». Cartera: un gasto del grupo solo lo ven quien lo apuntó, quien lo pagó y para quien es.
3. **Cada uno ve solo lo suyo:** hoteles, coches, entradas, excursiones y vuelos de otros ya no salen. Se quitó `BloquesDeOtrosVuelos` de RESERVAS (el componente queda en el archivo, sin usar).
4. **Coche 2:** clave `coche:<id>` en presupuesto y cuentas; al quitar un coche se limpia y recoloca su «¿Para quién?» / «¿Quién pagó?».
5. **QR grande** azul noche para todos los billetes, entradas y excursiones.
6. **Migración V113t** copiada a `supabase/migrations/0099_billetes_en_grupo.sql` (idempotente; no se aplica).
7. «No hay otro día para X en tu viaje.» (`dateNotices.js` en «la hago yo» y `reservationPlan.js`). Foto de «Foto sin ubicación» al mismo hueco del álbum. HOY: el aviso de ubicación ya se reintentaba cada vez que se abre HOY si ese día no pudo salir (solo se marca como preguntado al cerrarlo): sin cambio.

## Dudas para Eric
- **Cartera vs. «ve solo lo suyo»:** solo filtré la lista de gastos extra del grupo. Las líneas de reservas en la vista «total del viaje» del presupuesto siguen mostrando reservas de otros si la cuenta es conjunta; «Mi cuenta» ya cuenta solo lo que te toca. ¿Quieres que la vista total también esconda las reservas en las que no vas?
- **Quien pagó pero no va:** si Eric paga un billete para otros y no se marca a sí mismo, esa reserva ya no sale en su RESERVAS (la ve en la cartera). Es lo que pide la regla; lo apunto por si sorprende.
- **«Hereda los datos comunes»:** los datos de un vuelo, hotel o coche viven una sola vez en la ruta, así que quien se añade los hereda solo; su asiento, QR y localizador los pone cada uno. En entradas, la reserva guarda los datos comunes y cada persona su documento. No hubo código nuevo.
- **QR de una sola persona sin grupo:** se ve «Tú» con su cara y nombre completo si el viaje tiene personas; viajando solo sin datos de perfil, solo «Tú».
- La pantalla de QR ya no enseña asiento, embarque ni terminal (pedido); el localizador se queda en pequeño debajo cuando existe.

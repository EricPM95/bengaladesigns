# V120e: decisiones y dudas

## Decisiones tomadas (el dibujo o el prompt no lo decían)
1. El dibujo dice «Localizador»; se deja «Nº de reserva» (regla V115a: «Localizador» solo en el vuelo).
2. Con un QR por persona, debajo de las filas sigue «Más datos» plegado (fecha, punto de encuentro, nº de reserva...). El dibujo no lo enseña; no se quita (regla V46).
3. En la excursión, «Más datos» conserva hora de vuelta, personas e «Incluye» (V114d), además de los textos compartidos.
4. Quien pone su entrada a otra hora deja de salir en la otra de forma calculada: no se escribe en la reserva de la otra persona. El aviso «PEPE ya no está en la de las 10:00 · Deshacer» sale a quien va invitado. Quien administra solo puede tener una reserva por sitio (la nueva sustituye a la suya), así que no le sale.
5. Sin pase, varios QR se reparten en orden (tú primero, luego como están marcados). Con pase, por el nombre que lleva cada uno.
6. Subir el QR de una entrada es gratis (sin candado) en la hoja y en «Las entradas de cada uno». Los demás documentos siguen con pase.
7. Si el archivo no tiene un QR legible, no sale la pregunta «¿Vale para los 4?»: se guarda como hasta ahora.
8. Seguro: el primero sigue en `insuranceBooking` y los demás en `insuranceBooking.otros`. El de quien va invitado, en su documento (tipo 'seguro').
9. «✓ Ya tienes seguro»: al tocarla se quita, con [Deshacer] (antes abría la hoja del precio).
10. La tarjeta «✓ Tu seguro» no lleva papelera: se quita desde su lápiz («Quitar el seguro», con [Deshacer]).
11. La migración 0104 solo amplía los tipos permitidos; quién ve cada fila lo dicen las reglas de la 0095 (quien lo subió y `para`). Hay que pegarla DESPUÉS de la 0103.
12. La línea de por fuera dice «Veré el Panteón por fuera» (antes «Solo la veré por fuera»), como el dibujo.

## Dudas para Eric
- El precio del seguro de quien va invitado se ve en su tarjeta pero NO entra en el presupuesto ni en la cartera (la ruta no la puede cambiar y la cartera la lleva el otro trabajo). ¿Quieres que entre?
- La hoja «Tu seguro» de quien va invitado pregunta «¿Quién lo ha pagado?», pero esa respuesta no se guarda (mismo motivo).
- En «Útil para el viaje», la tarjeta del coche de alquiler sigue siendo la de la ruta para todos (solo sale en destinos sin bloque «Coche»). ¿También «de cada uno»?

## Pruebas viejas que fallan y no son de esta tanda
- `pruebaV113g`: 6 fallos en «B1-filas» (hoja «Tu entrada» de DÍAS, que no se ha tocado).

## Sección para CLAUDE.md (sin pegar: un agente no puede cambiarlo por encargo de otro agente; pégala si la quieres)

### V120e (Eric, 24-dic): entradas compartidas, seguro y «Útil para el viaje»
- **Entradas en grupo:** un QR por persona → fila «Entradas · 2 de 3» (✓ solo si están todas) y una fila por persona, TÚ primero, con «+ Añadir la de ALI» y la etiqueta «Niño». Un papel para todos → «✓ Tu reserva» con las caras y UN desplegable. «Las entradas» [+ Foto o archivo] es gratis (`reservas/LasEntradas.tsx`); con un solo QR y varios marcados se pregunta «¿Esta entrada vale para los N?».
- **Sin perseguir a nadie:** a quien le falta, «(caras) Ya entran a las 09:00» dentro de su «Por reservar»; quien va a otra hora sale de la otra (calculado, `yaNoEstan` / `aOtraHora`, `lib/entradasDelGrupo.ts`) y bajo la tarjeta «Va a otra hora · 12:00».
- **El seguro es una reserva más, por grupo cubierto** (`lib/seguros.ts`, `HojaSeguro`, `TarjetaDeSeguro`): el primero en `insuranceBooking`, los demás en `insuranceBooking.otros`; a quién cubre, `cuentasEntre['seguro…']`. El ✓ del progreso va por persona.
- **eSIM, tarjeta y «Ya tengo seguro» son de CADA UNO** (`hooks/useLoUtilDeCadaUno.ts`): quien va invitado, en sus documentos (tipos 'util' y 'seguro', migración 0104, que se pega DESPUÉS de la 0103; la app no falla sin ella). `pruebaV120e` lo vigila.

# V120b · Dudas y decisiones

## Preguntas para Eric
1. **Con «Puede editar», la base de datos todavía no deja cambiar el vuelo ni el alojamiento** (regla de la 0036). La migración `0102_editar_cambia_reservas.sql` la quita. Mientras no esté pegada, la app guarda lo demás y avisa: «Por ahora el vuelo y el alojamiento solo los puede cambiar el administrador».
2. **Entradas y excursiones que añade un invitado** siguen guardándose en su lista propia (`useMisReservas`), no en la del viaje. ¿Se junta en la V120e?
3. **Vuelos que un invitado hubiera puesto con la pantalla vieja** («Poner el mío»): los datos siguen guardados, pero la pantalla nueva no los enseña. Los vuelos distintos por persona son la V120c.
4. **«¿Quién va?» con una sola persona marcada que no soy yo** se guarda como «Pagado por ella». ¿Correcto?

## Decisiones tomadas
- Nombres en mayúscula: la regla está en `shared/nombres/nombreVisible.js`, así que vale también en los saludos del compañero y en los avisos del servidor.
- «Por completar» pasa a llamarse «SIN JUTRIP» (dibujo de la V120; antes V113z).
- Fuera la tarjeta «En este coche» del administrador (`QuienVaEnLoDelAdmin`): la tarjeta del coche ya enseña las caras y se cambia desde su lápiz.
- Borrado `LoDeCadaUno.tsx` (pantalla vieja del invitado).
- Con «Recomendar»: el vuelo, el hotel y el coche comunes se miran (sin lápiz ni papelera en hotel y coche; en el vuelo el lápiz abre «Tu billete»). Sin nada puesto, el bloque sale en gris.
- La ves si VAS o si la PUSISTE: el administrador ve siempre las reservas comunes del viaje (no se guarda quién puso cada una).
- El vuelo común se sigue viendo aunque no vayas en él: el caso «aún no tiene vuelo» es la V120c.
- El dibujo del código en grande de un billete lleva asiento, vuelo, embarque y terminal (la V113z los quitaba): manda el dibujo.
- La hoja de datos de otra persona ya no lleva localizador ni terminal (son comunes: van en «Más datos»).
- Fuera los textos pequeños de debajo de los dos botones de añadir.
- Debajo del billete se mantiene «+ Añade tu tarjeta de embarque» (da acceso a «subir todos a la vez»), aunque el dibujo no lo enseña.
- El dibujo pone «· opcional» en algún campo; se mantiene la regla V119b (nada dice «opcional»).
- El seguro aún no tiene hoja con personas: su texto («¿A quién cubre?») queda preparado para la V120e.
- El QR gratis está en «Tu billete» (vuelo, tren, bus y ferry). En entradas, hotel y coche, el archivo sigue siendo del pase hasta las V120d y V120e.
- La tarjeta entera se comparte con el grupo solo si pesa poco (200 KB como mucho); la tuya se guarda siempre en tu móvil.

- Con «Puede editar» se cambia la reserva, pero la papelera quita solo lo suyo (V119b y §2).
- Al añadir una entrada salen todos marcados (antes, V46, solo quien la añade).

## Texto propuesto para CLAUDE.md (no lo he escrito: tocar las reglas del proyecto necesita tu permiso directo)

## V120b (Eric, 24-dic): compartido, las reglas de base y el vuelo
- Todos ven la MISMA RESERVAS. Suben y cambian el administrador y quien tiene «Editar»; con «Recomendar», solo lo suyo. Una reserva se ve si VAS en ella o si la PUSISTE.
- Los nombres de personas, siempre en MAYÚSCULA (`nombreVisible`); las caras con una inicial o dos (`lib/iniciales.ts`).
- «¿Quién va…?» (textos y ayuda en `lib/quienVa.ts`, `AyudaQuienVa`): todos marcados; los niños (17 o menos) van pero no pagan ni cuentan al repartir.
- Lo de cada persona (asiento, equipaje, tarjeta) va en «TU BILLETE» (`BloqueTuBillete`); el billete, una fila por persona, TÚ primero, «Billetes · N de M».
- Sacar el QR es GRATIS y se hace en el móvil (`leerTarjetaEnElMovil`); leer con IA es del pase. Toda hoja de añadir lleva `BotonesDeAnadir`.
- «Va sin la app» (`sinApp`, menores de 15 por defecto): no se pide invitarlos.

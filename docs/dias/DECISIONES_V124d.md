# V124d · decisiones y dudas

## Qué se ha decidido
1. **Qué es una experiencia nocturna** (una sola cuenta, `esNocturna`, `src/lib/franjaDelDia.ts`): de noche, mirador de noche, atardecer, con «de noche / nocturno / iluminado / atardecer» en el nombre, un Free Tour desde las 19:00 o algo reservado desde las 20:00.
2. **La cena va detrás de la última parada de día.** Si el viajero la pone a mano delante de una parada de día (`cenaAMano`), se respeta («la app avisa, nunca prohíbe»), pero esa parada no sale bajo «Noche».
3. **Viajes ya creados:** al abrirlos, una parada de día que estaba detrás de una experiencia de noche (desde las 19:00) vuelve delante de ella y pierde la franja «noche». Nada se quita ni cambia de hora.
4. **Reorganizar con pase** (`src/lib/antesDeCenar.ts`): si no cabe con la cena como mucho a la hora tardía del destino (`cena_horas`), sale la última parada de día que se puede mover: al primer día POSTERIOR donde quepa (la misma cuenta de siempre, `mejorDia`) o, si no cabe en ninguno, a «Lugares pendientes». En coche no se mueven paradas sueltas entre días.
5. **Reservar una hora (con pase) no cambia:** sigue la regla de la V100e («nada desaparece»). Mover a otro día lo hace el botón de Reorganizar.

## Lo que se ha quitado de la lista de días cerrados (lo pide el prompt)
- «Hecho · N fotos», «Hecho · Ver tu día» y «Ya pasó · Ver tu día» (el ✓ verde de la derecha se queda; tocar la tarjeta sigue abriendo el día).
- «● Sin reservar», en todos los días. «Reservada · salida 08:15» y las horas de la excursión salen solo con el día abierto.
- «Añade tus sitios» (rutas «la hago yo») sale solo con el día abierto. **Duda para Eric:** ¿lo quieres también con el día cerrado? Es una línea.
- La etiqueta de recomendación de un viaje compartido se queda (es un aviso entre viajeros, no un texto del día).

# DECISIONES V96d: revisión de todos los logros (8-dic-2026)

Prompt: `docs/dias/PROMPT_TANDA_V96d.md`. Tabla de cómo se gana cada logro: `docs/dias/LOGROS_COMO_SE_GANAN.md`. Prueba: `scripts/destino/pruebaV96d.mjs` (un caso por regla).

## Los 4 puntos del prompt

| Punto | Estado | Por qué |
|---|---|---|
| 1. Tabla de TODOS los logros | ✅ | `LOGROS_COMO_SE_GANAN.md`: gemas, colecciones, medallas, emblemas, Dorados y su colección, sitios únicos, maravillas, países, destinos, capitales, patrimonios, Tu país, vuelta al mundo, tiempo, cómo viajas, colecciones y exclusivos, con cómo, cuándo y qué hace falta. La prueba comprueba que nombra todos los de `viajero.json`. |
| 2. Revisión regla por regla | ✅ | Ver abajo (A a E). Un fallo claro arreglado; el resto, dudas para Eric. |
| 3. Arreglar lo claramente mal; lo dudoso, a la lista | ✅ | 1 arreglo (El fotógrafo); 9 dudas más abajo, ninguna tocada. |
| 4. Qué tiene un administrador y cómo salieron Roma 2026 y Lanzarote 2026 | ✅ | Apartado 9 de la tabla y caso C3b de la prueba. |

## Las reglas del punto 2

| Regla | Estado | Qué se mira / por qué |
|---|---|---|
| A. Lo de «al acabar el viaje» no se gana antes | 🟡 | ✅ La vuelta al mundo (solo viajes acabados o cerrados, con viaje empezado), la EXP de viaje acabado (último día pasado y 3 paradas vistas). ❌→✅ **El fotógrafo no se daba nunca** (ver «Arreglado»). 🟡 «Viajes», «con quién», «Escapada», «Gran viaje», «Nunca es la última vez» se dan al PRIMER hecho del viaje, no al acabarlo (duda 1). |
| B. Viaje de prueba / día de prueba de HOY sin usar | ✅ | Con el cobro encendido y sin pase: solo el día de prueba da logros, tanto en Vistos como en Dorados y sitios únicos; la prueba gastada, otro día = nada y ni se guarda el hecho. Un Visto sin ubicación no da gema; uno lejos, nada. 🟡 Hay dos huecos dudosos (dudas 2 y 7). |
| C. Lo que va por fecha mira la fecha buena | ✅ | Fundador (primer año desde la salida de la app, alta dentro de ese año), la edición del año (solo el destino elegido para ese año), Primeras huellas (los 100 primeros; Lanzarote sin), Navidad y Nochevieja (fecha local del hecho), Madrugador y Nocturno (hora local; en invierno 19:00), fuera de fechas y fuera de plazo, todo comprobado con casos. 🟡 El modo de pruebas puede dar los tres exclusivos por fecha con la fecha de hoy (duda 4). |
| D. El administrador y el Modo viajes de prueba no dan logros a un viajero normal | ✅ | El modo solo es verdad si la cuenta es de administrador Y lo encendió ella; el móvil no puede pedirlo (la ruta lo pisa en Visto, foto y Dorado: comprobado con las tres rutas y con las tres clases de cuenta); lo que se gana con el modo queda en SU cuenta (otra cuenta no ve nada); un Dorado de prueba nunca llama al servidor. 🟡 Un hecho de administrador cuenta en el orden de Primeras huellas (duda 3). |
| E. Nada se gana dos veces | ✅ | Visto repetido, el mismo sitio en otro viaje, volver a calcular todo (dos veces), un Dorado dos veces, avisar dos veces de que el viaje acabó, dos viajes a Roma el mismo año (una edición), viajes que se pisan: no repiten. |

## Arreglado

- ✅ **«El fotógrafo» (logro «al acabar el viaje») no se daba nunca.** Se calcula mirando que el último día del viaje ya haya pasado, pero se concedía comparando «antes» y «después» de un hecho; al acabar el viaje no llega ningún hecho, y el aviso de viaje acabado (`viajeAcabado`) calculaba los dos con la misma fecha de hoy, así que salía en los dos y no era «nuevo». Solo se daba si llegaba una foto de galería tardía dentro de los 30 días. Ahora `viajeAcabado` calcula el «antes» con el viaje todavía sin acabar (su último día a mediodía) y el logro sale al acabar, una sola vez, con su pantalla antes del Resumen del viaje (`server/logros/servicio.js`: parámetro `reloj` de `calcularCon`). Probado en `pruebaV96d` (A2). Un viaje cerrado a mano antes de su último día no lo da hasta que pase ese día (por la fecha, como siempre).

## Para Eric (dudoso: NO se ha cambiado nada; propuesta de cada uno)

1. **«Viajes», «con quién viajas», «Escapada», «Gran viaje», «Nunca es la última vez» y «Tres viajes en un año» se dan al primer Visto o foto del viaje**, no al acabarlo (el texto dice «Completa viajes con la app»). *Propuesta:* que cuenten solo viajes ACABADOS con al menos 3 paradas vistas (la misma regla que ya usa la EXP «viaje acabado» y el sorteo), y que salgan con el aviso de viaje acabado. Cambia cuándo sale cada pantalla: hay que decidirlo.
2. **Un Visto sin ubicación (sin GPS y sin foto) da país nuevo, destino nuevo, capital, maravilla (150 EXP), patrimonio, viaje y las fechas, pero no la gema.** Mientras la EXP del viaje dice que «solo cuenta lo comprobado». *Propuesta:* que los de «estar allí» (país, destino, capital, maravilla, patrimonio) pidan lo mismo que la gema: ubicación cerca o foto.
3. **Primeras huellas cuenta a las cuentas de administrador** (la función `logro_orden_pionero` mira cualquier hecho válido de cualquier cuenta, también los del modo de pruebas): una cuenta de prueba puede quitar un puesto de los 100 a un viajero real. *Propuesta:* ignorar los hechos con `motivo = 'modo_pruebas'` (esbozo en `docs/dias/PROPUESTA_V96d_pionero.sql`, SIN aplicar y fuera de `supabase/migrations`; hace falta migración, la aplica Eric).
4. **El modo de pruebas puede dar Viajero fundador, la edición del año y Primeras huellas**, y con la fecha de HOY (no la del viaje). Así salieron Roma 2026 y Lanzarote 2026. *Propuesta:* que los hechos del modo de pruebas no cuenten para esos tres (son para viajeros de verdad). Cambia cómo prueba Eric esos tres: si quiere seguir probándolos, se deja como está.
5. **«Como en casa en Lanzarote» (50 sitios distintos) no se puede ganar:** Lanzarote tiene 40 sitios en su catálogo (Roma, 93). *Propuesta:* escalón por destino (25 y 40 en Lanzarote) o bajarlo a 35.
6. **Madrugador cuenta cualquier foto «antes de las 8:00»**, también a las 2 de la madrugada. *Propuesta:* a partir de las 5:00 (cambia `madrugador_antes_de` en `ajustes.json` y una cota inferior; Alondra y De sol a sol lo heredan).
7. **Terminar una excursión a otro lugar (Florencia, Venecia…) da destino nuevo (y país) sin mirar** que la fecha de la excursión sea del viaje ni que ya haya pasado, ni el pase/día de prueba, ni la ubicación (se fía de `route.excursionesHechas`, que escribe el móvil). *Propuesta:* exigir fecha dentro del viaje y no futura, y pase o día de prueba. Puede afectar a las pruebas del administrador con viajes futuros.
8. **La vuelta al mundo suma los km de un viaje acabado aunque no se haya visto ni una parada** (basta con que su último día haya pasado, o cerrarlo con [Cerrar mi viaje]; el móvil manda `cerrado` y el servidor se lo cree). Un viaje inventado con fechas futuras suma km al pasar las fechas. *Propuesta:* exigir al menos 3 paradas vistas, como la EXP.
9. **Hoy no se pueden ganar** (solo hay 2 destinos con logros y Lanzarote está oculto): «Tres ciudades de oro/diamante», Maravillas 2 a 7 (solo el Coliseo está en los datos), Capitales desde 5, Patrimonios desde 5. No es un fallo (llegarán con más destinos), pero conviene saberlo antes de enseñar esas fichas como alcanzables. *Propuesta:* nada por ahora.

## Lo que no he podido verificar

- Producción (Supabase real): ninguna prueba la toca. No he leído ninguna cuenta real, así que lo que TIENE ahora cada cuenta de administrador sale de las reglas y de las pruebas, no de sus filas.
- Si el cobro está encendido en producción (viene de una variable del servidor; no abro `.env*`): la tabla lo explica para los dos casos.

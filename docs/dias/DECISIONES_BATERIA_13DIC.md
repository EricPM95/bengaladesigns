# Batería completa: arreglo de las rojas (13-dic)

Encargo de Eric: «sigue y arregla los fallos». La batería completa dio 96 rojas de 419 (una, V87, se arregló ya en la V103b). La última en verde era la de la V95b (04-12).

**Clasificación:** app 10 · prueba vieja 57 · carga 29 · decisión de Eric 0.

## Las causas comunes
- El Perfil se abre solo en una cuenta de prueba sin viajes (V102a) y tapaba la pantalla que las pruebas miraban.
- Una importación circular (`normalizaNombre is not a function`).
- Cambios hechos a propósito cuyas pruebas no se habían puesto al día: la pestaña de botones (V97c), los 3 Vistos para km y logros de viaje (V97a), el día que se reordena con una reserva (V100e), la hora de salir al cuarto (V103b), las varias gemas (V98).
- La batería larga con el PC cargado (tiempos de espera).

## Fallos de la app arreglados
1. `src/lib/sitiosDeDia.ts`: la importación circular.
2. `shared/viaje/reordenarConReservas.js`: con una reserva a primera hora, lo de la mañana se iba a la tarde. Es del motor: vale para Roma y Lanzarote.
3. `src/lib/adaptarVuelos.ts`: poner dos veces el mismo vuelo volvía a proponer un cambio en el día de vuelta.
4. `server/logros/servicio.js`: una ronda de más al abrir los logros (mismas consultas, ahora a la vez).
5. `src/components/logros/pantallas/todos/FichaHoja.tsx`: la fila horizontal de la ficha se movía en vertical.

## La tabla
«fallos» son las comprobaciones en rojo de la batería; «—», la prueba se cortó con un error.

| prueba | fallos | tipo | qué era | qué se hizo |
|---|---|---|---|---|
| V9 | 2 | app | Abrir los logros hacía una ronda de servidor de más (los ajustes de los exclusivos se pedían al final). | server/logros/servicio.js los pide a la vez que lo demás (mismas consultas). |
| Tanda10S7_Q | 1 | app | Con una reserva a primera hora, lo de la mañana se iba a la tarde (la hora reservada salía «gratis» al ponerla la primera). | shared/viaje/reordenarConReservas.js. |
| Tanda6z6d | — | app | Importación circular: según por dónde se cargara, «normalizaNombre is not a function» (excursionMove). | src/lib/sitiosDeDia.ts crea la lista la primera vez que se usa. |
| TandaLZ1_A | — | app | Importación circular: según por dónde se cargara, «normalizaNombre is not a function» (excursionMove). | src/lib/sitiosDeDia.ts crea la lista la primera vez que se usa. |
| V88 | — | app | Importación circular: según por dónde se cargara, «normalizaNombre is not a function» (excursionMove). | src/lib/sitiosDeDia.ts crea la lista la primera vez que se usa. |
| V93a | — | app | Importación circular: según por dónde se cargara, «normalizaNombre is not a function» (excursionMove). | src/lib/sitiosDeDia.ts crea la lista la primera vez que se usa. |
| V93b | — | app | Importación circular: según por dónde se cargara, «normalizaNombre is not a function» (excursionMove). | src/lib/sitiosDeDia.ts crea la lista la primera vez que se usa. |
| V94a | — | app | Importación circular: según por dónde se cargara, «normalizaNombre is not a function» (excursionMove). | src/lib/sitiosDeDia.ts crea la lista la primera vez que se usa. |
| V25 | — | app | La fila horizontal de la ficha de un logro de viajero se podía mover también en vertical. | FichaHoja.tsx: overflowY hidden. |
| Tanda10S7b_U | 1 | app | Poner dos veces el mismo vuelo volvía a proponer quitar una visita del día de vuelta. | src/lib/adaptarVuelos.ts. |
| V39B | 2 | prueba vieja | Arrastra pruebaV39B_maravilla (el Perfil abierto era el primer diálogo). | Ver pruebaV39B_maravilla. |
| Tanda10B | 4 | prueba vieja | Desde V102a una cuenta de prueba sin viajes abre el Perfil encima y tapaba la pantalla que la prueba miraba. | El viaje de pruebas (solo desarrollo, src/dev/rutaDePrueba.ts) cierra el Perfil al crearse. |
| Tanda10G | 2 | prueba vieja | Desde V102a una cuenta de prueba sin viajes abre el Perfil encima y tapaba la pantalla que la prueba miraba. | El viaje de pruebas (solo desarrollo, src/dev/rutaDePrueba.ts) cierra el Perfil al crearse. |
| Tanda10N_compartir | 5 | prueba vieja | Desde V102a una cuenta de prueba sin viajes abre el Perfil encima y tapaba la pantalla que la prueba miraba. | El viaje de pruebas (solo desarrollo, src/dev/rutaDePrueba.ts) cierra el Perfil al crearse. |
| Tanda10N10_reservas | — | prueba vieja | Desde V102a una cuenta de prueba sin viajes abre el Perfil encima y tapaba la pantalla que la prueba miraba. | El viaje de pruebas (solo desarrollo, src/dev/rutaDePrueba.ts) cierra el Perfil al crearse. |
| Tanda10N3_editar | — | prueba vieja | Desde V102a una cuenta de prueba sin viajes abre el Perfil encima y tapaba la pantalla que la prueba miraba. | El viaje de pruebas (solo desarrollo, src/dev/rutaDePrueba.ts) cierra el Perfil al crearse. |
| Tanda10N4_flotantes | — | prueba vieja | Desde V102a una cuenta de prueba sin viajes abre el Perfil encima y tapaba la pantalla que la prueba miraba. | El viaje de pruebas (solo desarrollo, src/dev/rutaDePrueba.ts) cierra el Perfil al crearse. |
| Tanda10N8_pantallas | — | prueba vieja | Desde V102a una cuenta de prueba sin viajes abre el Perfil encima y tapaba la pantalla que la prueba miraba. | El viaje de pruebas (solo desarrollo, src/dev/rutaDePrueba.ts) cierra el Perfil al crearse. |
| Tanda10P_sorteo | — | prueba vieja | Desde V102a una cuenta de prueba sin viajes abre el Perfil encima y tapaba la pantalla que la prueba miraba. | El viaje de pruebas (solo desarrollo, src/dev/rutaDePrueba.ts) cierra el Perfil al crearse. |
| Tanda10S3_C | — | prueba vieja | Desde V102a una cuenta de prueba sin viajes abre el Perfil encima y tapaba la pantalla que la prueba miraba. | El viaje de pruebas (solo desarrollo, src/dev/rutaDePrueba.ts) cierra el Perfil al crearse. |
| Tanda10S8_C | — | prueba vieja | Desde V102a una cuenta de prueba sin viajes abre el Perfil encima y tapaba la pantalla que la prueba miraba. | El viaje de pruebas (solo desarrollo, src/dev/rutaDePrueba.ts) cierra el Perfil al crearse. |
| Tanda10S9b_A | 4 | prueba vieja | Desde V102a una cuenta de prueba sin viajes abre el Perfil encima y tapaba la pantalla que la prueba miraba. | El viaje de pruebas (solo desarrollo, src/dev/rutaDePrueba.ts) cierra el Perfil al crearse. |
| TandaHOY2b_E | 5 | prueba vieja | Desde V102a una cuenta de prueba sin viajes abre el Perfil encima y tapaba la pantalla que la prueba miraba. | El viaje de pruebas (solo desarrollo, src/dev/rutaDePrueba.ts) cierra el Perfil al crearse. |
| V45 | — | prueba vieja | Desde V102a una cuenta de prueba sin viajes abre el Perfil encima y tapaba la pantalla que la prueba miraba. | El viaje de pruebas (solo desarrollo, src/dev/rutaDePrueba.ts) cierra el Perfil al crearse. |
| V6 | — | prueba vieja | Desde V102a una cuenta de prueba sin viajes abre el Perfil encima y tapaba la pantalla que la prueba miraba. | El viaje de pruebas (solo desarrollo, src/dev/rutaDePrueba.ts) cierra el Perfil al crearse. |
| V8 | 1 | prueba vieja | Desde V102a una cuenta de prueba sin viajes abre el Perfil encima y tapaba la pantalla que la prueba miraba. | El viaje de pruebas (solo desarrollo, src/dev/rutaDePrueba.ts) cierra el Perfil al crearse. |
| V97c | — | prueba vieja | Desde V102a una cuenta de prueba sin viajes abre el Perfil encima y tapaba la pantalla que la prueba miraba. | El viaje de pruebas (solo desarrollo, src/dev/rutaDePrueba.ts) cierra el Perfil al crearse. |
| V97d | — | prueba vieja | Desde V102a una cuenta de prueba sin viajes abre el Perfil encima y tapaba la pantalla que la prueba miraba. | El viaje de pruebas (solo desarrollo, src/dev/rutaDePrueba.ts) cierra el Perfil al crearse. |
| V97f | — | prueba vieja | Desde V102a una cuenta de prueba sin viajes abre el Perfil encima y tapaba la pantalla que la prueba miraba. | El viaje de pruebas (solo desarrollo, src/dev/rutaDePrueba.ts) cierra el Perfil al crearse. |
| V3 | 4 | prueba vieja | El aviso de fechas señaladas recogía el toque antes que el Resumen del día. | La prueba cierra dentro del resumen. |
| V86 | 2 | prueba vieja | El id del viaje que conoce el servidor (V99b) y el tamaño de los emblemas en lista (V98b). | Comprobaciones al día. |
| V43 | 1 | prueba vieja | El logotipo (LogoJutripSvg) usa #9A7228 en su dibujo. | Excluido el logotipo. |
| Tanda6z6a | 1 | prueba vieja | El panel de pruebas se monta como <PanelDePruebas. | Comprobación al día. |
| Tanda10N4_perfil | — | prueba vieja | El Perfil espera con EsperaCompleta (V102b). | Comprobación al día. |
| V39B_maravilla | — | prueba vieja | El selector del diálogo cogía el Perfil (V102a). | El selector excluye el Perfil. |
| V31 | — | prueba vieja | En desarrollo la lista de «Próximamente» tarda ~7 s desde V97g2 (Supabase bloqueado) y Roma sale con ella; la prueba miraba antes. | La prueba espera a que esté Roma. |
| Tanda6z5 | 1 | prueba vieja | La comprobación pedía una forma de escribir la llamada a horarioDeParada que ya no es la del código. | Expresión al día. |
| V39 | 1 | prueba vieja | La fila de tarjetas va bajo el pasaporte solo con viajes (V102b). La corre por dentro pruebaV39_bola. | Comprobación al día. |
| V103b | — | prueba vieja | La parte del motor dejaba el fetch de mentira puesto y la parte de Chrome no podía arrancar al correr todo junto. | scripts/destino/_v100_motor.mjs devuelve el fetch al limpiar. |
| V78 | 1 | prueba vieja | La ubicación se pide con ubicacionDeAhora (V101). | Expresión al día. |
| V32 | — | prueba vieja | Los correos @ejemplo.es del modo demo no son enlaces. | Se permiten esos correos de muestra. |
| Fase6y2_reservas | 2 | prueba vieja | V100d: reservar el Free Tour pone su parada en ese día a las 12:00. | Comprobación al día. |
| Tanda10S7_S | 2 | prueba vieja | V100e: al entrar la reserva el día se reordena. | La base de la comparación se toma en ese momento. |
| Tanda10S3_E | 2 | prueba vieja | V100e: al reservar el Free Tour, lo que cubre sale de su día y el día se reordena. | Ahora comprueba que solo cambia ese día y que solo sale lo que el tour cubre. |
| Tanda10S4_H | — | prueba vieja | V100e: la Cúpula entra a la hora reservada (ya no «la primera»). | Comprobación al día. |
| Tanda10N10_explorar | — | prueba vieja | V100e: mismas paradas, no el mismo orden. | Comprobación al día. |
| Fase6y4_iconos | 1 | prueba vieja | V102a: FranjaDeRuta.tsx es un dibujo de Design, no un icono de transporte. | Excluido ese archivo. |
| V41_viajes | 1 | prueba vieja | V102a: sin ningún viaje, el Perfil lo abre PrimeraVezArranque, no TripSync. | Comprobación al día. |
| V39_bola | 1 | prueba vieja | V102b: {hayViajes && filaDeTarjetas}. | Comprobación al día. |
| V18 | 1 | prueba vieja | V102b: FichaGrande pide la colección con un ternario. | Expresión al día. |
| TandaLZ2a_B | 1 | prueba vieja | V102d: «coche propio» cambió lo que sale por defecto. | Comprobación al día. |
| TandaLZ2b1_B | 1 | prueba vieja | V102d: «coche propio» cambió lo que sale por defecto. | Comprobación al día. |
| FotosLanzarote | 2 | prueba vieja | V103a: 33 fotos de Eric en EXPLORAR de Lanzarote. | Número al día. |
| V87 | 1 | prueba vieja | V103b puso la zona de salida por defecto y el archivo generado de Lanzarote no la llevaba. | Arreglado ya en el commit de la V103b. |
| TandaHOY3 | 2 | prueba vieja | V103b: hora de salir al cuarto hacia abajo. | Horas al día. |
| V95c | 3 | prueba vieja | V96e: los Dorados solo salen dentro del destino, no en «Todos mis logros». | La prueba abre el destino. |
| V86i | 3 | prueba vieja | V97a: los km piden al menos 3 paradas vistas. | El viaje de la prueba lleva 3 Vistos. |
| V38C | 1 | prueba vieja | V97a: los logros de viaje piden al menos 3 paradas vistas. | El viaje de la prueba lleva 3 Vistos. |
| TandaLG1_B | 2 | prueba vieja | V97c: los botones de la pestaña miden 53x50; el Perfil abierto se cogía como la hoja. | Comprobaciones al día. |
| Tanda10S7_R | 3 | prueba vieja | V97c: los botones flotantes son una sola pestaña (ya no hay columna a la izquierda). | Comprobaciones de la pestaña. |
| Tanda10S5_J | — | prueba vieja | V97c: los botones flotantes son una sola pestaña. | Comprobaciones de la pestaña. |
| V28b | — | prueba vieja | V97c: ya no hay reloj de 400 ms. V97f: el ⚠ sí sale en la página del destino. | Las dos comprobaciones al día. |
| Corr6z6_perfil | 1 | prueba vieja | V97d: el Perfil carga con la pantalla de carga; el botón de ajustes está en CuerpoConLogros. | Comprobación al día. |
| Fase6y4_perfil | — | prueba vieja | V97g2: el módulo simulado de Supabase necesita fetchDeDesarrollo. | Prueba al día. |
| Tanda6z6b | — | prueba vieja | V97g2: el módulo simulado de Supabase necesita fetchDeDesarrollo. | Prueba al día. |
| V86f | 1 | prueba vieja | V98: varias gemas suenan con «pedazo_varias». | Comprobación al día. |
| V91 | 2 | prueba vieja | V98: varias gemas suenan con «pedazo_varias». | Comprobación al día. |
| Fase6y2_fotos | 1 | carga | Falló en la batería larga (tiempos de espera); sola pasa. | Nada. |
| Fase6y3_fotos | 1 | carga | Falló en la batería larga (tiempos de espera); sola pasa. | Nada. |
| TandaHOY1_B | — | carga | Falló en la batería larga (tiempos de espera); sola pasa. | Nada. |
| V100c_a | — | carga | Falló en la batería larga (tiempos de espera); sola pasa. | Nada. |
| V26 | — | carga | Falló en la batería larga (tiempos de espera); sola pasa. | Nada. |
| V95a | 1 | carga | Falló en la batería larga (tiempos de espera); sola pasa. | Nada. |
| V98b | — | carga | Falló en la batería larga (tiempos de espera); sola pasa. | Nada. |
| V99 | 2 | carga | Falló en la batería larga (tiempos de espera); sola pasa. | Nada. |
| Tanda10N_reservas | 1 | carga | Falló en la batería larga; sin tocar la prueba pasa. | Nada. |
| Tanda10N11_a | — | carga | Falló en la batería larga; sin tocar la prueba pasa. | Nada. |
| Tanda10N4_franja | — | carga | Falló en la batería larga; sin tocar la prueba pasa. | Nada. |
| Tanda10N8_capturasN1 | 1 | carga | Falló en la batería larga; sin tocar la prueba pasa. | Nada. |
| Tanda10N8_reservas | 2 | carga | Falló en la batería larga; sin tocar la prueba pasa. | Nada. |
| Tanda10N9_vuelo | — | carga | Falló en la batería larga; sin tocar la prueba pasa. | Nada. |
| Tanda10O_datos | — | carga | Falló en la batería larga; sin tocar la prueba pasa. | Nada. |
| Tanda10R_B | 2 | carga | Falló en la batería larga; sin tocar la prueba pasa. | Nada. |
| Tanda10S10_D | 2 | carga | Falló en la batería larga; sin tocar la prueba pasa. | Nada. |
| Tanda10S5_L | — | carga | Falló en la batería larga; sin tocar la prueba pasa. | Nada. |
| Tanda10S6_N | 2 | carga | Falló en la batería larga; sin tocar la prueba pasa. | Nada. |
| Tanda10S8_D | 2 | carga | Falló en la batería larga; sin tocar la prueba pasa. | Nada. |
| V13 | 1 | carga | Falló en la batería larga; sin tocar la prueba pasa. | Nada. |
| V40B | — | carga | Falló en la batería larga; sin tocar la prueba pasa. | Nada. |
| V45_mapa | 3 | carga | Falló en la batería larga; sin tocar la prueba pasa. | Nada. |
| V46 | — | carga | Falló en la batería larga; sin tocar la prueba pasa. | Nada. |
| V82 | — | carga | Falló en la batería larga; sin tocar la prueba pasa. | Nada. |
| V92 | 2 | carga | Falló en la batería larga; sin tocar la prueba pasa. | Nada. |
| V96e | — | carga | Falló en la batería larga; sin tocar la prueba pasa. | Nada. |
| Tanda10N12_a | — | carga | No pudo escribir una captura (archivo ocupado en Windows). | Nada. |
| Unete1 | 1 | carga | Un filtro del Panel falló en la batería; sola pasa (197/0). | Nada. |

## Repetición final (12 y 13-dic)
- Las 96 más `pruebaJutrip` (97): 90 en verde a la primera con 2 Chrome (la tanda se cortó al reiniciarse el PC a las 00:09 y se reanudó).
- Las 7 restantes, solas: verdes (V99, HOY1_B, V39B, V97d, V40B, V9) o arregladas (V97f, ver abajo).
- V97f: la había roto un arreglo mío de hoy (esconder la pestaña en la página del destino, por la regla vieja de la V28b). Eric pidió en la V97f que ahí salgan los tres botones: quitado, y V28b puesta al día. V97f y V28b en verde.
- `tsc` y `build` en verde. `pruebaV36` (cuatro partes) y `pruebaV100_rutas` en verde.
- Motor (cambió `reordenarConReservas.js`): `pruebaFase6y5_motor` 142.221 comprobaciones, 0 fallos (Roma y Lanzarote).
- Sin migraciones. No se usó el interruptor del Supabase real. Sin commit ni push.

## Dudas para Eric
1. Cúpula reservada a las 18:00 en un día del centro: la app la mete entre San Luigi dei Francesi (17:15) y Santa Maria sopra Minerva (19:20), o sea ida y vuelta al Vaticano en mitad de la tarde. Nada desaparece (V100e), pero el recorrido queda en zigzag. ¿Vale así, o prefieres que ese día se reordene para acabar (o empezar) en el Vaticano?
2. Free Tour reservado a otra hora (V100e): el día se reordena bastante (por ejemplo, la Galería Borghese, sin reserva, pasa de las 12:00 a las 9:00 o a las 12:55). ¿Te parece bien que los sitios sin reserva cambien de hora así?

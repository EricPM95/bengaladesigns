# DECISIONES V89 (1-dic) — las excursiones en HOY

Cada decisión lleva MI PROPUESTA (lo que he hecho) y lo que Eric puede cambiar. Sin migración: todo vive dentro del viaje (la cuenta) o en archivos del destino.

## 1. Dónde se guarda «¿Cómo vas a…?» (sin migración)
**Hecho:** dentro del viaje, `route.excursionesComoVas = { pompeya: 'tren' }`, por LUGAR (no por excursión: Florencia es uno aunque haya dos tours). Es un campo más del viaje, como `excursionesHechas` o `excursionesCanceladas` (V86): lo ve todo el grupo y otro móvil, y entra en `datosDelViajero` para que no se pierda al rehacer la ruta. **Propuesta:** dejarlo así; no hace falta tabla nueva.

## 2. «Solo el transporte» (§1)
**Hecho:** una reserva de excursión guardada es organizada. Es «por libre» solo si su nombre o sus notas dicen «solo transporte / solo el traslado / solo billete» (`esSoloTransporte`). **Duda:** no hay un campo «archivo de la reserva» donde mirar; leer el PDF de la reserva para saberlo sería adivinar. **Propuesta:** si Eric quiere otra señal (un interruptor «solo transporte» en la hoja de la excursión), se añade en otra tanda.

## 3. Pasos solo con billete o con el GPS (EX14)
**Hecho:** con nada guardado sale SOLO la tarjeta «¿Cómo vas a…?» (como el dibujo EX14); los pasos («PASO 1 · AHORA…») salen cuando hay un billete unido, o el GPS ya decidió que va por libre, o el viajero pulsó [Ya he llegado] / [He embarcado]. **Consecuencia:** las pruebas de la V80 que esperaban los 5 pasos «sin nada» se reescribieron para partir de un billete de ida guardado (`IDA_SOLA`); sus casos de «sin billete» ahora se ven como la línea «Falta tu billete» con el icono gris «+» (EX11). Lo que se cambió en `pruebaV80_a`, `pruebaV80_b` y `pruebaV76_a` está marcado con «(V89)».

## 4. Varios tramos (Pompeya: rápido a Nápoles + local a Pompeya)
**Hecho:** la tarjeta enseña «Tramo 1 · Rápido a Nápoles» y «Tramo 2 · Local a Pompeya» y [Añadir tu billete] abre la hoja de RESERVAS del tren ya unida y con el primer tramo puesto (de Roma Termini a Nápoles Centrale). **Falta:** Design (EX14e) dibuja LOS DOS tramos en una misma hoja con «Guardar los billetes». Yo reuso la hoja de siempre, de uno en uno. El segundo tramo se añade desde RESERVAS (+ Añadir una reserva › Tren); el motor de pasos de HOY trata el primer billete como la ida y el segundo como la vuelta. **Propuesta:** hoja de varios tramos en otra tanda, con su propio modelo (`tramo` en la reserva) para que HOY no confunda el tramo 2 con la vuelta.

## 5. Horarios: ninguno inventado, ninguno comprobado
**Hecho:** en `_excursion_hoy.json` solo hay NOMBRES de estaciones y puertos (Roma Termini, Pompei Scavi, Órzola…) y los tramos; cada forma lleva su `fuente` y lo marcado «por comprobar» es que no pude abrir la web oficial en esta tanda (la de Ostia Antica no respondió; las de Venecia y de SITA devolvieron vacío o 404). Las cajas SALIDA / LLEGADA / VUELTA enseñan esos nombres, nunca horas; las horas salen del billete que guarda el viajero (o, en La Graciosa, de los datos reales de Líneas Romero que ya había). **Propuesta:** Eric (o una tanda con acceso a las webs de Trenitalia, Italo, Cotral y Atac) confirma los horarios; hasta entonces no se ponen.

## 6. Consejos que faltan (Nápoles, Ostia, Venecia, Costa Amalfitana, días de playa)
**No hecho (❌):** la regla de la V77 es «solo consejos con fuente; lo que no se pudo confirmar no se pone». No pude leer ninguna fuente oficial de esos lugares en esta tanda, así que no escribí ninguno. En La Graciosa no se añadió «efectivo» (ninguna fuente lo dice). **Propuesta:** una tanda con acceso a las webs oficiales (parques arqueológicos de Ostia y Pompeya, Venecia Unica, SITA, turismo de Lanzarote) y 2-3 consejos por lugar.

## 7. Las formas que existen para cada lugar
**Hecho:** Pompeya, Florencia, Venecia, Nápoles, Ostia Antica: tren + excursión; Tívoli: autobús + tren + excursión; Costa Amalfitana: solo excursión (sin iconos); La Graciosa, Fuerteventura e Isla de Lobos: ferry + excursión. **Duda:** en el dibujo EX14 Pompeya lleva también Autobús y Coche. No lo puse porque «lo que no se sepa seguro, no se pone» y no pude comprobar un autobús directo Roma–Pompeya. **Propuesta:** Eric dice qué formas añadir (coche a Pompeya o a Tívoli es posible; el botón [Cómo llegar] ya está hecho para «Coche»).

## 8. Fotos propias
**Hecho:** las 9 fotos están en `public/fotos/roma/` y `public/fotos/lanzarote/` (1.400 px y `_p` de 960 px, como las demás) y la foto PROPIA manda sobre la del operador en las tarjetas (también en La Graciosa, que ya tenía la suya). Usadas: Pompeya (también para Nápoles+Pompeya), Florencia (los dos tours), Venecia, Costa Amalfitana, Tívoli, Fuerteventura, Isla de Lobos. **Sin usar:** Pisa y Sorrento (están copiadas; no hay excursión que sea solo de Pisa o de Sorrento). Ostia Antica sigue con la del operador (no hay foto suya).

## 9. El enlace de reserva de «Con una excursión»
**Hecho:** debajo de «Aún no tienes la reserva de la excursión» salen los tours de ese lugar que ya propone la app (los de `_excursiones.json`, filtrados por lugar: Florencia, los dos), con su foto, su título, «desde X €» y [Ver] (abre su enlace con el código de afiliado y el del viaje). Ningún texto dice el nombre de la empresa.

## 10. La excursión cancelada
**Hecho:** el botón [Hacer … otro día] sale si la excursión es por libre **o si no hay ninguna reserva guardada** (no hay empresa a la que avisar). Con una reserva organizada, no sale (como antes). **Duda:** «Cancelar excursión: puede quien pueda editar el viaje; quien solo mira ve “Cancelada por X”» no lo toca este prompt y no lo he tocado. **Propuesta:** otra tanda.

## 11. El GPS
**Hecho:** «en el puerto o la estación» = a 400 m (solo los que tienen coordenadas en los datos: Roma Termini, Roma Tiburtina, Órzola); un hotel junto a Termini no cuenta como estar en la estación. «Ya en el lugar» = el radio del destino de los datos. Lo elegido por el viajero manda sobre el GPS; el GPS manda sobre «Con una excursión». Si no se mueve de su zona, nada cambia y no hay avisos. En el lugar nunca sale «Falta tu billete» ni «Aún no tienes el billete» (el aviso del último barco o tren sigue).

## 12. La visita por libre se guarda
**Hecho:** cuando el GPS ve al viajero en el lugar de una excursión por libre, se apunta la visita (fecha y sitios) con la MISMA función que [He terminado] de una organizada (`alTerminarLaExcursion`), una vez por día. Por eso esa visita también pasa por el flujo del «visto» (gemas y colecciones de los sitios que existan en la app).

## 13. «Incluye» (§6b)
**Hecho:** al guardar una actividad (la hoja de entradas y actividades), lo que incluye según la ficha de la API de consulta (o, en una excursión, su `incluye`) se copia a la reserva (`incluye`, un campo más, sin migración). `comidaIncluidaDeLaReserva` ya leía ese campo; la V87 puede dejar de adivinar por el nombre. Las reservas guardadas ANTES no lo traen (siguen como estaban).

## 14. Cómo queda en Lanzarote (regla V53)
Todo es común. Comprobado en La Graciosa: iconos «Ferry · Con una excursión», «Con una excursión» marcada sin GPS, el GPS en Órzola pasa a ferry (y salen los pasos), ya en la isla no hay «Falta tu billete», el ferry de ida se da por hecho y la visita se apunta. Fuerteventura e Isla de Lobos tienen sus datos (lugar, formas y destino) pero no los probé en el navegador.

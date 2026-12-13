# V103f · Decisiones (respuestas de Eric)

## 1. Una entrada a última hora de la tarde remata el día
- **Regla nueva** (`shared/viaje/reordenarConReservas.js`, común a todos los destinos): una entrada reservada a las 17:00 o más, apartada de lo demás (10 min o más), remata el día. Lo que obligaría a volver a la zona de antes va delante. No son «remata»: el Free Tour (vale como estaba, respuesta de Eric) ni una entrada de antes de las 17:00.
- El atardecer no cuenta como vuelta: va a la hora del sol, también después de la reserva (Lanzarote, día 1: Fundación 17:00 y «Atardecer en El Golfo» 19:46).
- **17:00 y 10 minutos son números míos**: el encargo habla de «a las 18:00» y de no ir «a media tarde y volver».
- **Se ve también en el día del Vaticano:** con la Cúpula a las 18:00, el día 2 de Roma pasa Trastevere a las 15:55 y termina en el Vaticano.
- **Arreglo que salió al probarlo:** la reorganización no miraba el horario partido (metía la Iglesia del Gesù a las 13:05, en su cierre de mediodía). Ahora la visita cabe entera en uno de sus tramos.
- La Cúpula en los datos cierra a las 17:00 y la reserva de prueba es a las 18:00: se respeta la hora reservada (en verano cierra más tarde). Sin tocar datos.
- Free Tour a otra hora y sitios sin reserva que se mueven: se queda como estaba.

## 2. Respuestas de la V103a
- «Presumir de mi colección» usa la MISMA pieza de cifras que la cabecera de «Todos mis logros» (`RejillaDeCifras`): de 5 a 8 cifras, también en la imagen que se comparte. Se quita `cifrasDeColeccion` (las cuatro de antes).
- «Alojamientos»: la tarjeta de EXPLORAR, la cabecera de su pantalla y el botón de la fila de filtros del mapa (el mismo sitio con el mismo nombre). No se han tocado otros «hoteles» (textos de la pantalla de alojamientos, ni la clave de la foto «Hoteles de Lanzarote»).
- «Coche» se queda.
- Títulos en Geist: la hoja de un sitio y la de varios (compañero) y las tres de reclamar con fotos (progreso, «¿De qué sitio es esta foto?» y el resumen).

## 3. La hora de salir
- Sin hotel no sale la línea (ya estaba así desde la V103d; comprobado con zona y sin ella).
- En HOY la línea desaparece en cuanto hay una parada marcada; en DÍAS se queda.
- La hora de una excursión no se redondeaba en ningún sitio. Lo que sí he cambiado: en La Graciosa, si el billete guardado (o la hora cambiada) no es el ferry de las 10:00, la caja «SALIDA» (cuándo salir del alojamiento) se corre lo mismo antes de redondear: ferry 9:32 → salir 8:15. Las notificaciones siguen usando la hora calculada con las 10:00 (pendiente, ver dudas).

## 4. Regla fija
- En `CLAUDE.md`: batería completa al final de cada día (o cada 2-3 tandas) con su tabla, y `pruebaV100_rutas` siempre que se toque el motor. Se ha cambiado la línea de «Cómo probar» que decía «solo cuando Eric lo pida».

## Pruebas viejas cambiadas a propósito
- `pruebaV82` y `pruebaV96e`: la tarjeta para presumir lleva las cifras de la cabecera (no las cuatro de antes).
- `pruebaTanda10O_datos`, `pruebaV18`, `pruebaV100c_b`, `pruebaV103a`: «Hoteles» pasa a «Alojamientos».
- `_v100_motor.mjs` / `_v100_entrada.ts`: exportan «Añadir otra reserva» para probarlo en Node.
- `pruebaV96c`, `pruebaV102e`: se ponen al día por las cifras compartidas y los títulos en Geist.
- `pruebaTanda10I`, `pruebaTanda10N12_b`, `pruebaTanda10N11_c`, `pruebaTanda10N_compartir` (V103c, «Acceso completo»), `pruebaTanda10N12_a` (V103d, la línea del pase abre la lista) y `pruebaV27` (V103d, días alineados).

## La batería completa (13/14-dic)
422 pruebas (431 menos 9 que usan el Supabase real, que no se tocan). **Las 422 acaban en verde.** Sumando pruebas, 8 h 48 min (con las repetidas); de reloj, de las 19:00 a las 0:50, con un reinicio del PC en medio y varios relanzamientos. Resumen por prueba en `docs/dias/_bateria.json` (juntado de todas las vueltas).

| prueba | nº | tipo | qué era | qué se hizo |
|---|---|---|---|---|
| V87 | 1 | app (datos) | La V103d puso a mano las coordenadas de 3 excursiones de Lanzarote sin apuntarlas: regenerar los datos las borraba. | Apuntadas en `_a_mano.json`. |
| V27 | 1 | prueba vieja | V103d alineó los días con los recuadros. | Al día. |
| Tanda10I | corte | prueba vieja | V103c: con el cobro apagado es «Acceso completo», no hay [Elegir mi pase]. | La prueba enciende el cobro. |
| Tanda10N12_b | 1 | prueba vieja | Lo mismo (V103c). | Al día. |
| Tanda10N11_c | 2 | prueba vieja | Lo mismo (V103c). | Al día. |
| Tanda10N_compartir | 1 | prueba vieja | La pastilla de RUTA dice «Acceso completo» (V103c). | Al día. |
| Tanda10N12_a | 1 | prueba vieja | V103d: la línea del pase de la página del destino abre la lista. | Al día. |
| V96c | 1 | prueba vieja | V103f: las cifras pasan a una pieza compartida. | Al día. |
| V102e | 1 | prueba vieja | V103f: dos hojas más con título en Geist. | Al día. |
| TandaHOY1_B | corte | carga | La cámara de prueba no daba imagen a tiempo. | Nada; pasa al repetirla. |
| V86f, V99, V102b, Tanda10M_app, V40B, Unete1 | 1, 2, 1, 1, 3, 1 | carga | Fallos de tiempos con el PC cargado. | Nada; pasan al repetirlas sin cambiar código. |
| V102c, Tanda10S4_I, Tanda10P_pase, V86c, V97d | corte | carga | El viaje de pruebas no llegó a crearse a tiempo. | Nada; pasan al repetirlas. |

**Los Chrome de prueba.** Con `navegador=2` llegó a haber 3. Tres causas, corregidas: (1) las pruebas que abren Chrome a través de un script hijo contaban como «de Node» (`bateriaParalela.mjs`); (2) la captura del dibujo de Design abría un segundo Chrome con el de la prueba abierto (`capturaDesign.mjs`: en la batería no se hace); (3) al pasar de un Chrome al siguiente, el viejo aún no había salido (`_enLaApp.mjs` espera). En la última vuelta, máximo 2.

## Dudas para Eric
1. «Remata el día» = reserva a las 17:00 o más y a 10 minutos o más de lo demás. ¿Te vale?
2. Las notificaciones de La Graciosa siguen calculando la salida con el ferry de las 10:00, no con el del billete.

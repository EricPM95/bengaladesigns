# Decisiones de la V103i («Tus recuerdos», la cámara de viaje y el aviso de foto)

Capturas a 390 px en `docs/dias/V103i_capturas/` (Roma y Lanzarote). Prueba: `scripts/destino/pruebaV103i.mjs`.

## Regla nueva (Eric)
«Tus recuerdos» solo guarda fotos. Gemas y emblemas: HOY, cámara flotante y «Reclamar con tus fotos» (30 días). Está en `CLAUDE.md` (sección V103i) y en `LOGROS_COMO_SE_GANAN.md`. Lo ya ganado con fotos de recuerdos se queda.

## Cómo estaba la cámara después del viaje ANTES de este cambio
El botón salía siempre, sin límite de días. Al tocarlo se abría «Tu cámara de viaje» con el texto del álbum, el párrafo del pase, «Se usa durante el viaje, del X al Y» y solo [Entendido]. Desde ahí no se podía subir ninguna foto.

## Lo que se quita o cambia (apuntado, como manda la regla V46)
- «Tus recuerdos»: fuera las tarjetas «Hacer una foto / Cambiar la foto / Elegir de la galería». Con ellas se va «cambiar» directamente: ahora, sin pase, se borra la foto (papelera) y se sube otra.
- «Tus recuerdos» ya no reclama nada (lo de la V93d) ni abre la cámara de la app cuando la parada esperaba foto.
- La cámara ya no sale pasado el plazo de 30 días (antes salía siempre).
- La foto de la cámara sin parada a menos de 400 m va solo al álbum del día. Antes, sin pase, se apuntaba a «la parada que tocaba»; ahora no se adivina y se puede [Elegir parada].
- Con pase, la foto de la cámara ahora SÍ va a la parada cercana (antes se guardaba sin parada, aunque el prompt decía «como ahora»).

## Decisiones tomadas
- La hoja de la cámara conserva el título «Tu cámara de viaje», la X y la rayita; la caja de «Cada foto suma.» es la de Design.
- La línea del pase sale también después del viaje (sin pase, [Subir de la galería] lleva a la página del pase).
- Con el «Modo viajes de prueba» no hay plazo: no sale «Te quedan N días».
- El aviso usa la pieza de aviso de arriba en azul noche; dura 3 segundos (el dibujo dice 4; mandan nuestros textos). Sin conexión añade «La comprobamos cuando vuelvas a tener conexión».
- [Guardar en mi galería] ya no está dentro del aviso: al tocar la miniatura se abre la foto en grande, que lo lleva.
- Si la foto gana algo, sale «¡Eh! Aquí hay algo…» en vez del aviso (como antes).
- En «¿De qué sitio es esta foto?», una parada repetida el mismo día sale una sola vez.
- Al elegir otra parada se mira la recompensa SOLO si la foto tiene ubicación (si no, se podría reclamar cualquier sitio eligiéndolo).
- Sin pase, si la parada elegida ya tiene foto, se pregunta «¿Cambias la que tenías?».
- Cambiar de parada no necesita migración: la tabla no deja modificar filas, así que se crea la fila nueva (mismo archivo) y se borra la vieja. Solo cuando la persona lo pide.

## Para Eric (lo que no he decidido yo solo)
1. La hoja de la mañana («Ayer tenías N sitios sin marcar») sigue dando por vistos los sitios con foto de ayer en el álbum, también si se subió desde «Tus recuerdos». Es parte de HOY y lo he dejado. ¿Debe ignorar las de «Tus recuerdos»? (No se distinguen hoy: haría falta marcarlas, probablemente con migración.)
2. Otras puertas que ya existían siguen dando cosas con fotos de la galería: «sorpresas por reclamar» del Resumen del viaje, «Lo de ayer también cuenta», «Yo también estaba» y el [Subir mis fotos] de un destino nuevo (excursiones). No las he tocado.
3. ¿Quieres de vuelta [Guardar en mi galería] a la vista en el aviso?
4. En «Ya en casa», el botón [Subir mis fotos] de «Guarda tus recuerdos» solo guarda en el álbum; para reclamar es la cámara flotante o la hoja de logros. ¿Está bien así?

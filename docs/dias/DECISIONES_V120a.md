# V120a · Decisiones y dudas

## Decidido sin preguntar
- **«Acabaron en Pendientes»** = las que se mandaron allí (saltadas o «Guardar en pendientes», `saltada`). Las que simplemente se quedaron sin marcar NO se quitan del mapa: el prompt dice «con o sin ubicación, con o sin fotos» y «la ruta que quedó terminada ese día» (la lista de pendientes de la app las cuenta como «no dio tiempo» al día siguiente, pero eso no las quita del mapa).
- **La foto de cada día acabado se guarda en el viaje** (`route.mapaDias`, sin migración ni consultas nuevas; va en `datosDelViajero.ts`). Así, lo que se toque a la mañana siguiente (la hoja «Ayer tenías N sitios») no borra nada del mapa. Quien está invitado no escribe nada: su mapa se calcula al momento.
- **Si la app no se abre justo al acabar el día**, la foto se saca de la ruta tal como está la primera vez que se abre (los días pasados ya no se pueden cambiar en DÍAS).
- **El orden de las paradas en el mapa es el de la ruta** (antes, el de la hora en que se marcaron).
- **Quitado:** la marca «HOY me detectó aquí» (`anotarDetectada`, V115b): con la regla nueva todas las paradas de la ruta salen, así que no cambiaba nada.
- **El día de prueba cuenta como «sin pase»** para el mapa (misma regla que `pagoActivo()`): salen también las saltadas.
- **La hoja «Ver todos»** se queda con sus etiquetas («En curso», «Próximo», «Ya hecho»): el dibujo y el prompt hablan de las tarjetas.
- **El «+» y el círculo del álbum en las tarjetas de antes y durante** se quedan (el dibujo M3 solo pinta círculos en el viaje hecho, pero el prompt habla del «+» de la tarjeta, y quitar algo que funciona no se hace sin preguntar).

## Dudas para Eric
1. ❓ En el dibujo M3, las tarjetas de «antes» y «durante» no llevan la foto redonda. ¿La quito en esas dos o se queda como está?
2. ❓ Después del viaje y sin ninguna foto, la página no lleva la tarjeta «Aquí irán…» (como hasta ahora). ¿La quieres también ahí, con [Añadir fotos]?
3. ❓ Con pase: una parada que se quedó sin marcar (y sin mandarla a Pendientes) sale en el mapa. ¿Es lo que querías?

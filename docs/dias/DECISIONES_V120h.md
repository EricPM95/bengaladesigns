# Decisiones y dudas de la V120h (la batería completa)

## Dudas para Eric
1. En Lanzarote (en coche) ya no sale la franja «Puedes ahorrarte N min · Ver cómo» al guardar una entrada. Desde la V114c solo sale si Reorganizar cambia el día y gana bastante; en 100 combinaciones probadas ninguna llega. ¿Es lo que quieres, o en coche debe contarse de otra forma?
2. La ventana del libro dice «Te avisaremos ✨» (V117b). La regla de la app es sin emojis: ¿se quita la estrella?
3. «Ya la tengo» puede quedar debajo de la pestaña oscura al final de RESERVAS (la V114b pidió no dejar hueco vacío). ¿Hueco o así?
4. En la ficha del sitio, con 2 personas o más, la entrada se ve sin la vista de grupo (LOS DE CADA UNO); en RESERVAS sí. ¿La quieres igual en la ficha? (V113d dice «los mismos datos».)
5. Quien tiene «Puede editar» no puede cambiar el hotel compartido (solo leído en el código, `AlojamientoHost.tsx`); la V120b decía que sí. ¿Se arregla en la siguiente tanda?
6. La app pesa al abrir 1.121 KB (tope 1.024) y la descarga pasa de 340 KB comprimidos. Antes de este arreglo era más (se colaban el mapa y los dibujos de los logros). ¿Se hace una tanda de peso?

## Decisiones tomadas
- El aviso de ubicación de HOY no salía nunca (un campo oculto de la galería lo bloqueaba): arreglado. En las pruebas anteriores va apagado (`window.__conAvisoUbicacionDeHoy` para verlo).
- La última tarjeta de EXPLORAR vuelve a estrecharse para no quedar bajo la pestaña.
- Con solo la zona del alojamiento (sin hotel), la cabecera dice «Falta» (V58).
- Comprobaciones quitadas de pruebas viejas sin equivalente: la lista vieja del pase (10N9 sección B, 10S sección 3, 10N5_pase sección 4; lo cubre pruebaV111i), la miniatura de la cámara (HOY2b_D), «chapas dibujadas» (V79_a) y el desplazamiento de la lista vieja del pase (10N3_apertura).
- En pruebaTanda6z2 se admite «32 min · 14 €» escrito en el dibujo del libro del pase (V111i). ¿Vale? La regla dice que todo precio pasa por la moneda del viajero.

# V118b · decisiones y dudas

## Decidido sin preguntar (se puede cambiar)
1. «Destinos soñados»: [Ya está disponible] ya NO avisa a quien solo lo soñaba, por «Solo a quien lo pidió». El botón [Avisar] de «Destinos soñados» sigue igual.
2. «Quien pidió Avísame» incluye también a quien lo pidió en «Cuéntanos» › «Añadir un destino» marcando «avísame» (antes solo se avisaba a los de la tabla `avisos_destino`).
3. La notificación al móvil es la de la campana de siempre (`enviarPush`, de 9 a 21 h). No está en la lista de las 7 notificaciones de la V113k/V113t, que es la de los avisos del viaje.
4. La ventana EX13c «Sube tus fotos» de un destino nuevo (V91) se va con la ventana: las gemas de las fotos que ya tienen ubicación se siguen dando al abrir el pasaporte o «Todos mis logros». El componente y su ruta del servidor se quedan en el proyecto.
5. La ventana de la ubicación respeta «No volver a preguntar» (V113w: apaga todos los avisos de ubicación).
6. Si la persona activó la ubicación alguna vez, la ventana no sale aunque ahora la tenga quitada.
7. La ventana no lleva X (como el dibujo): se cierra con «Ahora no», [Entendido], tocando fuera o con Escape. Sin sonido propio.
8. Si sale el día 1, HOY no repite ese día su aviso de ubicación (V113w).
9. Resumen sin nada ganado pero con medalla de otro viaje: sale la tarjeta normal de la medalla (grado, barra y «A N gemas…»), ya no «sigue en bronce…».
10. La película de la maravilla en el resumen se cierra con la cruz y no lleva [Seguir] ni [Saltar] (V93c); tocar la pantalla salta a la luz, como al ganarla. La frase de suspense se elige al azar de `data/logros/ajustes.json`.
11. [Volver a ver] desde las fichas y «Todos mis logros» no cambia: el encargo habla de los resúmenes.

## Encontrado y NO tocado (decide Eric)
- **El aviso de ubicación de HOY (V113w) probablemente no sale nunca:** `AvisoUbicacionDeHoy.tsx` espera mientras exista `[data-visto]`, y la cámara deja siempre en la página un `<input type="file" data-visto="entrada-galeria">` escondido. En la ventana nueva se ha excluido (`[data-visto]:not(input)`); en HOY es la misma línea.

## Dudas
- «Si el globo marca los destinos nuevos con algo discreto (Nuevo), se queda»: hoy el globo no marca nada como «Nuevo»; no se ha añadido.
- La ubicación «apuntada en la cuenta» va en `user_metadata` de Supabase Auth (sin tabla ni migración). «Empezar de cero» no la borra (es un permiso del móvil, no datos del viaje).

# V120f · dudas y decisiones

1. ❓ El primer tono del dorado es `#F3E2B0` (Design dibuja `#F6E7BD`): casi no se distingue y lo usan pruebas antiguas para reconocer el dorado. Si lo quieres exacto, es una línea en `ui/botonesOro.ts`.
2. ❓ El avatar y la pestaña marcada del menú usan el mismo dorado que los botones, así que también tienen ahora lo oscuro en el centro. ¿Lo dejo así o vuelven al de antes?
3. Se dejan como estaban (no son botones de acción o son de las excepciones):
   - El [+] flotante del Perfil, el [+] del globo de destinos y el botón flotante de la propuesta.
   - Botones redondos de cerrar, volver o con un solo icono; filas de opciones, pastillas de elegir, pestañas y filtros.
   - «Entrar con Google», los botones del pasaporte, los azul noche, los verdes, el panel de administrador, el estudio de sonidos y el formulario antiguo.
   - Los botones sobre fondo oscuro (claros para que se lean).
4. No se ha quitado ni cambiado de sitio nada que funcionara. No hace falta migración.
5. La sombra va en una capa de atrás con la forma del billete y sin contenido, para no repetir el fallo del iPhone de la V114b. Comprobado en el motor de Safari del ordenador, no en un iPhone de verdad.

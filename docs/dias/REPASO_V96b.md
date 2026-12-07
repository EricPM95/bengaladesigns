# REPASO V96b · La edición del año, un solo destino por año
- ✅ **Un solo destino por año:** 2027 = Roma (por defecto); solo Roma 2027 da la edición en 2027; Lanzarote 2027 no. Lo ya dado de otro destino se conserva y el Panel lo cuenta.
- ✅ **Panel › Exclusivos › «La edición del año»:** un selector por año (2027, 2028, 2029) con los destinos y «Ninguno»; la lista de quién la tiene, por año. **Pieza copiada:** el selector «DESTINO» de la pestaña Logros del mismo Panel (pastillas azul noche / blancas). Capturas: `docs/dias/V96b_capturas/panel_edicion_del_anio.jpg`.
- ✅ **Guardado sin migración** en `app_config` (clave `edicion_del_anio`), con el comentario V36 (cada cuánto y cuánto baja).
- ✅ **pruebaV36_cliente en 0 fallos:** era la forma de lanzarla (Vite equivocado), no la app; ahora se para con un mensaje claro si el Vite no es el estable. Ver DECISIONES_V96b.
- **Lanzarote:** comprobado en la prueba: Lanzarote 2027 no da edición; cambiar 2028 a Lanzarote en el Panel hace que Lanzarote 2028 sí la dé (y Roma 2028 no).
- CLAUDE.md: línea V96 actualizada (un solo destino por año).

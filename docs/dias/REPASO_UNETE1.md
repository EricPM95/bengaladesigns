# REPASO UNETE1 · jutrip.app/unete y los dos apartados del Panel

**Qué hacer por tu lado:** pegar `docs/dias/MIGRACION_UNETE1.sql` en el SQL Editor de Supabase y luego `docs/dias/COMPROBAR_UNETE1.sql` (tiene que decir «Aplicada»). Hasta entonces, `/api/unete` da un error limpio en producción.

Cómo lo pruebas (con la migración pegada):
1. Abre **jutrip.app/unete?r=tiktok** en el móvil. Elige «Entre el 15 de enero y el 20 de febrero», rellena y envía: sale «¡Gracias!». Haz lo mismo con «Más adelante, o aún no lo sé». (Usa un correo tuyo de prueba; luego lo borras en el Panel/Supabase si quieres.)
2. En **/admin → Edición Cero**: tu inscripción sale arriba si es de las primeras fechas; prueba los filtros, cambia el estado a «Elegido» (sube «Elegidos X/50»), escribe una nota, pulsa [Pasar a lista de espera] en otra y [Exportar CSV].
3. En **/admin → Lista de espera**: ves la tuya y la que pasaste (con «Prioridad»), el reparto por destino y lo que escriben en «otro destino».

- ✅ Página: el archivo de Eric tal cual; solo cambia el cuerpo de `enviarJutrip`. (Probada en Chrome iPhone 390: envía «cero» y «lista» contra un servidor de pruebas; si falla, dice «No se ha podido enviar…» y deja probar otra vez.)
- ✅ Base de datos: tabla `inscripciones` con RLS sin acceso público; única por (correo, tipo); funciones solo para el servidor.
- ✅ Panel: dos apartados nuevos con el diseño de **Usuarios** (**pantalla copiada:** `Usuarios` / `usuarios/Lista.tsx`: las cifras `Cifra`, el buscador y las pastillas desplegables `Pastilla`, la tabla blanca con cabecera crema, las tarjetas del móvil y la paginación de 50 en 50). Capturas en `docs/dias/UNETE1_capturas/`.
- **Lanzarote / otros destinos:** Lanzarote es uno de los 11 destinos de la página (sale en los filtros y contadores como cualquier otro); no hay nada escrito solo para Roma.
- Dudas para Eric: ver `docs/dias/DECISIONES_UNETE1.md` (la tabla no apunta a una cuenta: «Empezar de cero» no aplica, confírmalo; y qué hacer con quien manda «cero» fuera de fechas).

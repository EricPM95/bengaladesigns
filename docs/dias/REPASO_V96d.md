# REPASO V96d: revisión de todos los logros

**Qué se ha hecho (en palabras sencillas):**
- Una tabla con TODOS los logros y cómo se gana cada uno, cuándo y qué hace falta: `docs/dias/LOGROS_COMO_SE_GANAN.md`.
- Se ha repasado el código regla por regla (al acabar el viaje, viaje de prueba y día de prueba, fechas, administrador y modo de pruebas, nada dos veces) y hay una prueba nueva, `pruebaV96d`, con un caso por regla (92 comprobaciones).
- **Un fallo claro arreglado:** «El fotógrafo», que se gana al acabar el viaje, no se daba nunca. Ahora sale al acabar el viaje, una vez, justo antes del Resumen del viaje.
- **Lo dudoso NO se ha tocado:** 9 cosas con mi propuesta en `docs/dias/DECISIONES_V96d.md` (apartado «Para Eric»).
- **Roma 2026 y Lanzarote 2026:** se explican en el apartado 9 de la tabla. Las dos salieron del modo de pruebas del administrador (el hecho se guarda con la fecha de HOY, 2026, aunque el viaje sea de 2027) mientras la edición del año se daba a todos los destinos y años; desde la V96b solo se da el destino que Eric elige para cada año, así que hoy ya no se ganan nuevas. Las que ya estaban guardadas no se han borrado.

**Cómo queda en Lanzarote:** nada se ha escrito solo para Roma. La tabla cubre los dos destinos (Lanzarote: 7 colecciones, 9 emblemas de sitio + Madrugador + Atardecer atlántico, 5 Dorados, sin Nocturno, sin Primeras huellas). Casos de Lanzarote en `pruebaV96d`: edición de Lanzarote 2026/2027 y Primeras huellas apagado.

**No se ha cambiado ninguna pantalla ni diseño.** No hay migración (la propuesta de Primeras huellas está en `docs/dias/PROPUESTA_V96d_pionero.sql`, sin aplicar y fuera de `supabase/migrations`). No hay consultas nuevas a Supabase (V36): el arreglo solo cambia con qué fecha se calcula un «antes».

**Pruebas pasadas:** pruebaV96d, pruebaLogros1, pruebaLogros2, pruebaV82, pruebaV96 y pruebaJutrip (resultados en el informe final); `npm run build`.

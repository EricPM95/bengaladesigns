# Informe V113l · Perfil: Mis viajes y tus fotos, y la medalla de Países

## Qué se ha hecho
- **Tarjeta del viaje (Perfil):** «4 días · 30 paradas» con la forma de Design y los números reales de la ruta. A la derecha, el álbum: sin fotos, el icono de la galería en un círculo champán con «+» dorado; con 1 foto, esa foto en redondo y la flechita; con varias, hasta 3 fotos redondas apiladas y la flechita. Sin la palabra «galería».
- **Fuera la camarita** de la foto del viaje. Cambiar la portada va en **Editar**, a la izquierda de la papelera.
- **Países ya no se parece a la vuelta al mundo:** Países lleva la **bandera** del Dashboard (9 escalones) en toda la app; la vuelta al mundo se queda con su globo. El escalón 1 se llama **«Primer sello»** (excepción aprobada).
- Las fotos redondas usan solo las copias ligeras (`_min`), hasta 3 por viaje (consulta comentada, regla V36).

## Dudas para Eric
1. La medalla de **30 países es igual a la de 25** (diamante), como en Design y el prompt, pero la V99 decía «ningún logro repite medalla». He dejado Design; si quieres el 30 distinto, es una línea.
2. En la fila deslizante (tarjetas del 60 %), no cabe todo en una fila: cifras arriba, y medalla y álbum debajo a la derecha. Con un solo viaje, todo en una fila como Design.
3. Las 3 fotos redondas son las más recientes del viaje.

## Pruebas
Pasadas (0 fallos): `pruebaV113l` (38/38: código, Perfil con 0/1/3/7 fotos, Editar, Países en Tu primer día y ¡Tu colección crece! en Roma y Lanzarote), `pruebaJutrip` (130/0), `pruebaDestinos roma` y `lanza` (104/0 cada una), `pruebaV37_textos` (15/0), `pruebaV83` (92/0), `pruebaV97c` (72/0), `pruebaV96c` (código 14/0), `pruebaV113e` (171/0), `pruebaV99` (105/0), `pruebaV86f` (76/0), `pruebaFase6y5_pantallas` (235/0), `pruebaTanda10N5_perfil` (47/0), `pruebaTanda10N3_perfil` (59/0), `pruebaTanda10N4_perfil` (27/0), `pruebaV93c` (120/0).
Puestas al día por el cambio: V37 (Primer sello), V96c (hueco calc, fallo viejo de la V111e), V99 (25 = 30), 10N3, 10N4_menus, 10N5, Fase6y5, 10N9.
**NO pasadas / ya rotas antes (no son de esta tanda):** `pruebaV12`, `pruebaV8`, `pruebaV97e` (`window.__rutaPrueba is not a function`: usan un arranque viejo); `pruebaTanda10N9_pantallas` parte B (busca la lista del pase vieja, quitada en la V111i; la parte A de Mis viajes sale bien); `pruebaV97f` (1 fallo «se abre la página del destino», de RUTA); `pruebaTanda10N4_menus` (3 fallos de `HojaOpciones`, V93a/V97c). No se pasó la batería completa (el prompt dice sin batería).
`tsc` y `npm run build` limpios.

## Migraciones
Ninguna.

## Supabase
Una consulta nueva (V36): `ultimasFotosDeViajes`, al abrir el Perfil o cambiar fotos; 3 filas de 1 columna (<0,5 KB) por viaje con fotos + firmar 3 rutas; imágenes `_min` (~40 KB, el móvil las guarda un año). No se usó `PERMITIR_SUPABASE_REAL`.

## Capturas
`docs/dias/V113l_capturas/` (perfil sin fotos / una / varias, Editar con cámara y papelera, Países y vuelta, Tu primer día y ¡Tu colección crece! en Roma y Lanzarote).

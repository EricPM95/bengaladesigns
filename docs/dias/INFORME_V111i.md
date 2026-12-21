# Informe de la V111i: la pantalla del pase, como un libro

## Qué se ha hecho
- **Libro de 12 páginas** (portada + 11) en lugar de la lista por puntos: se pasa de lado y con ‹ ›; 12 puntos y la X arriba; abajo fijo «Pase {destino} · Desliza para ver más · n/12», flechas y el único botón dorado «Conseguir el pase · {precio}». La última dice «Eso es todo · 12/12». Todo lo que llama a `abrirPase()` lo abre por la portada.
- **Portada A y B1** (día de prueba real de `diaDePrueba`), tres precios de `precios.json`, «Lo que incluye» con 8 iconos que van a su página.
- **Con pase:** «✓ Tu Pase Roma está activo», sin precios ni botón; con el cobro apagado, «Acceso completo». El botón abre «¿Cuántos sois?» con el plan elegido; ningún cobro nuevo.
- **Dibujos de Design** generados con código desde su HTML (`scripts/destino/generarPaseLibro.mjs`), textos de Design tal cual; destino, país, fechas y ejemplos cambian por destino (Lanzarote con gasolineras, aparcamientos, Cueva de los Verdes, Jameos y 11 secretos).
- Detalle y discrepancias en `docs/dias/DECISIONES_V111i.md`. Capturas en `docs/dias/V111i_capturas/` (portada A, B1, páginas 1, 3, 5, 6, 7, 9, 11, con pase, iPhone grande y pequeño; Roma y Lanzarote).

## Comprobación de la verdad (textos NO tocados)
- **Pág. 4** «bajo techo» + [Cambiar]: en Lanzarote sí hay aviso con sitios a cubierto; en Roma la lluvia lleva a un plan de lluvia entero, no a esa lista.
- **Pág. 6:** «Restaurantes abiertos ahora» existe; **«Atracciones» no está en «Cerca de ti» de HOY** (solo en EXPLORAR).
- **Pág. 7** «Sin internet»: cierto (las entradas con QR se guardan en el móvil).
- Ejemplo de historia de Lanzarote (Cueva de los Verdes): sin confirmar que tenga historia.

## Pruebas (resultados reales)
- `pruebaV111i` nueva: Roma 210/0 (nuestra ruta y a mano), Lanzarote 216/0, más 14/0 del código. Cubre sin pase (con y sin día de prueba y prueba usada), con pase, candado y pastilla de RUTA, flechas, 8 iconos, X, precio elegido → «¿Cuántos sois?», iPhone 430x932 y 375x667.
- Pasadas con 0 fallos: `pruebaJutrip` 130/0, `pruebaV103c` 25/0, `pruebaV103h` 89/0, `pruebaTanda10N6_avisopase` 32/0, `pruebaV110e` 79/0, `pruebaV111g` 51/0, `pruebaV105d`, `pruebaV37_textos` 15/0 (tras añadir a su lista blanca «Tu sello, países…», que es del pasaporte).
- `pruebaV109b` 363/0 y `pruebaV103j` 122/0.
- **NO pasadas:** las pruebas de la lista vieja (`10I`, `10N3_apertura`, `10N5_pase`, `10N9_pantallas`, `10N11_c`, `10N12_b`, `10P_pase`, `10S`, `10S5_L`, `10S8_C`): miran el diseño anterior, quedan obsoletas en ese punto. No pasadas tampoco las conocidas `pruebaV45`, `pruebaP2b`, `pruebaV3`, `pruebaV40B`, `pruebaV40D`, `pruebaPantallas8b`, ni la batería completa.
- Limitación: el Chrome sin ventana no hace el gesto de dedo sobre el libro; se probó moviendo el carril (`scrollLeft`) y el CSS. El gesto real en iPhone, a mirar por Eric.
- tsc y `npm run build` limpios antes del push. No se usó `PERMITIR_SUPABASE_REAL`. Sin migración. No se tocó `server/` (la API de 8787 no se reinició).

## Dudas para Eric
Las del prompt (X de avisos, «Por reservar», más de 6 noches, Geist/serif, «Ver cómo» V3, fila de RUTA, [Seguir] en volver a ver) no se han decidido; además: ¿dar de baja o reescribir las pruebas de la lista vieja?; ¿cambiar los textos de la página 4 y la 6 o la app?; ¿el sitio del ejemplo de historia en Lanzarote?

# Informe de la tanda V111h: las 14 películas de los emblemas ocultos de Roma

## Qué se ha hecho, punto por punto del prompt
1. **Paquete (§1):** descomprimido fuera del repo. Entran `peliculas/*.js` (14) y sus `.mp3` (14 × 466 KB, en `public/peliculas/roma/`) y `emblemas-cristal.js`. No entra `prueba.html`. Los `.js` no se han editado. Los `MOMENTOS` de las 14 son idénticos (los vigila `pruebaV111h`).
2. **Las 14 escenas de Roma son estas películas (§2):** `PeliculaDeEmblema.tsx` (canvas a pantalla completa, tamaño × `devicePixelRatio` con tope 2; Instrument Serif y Geist Mono cargadas antes). Cada película se baja SOLO al abrirla. Pompeya y Lanzarote, igual que antes.
3. **Espera (§3):** la app ya no pone aros ni sonido de espera a estos 14. La primera vez, la frase de suspense del servidor sale arriba, centrada, y se va antes de `estalla`. Al volver a verla empieza en `estalla`, sin latidos.
4. **Emblema y textos (§4):** el cristal va en el hueco (`x`, `y`, `tam`) con `scale(tam/600)`. Debajo, en orden: «¡Has descubierto un Emblema Oculto!», título, frase, lugar y [Seguir]. Si no cabe, sube el emblema y, si hace falta, se hace más pequeño. Comprobado en 390×844 (los 14) y 375×667 (iPhone SE).
5. **[Saltar] (§5):** bucle propio con `peli.dibujar(t)`, sin `iniciar()`. El reloj sigue al audio de la app y, al acabar, sigue solo. El tiempo nunca baja. [Saltar] lleva a `naceLuz`.
6. **Reducir movimiento (§6):** una sola imagen del final, emblema, textos y [Seguir]; sin película ni sonido. Si baja de 24 imágenes/s en 2 s, baja la resolución (2 → 1,5 → 1).
7. **Sonido (§7):** suena el `.mp3` de la película; no suena el del emblema del estudio (se calla en `reproducirMomentos`, el `Reproductor` y `sonarAlVolverAVer`). Fuera del visor del estudio. Nada del estudio se borra.
8. **Cristal en todas partes (§8):** `EmblemaDibujo` pinta el cristal de los 14 en toda la app (panel, Mi colección, vitrina, fichas, resúmenes, Tus logros en…, Perfil). `EMBLEMAS_CSS` se añade una sola vez. Se ajustó la medida de lista del Madrugador de Roma (`cuerpos.ts`).
9. **Resumen (§9):** el bloque «Maravilla del mundo» (y su miniatura) del resumen del día y del viaje abre la película del Coliseo como «volver a ver» (desde `estalla`, sin espera) y llega hasta el final.
10. **Comprobación (§10):** `pruebaV111h`. Capturas en `docs/dias/V111h_capturas/` (final de Coliseo, Fontana de Trevi y Ojo de la Cerradura en «nuestra ruta», «la hago yo», iPhone SE, reducido y resumen). El paquete viejo del Coliseo NO se ha borrado (lo leen pruebas viejas; ver DECISIONES).

## Pruebas
Ver el resumen que va en el mensaje final (resultados reales). Las pruebas viejas que miraban lo anterior se actualizaron y están anotadas en DECISIONES.

## Lo que queda para Eric
Las dudas están en `DECISIONES_V111h.md` (marcadas con DUDA): [Seguir] en «volver a ver», el visor del estudio con las películas, y el borrado de las escenas viejas.

## Supabase y servidores
No se usó el interruptor de Supabase real. No hay consultas nuevas a Supabase. No se tocó `server/`.

# Informe de la tanda V112f: Lanzarote, las 11 películas de los emblemas ocultos y sus emblemas de cristal

## Qué se ha hecho, punto por punto del prompt
1. **Las películas (§1):** las 11 películas del paquete (`.js` sin editar) están en `src/components/logros/momentos/peliculas/lanzarote/`, junto a `roma/`, y sus 11 `.mp3` en `public/peliculas/lanzarote/` (los de Roma siguen en `public/peliculas/roma/`). `urlDelSonidoDePelicula` ya no lleva `roma` escrito: usa la carpeta del destino del emblema. Las abre la misma pieza que las de Roma (`PeliculaDeEmblema.tsx`): espera con su latido, [Saltar], reducir movimiento, el final que sigue moviéndose hasta [Seguir], y cada película se baja solo al abrirla. Los textos del final salen del servidor o, si no vienen, de `escenas/textosLanzarote.ts`.
2. **Emblemas de cristal (§2):** `dibujos/cristal/roma/` (los 14, movidos sin tocar) y `dibujos/cristal/lanzarote/` (los 11 del paquete), cada destino con su lista y su CSS (las animaciones que comparten son idénticas, comprobado: nada se pisa). Los 11 de Lanzarote salen en cristal en toda la app (menos la silueta «?»). Los 14 de Roma, iguales (el archivo es idéntico al del commit anterior).
3. **Comprobación (§3):** con un viaje de Lanzarote, «nuestra ruta» y «la hago yo»: las 11 se abren, bajan su `.js` y su `.mp3` de Lanzarote, enseñan la frase de suspense arriba, y al final emblema + textos + [Seguir] sin cortarse. Timanfaya se deja correr entera sin saltar (el emblema está en su hueco pasado el segundo 30); Jameos y Madrugador y las demás, con [Saltar]. Roma: el Coliseo, la Fontana de Trevi y el Madrugador de Roma igual que antes. Capturas en `docs/dias/V112f_capturas/`: el final de Timanfaya, Jameos y Madrugador, los 11 emblemas de cristal (y 3 siluetas), y el final del Coliseo.

## Pruebas (resultados reales)
- `pruebaV112f` (nueva): pura 61 · ruta de Lanzarote 126 · «la hago yo» 124 · cristales 6 · Roma intacto 13: **0 fallos**.
- `pruebaV111h` (las 14 de Roma, completa): 332 comprobaciones, 2 fallos que eran de pruebas viejas (miraban lo de antes de Lanzarote). Actualizadas y vueltas a pasar: parte pura 74/0 y caso de Lanzarote 4/0 (ver DECISIONES). Los casos de Roma de esa prueba no cambian y pasaron en la primera vuelta.
- `pruebaV98b` 35/0 (tras ajustar la medida de lista del cristal del Madrugador de Lanzarote), `pruebaV38B` 65/0, `pruebaV38E` 205/0, `pruebaV94b` 0 fallos, `pruebaV40` 0 fallos, `pruebaV108f` 48/0, `pruebaV96` 94/0, `pruebaJutrip` 130/0.
- `tsc` limpio y `npm run build` completo (ver abajo).
- **No pasadas:** `pruebaV3` (conocida, no mía) y las demás conocidas (`pruebaV45`, `pruebaP2b`, `pruebaV40B`, `pruebaV40D`, `pruebaPantallas8b`). Sin batería, como pedía el prompt.

## Lo que queda para Eric
Las dudas están en `DECISIONES_V112f.md` (marcadas con DUDA): el texto del «lugar» de cada película de Lanzarote, ver una vez el recorrido real con Ubicación simulada, y si se borran las escenas viejas de Lanzarote.

## Supabase y servidores
No se usó el interruptor de Supabase real. No hay consultas nuevas a Supabase. No se tocó `server/` (no hizo falta reiniciar la API por esta tanda). Sin migración.

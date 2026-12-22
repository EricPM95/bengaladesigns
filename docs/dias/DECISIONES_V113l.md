# Decisiones de la V113l (Perfil: Mis viajes y tus fotos · la medalla de Países)

## Lo que se hizo
1. **Tarjeta del viaje (Perfil):** cifras con la forma de Design y los números reales; álbum a la derecha con tres formas (sin fotos: círculo champán con «+»; 1 foto: redonda + flechita; varias: hasta 3 apiladas + flechita). Fuera la camarita y el texto/botón «galería». La cámara de la portada va en Editar, a la izquierda de la papelera.
2. **Países = bandera** (Dashboard de Design, 9 escalones). La vuelta al mundo se queda con el globo. «Primer sello» en el escalón 1.
3. **Pruebas:** `pruebaV113l` (código, Perfil con 0/1/3/7 fotos, Editar, Países en Tu primer día y ¡Tu colección crece! en Roma y Lanzarote).

## Dudas / decisiones para Eric
- **Fila deslizante (tarjetas del 60 %):** en 390 px la tarjeta mide ~230 px y no caben cifras + medalla del destino + álbum en una fila. Con varios viajes pongo las cifras arriba y, debajo a la derecha, la medalla y el álbum; con un solo viaje, todo en una fila como en Design. Si prefieres otra cosa (p. ej. tarjetas más anchas), dímelo.
- **Orden de las fotos redondas:** las 3 más recientes del viaje (por hora de subida). Design no lo dice.
- **Mientras se cuenta** las fotos, el sitio del álbum queda vacío (no se enseña un «+» falso).
- «Primer sello» solo cambia el nombre del escalón 1 de Países (datos y demos). Otros textos que decían «Primera medalla» de otras familias no se tocan.
- **«La hago yo» (página en blanco):** el Perfil y la medalla no dependen de cómo se creó el viaje; se comprobó el Perfil con viajes de las dos formas de datos (ruta normal) y las pantallas de logros en Roma y Lanzarote. No hay un caso aparte en estas piezas.
- **Choques con V113p / V113q (billete por dentro, una hoja y un lápiz):** no hay. No se toca ninguna reserva.

- **Medalla de 30 países = la de 25 (diamante):** así sale en el Dashboard de Design y en el prompt («25 y 30 diamante»), pero choca con la regla de la V99 «ningún logro repite medalla entre dos niveles». Lo he dejado como Design y he hecho que `pruebaV99` admita esa única repetición. Si prefieres que el 30 sea distinto (p. ej. la tornasolada), es una línea en `MEDALLA_PROPIA`.

## Cosas que se han quitado (apuntadas)
- El botón de la camarita sobre la foto del viaje (ahora en Editar) y el icono «galería» sin «+» (sustituido por el álbum). `MEDALLA_PROPIA` de Países (la medalla lila del escalón 30) ya no existe: el 25 y el 30 son diamante los dos, como en Design.

## Migraciones
Ninguna.

## Supabase
Una consulta nueva (comentada, V36): `ultimasFotosDeViajes`, 1 por viaje CON fotos al abrir el Perfil o cambiar fotos; 3 filas de 1 columna (<0,5 KB) + firmar 3 rutas; imágenes `_min` (~40 KB c/u, el móvil las guarda un año). No se usó `PERMITIR_SUPABASE_REAL`.

## Pruebas viejas actualizadas
- `pruebaV37_textos`: «Primer sello» (lista blanca) en lugar de «Primera medalla».
- `pruebaV96c`: el hueco al final del Perfil ahora es `calc(var(--alto-menu)+132px)` (V111e); la prueba aún buscaba `132px` suelto (fallo viejo, no de esta tanda).

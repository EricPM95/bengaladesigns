# Decisiones de la V111i (el pase, como un libro)

Lo marcado con **(DUDA)** es para que Eric lo confirme.

## Cómo está hecho
1. **El libro sustituye a la lista por puntos** en `src/components/pase/ListaDelPase.tsx` (sigue siendo lo que abre `abrirPase()`: candados, pastilla de RUTA, avisos y cajas). Portada + 11 páginas en un carril de lado con imán (`scroll-snap`), flechas ‹ › y puntos arriba. Se abre SIEMPRE por la portada. La X es `CruzDeHoja`; el botón, `BOTON_ORO`; el punto de la página, `DORADO`.
2. **Los dibujos son el HTML de Design** (no hay capturas pegadas): `scripts/destino/generarPaseLibro.mjs` lo lee y escribe `src/components/pase/libro/paginasDelLibro.ts` (GENERADO, no se edita a mano; se vuelve a generar con el script). Las fotos de Design van a `public/pase/libro/`. Los textos son los de Design, tal cual.
3. **Lo que cambia por destino se cambia al pintar** (`libro/ejemplosDelDestino.ts`): destino, país, fechas del viaje y los ejemplos. Roma lleva los de Design. Los destinos de coche (Lanzarote) llevan los suyos: aeropuerto ACE, coche, Cueva de los Verdes y Jameos del Agua, «Gasolineras cerca» y «Aparcamientos» en «Cerca de ti», 11 secretos (Roma 14), fotos de Famara y una moneda propia (`coin-lanzarote.svg`, dibujada aquí; en lugar del Coliseo, el contorno de un volcán). **Un destino nuevo añade su lista de cambios ahí**; sin ella sale con los textos de Roma cambiando solo el nombre, el país y las fechas.
4. **Un CSS nuevo:** `.libro-dibujo svg { display: inline }` en `index.css` (Tailwind pone `svg {display:block}` y rompía las líneas de los dibujos de Design).
5. **Iconos de «Lo que incluye» → página:** Tu ruta 1, HOY 3, Avisos 4, Cerca 6, Reservas 7, Historias 8, Colección 9, Recuerdos 10 (Avisos lleva a la página del aviso de lluvia).
6. **Numeración:** la portada es 1/12; la última página, «Eso es todo · 12/12»; en la portada la flecha › y «Desliza para ver más · 1/12» sin repetir «Pase Roma».
7. **Precios:** de `precios.json` / configuración del servidor por `textoEnMoneda` (nunca un «€» a mano). El elegido va en azul noche; el botón dice «Conseguir el pase · {precio}» y con Grupo «… por persona». El botón hace lo de siempre: abre «¿Cuántos sois?» con el plan elegido (1, 2 o 3 o más personas) y de ahí el pago de siempre. Ningún cobro nuevo.
8. **Con pase:** en la portada «✓ Tu Pase Roma está activo», sin precios ni botón; las páginas se pasan igual. **Con el cobro apagado** (acceso completo) la tarjeta y la barra dicen «Acceso completo» y la píldora «✓ Tienes acceso completo» (lo de la V103c).
9. **Día de prueba (B1):** solo si la prueba está sin usar, hay fecha, es de ese viaje y la fecha no ha pasado: «El lunes 21, HOY completo y gratis.» con el día real de `diaDePrueba`. Si no, portada A.
10. **El país** sale de una tabla corta (Roma Italia, Lanzarote España) y, para otros destinos, de los destinos curados. **Las fechas** salen del viaje si es de ese destino; si no, «DÍA 1 / ÚLTIMO DÍA» sin fechas.
11. **Ni consulta nueva a Supabase ni a la red** (los dibujos y fotos son archivos de la app).
12. Las páginas del libro no cambian la zona de HOY ni lo gratis: es solo la pantalla del pase.

## Pruebas viejas actualizadas
- `pruebaV103c` (acceso completo): sigue verde sin cambios, porque con el cobro apagado la tarjeta y la barra dicen «Acceso completo» (no «Pase Roma»).
- Las pruebas anteriores a la V111i que miraban la lista por puntos (`data-lista-punto`, `data-lista-seccion`, `data-lista-pase`, `data-elegir-pase-fijo`, «Elegir mi pase», «Todo lo que incluye tu…»: `pruebaTanda10I`, `10N3_apertura`, `10N5_pase`, `10N9_pantallas`, `10N11_c`, `10N12_b`, `10P_pase`, `10S`, `10S5_L`, `10S8_C`) **han quedado obsoletas en esos puntos** (miran un diseño que Eric ha cambiado a propósito). **No las he reescrito ni pasado**; la `pruebaV111i` es la que vigila el pase ahora. **(DUDA)** ¿Las doy de baja o las reescribo en otra tanda?

## Lo que dicen las páginas frente a lo que hace la app (para que decida Eric; los textos NO se han tocado)
- **Página 4 («bajo techo» y [Cambiar]):** en Lanzarote hay aviso del tiempo con sitios a cubierto y un botón. **En Roma la lluvia lleva a un «plan de lluvia» entero** (hoja de propuesta, botón «Usar el plan de lluvia»), no a una lista de sitios «bajo techo» con un [Cambiar]. La palabra «bajo techo» no está literal en el código.
- **Página 6 («Restaurantes · abiertos ahora» y «Atracciones»):** «Restaurantes abiertos ahora» sí existe (HOY solo enseña los que se sabe que están abiertos). **«Atracciones» NO está en «Cerca de ti» de HOY** (solo en EXPLORAR); allí hay Baños · Fuentes · Comer (Roma) y Gasolineras · Aparcar · Comer (Lanzarote).
- **Página 7 («Sin internet»):** es cierto: tus entradas y billetes con QR se guardan en el móvil (`TuEntradaEnHoy`, `BilleteEnHoy`).
- **Ejemplo de historia en Lanzarote** («La Cueva de los Verdes · 4 min»): no está comprobado que esa cueva tenga historia para escuchar; **(DUDA)** cambiar el sitio del ejemplo si no la tiene.

## Dudas abiertas que no he decidido (las del prompt)
X pequeñas de avisos en azul noche; «Por reservar» como billete; más de 6 noches = 6 lunas + número; títulos de hoja en Geist frente a serif; «Ver cómo» V3 con 4 tarjetas; fila de botones de RUTA a dos líneas; [Seguir] en «volver a ver» frente a V93c.

## Una limitación de la prueba
El Chrome sin ventana de la prueba no hace gestos de dedo ni de rueda sobre un contenedor con imán (ni mandando toques ni rueda). Se prueba que mover el libro de lado (`scrollLeft`, lo que hace el dedo) cambia página, contador y punto, y que el CSS es de deslizar de lado. **El gesto real en un iPhone lo ha de mirar Eric.**

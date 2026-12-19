# Informe V109e

Qué hace cada punto:
1. «Tu vuelo»: fuera [Buscar vuelo]. Quedan [Subir reserva] y [Añadir a mano]. El buscador, solo fuera.
2. Ficha › Entradas con la entrada reservada: la verde sigue arriba y debajo vuelven las entradas de siempre con el título «Otras formas de visitarlo» (cambia la V108d punto 3).
3. El icono gris con candado abre la página del pase en el primer toque, sin abrir ni cerrar la tarjeta (RESERVAS, ficha, DÍAS y HOY usan la misma pieza).
4. Editar una reserva sin cambiar el día ni la hora (precio, localizador…) la guarda y te quedas donde estás: sin DÍAS, sin zoom, sin barra. Si cambia el día o la hora, se enseña como al añadirla.
5. Cartera: al editar un precio sale UN número con la diferencia («+100 €», «−50 €»); sin cambio, nada; un solo sonido. (Causa: al editar, la reserva nueva lleva otro id y se veía como «quitada + añadida».)
6. Segundo alojamiento: la ficha nueva propone las noches sin hotel; si no queda ninguna, de la mitad del viaje al final. «Tienes dos alojamientos…» lleva [Revisar] y [Ajustar] (el hotel anterior acaba cuando empieza el siguiente, con aviso y [Deshacer]).

Pruebas (Roma y Lanzarote, nuestra ruta y «la hago yo», con y sin pase): pruebaV109e 20 x 4 modos, 0 fallos; V108d 77/77 (puesta al día); V109b 363 (8 fallos de la prueba vieja que esperaba solo «Revisar»; ya al día, roma 89/89); V107b 126/126 (puesta al día: ya no hay [Buscar vuelo]); V106d 85/85; V104c 72/72; V109a 72/72; V108e 305/0; V106c 66/66; V107a 94/94; V108c 277/0; pruebaJutrip 130/0; `npx tsc --noEmit` y `npm run build` completos OK. No se pasó pruebaV36 (nada nuevo pregunta a Supabase) ni la batería.

Supabase real: no se usó. Migración: no hace falta. Capturas: docs/dias/V109e_capturas/.
Dudas: ninguna. Procesos: abiertos 3 (Vite) y todos cerrados; ningún Chrome de prueba queda.

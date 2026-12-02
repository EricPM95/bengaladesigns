# V93a · Repaso (el descanso, las hojas y tres cosas de RESERVAS)

Sin migración. Las capturas de la app son a tamaño iPhone (390x844), con datos de prueba y sin tocar producción. Decisiones: `DECISIONES_V93a.md`. Qué mirar en el móvil: `CHECKLIST_P2c_V93.md`, sección «V93a».

## Dibujo y app

Los dibujos, enteros: [Añadir un descanso](V93a_capturas/design_anadir_descanso.jpg) (D2, D2b, D2c, D2d, D2e, D4, D3) y [¿Qué hago ahora?](V93a_capturas/design_que_hago_ahora.jpg) (Q1, Q2a, Q2b, Q2c).

| Dibujo | App |
|---|---|
| D2 «+ Añadir» | ![](V93a_capturas/app_D2_anadir.jpg) |
| D2b «Un descanso» | ![](V93a_capturas/app_D2b_un_descanso.jpg) |
| D2d «La playa» (Lanzarote) | ![](V93a_capturas/app_lanzarote_playa.jpg) |
| D2e «Un parque o un jardín» | ![](V93a_capturas/app_D2e_parque.jpg) |
| La hoja «Así queda tu tarde» (la de propuesta de siempre) | ![](V93a_capturas/app_D2d_propuesta.jpg) |
| D3 el bloque en DÍAS | ![](V93a_capturas/app_D3_bloque.jpg) |
| D4 menú de una parada | ![](V93a_capturas/app_D4_menu_parada.jpg) |
| HOY Q1 «¿Qué hago ahora?» | ![](V93a_capturas/app_Q1_que_hago_ahora.jpg) |
| HOY Q2a «Después: …» | ![](V93a_capturas/app_HOY_despues.jpg) |
| HOY Q2b el descanso, ahora | ![](V93a_capturas/app_HOY_descanso_ahora.jpg) |

## Tres hojas pasadas al estilo nuevo

| Cambiar plan (HOY) | ¿Qué quieres contarnos? | Tu cámara de viaje |
|---|---|---|
| ![](V93a_capturas/app_hoja_cambiar_plan.jpg) | ![](V93a_capturas/app_hoja_contarnos.jpg) | ![](V93a_capturas/app_hoja_camara.jpg) |

## Pompeya con 4 billetes

| RESERVAS | DÍAS | HOY |
|---|---|---|
| ![](V93a_capturas/app_reservas_pompeya_4.jpg) | ![](V93a_capturas/app_dias_pompeya_4.jpg) | ![](V93a_capturas/app_hoy_pompeya_4.jpg) |

## Lo que no se ha copiado del dibujo, y por qué

- El [···] en «Después: …» (Q2a): el prompt dice solo texto.
- «Después» como rótulo aparte sobre la caja (Q2a): la línea es la del prompt, «Después: …».
- D2b y D2c solo enseñan 30 min, 1 h y 2 h: se añade 3 h (V93a).
- D3 enseña «14 min · Rutas» encima de un café: un café no es un sitio, así que ahí solo sale «+ Añadir»; debajo, el trayecto a la siguiente.
- «Quitar parada» sin rojo (D4): borrar va en rojo.
- La tarjeta de la parada y «Tu día» del dibujo: se quedan como están hoy.

## Punto por punto

| | Punto |
|---|---|
| ✅ | «+ Añadir» en DÍAS y su hoja de dos filas |
| ✅ | «Un descanso»: opciones, «Cerca de ti», cuánto rato, «Así queda tu tarde» y [Deshacer] |
| ✅ | Catálogo de lugares de descanso (Roma y Lanzarote) |
| ✅ | El bloque del descanso en DÍAS |
| ✅ | El descanso en HOY |
| ✅ | «¿Qué hago ahora?» |
| ✅ | «¿Cómo vais?» › [Cansados] |
| ✅ | Las hojas con un solo aspecto (lista en DECISIONES) |
| ✅ | «Otras reservas» cerrado |
| ✅ | «Falta tu billete» solo con «+» |
| ✅ | Pompeya con 4 billetes (había un fallo; arreglado) |

## Pruebas

- `pruebaV93a` (nueva): 84 de 84, 0 fallos. La parte de HOY se ha repetido al final (25 de 25).
- Tanda de la batería con lo que toca DÍAS, HOY, las hojas y RESERVAS: 85 pruebas, entre ellas `pruebaJutrip`. 79 bien a la primera. Las otras 6, repetidas solas:
  - `pruebaFase6y3_reservas`: había que apuntar en la prueba los textos nuevos del descanso; 93 comprobaciones, 0 fallos.
  - `pruebaTanda10N4_menus`: comprobaba el aspecto antiguo de las hojas; puesta al día, 64 comprobaciones, 0 fallos.
  - `pruebaTanda10S4_I`, `pruebaTanda10S5_J` y `pruebaP2b`: solas, 0 fallos (fallaban por la carga del ordenador).
  - `pruebaTandaHOY1_B`: se pasó del tiempo máximo; repetida sola por partes, 0 fallos.
- `pruebaV36` (datos que se bajan de Supabase, con un Supabase de mentira): cliente 33 comprobaciones y servidor 31, 0 fallos (un día de HOY baja 30 KB; el límite es 5 MB). Esta tanda no añade consultas.
- Pruebas puestas al día porque la app cambia a propósito: `pruebaFase6y3_reservas`, `pruebaTanda10N4_menus`, `pruebaV5` (la cámara del viaje) y `pruebaV89` (la fila «Falta tu billete»).
- No se han pasado, porque usan el Supabase de verdad: `pruebaTanda10N6_recuerdos` y `pruebaTanda10S3_B`.
- Comprobación de tipos y `npm run build`: sin errores.
- No se ha tocado el motor de rutas (no hace falta el barrido de 365 fechas) ni hay migración.

## Lo que no se ha comprobado

- En un iPhone de verdad (todo es Chrome sin ventana).
- Los horarios de los parques; las coordenadas salen de OpenStreetMap y no se han visitado.
- Cómo se lleva [Reorganizar] con un descanso puesto, más allá de las pruebas que ya había.
- Pompeya con los nombres de estación escritos en dos idiomas distintos (ver DECISIONES).

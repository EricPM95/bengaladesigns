# V95b · Decisiones (4-dic)

El mapa de logros. Sin migración.

## 1. Los trofeos quietos
- Son el dibujo real de cada emblema oculto, sacado una vez y guardado en `public/trofeos/<destino>/<id>.webp` (25 imágenes, unos 260 KB). En el mapa no se anima nada. Se quita el resplandor de alrededor para que todos midan lo mismo.
- Cada uno está parado en el momento final de su escena (casi todos a los 8,4 s). Con momento propio: Fontana de Trevi (7,68 s, la moneda en el aire), Museos Vaticanos (9,15), Madrugador (9,6), Nocturno (9,45), Castillo de Sant'Angelo (11,45), Plaza de España (11,45), Boca de la Verdad (10,45), Cueva de los Verdes (6,8), Mirador del Río (12,4), La Graciosa (4,4) y Madrugador de Lanzarote (4,2).
- Los Dorados ya eran un dibujo quieto: salen con su escudo.
- Hoja para tu visto bueno: `V95b_TROFEOS.html`. Si uno no te gusta, se cambia solo su momento en `scripts/destino/generarTrofeosV95b.mjs`.
- Un destino nuevo: pasar ese script y, si una colección tiene el nombre largo, ponerle `corto` en sus datos (el texto del filtro).

## 2. Los filtros
- Nombres cortos: «Imprescindibles» y «4 joyas». Las demás colecciones, con su nombre entero; la fila se desliza.
- «Todas» cuenta las gemas (tuyas de total, contando cada sitio una vez). «Trofeos» cuenta lo conseguido: tus gemas, los emblemas ocultos y los Dorados encontrados.
- Una gema de varias colecciones, ganada en unas y en otras no: sale dorada y su ficha dice, en cada colección, si la tienes o te falta.

## 3. El mapa
- Al abrir se encaja todo lo que hay en el filtro (no se centra en tu posición).
- El círculo de un Dorado tiene un tamaño mínimo en pantalla: a escala de ciudad era invisible. Su centro sigue sin ser el punto exacto. Solo sale con el filtro «Todas».
- El círculo sale si ese Dorado ya te avisó en HOY en este móvil (se apunta ahí, sin consultas nuevas).
- Los metros de la ficha del círculo (N6) solo salen durante el viaje y si estás cerca (hasta vez y media la distancia del aviso). Si no, la ficha dice solo que anda cerca.
- Un emblema de momento (Madrugador, Nocturno...) se coloca donde se hizo la foto que lo dio; si no se sabe dónde, no sale en el mapa.
- La etiqueta «Reto de hoy» va centrada debajo de la gema (en el dibujo, a un lado): a un lado se cortaba en el borde.
- Si no se puede cargar el mapa (sin conexión), sale un dibujo sencillo con los mismos iconos.

## 4. Las fichas
- Las fotos son las de la parada (la regla del encargo), no los recuadros de color del dibujo.
- N7: con la tarjeta del reto no se repite la línea «Te falta la gema de...» (como en el dibujo).
- Texto del reto: si solo falta esa gema, «Con esta completas «X»»; si faltan varias y hoy da tiempo, «Hoy puedes completar «X»»; si no, «X»: N de M y cuántas faltan. En grupo, en plural.
- Los minutos de «No está en tu ruta · a N min» se cuentan desde donde estás si estás en la ruta; si no, desde la parada anterior. Si no se pueden calcular, no se dicen.
- [Añadir a hoy] no sale en un día de excursión ni en un sitio que no es una parada del catálogo (las dos bodegas, que además tienen la coordenada aproximada, por comprobar).
- Fuera de HOY, el aviso «añadido a tu día» con [Deshacer] sale sobre el propio mapa o la pantalla que haya debajo.
- La ficha se cierra tocando el mapa o deslizando hacia abajo.

## 5. Las entradas
- [Lo que te falta en Roma] sale en la página del destino si no estás en un viaje en curso a ese destino y ya has ganado algo allí. Durante el viaje se entra por «Tus logros en...».
- Después del viaje el mapa no enseña tu posición, ni el reto, ni botones.

## 6. Cosas que he visto y no he cambiado
- Con el día muy retrasado, el texto de la propuesta de [Añadir a hoy] (el motor de la V93a, el mismo de «fuera de ruta») puede decir que se sigue a una hora anterior a la que acaba lo añadido, y mover muchas paradas («y 17 más»). No es del mapa; habría que verlo en una tanda de HOY.

## 7. Dibujos no copiados
- Los recuadros de color de las fichas (van las fotos reales).
- La etiqueta del reto a un lado.

## 8. Líneas propuestas para CLAUDE.md (no las he añadido)
- «El mapa de logros (V95b): lo no encontrado nunca sale en el mapa ni viaja desde el servidor; la colección oculta, solo conseguida. Un destino nuevo saca sus trofeos quietos con `scripts/destino/generarTrofeosV95b.mjs` (visto bueno de Eric) y pone `corto` a las colecciones de nombre largo.»
- Piezas: mapa de logros → `src/components/logros/mapa/` (`MapaDeLogros`, `Fichas`, `BotonDelMapa`, `MapaConPines`).

## 9. Cambio en las pruebas
- Las pruebas del estudio de sonidos (V35B2 y V36B) pulsan [Descargar todo lo guardado] y dejaban cada vez un `sonidos_jutrip (n).zip` en tu carpeta Descargas. Ahora todo Chrome de prueba descarga en una carpeta temporal que se borra al cerrarlo (solo cambia `scripts/destino/_enLaApp.mjs`). No he borrado nada de Descargas: las copias antiguas puedes borrarlas tú.

## 10. La batería entera (4-dic)
- 381 pruebas, con un solo Chrome. Primera pasada: 372 bien y 9 mal. Repetidas solas, las 9 en 0 fallos.
- El script de la batería no reconoce como «envoltorios» a `pruebaV37`, `pruebaV38`, `pruebaV39` y `pruebaV39B` (vuelven a pasar sus partes). La primera vez que arranqué la batería llegó a haber 3 Chrome por eso: la paré y la volví a lanzar sin esas cuatro (sus partes están sueltas en la batería).
- `pruebaTanda10F`, `pruebaTanda10N11_a`, `pruebaTanda10N5_perfil` y `pruebaTanda10N5_union` abren ellas solas 2 Chrome (están hechas así: dos personas a la vez). Nunca ha habido 2 pruebas de navegador distintas a la vez.
- No se han pasado las que usan el Supabase real: `pruebaEntrarReal`, `pruebaFase6y5_envivo_real`, `pruebaTanda10N10_avisos_real`, `pruebaTanda10N3_real`, `pruebaTanda10N6_recuerdos`, `pruebaTanda10S2_real`, `pruebaTanda10S3_B`, `pruebaTanda10S3_B_real` y `pruebaTanda10S5_L2_real`. Siguen fuera, como siempre, las de Wikimedia, `pruebaFase6y8_comida` y `pruebaFase6y5_motor`.

## 11. Lo que cayó en la primera pasada
- `pruebaV25`: fallo de verdad, mío: la fila de filtros del mapa dejaba mover la pantalla en vertical. Arreglado en `MapaDeLogros.tsx`.
- `pruebaTanda6o`: coincidió con un archivo temporal de otra prueba. Sola pasa sin tocar nada.
- `pruebaV34`: sola pasa sin tocar nada.
- Pruebas antiguas desfasadas, puestas al día (solo la prueba): `pruebaTanda7_vuelta` (los `gancho` nuevos de la V94a en los datos), `pruebaTanda6z2` (una expresión que reconoce «€» no es un precio escrito), `pruebaV37_textos` (un `case 'sello':` de código no es un texto), `pruebaCuentas3` y `pruebaPantallas8c` (Ajustes y la cruz, V93c) y `pruebaV14` (la barra de la hoja mide 60 para la cruz, V93c).
- `pruebaPantallas8c` además necesitaba rehacer los datos de ejemplo (`logrosDemo_ganados_datos.json`, con `node scripts/destino/generarDemoGanados.mjs`): solo se añade el apartado de los Dorados de la V95a.

## 12. La hoja de los trofeos y la subida
- La hoja llevaba las imágenes metidas dentro (en texto), y el aviso de «posible clave» del script de subida las confundía con una clave. Comprobé que la coincidencia solo estaba dentro de esas imágenes y cambié la hoja para que las lea de `public/trofeos/` (ábrela desde la carpeta del proyecto). El aviso de claves no se ha tocado.

## 12. Dos trofeos cambiados (Eric, 4-dic)
- Ningún momento de las escenas ni de los emblemas enseñaba la fachada de la Fontana de Trevi (la escena es bajo el agua y el emblema, solo la moneda y las ondas). Por eso la imagen quieta del mapa lleva un **dibujo nuevo**: fachada con su arco central y columnas, el agua y la moneda cayendo.
- Museos Vaticanos: las manos del emblema eran dos rayas; la imagen quieta lleva las **dos manos dibujadas de contorno**, grandes, casi tocándose y sin la bola de luz.
- Solo cambian las dos imágenes del mapa (`public/trofeos/roma/`). La escena, el emblema animado y los sonidos, igual. El antes y el después, arriba en `V95b_TROFEOS.html`.

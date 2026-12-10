# V98b · Los círculos de los logros, iguales de verdad

## Qué fallaba
La app buscaba en cada dibujo «el primer aro visible» y lo igualaba a un tamaño. En muchas piezas ese primer aro no era el borde de la medalla:
- En las moradas con laureles (todas las de un solo paso y «Tu país»: «Dos países en un día», «Un destino, cuatro estaciones»…) era el HALO de luz: la medalla quedaba en 66 px (54 en «Mi colección») frente a 93 de las demás.
- En «Los 12 meses» completo, también el halo: 84 px.
- Colecciones, medallas de destino, emblemas y exclusivos no pasaban por esa cuenta: cada uno con su tamaño (de 70 a 132 px).

## Cómo queda
- «El círculo» = el cuerpo con su borde, sin laureles, puntas, avión, órbita ni halos. En lo que no es redondo (colecciones, emblemas, escudos), su lado más largo.
- Un solo tamaño en las listas: **87 px** (el de antes, 93, menos 6). Medido: de 86 a 89 px (2,3 % como mucho).
- Cada pieza tiene su número apuntado en `src/components/logros/dibujos/cuerpos.ts`. Ya no se adivina nada en pantalla.
- Tabla de todas las piezas, antes y después: `docs/dias/V98b_capturas/TABLA.md`. Capturas `antes_*` y `despues_*` en la misma carpeta.

## Decisiones (a revisar por Eric)
1. **«Todas a ese mismo tamaño» se ha aplicado también a las piezas de destino.** Las medallas de la página del destino pasan de 118 a 87 y las colecciones de unos 106-120 a 87. Los emblemas secretos crecen (de unos 76 a 87), igual que el «?» (74 a 87), el escudo de los Dorados (77 a 88) y la medalla de la tarjeta «Por destino» (70 a 87). Si prefiere las de destino más grandes, es un número en `cuerpos.ts`.
2. **En «Mi colección» las piezas crecen** de 76 a 87 px, para que midan lo mismo que en «Todos mis logros».
3. **No se tocan:** la vitrina del Perfil, las fichas en grande, los resúmenes, las pantallas de logro, «Tus logros en…», «Presumir de mi colección», la cabecera de la página del destino, la gran pieza de las maravillas y las medallitas de «Países».
4. La ficha «cómo conseguirlo» de «Mi colección» sigue en 95 px (se pide con 138 en vez de 130); las que tenían halo ahora salen a ese tamaño en vez de más pequeñas.

## Pruebas
- `pruebaV98b` (nueva): mide en pantalla el cuerpo de cada pieza, conseguida y en gris, en las listas y en un banco con todas (`src/dev/piezasLogros.tsx`, que la app no importa). Falla si una se aparta más de un 3 % de 87 px. Tarda unos 5 minutos.
- Herramientas: `scripts/destino/_medirV98b.mjs`, `_pixelesV98b.mjs`, `_capturasV98b.mjs`, `_tablaV98b.mjs`.

## Texto propuesto para CLAUDE.md (sección V97d/V97e; sin aplicar)
- **(V98b, Eric; corrige las reglas de V97d y V97e sobre el círculo) En las listas («Todos mis logros», sus páginas de destino y «Mi colección») el CUERPO de toda pieza mide lo mismo: 87 px a 390 px** (`CUERPO_PX`; `CIRCULO_IGUAL` = 0,69 de la caja de 126), con un 3 % como mucho. El cuerpo es la pieza con su borde, sin laureles, puntas, avión ni halos. **Cuánto ocupa el cuerpo de cada dibujo está apuntado en `src/components/logros/dibujos/cuerpos.ts`; nunca se adivina midiendo «el primer aro». Una pieza nueva (también las colecciones y emblemas de un destino nuevo) añade ahí su número** y se pide en las listas con `tamDe…EnLista`. Vitrina del Perfil, fichas, resúmenes y pantallas de logro siguen con `Chapa igual`. `pruebaV98b` lo mide.

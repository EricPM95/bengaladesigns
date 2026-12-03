# V93c · Repaso (3-dic)

Pantallas completas, el Perfil con el menú, el viajero sin viajes, la meta de «La vuelta al mundo», el repaso de sonidos y los fallos del iPhone. Sin migración.

## Punto por punto

- ✅ §1 Resumen del día, Resumen del viaje, «Tus logros en…», «Todos mis logros», página de destino, fichas, [Volver a ver], «La vuelta al mundo» y pasaporte: a pantalla completa y se cierran solo con la cruz arriba a la derecha.
- ✅ §1 En las fichas, la cruz a la derecha y «En tu vitrina» a la izquierda. Las hojas de acciones siguen saliendo desde abajo. Regla añadida a CLAUDE.md.
- ✅ §2 Menú de abajo en el Perfil (y en «Ver todos» y el viaje guardado); lleva al viaje abierto o al que está en curso. Sin cruz arriba; ajustes en la tarjeta «Hola»; el «+» encima del menú sin tapar la vitrina.
- 🟡 §3 Viajero sin viajes: todo a cero, sin «Mis viajes» ni menú; al tocar un destino, su página con [Crear mi viaje a Roma]. Probado con datos de prueba a cero, no con una cuenta nueva en el servidor de verdad.
- ✅ §4 Meta cruzada: primero los km y después el logro de viajero con su medalla (y su EXP, la de la tabla del servidor). La de 40.075 km, con tarjeta y sonido propios.
- ✅ §5 Tabla de sonidos (en DECISIONES) y 6 tarjetas nuevas con sonido provisional. Los primeros logros de cada tipo tienen tarjeta y suenan.
- ✅ §6 [Ver resumen del día] solo si ese día se ganó algo nuevo. La hoja vieja del atardecer no vuelve; los consejos sin fuente siguen fuera.
- 🟡 §6b Fotos: todas las paradas de Roma y Lanzarote tienen su foto guardada, se carga por capas y hay regla y prueba. La causa se miró en el código, no en tu iPhone. Dos fotos de Lanzarote son mejorables (Famara y La Laja) y 67 fotos antiguas de Roma no tienen autor apuntado.
- ✅ §6b Sin ubicación, un solo dorado: [Cómo llegar] va claro.
- ✅ §6b «Guarda un recuerdo»: nunca en cola, se descarta si llega tarde o con el día acabado, nunca dos seguidas y como mucho 2 al día. Por qué llegaba tarde: en DECISIONES.
- ✅ §6b Tarjeta del fin del día: nada sobre las fotos, cada nombre una vez, «¿Aún no has acabado? Desmarcar…» debajo y sin las pastillas.
- ✅ §7 `pruebaV93c` (117 comprobaciones, 0 fallos). Y las de la tanda y las antiguas de lo tocado, en 0 (abajo).

## Un arreglo pequeño de más
Al hacer las capturas, [Volver a ver] de una colección completa decía «0 DE 0 · COMPLETA» (ya pasaba antes). Ahora dice «COMPLETA».

## Pruebas
Todas en **0 fallos** al final (una a una, con un solo Chrome):
- Las de la tanda: `pruebaV93c` (117), V93a (84), V93b, V83, V85, V86i, Logros1 (459), Logros2 (53), Jutrip y V36 (cliente 33, servidor 31, V36B 41).
- Una tanda más ancha de 73 pruebas de lo tocado (`_pruebas_v93c.json`): 59 bien a la primera y 14 repetidas después de arreglar (`_pruebas_v93c_repeticion.json`). De esas 14: las puestas al día porque la app cambia a propósito, `pruebaTanda6z6d` (ya fallaba antes de esta tanda; arreglada), la de la foto del Perfil (`10N3`, la prueba no esperaba a que la hoja acabara de subir) y una que salió bien al repetirla sola (V38_resumen).
- `npm run build` sin errores.

La **batería entera no se ha pasado** en esta tanda: queda para el final de la V95b, por orden de Eric.

## Capturas (modo iPhone)

| Qué | Captura |
|---|---|
| Ficha a pantalla completa | `V93c_capturas/2_ficha_grande.jpg`, `2_ficha_azul.jpg` |
| [Volver a ver] a pantalla completa | `V93c_capturas/3_volver_a_ver.jpg` |
| Todos mis logros, destino, pasaporte, vuelta, «Tus logros en…», resúmenes | `V93c_capturas/1_…` y `4_…` a `9_…` |
| Perfil con el menú | `V93c_capturas/10_perfil_con_menu.jpg` (dibujo: `design_perfil_viajes.jpg`) |
| Viajero sin viajes: Perfil, vuelta al mundo, vitrina, pasaporte | `V93c_capturas/11_…` a `14_…` |
| Página de Roma y de Lanzarote del viajero nuevo | `V93c_capturas/15_…`, `16_…` (dibujo: `design_primera_vez_D1_destino.jpg`) |
| Los km y la meta cruzada | `V93c_capturas/17_…`, `18_…` |
| Parada sin ubicación (un solo dorado) | `V93c_capturas/19_…` |
| Piazza del Popolo con su foto | `V93c_capturas/20_parada_piazza_del_popolo.jpg` |
| Fin del día, sin y con resumen (Roma y Lanzarote) | `V93c_capturas/21_…`, `22_…` |

La tabla de sonidos está en `DECISIONES_V93c.md` §2.

## Dibujos que NO he copiado, y por qué
- «Perfil Viajes» P1: no enseña ni la rueda de ajustes ni el menú; manda tu prompt, que los pide. Lo demás de la página no se toca (la guía de dibujos dice qué se copia).
- «Perfil Viajes», pantallas de recuerdos con flecha de volver: no son de esta tanda.
- «Primera Vez», preguntas y el resto de la página: la tanda solo pide la página del destino. Tu prompt la llama «PS2», pero en el archivo que hay no existe ninguna pantalla con ese nombre: la página del destino es la D1 (Roma) y la D2 (Lanzarote). La app ya la tenía y coincide; no se ha redibujado.
- Páginas de Dorados, mapa y «Mañana con luz»: son de tandas posteriores.

## Qué no he comprobado
- Nada en un iPhone de verdad (solo Chrome sin ventana en modo iPhone).
- El viajero sin viajes y la meta cruzada, con el servidor de verdad (son datos de prueba).
- Cómo suenan de verdad los 6 sonidos nuevos (provisionales).
- La bola de «La vuelta al mundo» en un móvil lento: en el Chrome de prueba sin tarjeta gráfica se atascaba (ver DECISIONES §5).

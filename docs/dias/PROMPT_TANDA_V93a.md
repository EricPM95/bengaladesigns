Hola. TANDA V93a: EL DESCANSO (DÍAS Y HOY), «+ AÑADIR», «¿QUÉ HAGO AHORA?» Y LA NORMA DE LAS HOJAS. Tanda corta, **con pruebas**. Este prompt acaba con «reinicia el api-server»: si no te llega hasta ahí, dímelo antes de empezar.

**Como siempre:**
- nota `_estado_v93a.md` en la rama `estado` al empezar y cada 30 minutos;
- 2 agentes como mucho, **1 Chrome** (con pestañas si hace falta), un servidor;
- **no apagues el PC ni programes el apagado**;
- ninguna prueba toca el Supabase de producción;
- nunca escribas ni enseñes una clave, ni abras ni leas los archivos `.env*`;
- nunca `git stash`, `git restore` ni `git checkout` de archivos;
- **solo se cambia lo que se dice aquí:** nada que funcione se quita, y nada se inventa (CLAUDE.md);
- **todo vale para todos los destinos;**
- **si hace falta una migración de Supabase, para antes de crearla y díselo a Eric.**

**Dibujos:** el `TODO_IGUAL` más nuevo de Descargas. Descomprímelo en `docs/diseno/proyecto/`, encima, sin borrar. Página «Anadir Descanso» (D2, D2b, D2d, D2e, D3, D4 y las tres de HOY con el descanso). Design es un prototipo: se copia solo el diseño; los textos, los botones y los datos son los nuestros y los reales. **Si el dibujo no coincide con este prompt, manda este prompt.** **Antes de mirar ningún dibujo, lee `DISENO_QUE_SE_COPIA_V93_V94.md` (en Descargas; cópialo a `docs/`): dice, página por página, qué se copia y qué NO. Solo se cambia lo que dice esta tanda; lo demás de esas pantallas se queda como está.** **La tarjeta de la parada no cambia:** se quedan las tres cajas HORARIO · A PIE/EN COCHE · VISITA (V47); si un dibujo lleva solo la pastilla «Visita de unos 50 min», no la copies.

**En el REPASO, una línea por cada punto con ✅, 🟡 o ❌ y por qué.**

## 1. «+ Añadir» en DÍAS (D2)
- Entre dos paradas, el texto discreto «+ Añadir» (donde hoy está «+ Añadir parada»). Al tocarlo, una hoja desde abajo con dos filas: **«Añadir parada»** · Elige un sitio para este hueco (lo de siempre) y **«Tomarse un descanso»** · Para un rato y coge fuerzas.

## 2. La hoja «Un descanso» (D2b, D2d, D2e)
- **Tres opciones como mucho,** cada una con su línea:
  1. «Un café o una pausa» · «Tómate un café, un helado o algo rápido para coger fuerzas.»
  2. «Descansar en el alojamiento», **SIEMPRE**: con alojamiento guardado, «Relájate el tiempo que necesites. Hotel Palatino, a 12 min.»; sin él, «Relájate el tiempo que necesites en tu alojamiento.» (sin nombre ni minutos).
  3. «Un parque o un jardín» · «Siéntate a la sombra y disfruta del ambiente. Villa Borghese, a 10 min.» En destinos de playa, «La playa» · «Un rato de sol y mar antes de seguir. Playa Chica, a 8 min.»
- Al elegir parque o playa, debajo **«Cerca de ti»**: 2 o 3 sitios, solo nombre y minutos, el más cercano marcado.
- «¿Cuánto rato?» 30 min · 1 h · 2 h · 3 h y [Añadir el descanso]. **Se guarda en DÍAS** y el resto del día se recalcula como al añadir una parada (con el ir y volver al alojamiento si está guardado).
- **Antes de guardar, si alguna parada cambia de hora más de 15 min o deja de caber** (regla nueva de Eric para TODO lo que cambia las horas del día): la hoja de propuesta de siempre (`HojaPropuesta`): arriba «Así queda tu tarde: descansas en el alojamiento de 15:00 a 17:00 y seguimos a las 17:20 con el Panteón.»; una tarjeta por sitio que cambia («Fontana de Trevi · hoy a las 19:30»; lo que no cabe, al mejor día o a pendientes); la franja verde con lo que se queda igual; el dorado «Descansar de 15:00 a 17:00». Si nada cambia más de 15 min, sin hoja. Después, el aviso con [Deshacer]. Añade la regla a CLAUDE.md.

## 3. Los sitios de descanso (regla nueva de Eric para TODOS los destinos)
- Parques, jardines y playas en un **catálogo aparte por destino, SIN fotos y SIN salir en EXPLORAR**: solo los usa el descanso.
- **Roma:** comprueba y añade (con su fuente en DECISIONES y coordenadas comprobadas): Colle Oppio, Villa Celimontana, Jardines de Villa Aldobrandini, Jardín de los Naranjos, Terraza del Pincio, Janículo, Villa Borghese y Villa Doria Pamphilj. **Lanzarote:** sus playas y los jardines que haya (con fuente). Nada inventado.
- Añade la regla a CLAUDE.md: cada destino nuevo, con sus sitios de descanso.

## 4. El bloque del descanso en DÍAS (D3)
**Un solo estilo para todos:** claro con borde discontinuo; cambia solo el icono (taza, cama, árbol, sombrilla) y el texto. A la derecha, **siempre dos círculos blancos iguales: [Ir] y [···]** ([···] para cambiarlo o quitarlo). [Ir] en el café abre los cafés y heladerías cercanos; en el alojamiento, solo si está guardado (si no, solo [···]). Debajo, el trayecto hasta la siguiente parada.

## 5. El descanso en HOY
- **«Después: un café o una pausa · 30 min»**, debajo de la parada actual: **solo texto, sin [Ir] ni [···].**
- Tras [He terminado] en la parada anterior, **el descanso es lo de ahora**: su icono, «Un café o una pausa · 30 min», [Ir] y [Seguir] (claros). Pasado su rato, sigue solo a la siguiente parada; [Seguir] también sirve para saltarlo.
- En «Tu día · ver todo», el descanso es una fila más entre las dos paradas.
- El orden en HOY: lo de ahora · «Después: …» · [¿Qué hago ahora?] · «Tu día».

## 6. «¿Qué hago ahora?»
- Arriba, dos filas: **«Tomarse un descanso»** (abre «Un descanso» y lo pone AHORA, entre la parada actual y la siguiente) y **«Añadir una parada»** (el buscador de siempre, a continuación). Debajo, como ahora, tus lugares pendientes e ideas cerca de ti.
- **Lo añadido desde HOY se guarda en DÍAS.** HOY siempre sigue a DÍAS.
- Aviso abajo «Descanso añadido ahora · Deshacer».

## 7. «¿Cómo vais?» (HOY2b)
Con **[Cansados]**, la respuesta «Tomaos un respiro» (+15 / +30) pasa a abrir **solo la hoja «Un descanso»** (sin pendientes ni ideas cerca). Las otras respuestas de [Cansados] se quedan como están.

## 8. La norma de las hojas (D4 y «Añadir»)
- **Dos tipos, el mismo aspecto** (el de «Un descanso»): **hoja de ELEGIR** (título a la izquierda y cruz; filas compactas con icono pequeño, título en negrita y línea gris; la elegida en azul noche con ✓; botón dorado abajo) y **hoja de MENÚ** (igual, cada fila con su flecha ›, sin botón dorado). **Borrar siempre en rojo** (en D4 «Quitar parada» sale como las demás: va en rojo, como hoy).
- **Haz la lista de TODAS las hojas de la app** con el estilo antiguo (filas grandes, cuadrados de colores, letra de revista, como el menú de una parada) y pásalas al nuevo **sin cambiar lo que hacen**. La lista, en DECISIONES.
- Añade la norma a CLAUDE.md.

## 9. RESERVAS
- **«Otras reservas»** se queda siempre abierto: al cambiar de pantalla y volver, cerrado, como los demás bloques.
- En una excursión con billetes unidos, la fila de **«Falta tu billete»**, solo con el «+» (sin lápiz ni papelera).
- **Comprueba Pompeya en tren por libre con 2 billetes de ida y 2 de vuelta,** añadidos con [Añadir una reserva] y unidos a la excursión cada uno: salen en orden (por la hora) en RESERVAS, DÍAS y HOY, cada uno rellenando su línea. Sin hojas nuevas.

## 10. Pruebas
- **Escribe `pruebaV93a`:** «+ Añadir» con sus dos filas; descanso de café, alojamiento (con y sin guardar), parque y playa con «Cerca de ti»; el día recalculado; el bloque en DÍAS con [Ir] y [···]; en HOY «Después» sin botones y el descanso «ahora» con [Ir] y [Seguir]; «¿Qué hago ahora?» con sus dos filas y lo añadido en DÍAS; [Cansados] abre «Un descanso»; las hojas pasadas al estilo nuevo; «Otras reservas» cerrado; Pompeya con 4 billetes.
- **Pásalas en 0 fallos:** `pruebaV93a` y las de la batería que toquen DÍAS, HOY, las hojas y RESERVAS (dime cuáles). `npm run build` sin errores.
- **El REPASO, corto:** capturas en modo iPhone al lado de su dibujo de D2, D2b, D2d, D3, D4 y las tres de HOY, más 3 hojas pasadas al estilo nuevo. Qué no has podido comprobar.

**Si alguna prueba sigue en rojo, NO hagas push: para y explícamelo.** Cuando acabe, con las pruebas en 0 fallos, git status limpio y nada privado, haz push de main a origin, sin --force. Después comprueba en producción (jutrip.app), en modo iPhone, que carga. Si falla, no hagas push y explícalo. **No apagues el PC.** Al final, reinicia el api-server.

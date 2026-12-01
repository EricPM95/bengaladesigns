# DECISIONES V92 (1-dic) — cada una con mi propuesta

## 1. Tres pruebas viejas: puestas al día (Eric eligió la opción A) — HECHO
`pruebaV11`, `pruebaV14` y `pruebaV15` ya fallaban en el commit anterior `5ccacd53` (copia aparte con `git worktree`, borrada después): V11 daba el mismo fallo «globo»; V15 daba «portada» (`ResumenViaje.tsx` sin `usePortadaDeViaje`); V14 se paró antes de llegar a «portada» (en esa copia sin los archivos ignorados no abrió una hoja), pero en `5ccacd53` no existe `data-resumen-portada`, así que su comprobación no podía pasar. La V92 no toca `PasaporteScreen.tsx` ni `ResumenViaje.tsx`. Se cambiaron SOLO los archivos de prueba (la app, intacta); no se quitó ninguna comprobación:
- **V11 «globo»:** antes buscaba el texto `lanzarote: { lat: 29` en `PasaporteScreen.tsx`; ahora comprueba lo mismo donde está desde la V90, en los datos: `data/destinos/puntos_de_destino.json` trae Lanzarote en lat 29. El resto de la comprobación (`COORDENADAS_DE_DESTINO`, puntos gris y oro) se queda.
- **V15 «portada»:** quité `ResumenViaje.tsx` de la lista de pantallas que llaman a `usePortadaDeViaje(` (desde la V84 el resumen del viaje lleva arriba la medalla del destino y no tiene portada propia). Siguen `ViajeGuardado`, `TarjetaDeViaje` y `ListaDeViajes`.
- **V14 «portada»:** la primera comprobación pedía que `[data-resumen-portada]` fuera una foto de un sitio con logro; ese elemento ya no existe. Ahora comprueba que el resumen del viaje no usa la foto de casa ni la «sin ubicación» como portada. La segunda (solo una foto de casa → no sale la de casa) se queda tal cual.
Resultado: V11 15/0 · V14 54/0 · V15 44/0 fallos, junto con pruebaV92 (66/0) y pruebaJutrip (130/0).

## 2. Las 9 medallas: el lila y la Luna
Design (Dashboard) pone `metal: 'lila'` solo a la 6.ª (60.113) y la pieza «Medalla Destino» ya trae sus propios colores en cada etapa (7: rojo, 8: azul plata, 10: prismática). Yo apliqué el lila de la 6.ª a la 9.ª, como dices («pasada la primera vuelta»), y **el resultado sale idéntico a Design** (comparado en las capturas). La Luna pasa a la etapa 10 (la V90 le había puesto la 9).
**Propuesta:** dejarlo así (es lo que enseña Design).

## 3. «Cancelada por X»
- El nombre se guarda en el viaje (`excursionesCanceladasPor`, día → nombre; sin migración) y viaja con el viaje al rehacerlo. Lo que se canceló **antes** de la V92 no tiene nombre: quien solo mira ve la tarjeta sin «Cancelada por…».
- Quien solo mira tampoco tiene [Hacer … otro día] (cambia la ruta; no estaba en el prompt, lo oculté porque es una edición).
- Si quien cancela no tiene nombre en su cuenta, no se apunta ninguno y no se inventa.
**Propuesta:** dejarlo así. Si quieres que quien puede editar también vea «Cancelada por Marta» (hoy solo lo ve quien solo mira, como pedías), es una línea.

## 4. La historia de Pompeya: sin pase y sin audio
La ficha de Pompeya (en «Todos mis logros») lleva el texto y [Escuchar] con la voz del móvil, **para todos** (no pasa por el candado del pase ni por la historia de prueba: es un logro que ya se ha ganado). Sin audio de ElevenLabs.
**Propuesta:** cuando haya audio, pasarla a las historias normales (con candado y prueba gratis como las de Roma) o dejarla libre: tú decides. No la he puesto en la tarjeta de la excursión de HOY (no se pedía).

## 5. Dónde suenan el sorteo y los exclusivos
El sorteo suena **al abrir la página del sorteo** (no cada vez que se ve el billete en el Perfil: sonaría cada vez que abres el Perfil). El exclusivo suena **al abrir su ficha** (Fundador, Pionero, Edición del año, Probador; no las maravillas ni los emblemas). Los dos con sonido provisional (un toque o vuuush y brillos).
**Propuesta:** dejarlo así; elige sus sonidos en el estudio.

## 6. El punto sin sello en el mapa
Lo dibujé **igual que un destino con sello** (punto, bandera de su país y nombre), sin un pin nuevo (en la V90 propuse preguntar a Design). Cuando Florencia sea destino, sale una sola vez (con sello). El globo del Perfil no se ha tocado.
**Propuesta:** dejarlo así.

## 7. Las pruebas rojas de la lista de siempre
Siguen en rojo las que no he corrido (V36C, V36_cliente, V38D, V35B_campana, V3, V79_a, HOY2_A, Tanda7_vuelta). **Propuesta:** una tanda corta que las ponga al día (V11, V14 y V15 ya están).

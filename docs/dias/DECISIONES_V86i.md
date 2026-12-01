# DECISIONES V86i (1-dic) — sonidos, «La vuelta al mundo» siempre que sume km y «Tu primer día» en cada viaje

Cada decisión lleva mi propuesta. Nada de esto toca datos ni pide migración de Supabase.

## 1. El emblema oculto al acercarte: dos tarjetas, no una
El prompt dice «su tarjeta» para A1 y A2. He hecho **dos** (`oculto_brilla` y `oculto_mas_cerca`) porque cada una tiene su propio bucle: «Algo brilla…» suena más suave y lento (una vuelta de 4 s) y «Más cerca…» más rápido y fuerte (2,4 s). Así Eric puede elegir un sonido distinto para cada una.
**Propuesta:** dejarlas así. Si prefieres una sola tarjeta con los dos, se juntan sin tocar la app.

## 2. Las metas de «La vuelta al mundo» después de la primera vuelta (LV2)
El dibujo LV2 enseña «Vuelta y media» (60.113 km) y «Dos vueltas al mundo» (80.150 km). El logro de verdad solo tiene 5 metas (1.000 · 5.000 · 10.000 · 20.000 · 40.075). **Solo he hecho que la pantalla las ENSEÑE** (la barra, el «1,5 vueltas al mundo» y la línea «Siguiente meta: 80.150 km · Dos vueltas al mundo»); la medalla que se ve pasada la primera vuelta es la de «La vuelta al mundo», y no se da EXP ni logro nuevo por esas metas.
**Propuesta:** si quieres que esas metas sean logros de verdad (con medalla lila y EXP), hace falta decidir cuántas hay y cuánta EXP da cada una; se añade en `data/logros/viajero.json` y en la cuenta de `shared/logros/kilometros.js`, sin migración. Dime y lo hago en la tanda siguiente.

## 2b. La medalla lila de LV2
La pieza «Medalla Destino» que hay en la app es una versión más vieja que la del dibujo: **no tiene el metal «lila»** que Design usa en LV2 (pasada la primera vuelta). Pasada la quinta meta la pantalla usa la medalla de la etapa 6, 7… sin lila. **Propuesta:** volver a portar la pieza `Medalla Destino` desde Design (cambia también otras medallas de destino, por eso no lo hago sin que lo pidas).

## 3. Un viaje que NO llega a ninguna meta (primer viaje de 500 km)
Design no dibuja ese caso. Lo he hecho con la medalla de la primera meta **en gris** (bloqueada), el título «Tu vuelta al mundo» y «EMPIEZAS A DAR LA VUELTA» donde va la meta; la barra va de 0 a 1.000 km.
**Propuesta:** que Design lo dibuje cuando pueda; mientras, vale así.

## 4. La meta del servidor ya no sale como pantalla de logro aparte
Antes, si el viaje llegaba a una meta, salía la pantalla de logro normal. Ahora esa pantalla se quita de la ronda (si no, saldría dos veces) y la enseña la pantalla nueva, con la medalla nueva. **La EXP de la meta sigue saliendo** (después de la pantalla y antes del Resumen del viaje). Si en el móvil no se pueden contar los km (por ejemplo, un viaje sin origen guardado) pero el servidor sí da la meta, la pantalla de logro de siempre sale como antes.
**Propuesta:** dejarlo así.

## 5. Tarjetas creadas por el repaso que AÚN no suenan en la app
El repaso de «todo lo que se mueve» (ver REPASO_V86i.md) encontró cosas con movimiento sin tarjeta. Según el prompt, las he creado con un sonido provisional y apuntado: **aviso de abajo con [Deshacer]**, **aviso de arriba** y **hoja de abajo que sube (Visto, cámara)**. Están en el estudio para elegir sonido, pero **no suenan en la app todavía** (sería añadir sonidos nuevos por toda la app y no lo pedía el prompt).
**Propuesta:** que primero elijas sus sonidos en el estudio y, en una tanda aparte, se enchufen. Los avisos con [Deshacer] salen muchas veces: quizá solo el de abajo.

## 6. Lo que sigue sin tarjeta (decisión tuya)
Sorteo (billete que gira y brilla), pantallas de mundo y de destino (globo, mapa), hojas de «Todos mis logros» (vitrina, ficha grande), exclusivos holográficos, candado y aviso del pase, pulso de «Ya he llegado», hoja de avisos de la campana, ondas de «Escuchar», barra de Reorganizar, latido del botón de logros. Están en la tabla del repaso con su archivo.
**Propuesta:** las únicas que de verdad se ven como «un momento» son el **sorteo** y los **exclusivos holográficos**; crearles tarjeta en la V86j. El resto son movimientos pequeños de interfaz que no necesitan sonido.

## 7. «Tu primer día» en cada viaje
- Se guarda **dentro del viaje** (`route.primerDiaVisto`, sin migración, como `excursionesHechas`).
- **Viajes que ya estaban en marcha:** si el móvil tenía marcado el aviso de antes (por cuenta), la primera vez que se mira después de esta versión, el viaje abierto se da por visto (no se repite en medio de un viaje) y se apunta que ese paso ya se hizo; los viajes siguientes salen con la regla nueva. (Sin esto, quien ya lo vio lo vería otra vez hoy mismo.)
- La pantalla es la de ahora con dos cambios del prompt: la etiqueta pasa a «Tu primer día en Lanzarote» (destino del viaje) y «Toca **He terminado** en cada sitio y gana sus gemas». El título «Hoy empiezas a ganar logros» se queda hasta que llegue la pantalla nueva de Design.
- Sale «al empezar el primer día»: en cualquier día del viaje en que se abra la app y aún no haya salido (como antes), no solo el día 1 a las 00:00.
**Propuesta:** dejarlo así.

## 7b. «Tu primer día» y el modo de desarrollo
En el modo demo (`logrosDemo=1`) el servidor de mentira no da la fecha de «hoy» del viaje, así que la pantalla no sale sola en el demo (ya era así antes). La prueba le pasa el estado a `comprobarPrimerDia` a mano.

## 8. Los audios (simulación, sin generar nada)
Ejecutado `node scripts/destino/crearAudiosHistorias.mjs --simular --destino=<roma|lanzarote>`; no se ha llamado a ElevenLabs ni se ha escrito ningún audio.

| Destino | Historias | Caracteres (≈ créditos) | Peso aproximado (128 kbps, estimación mía) |
|---|---|---|---|
| Roma | 31 | 73.572 | unos 75-85 MB |
| Lanzarote | 13 | 27.738 | unos 28-32 MB |
| **Los dos** | 44 | **101.310** | unos 105-115 MB |

- El script gasta **1 crédito por carácter** (así lo cuenta él). Las de Roma van de 2.027 a 2.506 caracteres; las dos de Lanzarote más cortas (Haría y la Casa-Museo César Manrique) tienen ~1.100.
- El peso sale de 128 kbps (16 KB por segundo) y unos 15 caracteres por segundo de voz; **no está medido**: se sabrá al generar uno.
- **Avisa el script:** «no hay AUDIOS_SECRETO». No lo he buscado ni abierto, tal como pedías; tendrás que ponerlo antes de generar (si no, los nombres de los audios se pueden adivinar).
- No he comprobado si hay clave de ElevenLabs (la simulación no la necesita).
**Propuesta:** generar primero **un solo audio** (`--solo=coliseo`) para medir peso y calidad antes de gastar los ~101.000 créditos.

## 9. Lo que NO he hecho (no estaba en el prompt)
- Pasar los «T1» a mano que quedan (avisos del servidor y DÍAS) a `devolverElCoche` (DECISIONES V86h §3): el prompt de esta tanda no lo pide.
- Arreglar `pruebaTandaHOY2_A` y `pruebaV79_a` (ya estaban en rojo antes de esta tanda por la V86g y las de logros).
- No toco las pruebas que no son de esta tanda salvo `pruebaV86b` (una línea: su comprobación buscaba el texto viejo de `cierreDelViaje.ts`).

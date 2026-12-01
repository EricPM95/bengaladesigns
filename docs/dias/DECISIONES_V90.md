# DECISIONES V90 (1-dic) — logros de las excursiones, sitios únicos (Pompeya) y «La vuelta al mundo» nueva

Cada decisión lleva mi propuesta. **Sin migración de Supabase** (el aviso reutiliza el tipo `sorpresas` y los hechos de Pompeya usan `destino: '_unicos'`, sin restricciones en la tabla).

## 1. Las 9 medallas de «La vuelta al mundo» (🟡)
La página de Design con «las 9 medallas» no está en el zip: «Logros Modelos» sigue poniendo «Próximamente» con las 5 bolas viejas, y «Logro Vuelta Mundo» (LV1, LV2) usa la pieza **«Medalla Destino» con el globo** y su metal `lila` desde la «Vuelta y media».
**Lo que he hecho:** la medalla de cada meta es esa pieza con el globo: etapa 1 a 5 para las cinco primeras (sin metal) y **etapa 6, 7, 8 y 9 con el metal lila** para 60.113 · 80.150 · 120.225 · 384.400. Para tener el lila he añadido a la pieza `MedallaDestino` solo la rama `metal: 'lila'` de Design (nada más cambia). La bola con gemas de la V83 (`VueltaMundo.tsx`) ya no se usa (el archivo se queda).
**Propuesta:** si Design tiene unas medallas distintas para la Tierra-Luna (por ejemplo con la Luna), que las pase y se cambia solo `Chapa.tsx` (una línea).

## 2. Los niveles (1.500 desde el 6) y cómo quedan
`exp.json › niveles › coste › fijo` = **1.500** (antes 2.500). Los niveles 1-6 no cambian (500, 900, 1.300, 1.700, 2.100; el 6 empieza en 6.500). **Nadie baja de nivel:** con la misma EXP se llega igual o más alto (probado de 0 a 90.000 EXP de 250 en 250). `exp_max` no hace falta tocarlo (guarda la EXP, no el nivel).
No puedo leer la base de producción (ni las cuentas de prueba), así que **no sé el nivel de Eric**. Con tu EXP en la mano:

| EXP | nivel antes | nivel ahora |
|---|---|---|
| 6.500 | 6 | 6 |
| 9.000 | 7 | 7 |
| 12.000 | 8 | 9 |
| 20.000 | 11 | 15 |
| 40.000 | 19 | 28 |

(El nivel 7 empieza en 8.000 en vez de 9.000; el 50, en 72.500 en vez de 116.500.) `pruebaLogros1` tenía escrito el 2.500 en tres comprobaciones: las he cambiado a 1.500.
**Propuesta:** mira tu EXP en el Perfil y dime si quieres que lo revisemos con la tabla; las cuentas de prueba (Ana, Eric de prueba) suben igual o más.

## 3. Sitio o lugar: Ostia Antica y Tívoli
Prompt: «sitio = se visita de una vez (Pompeya)». Ostia Antica y Tívoli (Villa d’Este + Villa Adriana) también se visitan «de una vez» pero **no les doy emblema**: «de momento solo Pompeya». Los he marcado `lugar` (destinos futuros). **Propuesta:** si quieres emblema en Ostia (no es Patrimonio de la UNESCO) o en Tívoli (sí lo es), dímelo: se cambia `tipo` a `sitio` y se añade a `data/logros/sitios_unicos.json` con su escena. En Lanzarote los tres son `lugar`; **La Graciosa lleva `parte_del_destino`** (ya es de Lanzarote, con su emblema) y no cuenta como otro destino visitado.

## 4. La historia de Pompeya
Escrita como las de Roma (≈ 1.800 caracteres, para escucharla allí) y guardada en `data/logros/sitios_unicos.json › pompeya › historia`. **Fuentes:** UNESCO ficha 829 (whc.unesco.org/es/list/829); Parco Archeologico di Pompei (pompeiisites.org: la erupción del año 79, las excavaciones desde 1748 bajo Carlos de Borbón, los calcos de yeso de Giuseppe Fiorelli, el mosaico «Cave canem» de la Casa del Poeta Trágico); el grafito de carboncillo hallado en 2018 que apunta a octubre en vez del 24 de agosto de siempre. Cada dato es de los que dan esas fuentes; **no he podido abrir las webs** (la UNESCO da 403 a mis herramientas), así que están escritos de memoria y **hay que contrastarlos antes de generar el audio**. «Más de mil víctimas» es la cifra más prudente.
La app todavía **no la enseña ni la reproduce** (no hay dónde: la ficha del sitio único no tiene botón de escuchar). **Propuesta:** cuando haya audio, un [Escuchar su historia] en la ficha de Pompeya y en la tarjeta de la excursión en HOY; sin audio de ElevenLabs hasta que Eric lo diga.

## 5. El pasaporte: mapa y sello de un destino visitado en excursión (🟡)
Cuenta en el **contador de ciudades**, en el **logro de destinos** y en el **país** (Italia). El **mapa plano y el sello** se dibujan con las páginas del pasaporte, que salen de los destinos con medalla: Florencia visitada en excursión **no tiene página ni sello** hasta que sea destino. **Propuesta:** cuando exista el destino, su sello y su punto salen solos (su punto ya sale de los datos, §5 del prompt); mientras tanto, un punto sin sello en el mapa necesita un dibujo de Design (¿un pin pequeño?).

## 6. Patrimonio de la UNESCO: fuente
La web de la UNESCO devolvió **403** a mis herramientas. Comprobados en la lista de Wikipedia «World Heritage Sites in Italy» (https://en.wikipedia.org/wiki/List_of_World_Heritage_Sites_in_Italy) y apuntados con el número de ficha (enlace oficial = `https://whc.unesco.org/es/list/<número>`):

| Lugar | Ficha UNESCO |
|---|---|
| Pompeya (y Herculano, Torre Annunziata) | 829 |
| Florencia (centro histórico) | 174 |
| Pisa (Piazza del Duomo) | 395 |
| Venecia y su laguna | 394 |
| Nápoles (centro histórico) | 726 |
| Costa Amalfitana | 830 |
| Villa d’Este (Tívoli) | 1025 |
| Villa Adriana (Tívoli) | 907 |
| Ostia Antica | no es Patrimonio |

**Propuesta:** que Eric abra los enlaces para confirmarlos (son los números oficiales que conozco, pero la fuente que leí es secundaria). Ojo: yo había creído que Villa d’Este era 760; el número bueno es **1025**.

## 7. Fotos sin ubicación
«Una foto sin ubicación cuenta para la excursión si su fecha es la del día guardado.» Ya basta la excursión guardada (V86) para contar el destino; **una foto sin ubicación no dice en qué sitio se hizo, así que no puede dar gemas** (cada gema es de un sitio). Solo las fotos CON ubicación del día de la excursión dan gemas al llegar el destino. **Propuesta:** dejarlo así; si quieres que una foto sin ubicación dé algo, tendría que ser una gema «de la excursión» sin sitio, y no existe.
Con la cámara de la app (V90 §4) la ubicación ya se guarda en `trip_photo_meta` al hacer la foto, así que las fotos nuevas casi siempre tendrán sitio. **Las fotos de antes de la V90 hechas con la cámara de la app no la tienen.**

## 8. Las imágenes para compartir (S1 y S2): la letra
Salen en vertical 1080 × 1920 con los datos reales (capturas en `V90_capturas/compartir_*.png`). **Instrument Serif y Geist salen bien dentro de la imagen** (se miró `document.fonts.check`). **Geist Mono no estaba cargada en la app** y las etiquetas pequeñas en mayúsculas (la fecha, «LA VUELTA AL MUNDO», los km de los recorridos) caen a una letra monoespaciada de reserva (como ya pasaba en la V82). **Propuesta:** cargar Geist Mono con el resto de letras (un cambio de una línea en el `index.html`; no lo hago sin tu OK porque suma peso al arranque).
Nombre en S1: sale el primer nombre del perfil; sin él, «MI VIAJE». S2: lo ganado sale de las líneas del resumen del día («3 gemas nuevas», «1 emblema oculto»); cada una con su número grande dorado. Las fotos van con `crossOrigin`; si una no se puede leer, se salta.

## 9. Pompeya y el pase
El emblema de un sitio único sigue la regla de pase del viaje (con el cobro encendido, hace falta el pase del destino del viaje; desde un viaje a un destino sin logros, como Nápoles, el servidor lo trata como «sin pase» y no lo da). Con el cobro apagado (hoy) se gana siempre. **Propuesta:** decidir cuando se encienda el cobro si Pompeya cuenta con el pase de Roma (viaje de Roma, sí) y qué pasa en un viaje sin destino (¿se da?).

## 10. EXP de Pompeya
Un sitio único da la EXP de un emblema (25). No lo pedía el prompt; lo he puesto igual para que no se quede sin nada. **Propuesta:** dime si prefieres otra cantidad (`exp.json › emblema`, que sirve para todos) o ninguna.

## 11. Lo que he cambiado sin que lo pidiera el prompt (para que lo sepas)
- `data/logros/viajero.json` se ha reescrito con otro formato de líneas (mismo contenido): el diff de git es grande pero solo se añadieron las 4 metas.
- Las 7 miniaturas (`public/fotos/roma/mini/`) de las fotos de V89 que faltaban: `pruebaLogros2` fallaba por eso desde la V89.
- Una pieza para el estudio: Pompeya aparece en «Ver otra escena» de «Emblema de Roma».
- `scripts/destino/_subirTanda.sh`: ahora añade solo las rutas que existen (`anadir`), para que un `git add` con una ruta inexistente ya no deje fuera REPASO, DECISIONES y capturas.
- `pruebaV83`, `pruebaV38B` y `pruebaLogros1`: actualizadas para las 9 metas, Pompeya y los niveles de 1.500.

## 12. Heredado, no de esta tanda (comprobado: fallan igual en la versión anterior)
`pruebaV36C` (3 fallos: la lista cuenta 31 tarjetas del estudio y hay 39 desde la V86i; «nivel» y «rango» del marco) y `pruebaV36_cliente` (3 de montaje de HOY con el Supabase de mentira) también fallan igual en el commit anterior (comprobado); no tocan nada de lo mío (el contador de peticiones del cliente da 0 con la app quieta y en segundo plano).
`pruebaV38B` (parte de pantalla) da 3 fallos en `pedazos_1` («pedazo: se piden 1 sonido de pedazo… (3)»): vienen de la V86f, que cambió la pantalla de la gema en varias colecciones (comprobado en una copia aparte del último commit, V89: los mismos 3 fallos; mis cambios no tocan esa pantalla ni su sonido). Mis comprobaciones y las de Roma/Lanzarote/Pompeya de esa prueba dan 0. **Propuesta:** arreglar esa comprobación en una tanda de limpieza.

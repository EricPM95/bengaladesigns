
Todo lo que he decidido yo, con el porqué. Donde dudo, va mi propuesta para Eric. **Ninguna migración** (la vitrina usa la estructura que ya existía).

## 1. La vitrina: el viajero elige de TODO

- **Dónde se guarda:** en `perfil.vitrina.baldas` (un JSON que ya existía). A las 4 baldas de siempre (`viajero`, `sellos`, `colecciones`, `emblemas`, 4 huecos cada una) se suman `maravillas` (el pedestal) y `exclusivos`. Sin migración, sin columna nueva.
- **Cuántos caben:** el pedestal, las 7 maravillas; la balda de exclusivos corre de lado y admite **hasta 12** (los exclusivos se acumulan por destino y año: con 4 se habría quedado corta). Las 4 baldas de siempre, 4.
- **Lo que no cambia (nada que funcione se quita):** si la persona NO ha elegido nada, el pedestal y la balda de exclusivos siguen enseñando **todo lo ganado**, como hasta ahora. En cuanto elige (o quita uno), pasa a ser «lo que eligió».
- **Sin hueco que elegir:** el pedestal y la balda de exclusivos no tienen huecos numerados, así que «+ Llevar a mi vitrina» lo añade directo (el aviso «Tu balda de exclusivos está llena» sale solo si ya hay 12).
- **Quitar todas las maravillas:** el pedestal desaparece (igual que cuando aún no hay ninguna). **Propuesta:** dejarlo así; si Eric prefiere que quede la peana vacía, es un cambio pequeño.
- **Misma ficha:** al tocar un exclusivo en «Mi vitrina» se abre la ficha azul de «Todos mis logros» (con su [Volver a ver] y su pastilla), como ya pasaba con las 4 baldas. El pedestal (la medalla de las 7) sigue abriendo su pantalla propia: es UNA pieza con las 7 monedas, no una ficha.
- **El círculo de las tarjetas de exclusivos** («+» o ✓) ya existía en el código y siempre decía «+» (los exclusivos nunca estaban «elegidos»); ahora dice la verdad.
- **El Perfil:** su vitrina enseña las 3 piezas elegidas; ahora también puede salir un exclusivo si lo ha elegido (los exclusivos ya contaban como logro de viajero). Las maravillas siguen sin salir en esas 3 (como antes).
- **Demo de logros:** regenerada (`generarDemoGanados.mjs`) y su respuesta de la vitrina entiende las dos baldas nuevas.

## 2. La bola con el dedo

- Se arrastra con el dedo y gira con él; al soltarla **sigue girando sola desde donde la dejó** (sin inercia: arranca a su velocidad de siempre). Con «reducir movimiento» (bola quieta) también se puede girar con el dedo.
- **Con el dedo (pantalla táctil) gira solo de lado.** Hacerla girar también arriba y abajo obligaría a quitar el scroll vertical de la pantalla en esa zona (la bola ocupa gran parte de la pantalla y quien baja a «Tus recorridos» se quedaría atrapado). Con el ratón (ordenador) sí gira en las dos direcciones. **Propuesta:** dejarlo así; si Eric quiere inclinación con el dedo, habría que poner la bola en una caja de scroll aparte.
- Tocar no enseña etiquetas (como pedía V83).

## 3. «La vuelta al mundo» se gana AL ACABAR el viaje

- **Qué cuenta como «acabado»** (`viajeAcabado`, en `shared/logros/kilometros.js`, la misma cuenta para el servidor, el Perfil y la pantalla grande): su último día **ya pasó**, o la persona lo **cerró** ([Cerrar mi viaje] o el resumen que sale solo a las 2 h de la vuelta, V79). Un viaje en curso ya NO suma km (antes sumaba al empezar).
- **Cuándo se avisa al servidor:** al pulsar [Cerrar mi viaje], al salir solo el resumen y al abrir HOY «después del viaje» cuando el último día ya pasó. Se pide **una vez por viaje** (`trazo:vuelta:acabado:<viaje>` en el móvil) a `POST /api/logros/viaje-acabado` (nuevo). Si con ese viaje se llega a una meta, vuelven sus momentos (la pantalla de logro) y **salen justo antes del Resumen del viaje** (la ronda de logros pide su turno antes que el resumen). Sin cobertura se espera como mucho 3,5 s y el resumen sale igual (el logro llega después y sale al cerrar el resumen).
- **Consulta a Supabase nueva:** UNA por viaje acabado (carga de logros, lo mismo que un Visto: unos 30-60 KB), nunca en bucle.
- **Se gana el día en que acabó el viaje** (`ganado_en` = su último día), no el día en que empezó.
- **Una pega que he visto y no he tocado:** si la persona cierra el viaje a mano el último día, el logro queda concedido (guardado) y la tarjeta del Perfil y la pantalla grande ya cuentan sus km (la regla del móvil lo sabe), pero la fila de «Todos mis logros» (que cuenta en el servidor por fechas) lo cuenta hasta el día siguiente. Es un desfase de menos de un día en un número de progreso. **Propuesta:** dejarlo; si molesta, el servidor puede guardar «cerrado a mano» (pediría una columna: lo diré antes de hacerlo).
- **La EXP** de «La vuelta al mundo» no se toca (25 · 100 · 175 · 350 · 1.000, decidido por Eric).
- Para viajes que ya acabaron antes de esta tanda no sale ninguna pantalla nueva por sorpresa: al abrir su HOY «después» el servidor los cuenta y, si cruzan una meta, la pantalla sale una vez antes del resumen.

## 4. El color de cada país

- UNA tabla: `mundo/colorDePais.ts` (la paleta PM2 de Design, 10 colores). El color de un país es el de **su lugar en la lista de países visitados del pasaporte** (el primero, el primer color…), así que dentro de esa lista no se repite ninguno (hasta 10) y es el mismo en los tres mapas: el mapa plano del pasaporte, el globo de «Mi pasaporte» (el Perfil usaba otra paleta `oklch`, ya no) y la bola de «La vuelta al mundo».
- La bola saca ese orden de lo que el Perfil ya guarda en el móvil (`perfilEnCache`): **ninguna consulta nueva**. Un país de un viaje que aún no está en el pasaporte va detrás de los demás en el orden.
- Con más de 10 países visitados los colores se repiten (la paleta es de 10).

## 5. Estudio de sonidos

- Las 5 tarjetas que eran «solo el sonido» ahora enseñan **la pieza de verdad con datos de ejemplo** (`AnimacionesSueltas.tsx`): la pantalla «La vuelta al mundo» con 3 viajes de ejemplo y sus países pintados; la hoja «¡Aquí se esconde un Emblema Oculto!»; la barra de «+405 EXP» con la subida de nivel; el dinero («+45 €») que sale de [Guardar] y vuela a la cartera de verdad; y una medalla que vuela al botón flotante de logros, que late. Ninguna suena por su cuenta (lo pone el visor): sin sonido doble.
- Los nombres de las tarjetas no cambian.

## 5b. Gemas en varias colecciones con el Coliseo (lo que hace la app HOY; no he quitado nada)

Probado en la app (demo de logros, iPhone 390×844), con [Visto] en el Coliseo (suma en 3 colecciones). Capturas: `gemas_coliseo_*`.
1. Al tocar [Visto] sale primero la hoja de permisos (la primera vez) y después la hoja **«¡Aquí se esconde un Emblema Oculto!»** (en el demo el Coliseo trae su emblema oculto; la hoja «Aquí ganas un pedazo» es la de los sitios sin emblema, como la Plaza de San Pedro).
2. **Al cerrar esa hoja** empieza la ronda de pantallas grandes, de una en una, cada una con [Seguir]:
   1. **«Pedazos nuevos»: UNA sola pantalla con las TRES colecciones** (Los imprescindibles de Roma 1 de 8 · Las 4 joyas de Roma 0 de 4 · La Roma antigua 0 de 6), que van entrando una detrás de otra dentro de la misma pantalla (no son tres pantallas).
   2. «Tu medalla de Roma · bronce» (Primeros pasos en Roma).
   3. «Una maravilla nueva» (el Coliseo, 1 de 7).
   4. «País nuevo» (Italia, el 1.º).
   5. «Destino nuevo» (Roma, el 1.º).
   6. «Patrimonio de la Humanidad» (Centro histórico de Roma).
3. Es decir: las 3 gemas del Coliseo salen en **una** pantalla («Pedazos nuevos»), y el resto de la lista son cosas distintas (medalla, maravilla, país, destino, patrimonio). Esto es lo que hay que tener delante para la V86f.
- En el estudio de sonidos, «Pedazos nuevos (dos / tres colecciones a la vez)» siguen donde estaban; no he quitado nada (va en la V86f).

## 6. Lanzarote: el día 3 «a veces» sin los Jameos (HOY2_B y HOY2_C) — CAUSA ENCONTRADA, SIN ARREGLAR (hace falta decidir)

**Qué pasa de verdad (lo he visto, con trazas):** la ruta de Lanzarote se adapta a la vez por DOS caminos que no se esperan entre sí, y el último que escribe manda:
1. `AdaptarDiasDeCoche.tsx` (un efecto de la app): al haber zona elegida + pase, `adaptarDiasDeCoche()` rehace CADA día con `zona + pase + coche` por `/api/rebuild-day`.
2. `propuestaDeVuelos()` (la adaptación a los vuelos; en la prueba la llama `__rutaLanzarote`, en la app `alCambiarElVuelo`): rehace los días con los vuelos, por `/api/rebuild-day` también, **sin** zona ni pase en la petición, desde una foto de la ruta tomada antes.
Cada uno pone sus días con `ponerDiasAdaptados`; según qué respuesta del servidor llega antes, el reparto final cambia. Medido en 3 pasadas seguidas del mismo viaje (llegada 09:30, vuelta 18:05): en dos, el día 2 era Timanfaya/La Geria y el día 3 Jameos del Agua (lo que esperan HOY2_B/C); en una, el día 2 era Jameos y el día 3 Timanfaya, Castillo de Santa Bárbara y La Geria (justo el «sin Jameos» de la V88). Las trazas de las llamadas a `/api/rebuild-day` salen en un orden distinto en cada pasada (los dos caminos intercalados). Solo la adaptación a los vuelos, sola, da SIEMPRE el segundo reparto (4 de 4): los dos caminos no coinciden ni en el reparto de los días.
- **Por eso las pruebas fallan «a veces» y solas** (no es la carga), y por eso a veces pasan: dependen de quién gane la carrera. HOY2_B y HOY2_C pasaron solas dos veces (125 y 132 comprobaciones) y una tercera fallaron (día 3 sin Jameos).
- **¿Le puede pasar a un viajero?** Sí, en teoría: abrir un viaje de Lanzarote con zona y pase y cambiar los vuelos a la vez dispara los dos caminos. Lo normal (cambiar el vuelo con el viaje ya adaptado) no los junta, por eso no se ha notado.

**Por qué no lo he arreglado:** hay que decidir QUÉ reparto es el bueno (¿con zona o sin ella?) y eso cambia lo que ve el viajero. **Propuesta:** (1) que los dos caminos pasen por UNA cola (uno detrás de otro, y el segundo parte de la ruta ya adaptada por el primero) y (2) que `propuestaDeVuelos` mande también `zona`, `pase` y `coche` al motor, como hace `adaptarDiasDeCoche`, para que los dos den el mismo reparto. Con eso HOY2_B/C pasarían siempre. Mientras Eric no lo decida, las dos pruebas son intermitentes (la V88 propuso que la prueba espere a que los días estén puestos; no sirve: la espera ya existe y el problema es qué reparto sale).
- **Lo que probé y descarté:** que fuera un fallo pasajero del servidor cacheado 30 s (`guardadas` en `adaptarVuelos.ts` guarda también las respuestas `null`): es una debilidad real, pero las llamadas salían todas con 200 (salvo el 422 normal del día de la vuelta) y el cambio no arregló nada; **lo deshice** (no hay ningún cambio en `adaptarVuelos.ts`).

## Cosas que he visto y no he tocado

- **El Resumen del viaje del demo se rompe después de ganar cosas con el Coliseo** (el aviso «No se ha podido cargar» de `PiezaSegura`): `datosDelResumenViaje.ts` llama a `humanizar(g.escalon)` y en el demo algunos logros del resumen traen `escalon: null`. Con el servidor de verdad el `escalon` siempre viene. **Propuesta:** proteger `humanizar(g.escalon ?? '')` en la V86d (que toca ese resumen). Para mis capturas hice primero «al acabar el viaje» y luego las gemas.
- El fallo de `pruebaV86b`/capturas con permisos: la primera vez, [Visto] pide permisos de cámara y ubicación antes de nada (hoja «Para darte tus logros…»); está bien, solo lo apunto para quien pruebe en el demo.

Todo lo que he decidido yo, con el porqué. Donde dudo, va mi propuesta para Eric. **Ninguna migración ni consulta nueva a Supabase** (lo único nuevo que pregunta algo es el servidor propio, y solo si una foto falla; ver §2).

## 1. [Volver a ver] suena

- `Repetir.tsx` (el [Volver a ver] de las fichas de «Todos mis logros» y de la vitrina) ahora hace sonar la pantalla al abrirse, igual que el Reproductor la primera vez: el mismo sonido y la misma animación del estudio (`sonidoDeLaPantalla` y `animacionDeLaPantalla` pasaron de `Reproductor.tsx` a `plan.ts` para compartirlos, sin cambiar lo que hacen).
- Lo mismo en **las otras dos formas de volver a ver**: tocar un emblema secreto en la hoja de logros (`HojaLogros`: suena «emblema», con la animación del Coliseo o de Lanzarote si toca) y el [Volver a ver] de las 7 maravillas (`Escaparates`: suena «maravilla»).
- Una pieza para las tres: `sonarAlVolverAVer` (`momentos/sonarAlVolverAVer.ts`). Con el sonido apagado en Ajustes no suena nada (lo decide `sonar`, como siempre).
- **No toqué** el pasaporte («Repetir el golpe» ya suena: su propia pantalla lo hace) ni el estudio de sonidos (ya suena por su cuenta).

## 2. Hoja de la mañana (H6): el cuadro de la foto en blanco

- **Causa encontrada (y reproducida):** en la tira de H6 las fotos de TODOS los sitios salían en blanco, no solo la del Mirador del Río (también en las capturas de la V84, `H6_app.jpg`). La foto SÍ cargaba (miniatura de 144 px, opacidad 1), pero medía **0 px de ancho**: `ParadaFoto` es un `<span>` en línea y, dentro de la caja de la tira (que no es flex), un span en línea ignora su ancho y su alto, así que el cuadro quedaba vacío. En las listas que sí son flex («Tu día», la lista de «No me dio tiempo») se veía bien, por eso nadie lo había visto. Eric lo notó en el Mirador del Río (Lanzarote); en Roma pasaba igual con todos.
- **Arreglo (vale para todos los sitios y destinos):** `ParadaFoto` es ahora `block` (con su ancho y alto fijos funciona en cualquier contenedor). Captura `H6_mirador_con_foto_app.jpg`.
- **Además, por si alguna foto no carga de verdad** (una dirección vieja guardada en el viaje, o la foto que subió el viajero y cuyo enlace caducó): si no carga ni la miniatura ni la foto, **nunca un cuadro vacío**. H6 prueba antes con otra foto (si falla la del viajero, la de la app; si falla la de la app, la del servidor por su nombre, `/api/place-photo`, una sola vez por sitio y solo si la foto falla: ~0,3 KB, no es Supabase) y, si tampoco, el degradado de color de los sitios sin foto (`ParadaFoto` es la pieza de todas las listas). Captura `H6_mirador_foto_rota_plan_b.jpg`: el Mirador con su foto guardada rota sale con la del servidor.
- **Pendiente de que Eric lo mire en el iPhone:** que el Mirador y los demás salgan con su foto en H6.

## 3. Cuándo sale cada pantalla

Cambios hechos:
- **HOY pasa al día nuevo a las 00:00** (como ahora, sin tocar).
- **H6 desde las 6:00, nunca antes** (`HORA_DE_LA_MANANA_MIN`, `cierreDelDia.ts`; la comprueba `HoyDuranteV2`). A las 2:06 ya no sale.
- **El Resumen del día de ayer sale ANTES que H6, nunca después.** Antes, con sitios sin ver, el resumen esperaba a H6 y salía al cerrarla (regla V59). Ahora la mañana va: Resumen de ayer → (al cerrarlo) H6. H6 espera si el resumen de ayer está por enseñar (`resumenDeAyerPorEnseñar`); el resumen se pide una sola vez (misma marca del móvil de siempre, `abrirElResumenDeUnDia`). **Lo que NO cambia:** por la noche, con sitios sin ver, «Por hoy ya está» (H2) sigue saliendo primero y el resumen al cerrarla (decisión V84).
- **El Resumen del día, si ese día no se ganó NADA nuevo, no sale** (se cierra solo y la fila sigue). Quitado el «Ayer no ganaste nada nuevo, pero hoy…» (y su equivalente de la noche). Solo el estudio de sonidos sigue enseñándolo vacío, para poder verlo y oírlo. **Consecuencia:** con la regla de la V84 «Un día sin nada ganado (R3)» (medalla + aviso + fotos del día) esa pantalla deja de salir en la app; si Eric prefiere que un día con FOTOS pero sin logros sí salga, dímelo (propuesta: no, como pidió).

### Tabla: cuándo sale hoy cada pantalla (después de la V86c)

Una vez por viaje y día salvo que se diga otra cosa. Todo vale igual en todos los destinos. «Con cuenta» = con logros encendidos y una cuenta de verdad.

| Pantalla | A qué hora | Con qué condición | Orden / con qué se lleva |
|---|---|---|---|
| **HOY cambia de día** | 00:00 | Siempre. | El día nuevo trae su «Buenos días»; las hojas de la mañana esperan a las 6:00. |
| **«Hoy ya no da tiempo a todo» (H1)** | Durante el día, hasta las 20:00 | Más de 1 h de retraso sobre la siguiente parada, o al abrir HOY con la mañana pasada (1 h 30 desde la hora prevista de la primera) y nada hecho. Nunca el día de la vuelta. | No sale si ya hay una hoja de cierre abierta. |
| **«Por hoy ya está» (H2)** | A las 22:00, o al hacer la última parada del día (lo que pase antes); o ya, con [Sin fuerzas] → [Sí, acabar el día] | Quedan sitios sin ver (las paradas de noche pendientes la esperan). Nunca el día de la vuelta. | Sale cuando acaba lo que haya en pantalla (sorpresas). Al cerrarla, **el Resumen del día**. |
| **Resumen del día (de esta noche)** | Al marcar o saltar la última parada del día; o, si el día acaba sin marcarla, a partir de las 22:00 al abrir la app; con sitios sin ver, al cerrar H2 | Con cuenta y el día usado (al menos una parada hecha o saltada). **Solo si ese día se ganó algo nuevo** (si no, no sale). Nunca el día de la vuelta. | Después de las sorpresas que haya (fila de los momentos: sorpresas → resumen del día → EXP → «Hoy empiezas…» → resumen del viaje → hoja de logros). |
| **Resumen de ayer** | Desde que se abre la app el día siguiente (00:00 en adelante; no hay hora mínima) | Con cuenta, el día de ayer usado y su resumen sin enseñar; **solo si ayer se ganó algo nuevo**. Nunca el día de la vuelta. | **Antes que H6**: al cerrarlo (o si no sale por no haber ganado nada), H6. |
| **Hoja de la mañana (H6)** «Ayer tenías N sitios sin marcar» | **Desde las 6:00** (nunca antes) | Ayer se usó y quedaron sitios sin marcar; H2 de ayer no salió; ese día no salió «Lo de ayer también cuenta»; no es el día de la vuelta. | **Después del Resumen de ayer.** Al cerrarla ya no abre ningún resumen (el de ayer ya salió o no tocaba). Una vez al día. |
| **«Lo de ayer también cuenta» (V8)** | Solo al empezar el día de prueba o al comprar el pase, con paradas de días anteriores ya en la ruta | Quedan paradas sin su gema o su emblema; nunca el mismo día que H6; con el viaje ya terminado no sale sola. | Una vez por día. |
| **«Hoy empiezas a ganar logros»** | La primera vez que se abre el viaje con cuenta, dentro de las fechas del viaje | Una vez por cuenta (marca en el móvil). | Detrás de las sorpresas, el resumen del día y la EXP. |
| **Lo de mañana en HOY («Mañana: …»)** | En cuanto no queda ninguna parada por hacer hoy (no es una hora) | Con pase o día de prueba; no el día de la vuelta ni el último día del viaje. | En HOY, bajo «Hasta aquí, hoy». No es una ventana. |
| **«Ya en el aeropuerto» → [Cerrar mi viaje]** | El día de la vuelta | La persona lo pulsa. | Al pulsarlo: avisa al servidor de que el viaje acabó → (si hay) **La vuelta al mundo** → **Resumen del viaje**. |
| **Resumen del viaje (solo)** | 2 h después de «Ya en el aeropuerto» o, si no pasó por ahí, 2 h después de la hora del vuelo de vuelta | Una vez por viaje; solo si no pulsó [Cerrar mi viaje]. | Antes, si el viaje acabado cruza una meta de km, su pantalla de logro. |
| **La vuelta al mundo (pantalla de logro)** | Al acabar el viaje (al cerrarlo, al salir solo el resumen o al abrir HOY «después» con el último día ya pasado) | Se llega a una meta de km con ese viaje. Se pregunta una vez por viaje. | **Justo antes** del Resumen del viaje (la ronda de logros pide turno antes). |

(Fuentes: `cierreDelDia.ts`, `resumenDelDia.ts`, `MomentosHost.tsx`, `HoyDuranteV2.tsx`, `fila.ts`, `cierreDelViaje.ts`, `VistoFlujo.tsx`, `PrimerDia.tsx`.)

## 4. [Usar mi ubicación]

- **Lo que pasaba:** el primer toque pedía la ubicación; si el iPhone decía que no al momento (permiso denegado), el botón volvía a «Usar mi ubicación» sin más y parecía no hacer nada; el segundo toque, ya con el estado «no», abría «Activa tu ubicación». Y si el iPhone no contestaba, «Buscando…» quedaba colgado.
- **Ahora:** el primer toque enseña «Buscando…» (al menos 0,7 s aunque el móvil conteste «no» al instante) y, si el móvil no deja (permiso denegado o cualquier error) o no contesta en 6 s, sale «Activa tu ubicación» **a la primera**. Si sí deja, todo como siempre.
- **Dónde:** en los cinco sitios de la app con [Usar mi ubicación]: la tarjeta de la parada, la línea de ubicación de HOY, «Comer cerca de ti», la tarjeta de la comida y «Añadir un sitio cercano». Una sola función (`useUbicacionHoy › pedir(alNoPoder)`); [Actualizar] (que ya tiene ubicación) no cambia.
- **Para Eric en el iPhone real:** con la ubicación denegada, un toque → «Buscando…» → «Activa tu ubicación». No lo he podido probar en un iPhone de verdad: lo probé en Chrome simulando que el móvil dice que no y que no contesta.

## 5. «Has visto Mirador del Río · Deshacer» sin haber tocado nada

- **Causa (tu sospecha era buena, y hay un segundo camino):** `LogrosPorVisto` mira cada cambio de la ruta y, si un Visto cambia, lo toma por un toque de la persona (suena, saca el aviso y manda el Visto). Pero un Visto también cambia **al cargar el viaje**: el que llega del servidor sobre la copia del móvil, y sobre todo los Vistos de `stop_visits` que `VistosPorPersona` pinta al abrir el viaje (los de otro móvil, los de las fotos de ayer, los de «Los vi»). Ahí no hay ningún toque. Esos pintados no tenían marca de «no es un toque» para `LogrosPorVisto` (la marca `pintando` era solo de `VistosPorPersona`).
- **Prueba antes de arreglarlo:** `pruebaV86c` abre un viaje, pone en la ruta un Visto que «llega de fuera» (como al cargar) y comprueba que no sale el aviso, no se manda nada y no suena; después, un toque de verdad sí lo saca. Comprobado que SIN el arreglo la prueba falla (sale «Has visto …»).
- **Arreglo:** solo un toque de la persona cuenta. Las dos acciones del almacén que ponen o quitan un Visto por un toque (`checkInStop` y `setStopVisto`) se hacen dentro de `conToqueDeVisto` (`src/lib/toqueDeVisto.ts`, sin dependencias) y `LogrosPorVisto` ignora todo cambio de Vistos hecho fuera de él. Sirve igual para quitar un Visto (antes, un Visto que desaparecía al sincronizar mandaba un «deshacer» al servidor sin que nadie lo tocara).
- **No toqué:** `VistosPorPersona` (guardar en `stop_visits` lo que la persona pone). Tiene la misma debilidad en la copia del servidor sobre la del móvil (solo lo evita con su marca `pintando` al pintar sus propios Vistos). **Propuesta:** aplicarle la misma marca en otra tanda si Eric ve Vistos que «rebotan» a Supabase.
- Los Vistos que se ponen desde «Los vi» de H6 (`HojaDeAyer`, `checkInStop`) sí son toques de la persona y siguen funcionando como antes.

Todo lo que he decidido yo, con el porqué. Donde dudo, va mi propuesta para Eric. **Ninguna migración. Ninguna consulta nueva a Supabase.**

## 1. El botón flotante de logros

- **Durante el viaje** (y antes de empezar): abre «Tus logros en [destino]», como siempre. **En cuanto el viaje ha acabado**: abre el Resumen del viaje de ese viaje.
- «Ha acabado» = el servidor dice que ya pasó su último día (`faseDelViaje(...) === 'despues'`, la misma cuenta de la hoja de logros: el último día todavía es «durante») **o** la persona pulsó [Cerrar mi viaje] (`useViajeCerrado`). Lo segundo lo añadí yo: si cierra el viaje el último día, el botón ya debe llevarle al resumen.
- **Primera vez que sale el resumen**: si aún no había salido (ni solo ni por [Cerrar mi viaje]), el botón usa la misma función que la salida automática (`abrirElResumenUnaVez`): cuenta los km de «La vuelta al mundo» y, si con ese viaje se gana una meta, su pantalla sale justo antes del resumen. Si ya salió, abre el resumen sin más. Así no se queda sin ganar «La vuelta al mundo» quien nunca abre la app el último día.
- El nombre accesible del botón cambia con él: «Resumen de tu viaje a Lanzarote» / «Tus logros en Lanzarote».
- **Consecuencia que Eric debe saber:** una vez acabado el viaje, desde el botón flotante ya no se llega a la hoja «Tus logros en [destino]». Sigue llegándose desde el Resumen del DÍA («Tus logros en Lanzarote»), el Perfil y «Todos mis logros». Si prefiere otra cosa (p. ej. que el resumen tenga un enlace a la hoja), dímelo: yo no lo he puesto porque Eric pidió quitar [Ver todos mis logros] del resumen del viaje.

## 2. Reclamar con las fotos

Ya se hacía desde la tarjeta «Te quedan N sorpresas por reclamar» del Resumen del viaje (abre la hoja con [Subir foto] por sitio y [Reclamar con tus fotos]). Pasados los 30 días la tarjeta desaparece (el servidor manda `plazo_pasado`, y la tarjeta no sale con él). Lo he dejado y lo he comprobado con una prueba (con y sin plazo, una o dos sorpresas).

**No he quitado** el botón [Reclamar con tus fotos] que tiene la hoja «Tus logros en…» durante y después del viaje (regla V46: no se quita lo que funciona porque no salga en lo pedido). Si Eric quiere que sea SOLO desde el resumen, se quita de la hoja en otra tanda (propuesta: dejarlo, porque el viajero que está de viaje y mira la hoja lo necesita ahí).

## 3. Fuera [Ver todos mis logros] del Resumen del viaje

- Quitado del pie del Resumen del viaje. El pie queda con [Compartir mi viaje] (dorado) y [Ver mi pasaporte] (granate).
- **Más sitio para lo de arriba.** Antes el pie era «sticky» dentro de la misma zona que se desliza: tapaba tarjetas (la de «Te quedan N sorpresas por reclamar») hasta que se bajaba del todo. Ahora el pie va **fuera** de lo que se desliza (`data-resumen-cuerpo` se desliza; `data-resumen-pie` queda pegado al borde de abajo), con botones de 48 px (antes 52) y menos aire (8 px arriba y abajo, más la zona segura del iPhone). Nada de lo de arriba queda tapado. Esto vale también para el Resumen del DÍA (misma pieza, `CuerpoDeResumen`).
- Se cambió la regla V84 de CLAUDE.md y `pruebaV84` (el pie ya no es «sticky», el enlace del día se llama «Tus logros en Roma», el viaje no lleva «Ver todos mis logros»); el resto de sus comprobaciones se quedan.

## 4. Resumen del DÍA

Su enlace abre la hoja «Tus logros en [destino]», así que se llama **«Tus logros en Lanzarote»** (con el destino que toque; sin destino, «Tus logros»).

## 5. Resumen del viaje

- **Singular y plural.** «Te queda 1 para el oro» / «Te quedan 2 para el oro». Arreglado donde faltaba: la frase de la medalla del Resumen del viaje (`datosDelResumenViaje`), la línea de la hoja de logros después del viaje (`textoDelSiguiente`) y el texto del servidor «Te queda 1 día para reclamar tu 1 sorpresa» (`server/logros/vistas.js`). Ya estaban bien (los miré todos con `grep`): «Te falta 1», «Te queda 1 día», los avisos. Y arreglé la tarjeta y la hoja «Te quedan N sorpresas por reclamar» (con una: «Te queda 1 sorpresa por reclamar»). **No toqué** el texto programado de la campana en `server/logros/servicio.js` («Te quedan 3 días para reclamar tus N sorpresas de …»): sale siempre con 3 días (es el aviso de 3 días antes), pero con 1 sorpresa diría «tus 1 sorpresas». Propuesta: arreglarlo en la tanda de la palabra «gema» (V86e), que ya toca esos textos.
- **Las dos primeras fotos repetidas.** No tengo la captura de Eric ni las fotos de su viaje, así que no he podido ver cuál de las causas era. Lo he cubierto por las dos posibles: la misma foto guardada dos veces (mismo `storagePath`) o la misma dirección con dos firmas distintas (lo que va tras el «?»). `fotosSinRepetir` deja la primera y quita las demás; se aplica a la tira del Resumen del viaje (probado con una lista con 5 fotos donde la primera estaba dos veces). Si en su viaje las dos fotos son DOS fotos distintas pero parecidas (dos disparos seguidos), esto no las toca (son dos fotos de verdad). Si sigue pasando, necesito saber si en el álbum del viaje salen también dos veces.
- **La comita suelta en «Pedazos nuevos».** 🟡 **No la he podido reproducir.** Probé el resumen del viaje de Roma (3 colecciones) y de Lanzarote (1 colección), con datos de ejemplo y con los identificadores reales de los sitios, y también las 11 colecciones de Roma juntas a 2×: no sale ningún signo suelto debajo de la primera colección. Lo único «suelto» que encontré en el código es un texto interno de la insignia («0/8», el contador del centro) que existe en el dibujo pero no se ve en pantalla; **no lo he tocado** porque no puedo asegurar que sea lo que ve Eric. **Propuesta:** que Eric me mande una captura del iPhone (o diga con qué viaje le sale) y se quita en la V86e/V86f; no quiero quitar a ciegas algo del dibujo de una colección.
- **Escalón nulo.** Como proponía DECISIONES_V86b, `humanizar(g.escalon ?? '')` está protegido (en el Resumen del viaje y, por lo mismo, en el del día): un logro del demo con `escalon: null` ya no rompe el resumen («No se ha podido cargar»). Comprobado con una prueba.

## 6. Pequeñas cosas que hice y que Eric no pidió (para que las sepa)

- Un cambio mínimo en `scripts/destino/_montajeV84.mjs`: acepta la variable `ESCALA` para sacar capturas a 2× (por defecto 1, nada cambia).
- Ninguna otra pieza nueva: el pie, los botones, la tarjeta de sorpresas y el enlace son los de siempre (regla V50).

## Cómo queda en Lanzarote (regla V53)

Todo es común: la prueba comprueba el botón (durante y después), el Resumen del viaje y el del día en Lanzarote y en Roma.

Cosas que he decidido o que dejo a Eric, cada una con mi propuesta.

## 1. «Trozo» y «pedazo» que NO son la mecánica de las colecciones: se quedan
La orden es «en todos los textos que ve el viajero», pero hay textos de los destinos donde la palabra es una palabra normal y no habla de las colecciones. No los he tocado (son datos de rutas de Roma, `data/pipeline_v2/`, y cambiarlos sería inventar el texto):
- `data/pipeline_v2/roma.json`: «Monte Testaccio está hecho literalmente de **trozos** de ánforas romanas» (y la misma frase en otros 4 sitios).
- `data/pipeline_v2/detalle/roma/centro_historico.json`: «ese **trozo** de cielo lleva casi dos mil años…».
- `data/pipeline_v2/detalle/roma/roma_antigua.json`: «el **trozo** de muro que falta», «media Roma se construyó con **pedazos** de este edificio», «**trozos** del mosaico del suelo».

**Mi propuesta:** dejarlos tal cual (una «gema» ahí no tendría sentido: «gemas de ánforas»). La regla de CLAUDE.md lo dice: «un trozo de otro sentido se queda». `pruebaV86e` solo mira el código (`src/`, `server/`, `shared/`) y los datos de logros, sonidos y demos; no los datos de rutas.

## 2. Nombres internos: no se renombran
`'pedazo'` como tipo de logro (lo que se guarda en la base de datos de cada persona), `usePedazosDeParada`, `pedazos` en las respuestas del servidor, `pedazo`/`pedazo_dos`/`pedazo_tres` como id de las tarjetas del estudio de sonidos, los ficheros `pedazo.wav`, etc. Cambiarlos obligaría a migrar datos (y a perder los sonidos que Eric ya guardó). Solo cambia lo que se lee. Una cosa visible que NO cambia: el nombre de los archivos del estudio.

## 3. «Aquí ganas una gema» (con «una», no con «1»)
La etiqueta decía «Aquí ganas 1 pedazo». Como Eric escribió «Aquí ganas una gema», con UNA queda «Aquí ganas **una** gema» y con varias, «Aquí ganas 2 gemas». Lo mismo en la línea de la tarjeta de «¿Qué hago ahora?» («ganas una gema: …»).

## 4. La campana («Te quedan 3 días para reclamar tus 1 sorpresas»)
Arreglado junto con la palabra: el texto programado sale de una función (`textoQuedanDias`, en `server/logros/avisos.js`): «Te quedan 3 días para reclamar **tu 1 sorpresa** de Roma», «tus 2 sorpresas», «tu 1 gema» / «tus 4 gemas» si lo que falta son gemas y no sorpresas, y «Te queda 1 día» (singular). Antes decía siempre «sorpresas», aunque lo que quedara por reclamar fueran gemas. **Los avisos que ya están en la cola con el texto viejo salen como se programaron** (solo existían con «sorpresas»; no he tocado la cola, que es de producción). Si Eric quiere que los ya programados se reescriban, hace falta una pasada por la base de datos (no la he hecho: no toco producción).

## 5. Textos solo de desarrollo
Cambiados también (los pueden ver Eric y Design en las capturas): la etiqueta del escaparate «Tocar una gema dice su nombre» y el aviso de ejemplo «Te quedan 27 días para reclamar tus 7 gemas de Roma» (`src/dev/escaparates/`).

## 6. Dibujos de Design y documentos antiguos
No se tocan los archivos de `docs/diseno/proyecto/` («Colecciones Roma Pedazos.dc.html», los mensajes a Design…): son referencia, no texto de la app. Tampoco los REPASO y DECISIONES de tandas anteriores (son historia). **Mi propuesta:** que Design, cuando haga un dibujo nuevo, use «gema».

## 7. El panel de administrador
No tenía ningún texto con «pedazo» ni «trozo» (las cuentas de colecciones del panel salen con el nombre de la colección). Solo cambian en el panel las tarjetas del estudio de sonidos (que se ven en `/admin`) y los textos del resumen que enseña el panel. Si Eric ve alguna palabra en el panel que no he encontrado, que me diga dónde.

## 8. Pruebas viejas
Actualizadas porque comprobaban la palabra en un texto: pruebaLogros1, pruebaPantallas8b, pruebaV2Hoy, pruebaV3, pruebaV6, pruebaV7, pruebaV37C, pruebaV79_a, pruebaV80_a, pruebaV84 y pruebaVisto8b3 (solo las frases esperadas, sin quitar comprobaciones; las descripciones internas de las pruebas, que no ve nadie, a veces siguen diciendo «pedazo»). Nuevo buscador reutilizable: `scripts/destino/_gemaScan.mjs` (lista las cadenas con «pedazo»/«trozo»).

Cosas que he decidido o que dejo a Eric, cada una con mi propuesta. Sin migración.

## 1. Viaje con varios destinos: la medalla del primero (lo pedía el prompt)
El icono de logros de «Mis viajes» usa la medalla del PRIMER destino del viaje que tenga datos de logros (`iconoDeLogrosDeViaje` en `src/lib/medallaDelViaje.ts`: busca primero `viaje.destino` y después sus ciudades, por nombre sin tildes). **Pendiente de Eric** al hacer los multidestinos. **Mi propuesta:** la medalla más alta de entre sus destinos, o una pastilla «+1» si hay varias.

## 2. «Siguiente: … · a N min» cuenta SIN el GPS
La hoja «Tus logros en…» se abre desde cualquier pestaña, donde no está la ubicación de HOY (es del componente de HOY). Los minutos son los de `trayectoHasta` (la misma función que la caja «A PIE / EN COCHE» de la parada: el tiempo del motor o la distancia entre paradas), contados desde la parada de antes. Si la siguiente con gema no es la siguiente de HOY, se **suman los tramos** de las que quedan por el camino (solo el camino, no las visitas). Resultado: «a 12 min» es lo que HOY dice con el plan, no con tu ubicación de ahora. **Mi propuesta:** dejarlo así; si Eric quiere «desde ti», habría que subir la ubicación de HOY a un almacén compartido (cambio mayor).

## 3. «Hoy llevas N gemas» cuenta una por cada colección
Una gema del Coliseo que suma en 3 colecciones son 3 gemas (coincide con «Aquí ganas 3 gemas» de la parada). Solo con emblemas ganados hoy y ninguna gema, el título dice «Hoy has encontrado 1 emblema» (el prompt no dice qué poner en ese caso). La pastilla «+2» es «las demás cosas de hoy» (gemas y emblemas) además de la última. **Mi propuesta:** si Eric prefiere contar «sitios» en vez de «colecciones», es una línea (`ganadoHoy` en `server/logros/vistas.js`).

## 4. «La última cosa ganada hoy» y empates
Lo último se elige por la hora en que se ganó; si dos gemas se ganaron a la vez (las tres del Coliseo), manda la primera de la lista de colecciones del destino.

## 5. La colección «principal» de una gema en varias colecciones es la primera de la lista del servidor
El prompt dice «la colección principal en grande». Cojo la primera que manda el servidor (en el Coliseo, «Los imprescindibles de Roma»). El dibujo de Design (T3) pone «La Roma de Miguel Ángel» primero porque es otra parada. **Mi propuesta:** si Eric quiere otra regla (la colección que más avanza, la más pequeña…), dímelo; hoy es el orden de los datos de cada destino.

## 6. Sin pantalla grande por colección: la pantalla de gemas se queda UNA vez
Quitada la ronda de «Gemas nuevas» que enseñaba las 3 colecciones una detrás de otra dentro de la misma pantalla. Ahora la ronda saca UNA pantalla con la insignia principal en grande, «3 gemas nuevas» y «También suma en A y B». Las gemas de SITIOS distintos en la misma ronda (dos fotos seguidas) siguen cada una con su insignia, como antes. **Eric pidió «sin pantalla grande extra»**: si prefiere que las gemas no tengan pantalla grande ninguna (solo la hoja pequeña), se quita `PantallaPedazos` de la ronda; lo he dejado porque el prompt dice que las tarjetas de «una sola colección» del estudio se quedan y esa es la pantalla que suena.

## 7. Estudio de sonidos: tarjetas quitadas
- **«Gemas nuevas (dos colecciones a la vez)»** (id `pedazo_dos`)
- **«Gemas nuevas (tres colecciones a la vez)»** (id `pedazo_tres`)
Quitadas del código (`src/lib/sonidos/estudio.ts`, `ejemploEstado.ts`, `animacionDe.ts`) y de los sonidos guardados (`data/sonidos/estudio.json`: sus dos entradas, con los ajustes que Eric guardó). **Los 4 archivos de audio** (`public/sonidos/estudio/pedazo_dos_*.m4a` y `pedazo_tres_*.m4a`) **no los he borrado** (son de Eric): quedan sueltos. **Mi propuesta:** borrarlos si Eric confirma que no los quiere. Si algún día vuelven las tarjetas, las entradas están en el historial de git (commit de la V86f). Las pruebas viejas V36C, V37C, V38B y V38E se han puesto al día (sin esas tarjetas; el estudio pasa de 29 a 27 tarjetas).

## 8. Perfil: el texto «5 días · 49 paradas» baja a dos líneas
Con el icono de logros hay un botón más en la fila de abajo de la tarjeta (que mide el 60 % del ancho: lo fijan las pruebas 10N8/10N9). Para que no se corte, con icono el texto pasa a 13 px y puede ocupar dos líneas. No he cambiado el ancho de la tarjeta.

## 9. Lo que Design dibuja y no he copiado (mandó el prompt)
- H1/H1b/H2 de Design llevan, abajo, las colecciones con «HOY» y el título del bloque oscuro de emblemas en grande («1 de 11 secretos encontrados» en serif). He dejado el rótulo pequeño de siempre («1 DE 11 SECRETOS ENCONTRADOS») porque varias pruebas viejas lo leen; el prompt solo pedía los emblemas al doble y la nota «Sigue buscando».
- T3 de Design pone las tres colecciones con la misma letra; el prompt pide la principal grande y «También suma en…» pequeño: manda el prompt.
- P1 no dibuja el icono de logros (solo el álbum): lo he puesto a la izquierda del álbum, del mismo tamaño y color (38 px, `#F3E6C8`).

## 10. Lo que no he podido comprobar
- Un iPhone de verdad (solo Chrome en modo iPhone de 390×844, demo de logros).
- Ver una cuenta real con medalla en el Perfil (la demo trae Roma en oro y Lanzarote en bronce puestos a mano; el servidor real manda `ciudad` y `sello` en `destinos` desde esta tanda: hay que reiniciar la API).
- `ganadoHoy` con el servidor real (se probó la función pura y con datos reales de Lanzarote; no con una cuenta de Supabase, por la regla de no tocar producción).

## 11. Tanda anterior: lo de la V86d que pidió Eric y no entra aquí
La comita suelta de «Gemas nuevas» y las fotos repetidas del Resumen del viaje no se tocan (la V86d ya las dejó; el prompt de la V86f no las menciona).

Sin migración. Cada decisión con mi propuesta.

## 1. Los dos puntos y la caja del aeropuerto sin vuelo
- El punto del destino es el elegido en RESERVAS o, si no hay, el de siempre del destino (`puntoPorDefecto`; en Roma FCO aunque exista Ciampino). El del origen sale de la ciudad de salida del viaje (BCN, MAD…). **Propuesta:** dejarlo; con dos aeropuertos y ninguno elegido, el de siempre es lo más probable.
- La caja AEROPUERTO sin vuelo usa, por este orden: el tiempo del motor de coche, el de la zona de alojamiento y el del traslado del centro. Dice «Desde el alojamiento» (con hotel), «Desde <zona>» o «Desde el centro» (regla V58). Si no hay ningún tiempo, no sale caja.

## 2. Lanzarote con vuelo: la caja AEROPUERTO
El dibujo VLc pone «35 min · Desde el alojamiento»; la app dice «Devuelve el coche en la T1 · antes de las 17:00» (la hora límite que da el motor). Es un dato real y útil, y no es la caja «Devolver el coche» del dibujo VLc2 (que no se ha añadido). **Propuesta:** dejarlo; si prefieres el dibujo, dímelo.

## 3. Título del bloque de tiempo libre
Sin paradas sigue «Tienes hasta las 16:30 antes de salir al aeropuerto»; con paradas, «Aún te queda tiempo antes de las 16:30» (como el dibujo). El prompt solo cambia el botón. **Propuesta:** unificar al texto del dibujo si quieres.

## 4. Caja «ANTES / TU DÍA» quitada con vuelo
Tu lista (terminal, asiento, ref, salir y aeropuerto) y VLc no la llevan; quité las «N paradas · X primero». **Propuesta:** si la echas de menos, se vuelve a poner como cuarta caja.

## 5. Cabecera de la página
Con la tarjeta, el título de la página es «Último día en <destino>» (antes repetía «Hoy vuelves a casa» cuando el día tenía paradas).

## 6. Sin pase
La versión sin pase (tarjeta oscura con candado) no se ha tocado: es otro diseño (H14b). **Propuesta:** decirme si también debe ser la tarjeta clara.

## 7. pruebaV57
No existe. **Propuesta:** crearla a partir de `capturasV57` en otra tanda, o quitarla de la lista.

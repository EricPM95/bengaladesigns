# Decisiones pendientes de Eric (V82 a V85)

## V82

Todo lo de abajo es lo que NO se ha decidido solo. Cada punto lleva mi propuesta.

### 1. ¿«Roma 2026» o «Roma 2027»? (lo que pidió Eric que mirara)
**Sí: el dibujo de Design dice 2027.** En N1 (los exclusivos del final) y en P3b (la tarjeta con 8 exclusivos), la medalla de Roma lleva «ROMA 2027» escrito. La app no lo copia: dibuja la medalla real, con el año real de la edición (hoy, «Roma 2026»). Propuesta: no hacer nada (es un error del dibujo). Lo mismo con los otros errores que decía el prompt: «Lanzarote 2026» con el dibujo del Probador, las monedas de P1 (dice «2 de 7» con 3 conseguidas), los exclusivos repetidos de P3b y las banderas de otro destino: no se copian; todo sale de lo real.

### 2. Las 7 maravillas y los exclusivos viven DENTRO de «Todos mis logros», sin pantalla aparte
En el dibujo N1 las 7 maravillas y los exclusivos son dos bandas azules de lado a lado al final de la pantalla (con el mismo contenido que P1/P1c y P2/P2b). Las he hecho como esas bandas (`Escaparates.tsx`: `BloqueMaravillas`, `BloqueExclusivos`), sin crear dos pantallas más que repetirían lo mismo. La animación completa de las 7 sale la primera vez que la banda se ve en pantalla (se apunta en el móvil) y las demás veces sale el brillo suave y [Volver a ver]. Propuesta: dejarlo así. Si Eric prefiere una pantalla propia al tocar la banda, es media tanda.

### 3. La vitrina en los exclusivos y las maravillas
El servidor NO deja llevar a la balda de la vitrina un exclusivo ni una maravilla (siempre están en el pedestal y en la balda de exclusivos, solas). Por eso la pastilla de arriba a la derecha de la ficha azul (N2) sale ya en «✓ En tu vitrina» y sin botón (no hay nada que elegir); donde sí se puede elegir (emblemas, logros de viajero, medallas de ciudad y colecciones completas) es el botón de siempre. **Incoherencia que dejo:** el «+» naranja pequeño de las tarjetas de exclusivos (que el prompt dice que se queda) sigue en «+» porque no están en una balda elegida, aunque en la ficha pone «✓ En tu vitrina». Propuesta: cambiar ese «+» de las tarjetas por un ✓ verde (es lo cierto) o quitarlo; lo dejo como estaba hasta que Eric diga.

### 4. Los exclusivos «que aún se pueden ganar»
Solo sale lo que se puede asegurar: **la edición de este año de cada destino que aún no has visitado este año** («Lanzarote 2026 · Visita Lanzarote en 2026 · Hasta el 31 de diciembre»). No salen: ediciones de años pasados, el Probador (se da a mano) ni el fundador ni el pionero, porque no tienen una fecha límite propia que enseñar (el fundador depende de la fecha de alta y del primer viaje de cada cuenta; el pionero de cuántos viajeros haya ya en ese destino). Propuesta: si Eric quiere que salgan también, hace falta decirme su regla visible («Visita X antes de…», «Quedan N plazas»).

### 5. La vitrina «llena»
El prompt dice «con la vitrina llena (3)». Cada balda tiene **4** huecos, y `ElegirHueco` enseña 4. Probado con la balda de logros de viajero llena (4): «Llevar a mi vitrina» abre `ElegirHueco`. Propuesta: dejarlo en 4 (cambiar a 3 toca el servidor y lo guardado de la gente).

### 6. La imagen para compartir la colección
Se dibuja en el navegador (el mismo método que «Compartir un logro»). Dos pegas pequeñas, no comprobadas en un iPhone real: (a) las letras de la imagen salen con la letra de reserva del sistema (serif) en vez de «Instrument Serif», porque una fuente de la web no entra dentro de la imagen; (b) el texto minúsculo de las monedas de las maravillas sale al revés en la imagen (no se lee a ese tamaño). Propuesta: si no gusta, dibujar la imagen con lienzo propio (como la del logro suelto), media tanda.

### 7. «Un solo botón dorado por pantalla»
En «Todos mis logros» hay dos [Presumir de mi colección] (arriba y abajo), como pidió el prompt; no se ven a la vez. En las fichas, el dorado es [Compartir] (o [Entendido] cuando no tienes el logro), uno solo.

### 8. Lo que no se ha tocado
- El visor de piezas de «Mi vitrina» (la pestaña de al lado, `Vitrina.tsx`, que abre una pieza con [Compartir] y [Quitar de mi vitrina]) sigue con su forma propia: el prompt no la nombra.
- Las 84 pruebas mal apuntadas de `_bateria_365.md` y las 21 decisiones de `CHECKLIST_V77_V81.md`: sin tocar.

## V83

Todo lo de abajo está **hecho como propongo** (no hay nada bloqueado), salvo la EXP, que **no se ha puesto** como pedía el prompt.

### 1. La EXP de «La vuelta al mundo» (el prompt dice: proponerla y no ponerla)
`data/logros/exp.json` no tiene `vuelta_al_mundo`, así que el logro **da 0 EXP** hasta que Eric diga. **Propuesta** (la misma escalera que Viajes y Maravillas, con la última como «las siete maravillas»):

| Meta | km | EXP propuesta |
|---|---|---|
| Los primeros mil | 1.000 | 25 |
| Gran recorrido | 5.000 | 100 |
| Un cuarto de vuelta al mundo | 10.000 | 175 |
| Media vuelta al mundo | 20.000 | 350 |
| La vuelta al mundo | 40.075 | 1.000 |

Total 1.650 EXP. Para ponerla: una línea en `exp.json › viajero` (`"vuelta_al_mundo": { "1000": 25, … }`) y quitar `vuelta_al_mundo` de `EXP_POR_DECIDIR` en `pruebaLogros1`. (`pruebaLogros1` tenía un control «todos los logros encendidos tienen su EXP»: lo he dejado pasar solo para este, con esa lista y su comentario.)

### 2. Qué 3 medallas salen en «Mi vitrina» del Perfil
El prompt pide «las REALES de los logros elegidos». Hoy el Perfil mostraba **los 3 últimos que ganaste**; la vitrina de la V82 tiene baldas que se llenan desde «+ Llevar a mi vitrina». **Hecho:** si has elegido logros para tu vitrina, salen **esos** (en el orden de las baldas: viajero, medallas de ciudad, colecciones, emblemas; los 3 primeros). Si **no has elegido nada**, se queda como siempre (los 3 últimos). Así no sale vacía una cuenta con logros que aún no ha elegido. **Propuesta:** dejarlo así. Si prefieres que salga vacía («Elige los logros que quieres presumir») hasta que elija, es cambiar una línea en `resumenDeVitrina` (`server/logros/pantallas/perfil.js`).

### 3. Cuándo se gana cada meta de km
La meta se gana **en el viaje con el que la suma llega a ella** (con la fecha de inicio de ese viaje), igual que «Viajes». El servidor no tiene un reloj que despierte, así que se da **la próxima vez que se calculan los logros** (un Visto, una foto o «volver a calcular»), no el minuto en que empieza el viaje. La tarjeta y la pantalla grande **sí** cuentan al momento (miran los viajes del móvil). **Propuesta:** dejarlo; el hueco entre una cosa y la otra son horas o un día, y evita preguntar a Supabase por nada nuevo. Si quieres que salga la medalla nada más empezar el viaje, habría que llamar a «recalcular» al abrir el Perfil (1 petición más por apertura; lo mido y te lo digo antes).

### 4. «Viaje empezado»
Su primer día es hoy o ya pasó. En el móvil se mira con **la fecha de hoy del móvil**; en el servidor, con la **fecha UTC**. Pueden diferir unas horas a medianoche. Un viaje **sin fechas** no cuenta. **Propuesta:** dejarlo.

### 5. Viajes sin origen, sin destino con coordenadas o compartidos
- Un viaje **muy antiguo sin origen** guardado (o sin ninguna parada con coordenadas reales) **suma 0** (no se inventa). El prompt dice que todo viaje tiene origen; si Eric ve alguno en 0, lo miramos viaje a viaje.
- En un **viaje compartido** se cuenta el origen del viaje (el del dueño, que es el que se guardó). La copia propia de un viaje compartido no cuenta dos veces.
- Con **varios destinos** (Roma y Florencia) se suman origen → Roma → Florencia → origen; en «Tus recorridos» sale «Barcelona → Roma → Florencia».
- Los destinos son el **centro de las paradas** de cada tramo (la misma cuenta del mapa del Perfil). Barcelona → Roma sale 1.718 km (unos 1.720).
- El nombre del origen en «Tus recorridos» es la primera parte del nombre del lugar («Barcelona, España» → «Barcelona»).

### 6. Pasar de la vuelta entera
Con 40.075 km o más, el anillo queda lleno, el texto dice «Has dado la vuelta al mundo entera» y la tarjeta de la siguiente meta dice «Has dado la vuelta al mundo». **No hay más metas.** **Propuesta:** más adelante, «Dos vueltas» (80.150), «Tres vueltas»… si te gusta; hoy no se pide.

### 7. [Compartir] de «La vuelta al mundo»
Hoy comparte un **texto** («He dado el 65 % de la vuelta al mundo con mis viajes: 25.980 km») con el enlace de la app (el menú de compartir del móvil; en el ordenador, lo copia y sale «Enlace copiado»). El dibujo solo pide el botón dorado. **Propuesta:** en otra tanda, una imagen como la tarjeta para presumir de la V82 (la bola y los km). No lo he hecho porque no hay dibujo de esa tarjeta.

### 8. La medalla del logro
El prompt decía «las que ya están dibujadas (`Chapa` guarda sus piezas)», pero en `Chapa` solo estaba el CSS (`VueltaMundo.css`), **no la pieza**. He pasado la de Design (`Piezas/Vuelta Mundo`, la bola con su órbita y su avión, que se llena según los km) con la herramienta de siempre (`dc2tsx`) y la usa `Chapa` para `vuelta_al_mundo`. Las 5 metas se dibujan con 1, 2, 3, 4 y 5 gemas; la última lleva el laurel y la cinta «40.075 KM».

### 9. Sonido (regla de V52: todo lo que se mueve lleva su tarjeta en el estudio)
Añadida la tarjeta **«La vuelta al mundo (sube el número de km)»** en el estudio de sonidos (grupo Logros), con un sonido **provisional** (tics mientras sube el número y un brillo al llegar). Suena al abrir la pantalla (no suena con «reducir movimiento»). La bola que gira y las luces van sin sonido (son ambiente). Eric pone el suyo en el estudio.

### 10. Lo que no he tocado y conviene saber
- **El pasaporte** (tarjeta y pantalla) no se ha tocado, como pedía el prompt.
- **Perfil con los logros apagados** (modo antiguo): lleva la tarjeta de las postales pero **no la de la vuelta al mundo** (su pantalla vive con las pantallas de los logros; un botón que no hace nada no se pinta).
- **Pruebas viejas del Perfil** que hablaban de la bola grande, del «+» de la vitrina o de «Mis viajes» del viajero nuevo (cosas que este prompt cambia a propósito): ver el REPASO para la lista de las que quedan por actualizar. No las he arreglado (el prompt pide no tocar las pruebas viejas).

## V84

1. **[Compartir mi día] no tenía dibujo.** Design solo enseña el botón. He hecho la imagen para compartir copiando la de «Compartir mi viaje» (C2): «MI DÍA» (o «MI DÍA DE AYER»), la ciudad, la medalla que tienes, una línea por cada cosa ganada («3 pedazos nuevos», «2 emblemas ocultos»…) y la fecha, con el pie de siempre. **Propuesta:** dejarla así hasta que Design dibuje la suya. (`imagenDeDia` en `imagen.ts`.)
2. **R3, un día sin nada ganado, ahora SÍ sale** (la V3 decía «si ese día no ganó nada, no sale»; el prompt y el dibujo R3 piden que salga con la medalla, «Hoy no has ganado nada nuevo, pero mañana…» y las fotos). Sale siempre que el día se use (el mismo disparador de antes: la última parada marcada, las 22:00 o la mañana siguiente) y haya una medalla o fotos que enseñar. Si el servidor no contesta y no hay nada que enseñar, se cierra solo. **Propuesta:** dejarlo así; si prefieres que un día en que no se hizo ni una foto ni se marcó nada no salga, se limita a «solo si hubo fotos».
3. **Dos medallas el mismo día (Roma y el Vaticano).** Arriba va la tarjeta grande con la medalla del destino (la que tienes) y, debajo, una tarjeta pequeña por cada OTRA medalla que se movió ese día («Tu medalla del Vaticano, en plata»). El dibujo solo enseña una. **Propuesta:** dejarlo así.
4. **Texto de la medalla.** El prompt dice «sube a oro» solo si ese día subió. Mis textos: si nació ese día, «Tu medalla de Roma, en bronce» (como R1b); si subió, «Tu medalla sube a oro» (por la mañana, «subió a oro»); si ni nació ni subió, «Tu medalla de Roma, en oro»; si aún no hay ninguna, la medalla en gris con «Aún no tienes tu medalla de Roma». Los textos son míos (los del dibujo no valen).
5. **El resumen del viaje ya no lleva la foto grande de portada** (era la pantalla completa de la V79; ahora es la misma hoja que el del día, como pide el prompt). La portada se sigue usando en el Perfil y en el pasaporte. **Propuesta:** dejarlo así.
6. **Cosas del resumen del viaje que el dibujo no enseña y que he mantenido (regla V46):** las tres cifras (paradas, km, fotos), «Te quedan N sorpresas por reclamar» y el enlace «Ver mi viaje» (hace lo mismo que la X). **Propuesta:** quitar «Ver mi viaje» si te parece de más (la X ya cierra); lo demás se queda.
7. **«Más medallas» del viaje** va como una fila más de la misma pieza (con su número y el dibujo de la medalla), solo en destinos con más de una y solo si se ganó en este viaje; en Lanzarote nunca (probado).
8. **Los pedazos, en el viaje:** una tarjeta por colección con su barrita y «Los imprescindibles de Roma · 4 de 8» (si está completa, «· completa»). El número de la fila cuenta los pedazos ganados en el viaje (no las colecciones).
9. **H6 se da por «visto» con la foto de ayer solo si el servidor la acepta** (la regla de la V78: dónde y cuándo se hizo; y solo con pase o día de prueba). Sin pase, o si la foto no vale, ese sitio se queda en la hoja y se pregunta. Cuando se da por visto, la app también lo marca como hecho en la ruta (para que no vuelva a salir como «sin ver»). **Propuesta:** dejarlo así.
10. **Si TODOS los sitios sin marcar tienen foto de ayer, H6 no sale** (no queda nada que preguntar); lo ganado sale por la fila de siempre y después el Resumen de ayer. 
11. **[Los vi: subir mis fotos]** cierra la hoja y abre el selector de la galería del flujo de reclamar (varias fotos a la vez, «Comprobando 12 de 30…»), que es el de V8. **No lo he podido probar en un móvil real** (el selector de archivos es del sistema).
12. **«Lo de ayer también cuenta» (V8) al comprar el pase:** se detecta el paso de «sin pase» a «con pase» mientras el viaje está abierto (`usePasePintable`). Si el servidor corrige en caliente lo que la caché decía («sin» → «con» al abrir la app) también cuenta como compra; está protegido por «una vez al día» y por «solo con paradas ya pasadas en la ruta», así que como mucho sale una vez. **Propuesta:** dejarlo; si ves que sale sin comprar nada, se cambia a mirar el pago de verdad.
13. **Al empezar el día de prueba** V8 sale una vez, solo si el viaje está en sus fechas y ya hay paradas de días anteriores sin su pedazo.
14. **El día de la vuelta nunca tiene Resumen del día** (ya no lo decidía la hoja, solo `esperaLaHoja`): ahora `diaCompleto` y `diaPendienteDeResumen` lo excluyen. Ese día lo cierra el resumen del viaje (V79).
15. **«Por hoy ya está» (H2) no ha cambiado;** H3 («Ayer te quedaron…») ya no sale sola: su cuerpo es el de la lista de «No me dio tiempo».

## V85

1. **Dentro de un país, la flecha de arriba a la izquierda vuelve primero al mapa del mundo** (el prompt solo dice «vuelve»; en PM3 y PM4 la flecha es la misma y no hay otra salida). Con el mundo, la flecha vuelve al pasaporte. También se sale del país alejando con los dedos. Dentro de un país no salen el contador ni «Quitar banderas» (como en PM3 y PM4). **Propuesta:** dejarlo así.
2. **El relieve no es el filtro de Design.** Lo pinto como un sombreado de luz (luz a 225° y 62° de altura, como `feDiffuseLighting`) sobre ruido suave, una sola vez. En mi Chrome de pruebas el filtro del dibujo se pinta como manchas de colores (no de grises), así que no pude compararlo píxel a píxel. La fuerza está en `rasterizar.ts` (`ESCALA` y el `0.7` de la ganancia). **Propuesta:** mira el mapa en el iPhone; si lo quieres más suave o más marcado, se cambia ese número.
3. **Los colores de los países** son los 10 del dibujo (PM2), distintos de los 6 de la bola del pasaporte. **Propuesta:** dejarlos así (el prompt dice «el diseño»); si quieres que la bola y el mapa usen los mismos, se igualan.
4. **De dónde sale el punto de cada destino.** Hoy hay una tabla pequeña en `geometria.ts` (`COORDENADAS_DE_DESTINO`: Roma, Lanzarote y algunas ciudades de ejemplo). Un destino nuevo sin su punto cuenta en el número del país pero **no sale con su banderita al entrar en el país**. **Propuesta:** que cada destino nuevo añada su punto ahí (o, mejor, que lo mande el servidor con el pasaporte en una tanda aparte, sin migración).
5. **Los países «de antes de la app»** (sin viajes) también salen pintados y con su bandera, sin número. **Propuesta:** dejarlo (cuentan en «países»).
6. **Cuánto pesa el detalle extra para el zoom a un país:** nada nuevo. Usa `tierra50` (830 KB sin comprimir, ~270 KB comprimidos), que el pasaporte ya bajaba; aquí se baja con un hueco libre solo al abrir el mapa (más `tierra110`, 33 KB comprimidos, y el trozo del mapa, 23 KB sin comprimir). El arranque de la app no cambia (271,7 KB). En memoria: la imagen del mundo (4096×1616) ocupa ~26 MB y la de detalle, hasta ~19 MB. **Propuesta:** dejarlo así; si en algún iPhone viejo fuera justo, se baja la imagen del mundo a 3072 px.
7. **La flecha de ampliar** es la de PM1 (pastilla crema con borde dorado), no granate. La flecha de volver del mapa sí es granate del pasaporte. **Propuesta:** dejarla como el dibujo; si quieres todo en granate, se cambia.
8. **El Vaticano y los países sin costa en el mapa** (Vaticano, Mónaco…): no se pueden pintar, solo llevan su bandera. En PM4 el Vaticano sale como un destino más junto a Roma. **Propuesta:** dejarlo.
9. **En un móvil en vertical el mapa sale girado también en una tableta o en una ventana de ordenador alta y estrecha** (manda el tamaño de la ventana). **Propuesta:** dejarlo (es lo que pide el prompt: nunca dos giros).

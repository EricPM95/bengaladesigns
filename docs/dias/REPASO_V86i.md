# REPASO V86i (1-dic) — sonidos (nivel, rango, emblema al acercarte y repaso), «La vuelta al mundo» siempre que sume km, «Tu primer día» en cada viaje y simulación de los audios

Capturas en modo iPhone (390×844, demo: no toca Supabase) en `docs/dias/V86i_capturas/`. Sin migración. Decisiones con mi propuesta en `DECISIONES_V86i.md`.

- ✅ **1a. «Subir de nivel» y «Cambio de rango»: cada una con su tarjeta.** Dos tarjetas nuevas en el grupo Logros (`nivel`, `rango`), cada una con la pantalla de verdad al lado (`SubeDeNivel` y `CambioDeRango`, con un nivel de ejemplo) y un sonido provisional sincronizado: **nivel** = tics mientras se llena la barra (0,8 a 2,5 s), un vuuush cuando baja la estrella (3,5 s) y clic y brillo cuando entra el nivel nuevo (3,84 s); **rango** = tres latidos mientras el marco viejo tiembla, un vuuush al darse la vuelta, un estallido con el fogonazo (3 s) y un brillo con el marco nuevo (3,96 s). La app los hace sonar por su cuenta (`ExpHost` pide `nivel` o `rango` según el paso; antes sonaban con el de la barra de EXP). [nivel](V86i_capturas/estudio_nivel_1.jpg) · [rango](V86i_capturas/estudio_rango_1.jpg)
- ✅ **1b. «Emblema oculto al acercarte» (A1 y A2): sonido en bucle.** Dos tarjetas (`oculto_brilla`, vuelta de 4 s: un latido suave y un brillo pequeño; `oculto_mas_cerca`, vuelta de 2,4 s: dos latidos y un brillo más fuerte; DECISIONES §1) con el bloque de HOY de verdad. En la app suena en bucle **mientras el bloque está en pantalla** (`src/lib/sonidos/bucle.ts`: una vuelta tras otra por `sonar`, así respeta el silencio de la app; con la app en segundo plano no suena). **Se para, y el bloque desaparece,** en los cuatro casos pedidos: al ganar el emblema, al salir la hoja grande «¡Aquí se esconde un Emblema Oculto!», con la X y al quitar el bloque (comprobado en HOY real: tras cada caso, 0 vueltas nuevas en 4,6 s). [A1](V86i_capturas/estudio_oculto_brilla_1.jpg) · [A2](V86i_capturas/estudio_oculto_mas_cerca_1.jpg) · [dibujo A1 y A2](V86i_capturas/design_A1_A2.jpg)
- ✅ **1c. La pantalla nueva de «La vuelta al mundo»: su tarjeta** (`vuelta_viaje`): la pantalla de verdad con un viaje de ejemplo que llega a una meta nueva, y su sonido (tics mientras suben los km y un brillo al acabar). [captura](V86i_capturas/estudio_vuelta_viaje_2.jpg)
- 🟡 **1d. El repaso de todo lo que se mueve.** La tabla está más abajo. Las que faltaban y creé con sonido provisional: **aviso de abajo con [Deshacer]**, **aviso de arriba** y **hoja de abajo que sube (Visto, cámara)** (grupo «Sonidos cortos»). 🟡 porque esas tres **aún no suenan en la app** (hay que decidir si enchufarlas, DECISIONES §5) y porque otras (sorteo, exclusivos holográficos, pantallas de mundo…) siguen sin tarjeta a la espera de que decidas cuáles merecen una (DECISIONES §6).
- ✅ **2. «La vuelta al mundo» SIEMPRE que el viaje sume km.** Al cerrar el viaje ([Cerrar mi viaje] o el resumen que sale a las 2 h), justo antes del Resumen del viaje y **una vez por viaje**, sale la pantalla de Design LV1/LV2: la medalla de la meta en la que estás, «+2.450 km · Este viaje», «12.300 km en total», «31 % de la vuelta», la barra que sube **desde el total de antes hasta el nuevo** y [Seguir] (y «Saltar»). Comprobado: primer viaje de **500 km** (sin meta, medalla gris, barra de 0 a 1.000 al 50 %); segundo de **1.500 → 2.000** (barra de 1.000 a 5.000 al 25 %); **meta nueva** (9.850 + 2.450 → «Un cuarto de vuelta al mundo»: la medalla nueva sustituye a la vieja con un destello y la barra vuelve a empezar hacia 20.000 km); **0 km** → no sale y va directo al Resumen. Orden en la fila: vuelta → EXP → Resumen del viaje. Los km salen de los viajes guardados en el móvil (la misma cuenta que el Perfil): **no pregunta nada nuevo a Supabase**. La pantalla de logro de la meta que daba el servidor ya no sale aparte (la sustituye esta; su EXP sí sale). 🟡 pequeño: pasada la primera vuelta (LV2: «Vuelta y media», «Dos vueltas al mundo») la pantalla enseña esas metas pero **no son logro ni dan EXP** (DECISIONES §2). [LV1 app](V86i_capturas/app_LV1_meta_nueva_2.jpg) · [LV2 app](V86i_capturas/app_LV2_vuelta_y_media_1.jpg) · [500 km](V86i_capturas/app_500km_sin_meta_2.jpg) · [dibujo LV1 y LV2](V86i_capturas/design_LV1_LV2.jpg)

  | Dibujo de Design (LV1 y LV2) | La app (LV1, meta nueva) |
  |---|---|
  | <img src="V86i_capturas/design_LV1_LV2.jpg" width="420"> | <img src="V86i_capturas/app_LV1_meta_nueva_2.jpg" width="260"> |
- ✅ **3. «Tu primer día» en CADA viaje.** Sale al empezar el primer día de cada viaje («Tu primer día en Lanzarote»), **una vez por viaje**, guardado **dentro del viaje** (`route.primerDiaVisto`, sin migración, como `excursionesHechas`). Con la pantalla de ahora y «Toca **He terminado**» en vez de «Toca Visto». Comprobado con dos viajes seguidos (Roma y Lanzarote): sale en los dos, una vez en cada uno. Los viajes en marcha que ya lo habían visto con la regla de antes no lo repiten (DECISIONES §7).
- ✅ **4. Los audios, solo simulados** (`node scripts/destino/crearAudiosHistorias.mjs --simular --destino=<d>`; no se ha generado nada ni se ha llamado a ElevenLabs): **Roma 31 historias · 73.572 caracteres (créditos)**; **Lanzarote 13 historias · 27.738**; **los dos: 101.310 créditos**. Peso aproximado a 128 kbps: unos 75-85 MB (Roma) y 28-32 MB (Lanzarote), **estimación mía, no medida**. El script avisa de que **falta `AUDIOS_SECRETO`** (no lo he buscado, como pediste). Propuesta: generar un solo audio de prueba antes (DECISIONES §8).
- ✅ **5. Pruebas.** `pruebaV86i` nueva, `pruebaV86b` (61), `pruebaV83` (92), `pruebaLogros1` (459), `pruebaLogros2` (53) y `pruebaJutrip` (130) en 0 fallos; `npm run build` sin errores. Ver «Qué probé» al final.

**Cómo queda en Lanzarote** (regla V53): todo es común. «Tu primer día» usa el destino del viaje (comprobado: «Tu primer día en Lanzarote» en el segundo viaje de la prueba); «La vuelta al mundo» cuenta km de cualquier destino (la prueba de HOY de Lanzarote y el viaje de Madrid a Roma usan la misma cuenta); los dos bloques del emblema oculto y sus sonidos son iguales en los dos destinos (comprobado en Roma con los sitios del viaje; el juego es de datos de cada destino).

## La tabla del repaso: lo que se mueve en la app y si tiene tarjeta en el estudio

(La hizo un agente de solo lectura buscando `@keyframes`, `animation:` y `sonar(`; marca con «?» lo que no confirmó.)

| Lo que se mueve | Dónde está | ¿Tarjeta? | ¿Suena en la app? |
|---|---|---|---|
| Medallas bronce / plata / oro / diamante | `momentos/pantallas.tsx`, `Reproductor.tsx` | sí (4) | sí |
| Colección completa / Los imprescindibles | `pantallas.tsx` | sí (2) | sí |
| Gema que entra en su círculo | `pantallas.tsx` | sí `pedazo` | sí |
| Emblema (aros) y sus películas / escenas (Roma, Lanzarote, Coliseo) | `EscenaDeEmblema.tsx`, `escenas/*`, `cine*.tsx`, `coliseo.tsx` | sí (3, una por destino) | sí |
| Final de las 7 maravillas / Maravilla nueva (1 y 4) | `FinalSieteMaravillas.tsx`, `pantallas.tsx` | sí (3) | sí |
| País nuevo · Patrimonio · Logro de viajero | `pantallas.tsx` | sí | sí |
| Fuegos | `Fuegos.tsx` | sí `fuegos` | dentro de las pantallas que lo llevan (?) |
| Resumen del día / del viaje | `CuerpoDeResumen.tsx` | sí (2) | sí |
| Tu primer día | `PrimerDia.tsx` | sí | sí |
| Sello del pasaporte | `PasaporteScreen.tsx` | sí `sello` | sí |
| La vuelta al mundo del Perfil | `VueltaAlMundo.tsx` | sí `vuelta_mundo` | sí |
| **La vuelta al mundo al cerrar el viaje (nueva)** | `VueltaDelViaje.tsx` | **sí `vuelta_viaje` (V86i)** | **sí** |
| +EXP y barra | `ExpHost.tsx`, `ExpYNivel.tsx` | sí `exp` | sí |
| **Subir de nivel** | `SubeDeNivel.tsx` | **sí `nivel` (V86i)** | **sí (V86i)** |
| **Cambio de rango** | `CambioDeRango.tsx` | **sí `rango` (V86i)** | **sí (V86i)** |
| Emblema oculto, hoja de llegada | `JuegoCerca.tsx` | sí `oculto` | sí |
| **Emblema oculto al acercarte (A1, A2)** | `JuegoCerca.tsx › TarjetaBrilla` | **sí `oculto_brilla` y `oculto_mas_cerca` (V86i)** | **sí, en bucle (V86i)** |
| Lo ganado que vuela al botón (y su latido) | `Reproductor.tsx`, `vuelo.ts` | sí `vuelo` | sí |
| Precio que vuela a la cartera | `PrecioVuela.tsx` | sí `dinero` | sí |
| [Visto] · campanita del aviso | `LogrosPorVisto.tsx`, `useFranjaStore.ts` | sí (2) | sí |
| Apertura de JUTRIP | (la apertura) | sí | no en la web (lo dice la tarjeta) |
| **Aviso de abajo con [Deshacer]** | `ui/AvisoSobreLaBarra.tsx`, `AvisoDeAbajo.tsx` | **sí `aviso_abajo` (creada en V86i)** | no todavía |
| **Aviso de arriba** | `ui/AvisoArriba.tsx`, `FranjaDeAviso.tsx` | **sí `aviso_arriba` (creada en V86i)** | no todavía |
| **Hojas de abajo que suben (Visto, cámara, Cerca de ti)** | `visto/Hojas.tsx`, `CamaraViaje.tsx` | **sí `hoja_visto` (creada en V86i)** | no todavía |
| Sorteo: billete que brilla y gira | `sorteo/Billete.tsx`, `PaginaDelSorteo.tsx` | **no** | no |
| Exclusivos holográficos (insignias, chapas, logro único) | `dibujos/piezas/ExclusivoHolo…` | **no** (se ven dentro de las tarjetas de logro) | no |
| Pantallas de mundo y de destino (globo, mapa) | `pantallas/mundo/*`, `destino/*` | parcial (solo el sello) | no |
| Hojas de «Todos mis logros» (vitrina, ficha grande) | `pantallas/todos/*` | no | solo «Volver a ver» |
| Pase: aviso y candado con brillo | `pase/AvisoPase.tsx`, `Candado.tsx` | no | no |
| Lista / película del pase | `pase/ListaDelPase.tsx` | no (no hay película grande; ?) | no |
| Pulso de «Ya he llegado» y vuelta | `TarjetaDeLlegada.tsx`, `TarjetaDeVuelta.tsx` | no | no |
| Hoja de avisos de la campana que sube | `layout/NoticesSheet.tsx` | no | no |
| Ondas de «Escuchar» · barra de Reorganizar | `Escuchar.tsx`, `ReorganizarHost.tsx` | no | no |
| Cuestionario del trazo, carga, botón «+», globo de destinos, unirse a un viaje, propuesta enviada, Explorar | varios | no | no |

Las «no» de las últimas filas son movimientos pequeños de interfaz o sin sonido pedido; solo creé tarjeta para los tres candidatos que salen muchas veces. Qué más merece tarjeta, a tu decisión (DECISIONES §6).

## Qué probé y qué no
- **`pruebaV86i`** (nueva, en 0): las tarjetas nuevas del estudio (existen, con partitura, en Logros, sin repetirse), el bucle (repite, se para, respeta el silencio y **se para en los cuatro casos** en HOY de verdad), la vuelta al mundo con **500 km** (sin meta), con **meta nueva** (LV1, LV2) y con **0 km** (en la cuenta y en pantalla), el flujo de cerrar el viaje (una vez por viaje, 0 km directo) y «Tu primer día» en **dos viajes seguidos**.
- `pruebaV86i`: 69 comprobaciones en 0 (las cuatro partes: pura, bucle en HOY, vuelta en pantalla y primer día en dos viajes).
- Pasadas en 0: `pruebaV86b` (61), `pruebaV83` (92), `pruebaLogros1` (459), `pruebaLogros2` (53), `pruebaJutrip` (130), `pruebaV29` (46), `pruebaV30` (532) y `pruebaV38E` (159).
- **Pruebas viejas puestas al día por lo que cambia esta tanda:** `pruebaV86b` (una línea: su comprobación buscaba el texto viejo de `cierreDelViaje.ts`), `pruebaV3` (el orden de la fila ahora lleva `vueltaViaje`), `pruebaV38B`/`V38D`/`V38E` (contaban 31 o 29 tarjetas; ahora son 39, y «las de emblema» no cuentan las de emblema oculto).
- **Siguen en rojo, y ya lo estaban antes de esta tanda** (comprobado contra el código del último commit en una copia aparte): `pruebaV38D` (2: el estallido en el suspense sale 4 veces porque React monta dos veces en desarrollo), `pruebaV38B` (3: los pedazos repetidos de la pantalla; los pines de Explorar), `pruebaV35B_campana` (2: el resumen del día y del viaje no suenan en su comprobación) y, de `pruebaV3`, dos del resumen del día de noche (V86c). No las he arreglado: no son de esta tanda.
- **No pude comprobar:** el sonido de verdad (es provisional y el Chrome de prueba va sin audio: se comprueba qué se pide y cuándo, no cómo suena); un iPhone real; la producción (jutrip.app) hasta después del push.

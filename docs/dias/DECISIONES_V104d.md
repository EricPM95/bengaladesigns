# DECISIONES V104d · El descanso, las propuestas y los textos de las hojas

Diseño: `design_v104.zip` › «Anadir Descanso» (E1, E2 y E3). Capturas a 390 px en `docs/dias/V104d_capturas/` (Roma y Lanzarote, con y sin pase). Prueba: `scripts/destino/pruebaV104d.mjs`.

## 1. La hoja del descanso
- Título **«¿Cómo quieres descansar?»** (antes «Un descanso»), en la hoja de elegir y en la que sale después (`HojasDeDescanso.tsx`).
- Café: **«Tómate un café o un helado. Te enseñamos los sitios abiertos cerca cuando llegues.»** (grupo: «Tomaos un café o un helado. Os enseñamos los sitios abiertos cerca cuando lleguéis.»). Cambiado en `textosCompanero.ts` y en `docs/GUIA_DEL_COMPANERO.md` §4.3 (la guía es la ley). Los cafés se siguen eligiendo después con [Ir].

## 2. Lo que sale después de elegir el descanso (E1, E2, E3)
Una sola hoja, `HojaDespuesDelDescanso` (`HojasDeDescanso.tsx`), con tres casos que decide el pase y si el día cabe:

| | Cabe todo | No cabe |
|---|---|---|
| **Sin pase** | **E1**: «Café de 13:00 a 13:30 · Tu tarde sigue igual, solo 40 min más tarde», «DESPUÉS SIGUES CON» + tarjeta del primer sitio con su foto real, [Descansar de … a …] + [Dejarlo como está] | **E3**: igual con «Tu día acabará sobre las 22:30» y, solo si con el pase habría que mover algo, la tarjeta del pase |
| **Con pase** | **E1** | **E2**: «El resto de tu tarde, 3 h más tarde», tarjetas SOLO de lo que sale del día (3 y «y N más»), franja verde solo si algo de después se queda («Tu entrada de las 18:00 no cambia»), [Descansar y ordenar mi día] (dorado), [Solo añadir el descanso] y «Dejarlo como está» |

- **Sin pase NUNCA cambia nada de día ni se quita nada** (`planearEnHueco({ soloAnadir: true })`: el descanso entra a su hora y lo de después se corre; las reservas con hora fija no se mueven). Con pase, el motor de siempre (V100e/V103j no se tocan): lo que no cabe pasa a otro día o a «Lugares pendientes».
- «**Tu mañana / tarde / noche**»: mañana hasta las 12:00, tarde hasta las 20:00, noche después (`franjaDe`; antes la mañana llegaba hasta las 14:00). El icono de la tarjeta es el del tipo de descanso (taza, cama, árbol, sombrilla).
- **Tres opciones = el dorado, debajo el claro y la salida como texto pequeño** (E2; el dibujo los pone lado a lado, mandan nuestras reglas V53). Con dos (E1, E3) van lado a lado.
- **La tarjeta pequeña del pase (E3)**: solo si estás sin pase (con el cobro apagado el pase cuenta como puesto: nunca sale), solo si con el pase habría que mover algo, y **una vez al día** (se apunta en el móvil, `jutrip:descanso-pase:<viaje>:<fecha>`). Sin consultas, sin sonido (no se mueve nada).
- La regla de los 15 min (V93a) sigue: si ninguna parada cambia más de 15 min y todo cabe, se guarda sin preguntar. Desde HOY («Así queda tu tarde» del calor) el texto de arriba es el que ya traía esa pieza.
- Etiqueta de las tarjetas de E2: «PASA A OTRO DÍA» si todo va a otro día; «VA A LUGARES PENDIENTES» si todo va a pendientes; «SALE DE ESTE DÍA» si hay mezcla (en una ruta sin otro día con hueco, lo que no cabe va a pendientes).
- **Duda para Eric:** el dibujo del café lleva una foto de taza; usamos el icono del tipo de descanso (como pide el prompt).
- Lanzarote: sus huecos son largos, así que un café de 30 min se guarda directamente (cambia menos de 15 min). E1 se ve con 1 h y con 3 h; E2 y E3, con un día que acaba tarde (se mueven las horas 2 h 30 min para la captura).

## 3. Regla para TODA `HojaPropuesta` (hecha en `tarjetasDePropuesta.ts` y `CambiarPlan.tsx`)
- **Un sitio que sigue el mismo día solo a otra hora NO lleva tarjeta**: `tarjetasDePropuesta` ya no devuelve las «corridas» (ni las comidas que solo se corren). La hoja las cuenta en UNA línea gris («Otros 3 sitios cambian de hora, el mismo día.», `corridasDePropuesta` + `lineaDeCorridas`). Siguen con tarjeta: lo que cambia de día, va a pendientes, se quita, entra o cambia de orden/sitio dentro del día.
- **La franja verde nunca nombra lo de ANTES del primer cambio** (`franjaDePropuesta`, y `franjaVerde` de Reorganizar): solo lo de después que se queda («Sigue igual: Timanfaya y 2 más»); si no hay nada así, no sale. En Reorganizar el corte es la hora del primer sitio que cambia (comidas, reservas y sitios más tempranos no se nombran). La franja de una entrada del descanso dice ahora «Tu entrada de las 18:00 no cambia».
- La franja por tarjeta suelta («Sigue igual: el resto de tu {día}», `TarjetaDelSitio` sin `sinFranja`) no se ha tocado: no nombra sitios.
- Pruebas viejas que dependían de esas tarjetas o del texto «Así queda tu tarde», actualizadas: ver el informe (lista abajo).

## 4. «+ Añadir» entre dos paradas y el cuadrito marrón
- Subtítulo de «Añadir parada»: **«Elige un lugar para visitar»**. Fuera el cuadrito de la foto: solo «ENTRE DOS PARADAS» y «Añadir».
- **El cuadrito (`foto` de `HojaOpciones` / `HojaDelMenu`) estaba en estas hojas:**
  1. **«Añadir»** entre dos paradas (`HojaAnadirEnHueco`, con `foto={null}`: siempre el degradado marrón vacío). **Quitado.**
  2. **La hoja de una parada (···)** (`StopMenu`, con `foto={stop.photoUrl || null}`): con foto, su foto; **sin foto, el degradado marrón. Ahora sin foto, sin cuadrito.**
  3. **«¿De qué sitio es esta foto?»** (`CamaraViaje`, `foto={foto.url}`): es la foto que ha hecho el viajero (real); se queda.
  Ninguna otra hoja pasa `foto`. La regla está en la pieza común (`FotoDeLaHoja`, `ui/HojaOpciones.tsx`): **solo se pinta con una foto de verdad** (`null`, vacía o una dirección que no carga: nada); nunca más el degradado. Una hoja nueva con foto lo cumple sola.

## 5. Textos sueltos
- «Cambiar parada»: subtítulo **«Elige otro sitio»** (antes «Elige otro sitio para este hueco»; también en los ejemplos de los comentarios de `HojaOpciones` y `MenuHoja`). Solo el subtítulo.
- Aviso al quitar una parada: **«Eliminado de tu ruta: X»** (con [Deshacer]); también el de quitar con su entrada «solo» (`quitarConEntrada.ts`, es la misma frase). **Sin cambiar** (por si Eric quiere igualarlos): el de un día libre («Quitada del día: X») y el de quitar la parada y su entrada («Quitadas: X y su entrada»).
- **«Abierto siempre» en verde** (`#2B7F45`, el verde de las etiquetas de la ficha) en la tarjeta de la parada de DÍAS (`CardMeta.bien`). **En la ficha** (`StopDetailSheet`): hasta ahora el sitio sin horario no decía nada en su fila de etiquetas (solo «Abierto 24 h» en verde para los 24 h); he añadido la etiqueta **«Abierto siempre» en verde** con el mismo criterio que la tarjeta (`useAbiertoSiempre`). Si Eric solo quería cambiar el color de un texto que ya veía en la ficha, dime y la quito. En HOY, la caja HORARIO sigue diciendo «Abierto» (ya en verde).

## 6. Algo que se mueve al tocar [···]
- **Causa (no era la barra de scroll):** `HojaDelMenu` (`ui/MenuHoja.tsx`) envolvía la hoja en un `<span data-hoja-menu>` normal. La hoja sale por un portal, pero ese `<span>` vacío se quedaba DENTRO de la fila del bloque del descanso (`flex` con `gap-3`): al abrir la hoja aparecía un hijo más en la fila y el hueco de 12 px de más al final empujaba [Ir] y [···] 12 px a la izquierda; al cerrar volvían. Medido en un navegador de escritorio de 800 px: antes 669 → 657 px, ahora 669 → 669.
- **Arreglo en un solo sitio:** el envoltorio es `display: contents` (no ocupa sitio). Vale para todas las hojas de menú que se pintan dentro de una fila con `gap`.
- Comprobado con coordenadas antes/después de abrir la hoja: el bloque del descanso, el menú de una parada y «+ Añadir» (todos 0 elementos movidos). La barra de scroll no cambia al abrir una hoja (`#root` es quien se desliza y su barra no se toca). **No se han tocado los botones flotantes.**

## Consultas a Supabase (V36)
Ninguna nueva: todo se calcula en el móvil con la ruta que ya está cargada. No se ha usado `PERMITIR_SUPABASE_REAL`.

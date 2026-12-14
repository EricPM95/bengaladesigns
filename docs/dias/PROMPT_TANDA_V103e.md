# V103e · La cabecera nueva del día, el día de vuelta y nombres más grandes en DÍAS

Tanda de 3 puntos. Antes de empezar haz `git pull`.
Diseño: `C:\Users\ERIC\Downloads\hoy\design_v103.zip`, páginas «Cabecera del dia» y «Dia de vuelta» (ábrelas con su `support.js` al lado).

Reglas de siempre:
- No abras ni leas ningún archivo `.env*`. Nunca escribas ni enseñes una clave.
- Ninguna prueba toca el Supabase de producción.
- Design es un prototipo: mandan nuestros textos y datos. Un solo botón dorado por pantalla.
- «medalla» y «gema», nunca «sello» (salvo el pasaporte). Fuera solo los nombres de Booking, Civitatis y Stay22 (restaurantes y sitios sí llevan su nombre). Sin palabras con género.
- Todo vale para todos los destinos.
- No quites nada que funcione sin apuntarlo en DECISIONES.
- **Los botones flotantes (la pestaña oscura y el [+] del Perfil) no se mueven ni se rediseñan** salvo lo que diga este prompt.
- Push sin --force. Nada de `git stash`, `git restore` ni `git checkout` de archivos.
- Como mucho 1 Chrome de prueba.
- Si hace falta una migración, para y dímelo.

## 1. La cabecera nueva del día en DÍAS (copia «Cabecera del dia»)
- El título del día y sus cifras van **en UNA tarjeta**: cuadrado de la fecha · título · [···] · plegar; debajo, tres cifras: **paradas · km a pie (Roma) / km en coche (Lanzarote) · de actividad**. Las cifras, de los datos del día (las mismas cuentas de ahora; no se inventan).
- **Orden dentro del día:** cabecera → **vuelo** (solo si ese día lo hay; el bloque del vuelo de siempre, sin cambiarlo) → **hora de salir** → «Mañana» y las paradas.
- **La hora de salir** (el bloque suave del dibujo B): icono del sol saliendo, **«Sal de tu alojamiento a las [8:15]» en una línea** y debajo, en cursiva, «Para disfrutar de tu día sin prisas». Sale con las reglas de la V103d/V103f: solo con alojamiento, en cuartos de hora hacia abajo, nunca el día de llegada ni el de excursión.
- **Día de llegada** (dibujo A): cabecera + vuelo + paradas, sin hora de salir.
- Para todos los destinos. Usa las piezas que ya existen (`CuadradoFecha`, los botones de siempre).

## 2. El día de vuelta sin vuelo (copia «Dia de vuelta»)
- Sustituye el bloque actual «Vuelves a casa / Aún no sabemos a qué hora sale tu vuelo…».
- Cabecera nueva con «Vuelves a casa» y sus tres cifras (paradas · vuelo · libre hasta; «—» mientras no hay vuelo).
- Bloque «Falta tu vuelo de vuelta» con el icono del **avión** (el de los vuelos de RESERVAS, `avion` de `iconos.ts`; nunca la flecha de «Cómo llegar») y [Añadir tu vuelo] (el único dorado), que abre RESERVAS › la hoja «Tu vuelo» en Vuelta.
- Textos exactos:
  - **Sin pase:** «Con él te diremos a qué hora salir hacia el aeropuerto, sin prisas.»
  - **Con pase:** «Con él te diremos a qué hora salir hacia el aeropuerto y, si te da tiempo, te llenamos el día con lo que te queda por ver.»
  - **Los dos:** «¿Aún te queda algo por ver? Añádelo a tu último día.» con [+ Añadir lugares] y [Explorar] (claros).
- **Solo sin pase:** la tarjeta azul noche del pase («Con el Pase Roma: añade tu vuelo y nosotros nos encargamos de darte un día preparado minuto a minuto con lo que te queda por ver.»), con el nombre del pase de su destino, que abre la lista del pase.
- **Mientras el cobro esté apagado** (Edición Cero), la tarjeta del pase no sale (todo está abierto).
- Con el vuelo ya puesto, el día de vuelta como siempre, con la cabecera nueva.

## 3. Nombres de las paradas más grandes en DÍAS
- Hoy, 18 px en el móvil (`TrazoCards.tsx`, `data-nombre-de-parada`, `text-[19px] max-[479px]:text-[18px]`). Pásalos a **22 px en el móvil** (y proporcional en pantallas grandes), dos líneas como mucho y «…» solo si no cabe. Que no se aprieten la duración, el horario ni las etiquetas.

## Comprobar
- Capturas a 390 y 360 px (Roma y Lanzarote: día de llegada, día normal con y sin alojamiento, día de vuelta sin vuelo con y sin pase, y con vuelo) en `docs/dias/V103e_capturas/`.
- `pruebaV103e` en verde, más `pruebaJutrip`, `pruebaV103b`, `pruebaV100_rutas` y `pruebaTandaLL_LZ`.
- Informe punto por punto (✅ / 🟡 / ❌).

Al terminar:
- Haz commit y push (sin --force).
- Cierra los servidores y navegadores de prueba.
- Reinicia el api-server.
- Dame un resumen corto, en palabras sencillas: qué has hecho, qué pruebas pasan y las respuestas que te pido.

**Cuando acabes esta tanda (subida y en verde), sigue tú solo con** `C:\Users\ERIC\Downloads\hoy\PROMPT_V103g_FICHA_DE_PARADA.md` (lleva la batería al final).

No apagues el PC ni programes el apagado.

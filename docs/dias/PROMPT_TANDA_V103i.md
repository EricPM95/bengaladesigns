# V103i · «Tus recuerdos», la cámara de viaje y el aviso de foto

Tanda de 4 puntos. Antes de empezar haz `git pull`.
Diseño: `C:\Users\ERIC\Downloads\hoy\design_v103.zip`, página «Ficha de parada» (apartados «TUS RECUERDOS», «CÁMARA DE VIAJE» y «AVISO DE FOTO»).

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

## Regla nueva (decisión de Eric)
**«Tus recuerdos» ya no da recompensas: solo guarda fotos.** Las gemas y los emblemas se ganan solo en HOY y con la cámara flotante (y con «Reclamar con tus fotos» en los 30 días después del viaje). Apúntalo en las reglas del proyecto.

## 1. «Tus recuerdos» (la hoja que abre el bloque de la ficha)
- Fuera las tarjetas «Hacer una foto / Cambiar la foto» y «Elegir de la galería». Debajo de «Tus fotos», solo las fotos y **un cuadrado con «+»**, que abre **el menú propio del móvil** (en iPhone: Fototeca, Hacer foto, Seleccionar archivo): un selector de imagen sin forzar la cámara. Se puede subir cualquier foto: ya no se comprueba ni el sitio ni la fecha.
- **Quita de aquí que la foto reclame la gema o el emblema** (lo de la V93d, `paradaQueReclama`). Lo ya ganado con fotos de recuerdos se queda.
- **Sin pase:** «Tus fotos · 0/1» con el «+» y la línea «Guarda recuerdos ilimitados con el Pase Roma». Con 1/1: la foto y, en lugar del «+», un cuadrado con candado y «Más fotos con el Pase Roma» (lleva directo a la página del pase). **Con pase:** «Tus fotos · 3», sin límite y el «+» al final. **Con el cobro apagado**, sin límite y sin nada del pase.
- **Borrar:** la foto en grande, como ahora (cruz y [Guardar en mi galería]), con **una papelera al lado de la cruz**. Al tocarla: «¿Borrar esta foto? Se quitará también de tu álbum» [Cancelar] [Borrar] (dentro de la app, nunca el aviso del navegador). **Va en los dos sentidos:** borrada aquí desaparece del álbum, y borrada del álbum desaparece de «Tus recuerdos». Sin pase, al borrarla vuelves a 0/1. Si esa foto dio una gema, la gema se queda.
- El bloque de la ficha («Tus recuerdos · Guarda tus fotos. Las verás también en tu álbum.» [+ Añadir]) se queda igual.

## 2. La hoja «Tu cámara de viaje» nueva (Design › «CÁMARA DE VIAJE» 1-4)
- Arriba, grande: **«Cada foto suma.»** y «Haz una foto en cada parada y gana sus gemas y sus emblemas ocultos.»
- En 1, 2 y 3: «¿Pasaste por un sitio sin hacer la foto? Súbela después desde tu galería y gana su recompensa.» y «Y todas se guardan en tu álbum, día a día.»
- **Sin pase:** la línea con candado «Sin pase, una foto por sitio y solo para tu álbum. Las recompensas, con el Pase Roma.» (lleva al pase). No sale el día gratis. Con el cobro apagado, en su lugar: «Con tu acceso completo, sin límite».
- **Antes del viaje:** «Se activa el 18 de diciembre, cuando empiece tu viaje» (su fecha) + [Entendido].
- **Primera vez durante el viaje:** [Abrir cámara].
- **Después del viaje** (los 30 días del plazo): «¿Te falta algo? Sube tus fotos del viaje y reclámalo.» + «Te quedan 12 días» (los de verdad) + [Subir de la galería] (= «Reclamar con tus fotos»). **Pasado el plazo, la cámara no sale.**
- Dime cómo estaba la cámara después del viaje antes del cambio.

## 3. El aviso al hacer una foto con la cámara (Design › «AVISO DE FOTO» 1-3)
- La foto va **al álbum del viaje y a «Tus recuerdos» de la parada más cercana de ese día** (a menos de 400 m), como ahora.
- **Con parada:** miniatura + «Guardada en Altar de la Patria» + enlace **«Cambiar»**.
- **Sin parada cerca:** miniatura + **«Guardada en tu álbum · Día 2»** (fuera «Guardada en los recuerdos de hoy», que se confunde con HOY) + enlace **«Elegir parada»**.
- **«Cambiar» y «Elegir parada» abren la misma hoja** «¿De qué sitio es esta foto?»: las paradas de ese día de la más cercana a la más lejana de donde se hizo la foto (sin ubicación, en el orden del día), la actual marcada, y al final «Sin parada, solo en el álbum» con el subtítulo **«En tu álbum · Día 2»**. Al elegir, la foto pasa a esa parada (y su recompensa, si la hay, se mira para la nueva parada).
- El aviso **se va solo a los 3 segundos** y sale encima de la pantalla donde estabas al abrir la cámara (el fondo del dibujo es solo de ejemplo).

## 4. Comprobar «Reclamar» con fotos de la galería
- Quien se olvidó de marcar la visita tiene que poder ganar la gema subiendo luego la foto del sitio **desde la cámara flotante** (durante el viaje y en los 30 días después). Compruébalo y dime si funciona.

## Comprobar
- Capturas a 390 px en `docs/dias/V103i_capturas/`: «Tus recuerdos» 0/1, 1/1, con pase, la papelera; la cámara antes, durante, después; el aviso con parada, sin parada y la hoja de elegir.
- `pruebaV103i` en verde, más `pruebaJutrip` y las de fotos, recuerdos, cámara y reclamar que ya existan.
- Informe punto por punto (✅ / 🟡 / ❌) de esta tanda.

**Cuando acabes esta tanda (subida y en verde), sigue tú solo con** `C:\Users\ERIC\Downloads\hoy\PROMPT_V103j_RESERVAS_SIN_PASE.md` (lleva la batería al final).

Al terminar:
- Haz commit y push (sin --force).
- Cierra los servidores y navegadores de prueba.
- Reinicia el api-server.
- Dame un resumen corto, en palabras sencillas: qué has hecho, qué pruebas pasan y las respuestas que te pido.

No apagues el PC ni programes el apagado.

# V103g · La ficha de la parada por dentro (desde las pestañas hacia abajo)

Tanda de 6 puntos. Antes de empezar haz `git pull`.
Diseño: `C:\Users\ERIC\Downloads\hoy\design_v103.zip`, página «Ficha de parada» (ábrela con su `support.js` al lado).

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

## 1. La ficha, desde las pestañas hacia abajo (copia «Ficha de parada»)
- **Hasta «Tus recuerdos» NO se toca nada** (foto, nombre, horario, duración, corazón, recuerdos).
- **Desde las pestañas (Resumen · Entradas · Tips · Logros) hacia abajo**, como el dibujo. En Resumen, en este orden:
  - **la tarjeta destacada con la comilla**: ahí va **nuestro consejo** del sitio (hoy el primer párrafo, el grande con la letra de revista; p. ej. en los Vaticanos «Siete kilómetros de arte… Tómatelo con calma… Dentro de la Capilla no se pueden hacer fotos»). Su etiqueta es **«NUESTRO CONSEJO»**; solo si el consejo habla de la hora o del momento de ir, **«EL MEJOR MOMENTO»** (dime en qué sitios lo pones);
  - **la descripción del sitio** (hoy el segundo párrafo, el pequeño) con la **letra normal del texto y la letra capital** al principio. Ya no hay dos párrafos que compiten con tamaño y letra distintos;
  - «Qué vas a ver», la lista numerada;
  - «Por qué te lo recomendamos»;
  - «Por el camino», solo si el sitio tiene ese dato;
  - «Horario», con su nota de la tasa o de la entrada si la hay, y «Los horarios pueden cambiar…»;
  - «Cómo llegar» (punto 2).
- **Todo sale de NUESTROS datos de cada sitio.** Un apartado sin datos no sale; **nunca se inventa un texto** ni se copia el del dibujo (el de Trevi es de ejemplo). Si el dibujo pide un dato que no tenemos (por ejemplo «El mejor momento» o «Por el camino»), dime en qué sitios falta y no lo rellenes.
- Las pestañas Entradas, Tips y Logros, con el mismo estilo que Resumen.
- Para todos los destinos (Roma y Lanzarote, con su «Dónde aparcar» en Lanzarote), y también en la ficha de EXPLORAR si es la misma pieza.

## 2. «Cómo llegar»: cada línea de metro con SU color
- La línea de metro va en un círculo o cuadradito **con el color oficial de su línea** (Roma: A naranja, B azul, C verde; si un destino nuevo tiene metro, sus colores en sus datos) y la estación al lado; los autobuses, como pastillas grises con su número. Como el dibujo.
- Los colores, de la web oficial del transporte de cada ciudad; apúntala en DECISIONES. Lanzarote no tiene metro: sin línea de colores.

## 3. Fuera la franja «Por dentro · N min» de debajo de las pestañas
- Ejemplo: Museos Vaticanos y Capilla Sixtina enseña «Por dentro 150 min» justo debajo de las pestañas, y ya sale arriba, debajo del título (el horario y el tiempo recomendado, 2 h 30). **Quitar esa franja en TODOS los sitios.**

## 4. La pestaña Entradas con su icono, en frambuesa
- En la fila de pestañas, «Entradas» lleva el **icono de la entrada en frambuesa** (el mismo color del icono rosa de la entrada de la tarjeta en DÍAS), con su número, como el dibujo.

## 5. Entradas: el idioma con su banderita
- En cada entrada o actividad de la pestaña Entradas (y donde salga la misma tarjeta), el idioma ya no va como texto («ES»): va **la bandera del idioma** (español → España, inglés → Reino Unido, italiano → Italia…), con la duración al lado y «desde 79 €» a la derecha, como el dibujo «Entradas · el idioma con banderita». Varios idiomas: sus banderas en fila (como mucho 3 y «+2»). Sin idioma en los datos, sin bandera.
- Usa la pieza de banderas que ya existe (`FlagIcon`).

## 6. La entrada por dentro (Design «Ficha de parada» › «ENTRADAS · AL ABRIR LA RESERVA»)
- Al tocar una entrada o actividad de la pestaña Entradas se abre su detalle como el dibujo: nota y opiniones, «DESDE 79 €», el nombre, la duración con la bandera del idioma, **«INCLUYE»** (lista), **«PUNTO DE ENCUENTRO»** (dirección, línea de metro con su color como en el punto 2, [Ver mapa]), **«Cancelación gratis · Hasta 24 h antes»** y **«Reserva rápida · Hasta 2 h antes»**, el botón **[Ver horas y reservar]** (el único dorado) y «¿Ya la tienes? Añádela».
- **Todo de los datos de la actividad que ya tenemos** (los del socio). Lo que no esté en los datos, no sale; nunca se inventa.
- **Se queda, como está hoy, el bloque verde «TE RECOMENDAMOS · Sábado 19 · 15:30 · Encaja después de Altar de la Patria»**, justo **encima** de [Ver horas y reservar]. El dibujo no lo enseña, pero no se quita (regla: nunca se quita algo que funciona porque no salga en un dibujo).
- **La línea de disponibilidad** («El viernes 18 no quedan plazas · Mira otros días al reservar») **solo si tenemos ese dato de verdad** para la fecha del viaje; si no lo tenemos, no sale y dímelo.
- El nombre del socio no sale en los textos del viajero (regla de siempre: Booking, Civitatis y Stay22).

## Comprobar
- Capturas a 390 px de la ficha de la Fontana de Trevi, los Museos Vaticanos, el Coliseo y una parada de Lanzarote, en `docs/dias/V103g_capturas/`.
- `pruebaV103g` en verde, más `pruebaJutrip` y las de la ficha que ya existan.
- Informe punto por punto (✅ / 🟡 / ❌) de esta tanda.

**Cuando acabes esta tanda (subida y en verde), sigue tú solo con** `C:\Users\ERIC\Downloads\hoy\PROMPT_V103h_FICHA_ENTRADAS_Y_LOGROS.md`.

Al terminar:
- Haz commit y push (sin --force).
- Cierra los servidores y navegadores de prueba.
- Reinicia el api-server.
- Dame un resumen corto, en palabras sencillas: qué has hecho, qué pruebas pasan y las respuestas que te pido.

No apagues el PC ni programes el apagado.

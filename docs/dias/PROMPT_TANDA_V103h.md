# V103h · Ficha de la parada: el Free Tour en Entradas, la pestaña Logros y los candados

Tanda de 4 puntos. Antes de empezar haz `git pull`.
Diseño: `C:\Users\ERIC\Downloads\hoy\design_v103.zip`, página «Ficha de parada» (la versión nueva: sustituye a la que tuvieras; ábrela con su `support.js` al lado).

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

## 1. Entradas: el Free Tour como una entrada más (Design › «ENTRADAS · FREE TOUR GRATIS»)
- En los sitios que se ven dentro del Free Tour, su tarjeta tiene **la misma forma que una entrada**: foto, el nombre real del tour (de los datos), nota y opiniones (solo si las tenemos), la bandera del idioma, «2 h 30» y, donde va el precio, **«Gratis» en verde**. Debajo, «¿Ya la tienes? Añádela» (abre la hoja del Free Tour para poner día y hora). Al tocar la tarjeta, lo que hoy hace «Ver el Free Tour».
- **Orden:** si el sitio tiene su propio contenido de entradas (p. ej. Fontana de Trevi: «No necesitas entrada» y «Bajar junto al agua · 2 €»), la tarjeta del Free Tour va **abajo del todo**. Si no tiene nada más, sale sola.
- **La pestaña «Entradas» sale SIEMPRE en los sitios del Free Tour**, aunque no tengan entradas propias (hoy Piazza Navona no la tiene). Su número cuenta también el Free Tour.
- Todos los destinos con Free Tour.

## 2. La pestaña Logros (Design, al final: «LOGROS · SIN PASE», «… · UNA GEMA YA GANADA», «… · CON PASE», «AL TOCAR UNA COLECCIÓN»)
- **Cuatro momentos de la misma pantalla:** sin pase («+1 gema» y la tarjeta del pase); sin pase con una gema ya ganada (p. ej. del día gratis: «✓ Ya la tienes», «1 DE 8», y la tarjeta del pase); con pase (sin tarjeta, «Marca la visita al llegar y las gemas son tuyas»). **Mientras el cobro esté apagado, la tarjeta del pase no sale.**
- **Al tocar una colección** se abre **la misma pantalla de la colección en grande que desde el botón flotante de logros** (una sola pantalla, sin copias): «Lo conseguido» y «Lo que falta». La pieza del sitio desde el que la abres lleva la pastilla **«Estás aquí»** (desde el Panteón, el Panteón; desde el Coliseo, el Coliseo).
- **Debajo del nombre de esa pieza, una de estas 6 líneas** (Design «Estás aquí» 1-6), según el plan real:
  1. La parada es hoy (con pase o en el día gratis): «Ganas esta gema hoy».
  2. Es otro día del viaje: «La ganas el sábado 19» (su día y fecha).
  3. No está en tu ruta: «Añádelo a tu ruta para ganarla» + [+ Añadir] discreto (no dorado).
  4. Sin pase (fuera del día gratis): candado + «Gánala con el Pase Roma» (lleva a la página del pase).
  5. Ya la tienes: check verde en la foto + «✓ Conseguida el sábado 19 de diciembre» en verde.
  6. Después del viaje: «Para la próxima vez», en gris.
- La pastilla «Estás aquí» es siempre igual. **Nunca se dice «hoy» si no es verdad.**

## 3. Fuera la hoja «Desbloquéalo con el Pase …» en TODOS los candados
- Hoy, al tocar un candado (una colección, la historia ya gastada, la segunda foto…), sale una hoja de abajo «Desbloquéalo con el Pase Roma» con [Ver el Pase Roma]. **Se quita en todos los sitios:** el candado abre **directamente la página del pase de ese destino** («Todo lo que incluye tu Pase Roma»), siempre igual, vengas de donde vengas.
- **El porqué va en el propio botón.** La barra de escuchar ya gastada, como el dibujo «ESCUCHAR HISTORIA · YA USASTE LA DE PRUEBA»: «Escuchar historia», «Ya has escuchado tu historia de prueba · 1/1», debajo «Todas las historias, con el Pase Lanzarote» (el de su destino) y el candado.
- Dime en el informe la lista de sitios donde salía esa hoja y que todos van ya directos.
- (La página del pase se rediseñará más adelante con Design: ahora usa la de siempre.)

## 4. «Tus logros en Roma»: la última tarjeta sale cortada
- Captura de Eric (iPhone, Safari, sin pase, antes del viaje): la última tarjeta «Los logros vienen con el Pase Roma» se queda cortada abajo.
- Que el final de la pantalla deje hueco para la barra del navegador y la zona segura del iPhone, y que la última tarjeta se vea entera al bajar del todo.
- Revisa lo mismo en las demás pantallas completas de logros (Todos mis logros, Mi colección, ficha de logro) y en las hojas largas. Dime cuáles fallaban.

## Comprobar
- Capturas a 390 px en `docs/dias/V103h_capturas/`: Entradas de Piazza Navona y de la Fontana de Trevi; la pestaña Logros (sin pase, con una gema, con pase); la colección abierta desde el Panteón con las 6 líneas; un candado que va directo al pase; el final de «Tus logros en Roma».
- `pruebaV103h` en verde, más `pruebaJutrip` y las de la ficha y logros que ya existan.
- Informe punto por punto (✅ / 🟡 / ❌) de esta tanda.

**Cuando acabes esta tanda (subida y en verde), sigue tú solo con** `C:\Users\ERIC\Downloads\hoy\PROMPT_V103i_RECUERDOS_Y_CAMARA.md`.

Al terminar:
- Haz commit y push (sin --force).
- Cierra los servidores y navegadores de prueba.
- Reinicia el api-server.
- Dame un resumen corto, en palabras sencillas: qué has hecho, qué pruebas pasan y las respuestas que te pido.

No apagues el PC ni programes el apagado.

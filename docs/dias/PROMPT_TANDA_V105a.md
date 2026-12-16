# V105a · Hojas del alojamiento y del vuelo (con escalas)

Tanda de 4 puntos. Es la primera de 4 tandas seguidas (V105a, V105b, V105c, V105d) y al final la batería.
Diseños: `C:\\Users\\ERIC\\Downloads\\hoy\\design_v105.zip` (páginas de Claude Design). Antes de empezar haz `git pull`. Todo vale para TODOS los destinos (Roma y Lanzarote).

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

## 1. Hoja «Tu alojamiento» (Design «Hoja alojamiento» A sin pase y B con pase)
- Sin pase: «¿Dónde te alojas?» (zona) y «Dirección del hotel» como campos normales, iguales que «Nombre del hotel», con un candado pequeño dentro a la derecha. Al tocarlos, a la página del pase.
- Debajo, la tarjeta oscura con UNA frase seguida, tal cual el dibujo: «Con el Pase Roma, tu ruta empieza en tu hotel, te decimos a qué hora salir cada día y podrás volver a tu alojamiento en un toque.» (el nombre del pase, el del destino).
- Lo demás igual: [Buscar alojamiento], Precio con moneda, [Guardar el alojamiento] (el único dorado).
- Con pase (y con el cobro apagado): los mismos campos, sin candado y sin la tarjeta oscura (dibujo B).

## 2. «Sal de tu alojamiento a las…» es solo del pase
- Sin pase el alojamiento solo tiene nombre y precio: esa línea **no sale nunca sin pase** (corrige lo de la V103f).
- Con pase y sin dirección ni zona: en la ficha del alojamiento, «Añade la dirección y te diremos a qué hora salir cada día».

## 3. Hoja «Tu vuelo» (Design «Vuelo con escala», página «Vuelo directo o con escala», A ida directo y B ida con escala; mira también D)
- Arriba, pestañas **Ida | Vuelta**. Debajo, la tarjeta «Vuelo de ida» con el interruptor **Directo / Con escala**, y «Día de llegada».
- **Con escala**, de arriba abajo como se vuela:
  - «Vuelo 1 · Desde Barcelona»: sale vacío salvo «Sale de» (la ciudad de origen del viaje). «Llega a» con el texto gris «¿Dónde haces escala?». El título pasa a «Barcelona → Milán» al escribir. **Nunca los tres puntos «…»** en el título.
  - El «Sale de» de cada vuelo siguiente se rellena solo con el «Llega a» del anterior (en gris) y cambia si se cambia aquel. Con 2 o más escalas, igual en cadena.
  - «Último vuelo · Llegas a Roma» al final, **sin papelera**. Cada escala con la papelera roja de siempre (`PapeleraRoja`).
  - Aerolínea y nº de vuelo en cada vuelo, opcionales (también en directo, que hoy no los tiene).
  - Solo es obligatoria la hora de llegada del último vuelo. La app ordena los vuelos por hora y avisa si las horas no cuadran.
  - Al volver a «Directo», el último vuelo pasa a ser el directo y las escalas se guardan hasta [Guardar].
- **La Vuelta igual**, al revés: el primer vuelo sale del aeropuerto del destino y el último llega a casa.
- Fuera los textos viejos de la escala («¿Tu vuelo de ida hace escala? Lo de arriba es el último tramo…» y «Los tramos de abajo van ANTES…»).
- Sin pase, la línea bajo «Llega a las» («Con el Pase Roma, adaptamos tu primer y tu último día a tus vuelos») va en la **misma tarjeta oscura** que la del alojamiento.
- Lo demás se queda: «¿Cuánto ha costado en total?» debajo, y [Guardar el vuelo].

## 4. Vuelo guardado en RESERVAS (Design «Vuelo con escala» › E)
- Tarjeta **blanca con borde**, como la del Precio: «IDA · 1 ESCALA», horas grandes de principio a fin, «Escala en Milán · 1 h 30 min». Con 2: «2 escalas · Milán y Múnich». «+1» junto a la hora si se llega al día siguiente.
- **Cerrada al guardar.** Al tocarla se abre: cada vuelo en su caja crema con su «+ Añade tu tarjeta de embarque»; si ya tiene documento, el QR dorado en la fila de ese vuelo.
- Sin QR arriba en el vuelo con escala (cada vuelo lleva su tarjeta). El vuelo directo, con su QR arriba como hoy.

Al terminar esta tanda: commit y push (sin --force), apunta lo decidido en `docs/dias/DECISIONES_V105a.md`, capturas a 390 px en `docs/dias/V105a_capturas/`, y **sigue con la siguiente tanda sin esperar**. No apagues el PC todavía.

# V104g · El transporte entre paradas (regla final) y dos arreglos de DÍAS

Tanda de 5 puntos.
Diseño del punto 5: `C:\\Users\\ERIC\\Downloads\\hoy\\design_v104g.zip` (página «Maravilla en el destino», caso C). Antes de empezar haz `git pull`. Corrige parte de la V104a. Vale para TODOS los destinos (Lanzarote va en coche: comprueba que no cambia nada allí).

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

## 1. El transporte entre dos paradas: la regla final de Eric
- **Menos de 15 min andando:** solo andando (como ahora).
- **15 min o más y hay metro, bus o tranvía: se enseña SIEMPRE en la línea**, tarde más o menos que andar (hay gente que lo coge para descansar).
- **21 min o más andando y hay transporte público que tarde menos que andar: el transporte va DELANTE** (por defecto): «🚇 A · 18 min · o 🚶 50 min» (caso real: Free Tour → Museos Vaticanos, hoy sale «🚶 50 min» y el Metro A de 18 min escondido en la hoja).
- Si el transporte tarda más que andar, va **detrás**: «🚶 17 min · o 🚌 64 · 20 min».
- **FUERA EL TAXI entre paradas:** ni en la línea ni en la hoja, en DÍAS y en HOY. Los tramos escritos en los datos como taxi (Roma tenía 54) pasan a andar o a transporte público (usa los datos de transporte que ya hay; no inventes líneas). **El taxi del aeropuerto en «Llegada a…» se queda.**
- Si el viajero elige otra cosa en la hoja, se queda lo que elija (como ahora).

## 2. FALLO: los números de las paradas desordenados
- En un día de Roma (captura de Eric) salen en este orden: **1** Free Tour por Roma, **3** Museos Vaticanos, **2** Coliseo. El número tiene que seguir el orden en que salen en el día.
- Averigua por qué (¿después de colocar una reserva sin pase, V103j?) y arréglalo para todos los casos (reservas, mover, arrastrar, descanso). Dime la causa.

## 3. Hueco grande en DÍAS
- Entre el bloque del vuelo («Llegada · Añade tu vuelo») y «MAÑANA» queda un hueco mucho mayor que entre los demás bloques. Iguálalo.

## 4. Orden fijo de «Actividades» en la página de Roma
- Hoy se ordenan por las opiniones de cada enlace guardado y salen Free Tour, Panteón, Coliseo, Foro, Vaticano… (el Coliseo y el Vaticano demasiado abajo).
- Pon el orden propio de Roma (el que ya admite \`ordenarActividades\` / \`orden_actividades\`): **Coliseo → Museos Vaticanos → Free Tour → Panteón → Galería Borghese → Castillo de Sant'Angelo**, y detrás lo demás como ahora. Sin repetir: el Foro va con el Coliseo (es la misma entrada).
- Lanzarote, como está. Cuando tengamos la API real de Civitatis, el orden saldrá de su ranking: déjalo apuntado en DECISIONES.

## 5. «Lo que te puedes llevar» como bloque aparte (Design «Maravilla en el destino» › C)
- En la página del destino, la sección pasa a ser un **bloque de otro color** (crema dorado, con su borde y sus brillos) que se separa de lo de arriba, para que se vea y destaque: «✦ CONSÍGUELO VIAJANDO ✦», el título, las medallas, la maravilla y las colecciones, todo dentro.
- **Solo cambia el fondo y el marco del bloque. Lo de DENTRO NO SE TOCA (Eric): las medallas, la maravilla, las colecciones y sus tamaños, exactamente como están ahora** (con los arreglos de la V104f). En el dibujo las fotos y piezas salen como huecos: no se copian. Todos los destinos (Lanzarote, sin maravilla).

## Comprobar
- Capturas a 390 px en `docs/dias/V104g_capturas/`: el caso Free Tour → Vaticanos, un trayecto de 15-20 min con bus, uno de menos de 15, y el día con los números en orden.
- `pruebaV100_rutas` (Roma y Lanzarote), las de lo tocado y `pruebaJutrip`.
- Informe punto por punto (✅ / 🟡 / ❌).


Al terminar:
- Haz commit y push (sin --force).
- Cierra los servidores y navegadores de prueba.
- Reinicia el api-server.
- Dame un resumen corto, en palabras sencillas: qué has hecho, qué pruebas pasan y las respuestas que te pido.

No apagues el PC ni programes el apagado.

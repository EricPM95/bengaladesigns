Hola. TANDA V96: LOS EXCLUSIVOS. Tanda corta, **con pruebas**. Este prompt acaba con «reinicia el api-server»: si no te llega hasta ahí, dímelo antes de empezar.

**Antes de empezar:** la V95d tiene que estar acabada y subida.

**Como siempre:**
- nota `_estado_v96.md` en la rama `estado` (con push) al empezar y cada 30 minutos;
- 2 agentes como mucho, **1 Chrome**, un servidor;
- **no apagues el PC ni programes el apagado**;
- ninguna prueba toca el Supabase de producción;
- nunca escribas ni enseñes una clave, ni abras ni leas los archivos `.env*`;
- nunca `git stash`, `git restore` ni `git checkout` de archivos;
- **solo se cambia lo que se dice aquí:** nada que funcione se quita, y nada se inventa (CLAUDE.md);
- **si hace falta una migración de Supabase, para antes de crearla y díselo a Eric** (haz el resto y no subas esa parte);
- **CLAUDE.md, V36:** toda consulta nueva a Supabase dice cada cuánto se hace y cuánto baja; el panel cuenta en la base de datos. Pasa `pruebaV36`.

**Dibujos:** `exclusivos.zip` (en Descargas › `hoy`): es el proyecto de Design entero y más nuevo. Descomprímelo en `docs/diseno/proyecto/`, encima, sin borrar. La página es **«Emblemas Exclusivos»** (y sus piezas «Exclusivo …» en `Piezas`). Si el dibujo no coincide con este prompt, manda este prompt.

**En el REPASO, una línea por cada punto con ✅, 🟡 o ❌ y por qué.**

## 1. Los nombres y los números (solo textos; los id internos no cambian)
- **`probador` → «Edición Cero»**, línea «Probaste JUTRIP antes que nadie», con **su número «Nº 07 / 50»** (el orden en que se dio; sale grande en el dibujo).
- **`pionero` → «Primeras huellas · {destino}»** («Primeras huellas · Roma»), línea «Entre los primeros en pisar Roma», con **su número «37 / 100»** (el orden de llegada que ya guarda la app). Sin género.
- **`fundador` → «Viajero fundador»**, línea «Estuviste aquí desde el primer año», **sin número** («AÑO 1» en el dibujo).
- **`edicion_anio` → «Roma 2027»** (el destino y el año), línea «La edición del año».
- Ningún texto del viajero dice «Pionero», «Probador», «Conquistador» ni «KM 0».

## 2. Los dibujos, la animación y las fichas
- **Los dibujos nuevos** de «Emblemas Exclusivos» sustituyen a los de `ExclusivoHolo` en toda la app (vitrina, «Todos mis logros», resumen, mapa de logros con su trofeo quieto). En «Primeras huellas», cada destino con su silueta (Roma: los imprescindibles; Lanzarote: Timanfaya, Cueva de los Verdes y Jardín de Cactus); un destino nuevo añade la suya (apúntalo en CLAUDE.md).
- **Al ganarlo, la animación «Se forman por partes»** (la pieza se construye trozo a trozo), y [Volver a ver]. **En el Panel › Logros y sonidos › Sonidos (el estudio), una tarjeta por cada exclusivo** (Viajero fundador, Edición Cero, Primeras huellas y la edición del año), con su animación en el móvil del dibujo y su sonido provisional (regla V52), para que Eric elija el de cada uno. Si ya había una tarjeta de los exclusivos holográficos, se sustituye por estas cuatro.
- **Las fichas en grande F1 a F5**, como el dibujo: «Conseguido» (solo la fecha), «Nº» (solo Edición Cero y Primeras huellas), «Destino» (solo los de destino), «Edición» (solo el del año) y «Solo para». **Sin «Se puede ganar» ni «Hasta el 31 dic 2027»** (Eric: la ficha solo la ve quien ya lo tiene). Sin «Usar como mi título». [Compartir] dorado y [Volver a ver].

## 3. El Panel: pestaña «Exclusivos» (en «Logros y sonidos»)
Cuatro tarjetas: **Viajero fundador**, **Edición Cero**, **Primeras huellas** (una sola para todos los destinos) y **La edición del año** (una sola para todos los destinos). En cada una:
- **Un interruptor «Se puede ganar»** (encendido / apagado). En Primeras huellas y en la del año vale para todos los destinos a la vez. Si para guardarlo hace falta una tabla o columna nueva, **para y díselo a Eric**.
- **La lista de quién lo tiene, por orden** (1, 2, 3…): nombre o correo, fecha y su número; en las de destino, con el destino.
- En **Edición Cero**, el botón para darlo por correo (el «Dar Probador» de Herramientas pasa aquí; en Herramientas no queda duplicado).
- Abajo de la pestaña, **la clasificación: quién tiene más exclusivos**, de más a menos.

## 4. Pruebas
- **Escribe `pruebaV96`:** los nombres y números nuevos; ningún texto viejo; la ficha de cada uno sin «Se puede ganar»; las 4 tarjetas del estudio de sonidos, cada una con su animación; la pestaña del Panel con las 4 tarjetas, el interruptor apagado impide ganarlo, la lista por orden y la clasificación; dar Edición Cero por correo pone el siguiente número.
- **Pásalas en 0 fallos:** `pruebaV96`, `pruebaV82`, `pruebaV95b`, `pruebaV36`, `pruebaLogros1`, `pruebaLogros2` y `pruebaJutrip`. `npm run build` sin errores.
- **El REPASO, corto:** capturas en modo iPhone de las fichas F1 a F5, de la animación (3 momentos) y de la pestaña del Panel.

**Si alguna prueba sigue en rojo, NO hagas push: para y explícamelo.** Cuando acabe, con las pruebas en 0 fallos, git status limpio y nada privado, haz push de main a origin, sin --force. Después comprueba en producción (jutrip.app), en modo iPhone, que carga. Si falla, no hagas push y explícalo. **No apagues el PC.** Al final, reinicia el api-server.

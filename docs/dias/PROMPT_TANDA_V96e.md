Hola. TANDA V96e: «TODOS MIS LOGROS» Y «PRESUMIR DE MI COLECCIÓN». Corta, con pruebas. Este prompt acaba con «reinicia el api-server»: si no te llega hasta ahí, dímelo antes de empezar.

**Como siempre:**
- nota `_estado_v96e.md` en la rama `estado` (con push) al empezar y cada 30 minutos;
- 2 agentes como mucho, **1 Chrome**, un servidor;
- **no apagues el PC ni programes el apagado**;
- ninguna prueba toca el Supabase de producción;
- nunca escribas ni enseñes una clave, ni abras ni leas los archivos `.env*`;
- nunca `git stash`, `git restore` ni `git checkout` de archivos;
- **solo se cambia lo que se dice aquí:** nada que funcione se quita sin apuntarlo en DECISIONES, y nada se inventa (CLAUDE.md);
- **si hace falta una migración de Supabase, para antes de crearla y díselo a Eric** (haz el resto y no subas esa parte).

**En el REPASO, una línea por cada punto con ✅, 🟡 o ❌ y por qué.**

**Empieza por el punto 0.** **Dibujos:** el `TODO_IGUAL` más nuevo, página «Todos mis logros nuevo»: N1 (la parte de abajo), N5 y N6 (sitios únicos) y P3, P3b y P3c (presumir). Si el dibujo no coincide con este prompt, manda este prompt.

## 0. URGENTE: [Volver a ver] de un exclusivo deja la app bloqueada (Eric, 7-dic, en su iPhone)
En «Todos mis logros» › Exclusivos, Eric tocó «Roma 2026», se abrió su ficha en grande y pulsó [Volver a ver]: **sonó la animación, pero no se vio** (salía el Perfil detrás) y, al acabar, **no se podía tocar nada** salvo el menú de abajo; tuvo que cerrar la app. Además, **la animación no era la nueva de Design** («Se forman por partes», V96).
- Averigua por qué la pantalla de la animación no se ve y se queda encima sin dejar tocar (¿una capa invisible que no se cierra? CLAUDE.md, P2b: `capasSeguras`). Arréglalo de raíz y comprueba [Volver a ver] en TODOS los tipos de ficha (exclusivos, colecciones, medallas, emblemas, maravillas, sitios únicos, Dorados).
- Comprueba qué animación sale en cada exclusivo, también al ganarlo. Sospecha: «Roma 2026» es una edición que ya no vale (la V96b la quita) y por eso usa la pieza vieja; pero [Volver a ver] de Roma 2027, Primeras huellas, Edición Cero y Viajero fundador tiene que hacer la animación nueva. Dilo en DECISIONES.
- **Eric lo comprobó también con «Primeras huellas · Roma» (que sí vale):** [Volver a ver] saca la pantalla genérica de logro (fondo marrón con rayos, la etiqueta **«LOGRO DE VIAJERO»** y el emblema quieto), **no la animación de Design «Se forman por partes»**. Arréglalo para los 4 exclusivos, al ganarlos y al [Volver a ver]: su animación de Design, la etiqueta **«EXCLUSIVO»** y **el fondo azul noche** de su ficha (el de la ficha en grande), nunca el marrón.
- **En la ficha en grande, el emblema también se mueve, como en Design:** se balancea despacio de un lado a otro y sus luces y brillos se mueven (los exclusivos y cualquier logro que Design dibujó así). Con «reducir movimiento», quieto. **La regla: como lo tenga Design.** Si Design lo dibujó con movimiento, se mueve; si lo dibujó quieto, quieto.
- **Cuando acaba la animación, el emblema sigue vivo:** con sus luces y brillos que se mueven (el holográfico), como en todos los sitios donde sale de icono. Como en Design: si allí se mueve, aquí también (las imágenes quietas del mapa de logros, V95b, son aparte).
- En las pruebas: [Volver a ver] de cada tipo de ficha se ve, suena una vez y, al acabar, se puede tocar todo; los exclusivos, con su animación, «EXCLUSIVO» y el fondo azul; en la ficha en grande, el emblema se balancea y brilla.

## 1. Los Dorados (Eric)
- **Fuera de la página principal** de «Todos mis logros»: ahí no salen nunca.
- **Dentro de cada destino** (Todos mis logros › Roma, › Lanzarote, y «Tus logros en…»), el bloque de los Dorados que ya está abajo **se oculta hasta encontrar el primero**. Hasta entonces nadie sabe que existen.
- **No cuentan para el porcentaje del destino** (el 100 % es lo de siempre). La colección oculta, igual: secreta hasta tener los 5.

## 2. Todas las piezas del mismo tamaño
En las filas de «Logros de viajero» (y en toda lista de logros), las piezas de otro formato (las cuatro estaciones, los 12 meses…) ocupan **lo mismo que las demás**: misma altura, mismo hueco, el nombre a la misma altura. Cada una conserva su forma.

## 3. La parte de abajo (N1)
- Las 7 maravillas, los sitios únicos y los exclusivos en **una sola zona azul noche seguida**, sin franjas crema entre ellas.
- **Exclusivos:** el título «Solo se consiguen una vez», con los nombres y dibujos de la V96 (nunca «Roma 2026» ni «Pionero»).
- **Sitios únicos:** solo los **conseguidos**, por país (el nombre del país centrado, **sin «1 de 3»**), tres por pantalla; el título «Sitios únicos · 3» (**sin «de 15»**). **Si no hay ninguno, la sección no sale.** Con un botón **[Ver todos ›]** que abre la N5 a pantalla completa (todos los conseguidos, por país, sin «X de Y»); al tocar uno, su ficha en grande (N6).

## 4. «Presumir de mi colección» (P3, P3b, P3c)
- **A pantalla completa, vertical 9:16**, con la cruz arriba a la derecha (sin la flecha) y [Compartir mi colección] dentro, abajo.
- Arriba «ERIC · TODOS A BORDO», **«20 logros» grande**, los emblemas **de 2 en 2 y grandes (4 como mucho)**, «7 meses en JUTRIP» (desde el alta: meses, o «2 años y 3 meses») y «6 viajes · 3 países · 12.480 km recorridos» (los km, de `shared/logros/kilometros.js`; nunca otra cuenta), los cuatro números y «JUTRIP».
- **Los 4 huecos se editan:** cada emblema con su «−» para quitarlo; el hueco vacío con su «+», que abre la lista de **los logros conseguidos** para elegir uno (hoja de ELEGIR de la V93a). Al abrir por primera vez, vienen rellenos: los 4 primeros de la vitrina o, si está vacía, los más especiales (exclusivos, maravillas, medallas de grado más alto). **Se guarda la elección** (en el mismo JSON de la vitrina, sin migración).
- **La imagen que se comparte, limpia (P3c):** sin «+», sin «−», sin huecos, sin la cruz ni el botón. Con 3, **centrados** (el tercero en el centro, no a la izquierda); con 1 o 2, también centrados.

## 5. Pruebas
`pruebaV96e` (los Dorados ocultos hasta el primero y fuera de la página principal; el porcentaje sin Dorados; las piezas del mismo tamaño; sitios únicos solo conseguidos, sin sección con 0, [Ver todos] y la ficha; presumir: quitar, añadir, se guarda, y la imagen limpia con 3 centrados), `pruebaV82`, `pruebaV95a`, `pruebaV96` y `pruebaJutrip` en 0 fallos; `npm run build` sin errores. En el REPASO, capturas en modo iPhone de N1, N5, P3 y la imagen compartida.

**Si alguna prueba sigue en rojo, NO hagas push: para y explícamelo.** Cuando acabe, con las pruebas en 0 fallos, git status limpio y nada privado, haz push de main a origin, sin --force. Después comprueba en producción (jutrip.app), en modo iPhone, que carga. **No apagues el PC.** Al final, reinicia el api-server.

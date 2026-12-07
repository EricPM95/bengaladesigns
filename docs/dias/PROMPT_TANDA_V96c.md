Hola. TANDA V96c: EL PERFIL. Corta, con pruebas. Este prompt acaba con «reinicia el api-server»: si no te llega hasta ahí, dímelo antes de empezar.

**Como siempre:**
- nota `_estado_v96c.md` en la rama `estado` (con push) al empezar y cada 30 minutos;
- 2 agentes como mucho, **1 Chrome**, un servidor;
- **no apagues el PC ni programes el apagado**;
- ninguna prueba toca el Supabase de producción;
- nunca escribas ni enseñes una clave, ni abras ni leas los archivos `.env*`;
- nunca `git stash`, `git restore` ni `git checkout` de archivos;
- **solo se cambia lo que se dice aquí:** nada que funcione se quita sin apuntarlo en DECISIONES, y nada se inventa (CLAUDE.md);
- **si hace falta una migración de Supabase, para antes de crearla y díselo a Eric** (haz el resto y no subas esa parte).

**En el REPASO, una línea por cada punto con ✅, 🟡 o ❌ y por qué.**

**Dibujos:** el `TODO_IGUAL` más nuevo de Descargas (descomprímelo en `docs/diseno/proyecto/`, encima, sin borrar): página «Perfil Vuelta Mundo», PV1.

## 1. El [+] vuelve a flotar
El [+] del Perfil vuelve a FLOTAR, sin la franja que le pusiste en la V93c (Eric: «parece un bloque»). Para que no tape nada, deja un hueco al final del Perfil: al bajar del todo, lo último queda por encima del botón. Apúntalo en DECISIONES.

## 2. La tarjeta «Mis logros» (PV1)
Entre «Mis viajes» y «Mi vitrina»: el título con su flecha y la fila de números (medallas · colecciones · emblemas · exclusivos), sacados de la MISMA cuenta que «Todos mis logros» (`numerosDeColeccion`, V82; nunca otra). Al tocarla, abre «Todos mis logros». **Sin nivel ni EXP** (ya están en la tarjeta de arriba). La colección oculta de los Dorados no cuenta hasta conseguirla.

## 3. «Mi vitrina», solo para mirar
Fuera el botón «19 logros ›». **Al tocar una pieza, su ficha en grande** (la de siempre según su tipo: `FichaGrande`, `FichaAzul`, `FichaHoja` o la de los exclusivos de la V96), con su título, cuándo se consiguió, [Compartir] y [Volver a ver]. Hoy no hace nada (regla V69).

## 4. Pruebas
`pruebaV96c` (el [+] sin franja y sin tapar lo último; «Mis logros» con los mismos números que «Todos mis logros» y abre esa pantalla; la vitrina sin el botón y cada tipo de pieza abre su ficha), `pruebaV82`, `pruebaV86b`, `pruebaV93c` y `pruebaJutrip` en 0 fallos; `npm run build` sin errores. En el REPASO, captura del Perfil en modo iPhone.

**Si alguna prueba sigue en rojo, NO hagas push: para y explícamelo.** Cuando acabe, con las pruebas en 0 fallos, git status limpio y nada privado, haz push de main a origin, sin --force. Después comprueba en producción (jutrip.app), en modo iPhone, que carga. **No apagues el PC.** Al final, reinicia el api-server.

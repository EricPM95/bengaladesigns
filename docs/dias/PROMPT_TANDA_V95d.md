Hola. TANDA V95d, corta y con pruebas. Este prompt acaba con «reinicia el api-server»: si no te llega hasta ahí, dímelo antes de empezar.

**Antes de empezar:** la V95c tiene que estar acabada y subida.

**Como siempre:**
- nota `_estado_v95d.md` en la rama `estado` (con push) al empezar y cada 30 minutos;
- 1 Chrome, un servidor;
- **no apagues el PC ni programes el apagado**;
- ninguna prueba toca el Supabase de producción;
- nunca escribas ni enseñes una clave, ni abras ni leas los archivos `.env*`;
- nunca `git stash`, `git restore` ni `git checkout` de archivos;
- **si hace falta una migración de Supabase, para antes de crearla y díselo a Eric.**

## 1. «Dorado de prueba» (solo administrador)
Con el «Modo viajes de prueba» encendido, en el panel o en HOY, un botón **«Poner un Dorado de prueba aquí cerca»** que crea UN Dorado falso a unos 300 m de la ubicación real del móvil, guardado solo en ese móvil (sin migración), con el nombre «Dorado de prueba», un texto de prueba y sin colección.
- Funciona **exactamente igual que los de verdad**: la tarjeta, los metros, el sonido, la cruz y [Deshacer], [¡Lo tengo delante!], se gana solo a ~25 m con buena precisión y sale la pantalla de encontrado con [Seguir]. En cualquier ciudad y con cualquier viaje.
- Opción **«a 2 km, en coche»** para probar el modo coche ([¡Lo hemos visto al pasar!] a menos de 100 m y ganarlo solo a 30 m).
- Un segundo botón lo quita. **Nunca cuenta** para logros, EXP ni totales, y ningún viajero lo ve.

## 2. Pruebas
- **Escribe `pruebaV95d`:** el Dorado de prueba sale, se gana y no suma nada; solo lo ve un administrador con el modo de pruebas; en coche, el botón del copiloto.
- **Pásalas en 0 fallos:** `pruebaV95d`, `pruebaV95a`, `pruebaV95b` y `pruebaJutrip`. `npm run build` sin errores.

**Si alguna prueba sigue en rojo, NO hagas push: para y explícamelo.** Cuando acabe, con las pruebas en 0 fallos, git status limpio y nada privado, haz push de main a origin, sin --force. Después comprueba en producción (jutrip.app), en modo iPhone, que carga. **No apagues el PC.** Al final, reinicia el api-server.

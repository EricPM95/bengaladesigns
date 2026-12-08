Hola. TANDA V97a: LOS LOGROS, SOLO CUANDO TOCA (las dudas de la V96d, decididas por Eric). Con pruebas. Este prompt acaba con «reinicia el api-server»: si no te llega hasta ahí, dímelo antes de empezar.

**Como siempre:** nota `_estado_v97a.md` en la rama `estado` (con push) al empezar y cada 30 minutos; 1 Chrome; **no apagues el PC**; ninguna prueba toca producción; nunca `.env*`; nunca `git stash`/`restore`/`checkout` de archivos; **si hace falta una migración, para antes de crearla y díselo a Eric** (haz el resto y sigue).

**En el REPASO, una línea por cada punto con ✅, 🟡 o ❌ y por qué. Actualiza `docs/dias/LOGROS_COMO_SE_GANAN.md` con todo lo que cambie.**

1. **Logros de viaje** («Viajes», «con quién», «Escapada», «Gran viaje», «Nunca es la última vez», «Tres viajes en un año»): **solo viajes acabados y con al menos 3 paradas vistas**.
2. **«Estar allí»** (país, destino, capital, patrimonio, maravilla, viajes): un «Visto» solo cuenta con **la ubicación cerca o una foto válida**, igual que la gema.
3. **Primeras huellas: las cuentas de administrador y sus hechos del modo de pruebas NO cuentan** ni ocupan número. Usa tu esbozo `PROPUESTA_V96d_pionero.sql`: déjalo como migración lista en `docs/dias/` con su `COMPROBAR_`, **sin aplicarla** (la aplica Eric), y que el código funcione igual antes y después de aplicarla.
4. **El modo de pruebas no da** Viajero fundador, la edición del año ni Primeras huellas.
5. **«Como en casa en…»:** el escalón, **por destino y en proporción a sus sitios** (no 50 fijos): apunta en DECISIONES cuántos sitios pide en Roma y en Lanzarote con tu propuesta (Eric lo revisa).
6. **Madrugador:** fotos **desde las 5:00** hasta antes de las 8:00.
7. **Excursiones a otro lugar** (Florencia, Pompeya…): las mismas reglas que siempre: **durante la excursión, ubicación cerca o foto; después, foto con la fecha de la excursión** (dentro del viaje y del plazo de 30 días); nunca una fecha futura; con **pase o día de prueba de HOY**.
8. **La vuelta al mundo:** los km de un viaje solo cuentan con **al menos 3 paradas vistas** (que se vea que se usó la app y HOY).
9. Lo que hoy no se puede ganar porque solo hay 2 destinos: **nada** (Eric tendrá todos los destinos antes del lanzamiento).
10. **El [+] del Perfil, centrado** (como está): apúntalo en DECISIONES (el dibujo PV1 lo pone a la derecha; manda Eric).

**Pruebas:** `pruebaV97a` con un caso por cada punto del 1 al 8 (que se gana cuando toca y que NO se gana cuando no); `pruebaV96d`, `pruebaLogros1`, `pruebaLogros2`, `pruebaV82`, `pruebaV83` y `pruebaJutrip` en 0 fallos; `npm run build` sin errores.

**Si alguna prueba sigue en rojo, NO hagas push: para y explícamelo.** Cuando acabe, con las pruebas en 0 fallos, git status limpio y nada privado, haz push de main a origin, sin --force. Después comprueba en producción (jutrip.app), en modo iPhone, que carga. **No apagues el PC.** Al final, reinicia el api-server.

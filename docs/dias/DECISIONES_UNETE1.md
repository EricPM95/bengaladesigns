# DECISIONES UNETE1 · La página jutrip.app/unete y sus dos apartados del Panel

## Lo que Eric tiene que hacer (UNA migración por pegar)
Pegar **`docs/dias/MIGRACION_UNETE1.sql`** entera en el SQL Editor de Supabase (se puede repetir sin problema) y después **`docs/dias/COMPROBAR_UNETE1.sql`**: tiene que decir «Aplicada». **No está en `supabase/migrations` a propósito** (así no se aplica sola).
Hasta que se pegue, en producción `/api/unete` da un error limpio (503): la página dice «No se ha podido enviar. Prueba otra vez en un momento.» y no se rompe nada; los dos apartados del Panel dicen «falta pegar la migración UNETE1».

## La tabla `inscripciones`
- Columnas: las pedidas (`id`, `creado_en`, `tipo`, `nombre`, `correo`, `destino`, `destinos text[]`, `otro_destino`, `ida`, `vuelta`, `movil`, `pais`, `con_quien`, `como`, `comentario`, `cuando`, `origen`, `estado` (por defecto «pendiente»), `fuera_de_fechas`, `notas`) y tres más: `actualizado_en`, **`prioridad` (boolean) y `viene_de` (el id de su fila de Edición Cero)**: es lo mínimo para la «prioridad» de la lista de espera.
- **Único por (`correo`, `tipo`)**, con el correo siempre en minúsculas (lo exige la propia tabla). Repetir = `upsert`: actualiza los datos y **no toca** el estado, las notas ni la prioridad. El mismo correo puede estar una vez en «cero» y otra en «lista».
- **RLS activada y SIN ninguna regla**, y `revoke all` a `public`, `anon` y `authenticated`: nadie de fuera puede leerla ni escribirla. Solo el servidor (clave de servicio), por funciones `inscripcion*` (`security definer`, solo `service_role`).
- Los contadores y los filtros se calculan **en la base** (funciones), no se baja la tabla: la lista baja 50 filas por página; el resumen, una fila de ~3 KB; el CSV, hasta 5.000 filas y solo al pulsar el botón. Cada consulta nueva lleva su comentario de «cada cuánto y cuánto baja» (V36).
- **«Empezar de cero» NO aplica**: la tabla no apunta a ninguna cuenta (no lleva `user_id`; son personas que todavía no tienen la app). **Eric, confírmalo.** (Si algún día alguien se apunta y luego crea cuenta, se podría borrar su fila por correo a petición, pero eso es otra decisión.)

## `/api/unete` (server/unete.js)
Pública (sin sesión). Valida en el servidor: tipo `cero` o `lista`; correo con forma de correo; `privacidad === true`; el campo trampa `web` (si trae algo, responde «ok» y **no guarda**, ni cuenta para el límite); límite sencillo por IP (**8 envíos cada 10 minutos**, en memoria de cada instancia; en Vercel cada instancia lleva su cuenta: frena a un robot pesado, no es una barrera absoluta); longitudes máximas en todo y cuerpo de 30 KB como mucho; `fuera_de_fechas = true` si la ida de «cero» no está entre el 15-ene y el 20-feb de 2027. No se manda ningún correo.
- Para «cero» exige nombre, correo, destino, ida y vuelta (fechas reales, año 2026-2030, vuelta no antes que la ida), móvil (iPhone/Android) y país; para «lista» solo nombre, correo y privacidad (todo lo demás es opcional, como en la página).
- **Duda (no la he cambiado):** la página dice «Fuera de las fechas de Edición Cero: entrarías en la lista de espera con prioridad». Tal como se pidió, quien manda «cero» fuera de fechas se queda en «cero» con la marca «Fuera de fechas»; **no se crea sola su fila de lista**. Eric decide: o lo hace él con [Pasar a lista de espera], o lo automatizo.

## La página `/unete`
- `public/unete/index.html` = `unete.html` de Eric **tal cual**; solo cambia el cuerpo de `enviarJutrip` (un `fetch` POST a `/api/unete` con `{ tipo, ...datos }`; devuelve `true` si el servidor dijo `ok`, `false` si no). La prueba compara el archivo con el original (copia en `docs/dias/UNETE_original.html`) y falla si cambia algo fuera de ese cuerpo.
- En Vercel: regla `/unete` → `/unete/index.html` en `vercel.json` (no hay ninguna regla que mande todo a la app, así que no cae en React; `/api/*` sigue yendo a `api/index.js`). En desarrollo, un pequeño plugin de `vite.config.ts` hace lo mismo (`/unete` y `/unete/?r=…`).
- El origen sale de `?r=` (en minúsculas, solo letras, números, `_` y `-`).

## El Panel
- Dos apartados nuevos del menú, **«Edición Cero»** y **«Lista de espera»** (`/admin/edicioncero`, `/admin/listaespera`), solo administradores: las seis rutas `/api/admin/inscripciones*` pasan por el mismo guardián (401 sin sesión, 403 si no es administrador).
- Edición Cero: ordenada por fecha de ida; filtros (destino, mes, semana, móvil, país, cómo nos conoció, origen, estado, fuera de fechas), buscador, contadores (apuntados, elegidos X/50, Android —objetivo 25 o más—, iPhone, elegidos por destino), estado y notas por fila, [Pasar a lista de espera] (crea su fila de lista con prioridad; a un «elegido» no se le pasa: hay que cambiarle el estado antes) y [Exportar CSV].
- Lista de espera: filtros (destino que le gustaría, «otro destino», cuándo viaja, móvil, cómo nos conoció, origen, prioridad), contadores (total, con prioridad, por destino y «otro destino» con la lista de lo que escriben, juntando «Kioto» y «kioto»), marca «Prioridad» y [Exportar CSV].
- **CSV:** escapa comillas, comas y saltos de línea; **prefija `'` a las celdas que empiezan por `= + - @`** (y tabulador o retorno), lleva BOM para que Excel lea las tildes, y trae hasta 5.000 filas: si hay más, el botón avisa («el CSV lleva solo las primeras 5.000»).
- **Pasar a lista de espera:** la fila de lista lleva el destino de Edición Cero en `destinos`, su móvil, cómo nos conoció y origen; `cuando` = «Enero-marzo 2027» si su ida es antes de abril; si esa persona ya estaba en la lista, se le pone prioridad y se juntan los destinos sin perder lo que escribió.
- Cambio hecho en dos pruebas viejas: `pruebaV33` y `pruebaV35A` comprueban el menú entero y ahora incluyen los dos apartados nuevos (entre «Usuarios» y «Logros y sonidos»).

## Respuestas de Eric (7-dic)
- «Empezar de cero» NO aplica a la tabla `inscripciones` (no apunta a una cuenta): confirmado.
- Los «Fuera de fechas» se quedan en Edición Cero con su marca; Eric los pasa a mano con «Pasar a lista de espera». No se automatiza.

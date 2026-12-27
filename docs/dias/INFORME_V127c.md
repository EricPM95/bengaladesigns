# Informe V127c · El eco, quedarse sin viajes, puntito ámbar y entradas como los vuelos

No hay migración. No se usó el interruptor del Supabase real.

## 1. INVESTIGAR: «ALI ha quitado 6 sitios de Roma»
- 👀 HECHO SIN VER CON DOS APARATOS — Causa probable (no la he podido reproducir: haría falta el Supabase de verdad y dos cuentas). El cambio de fechas se guardaba en dos veces (primero las fechas nuevas, luego la ruta rehecha) y cualquier aparato abierto podía guardar, sin que nadie lo tocara, lo que tuviera en pantalla. No he localizado la línea exacta que quitó esos 6 sitios en el ordenador de ALI.
- 👀 — «NADA cambia la ruta del grupo sin que alguien lo pida»: un aparato que solo recibe ya no guarda hasta que su persona toca algo.
- 👀 — «Un cambio de fechas debe llegar entero»: se guarda una sola vez, con la ruta rehecha.
- ✅ HECHO — El aviso de un cambio de fechas solo dice que han cambiado las fechas.
- 👀 — «Tu propio cambio nunca te vuelve como aviso de otro»: es consecuencia de lo de arriba.
- ❓ DUDA — ¿Puedes repetir el caso (cambiar las fechas con el ordenador de ALI abierto) y decirme si vuelve a salir?

## 2. Si te quedas sin viajes, vas a tu Perfil
- ✅ HECHO — Si borran el viaje abierto o te quitan y no queda ninguno: a tu Perfil.
- ✅ HECHO — Si quedan otros: se abre el siguiente y el Perfil con «Mis viajes».
- 👀 — Si lo borraron con tu app cerrada, al abrirla también va al Perfil.
- 👀 — Móvil y ordenador: es el mismo código; sin mirar en un aparato real.

## 3. «Llegada y vuelta» a medias
- ✅ HECHO — Nada puesto: rojo, como antes.
- ✅ HECHO — Solo la ida o solo la vuelta: punto y texto en ámbar.
- ✅ HECHO — Las dos: el check dorado, sin tocar.

## 4. Entradas como los vuelos, y Lanzarote
- ✅ HECHO — La papelera grande pregunta [Solo la mía] / [Para todos]; con «Recomendar», solo lo tuyo.
- ✅ HECHO — [Solo la mía]: sales de la visita con tu entrada y tu parte del precio.
- ✅ HECHO — Se borra al momento con [Deshacer]; fuera la hoja de confirmar.
- ✅ HECHO — La papelera de cada fila sigue quitando solo el papel.
- ✅ HECHO — Teguise y el Castillo de Santa Bárbara van juntos.
- ❓ DUDA — Con «Recomendar», «la mía» quita solo tu papel (no puedes cambiar quién va en la reserva del grupo). ¿Vale así?

## Pruebas
`tsc` y `npm run build` sin errores · `pruebaV127c` 0 fallos (Roma y Lanzarote, nuestra ruta y «la hago yo») · `pruebaDestinos` 215/0.

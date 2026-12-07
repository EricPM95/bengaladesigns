# DECISIONES V96b · La edición del año, un solo destino por año

## Migraciones de Supabase que harían falta
**Ninguna.** El destino de cada año se guarda en `app_config` (la tabla de la 0020), clave `edicion_del_anio`, un JSON como `{ "2027": "roma", "2028": "lanzarote" }`. Un año con `null` = ese año no hay edición. No hay tabla nueva, así que `empezar_de_cero` no cambia.

## A) La edición del año
- **Qué se quitó:** hasta ahora el motor daba «{destino} {año}» a cualquiera que viajara a CUALQUIER destino con logros en cualquier año (Roma 2027, Lanzarote 2027, Roma 2028…). Ahora, al calcular lo que gana cada persona (`calcularCon`, `server/logros/servicio.js`), una edición nueva solo se da si el destino es el elegido para ese año (`sinExclusivosApagados` + `edicionesDelAnio`, `server/logros/exclusivos.js`). El motor puro (`calcular`) no se ha tocado; el filtro va encima.
- **Por defecto:** 2027 = Roma (`EDICION_POR_DEFECTO`). Los años sin elegir no dan edición a nadie.
- **Quien ya la tenía de otro destino se queda con ella:** el filtro solo quita lo NUEVO; lo ya guardado nunca se borra ni se oculta del cálculo de esa persona. El Panel cuenta esas ediciones («N personas tienen una edición de 2027 de otro destino… se conservan»).
- **Cuántas hay de Lanzarote (u otro destino) ya dadas:** no se puede saber desde aquí sin tocar producción (ninguna prueba toca producción). Las cuenta el propio Panel al abrir la pestaña (tarjeta «La edición del año», línea naranja bajo cada año). En los datos de pruebas del repositorio no hay ninguna dada de verdad.
- **Memoria:** el servidor guarda el destino de cada año 5 minutos (1 lectura de ~40 bytes por instancia); al cambiarlo desde el Panel se refresca al momento en esa instancia (en otras, hasta 5 min).
- **Selector (diseño):** copia el selector «DESTINO» de la pestaña Logros (pastillas azul noche la elegida, blancas con borde las demás) más «Ninguno»; los años que salen son 2027 (o el año actual si es mayor) y los dos siguientes, más los que ya tengan algo guardado. Lista por año.
- **Dibujo:** la edición de un año que no sea Roma sigue usando `ExclusivoHolo` hasta que Design dibuje otra (duda ya apuntada en DECISIONES_V96).

## B) pruebaV36_cliente: qué fallaba
Lo sencillo: **no fallaba la app ni había una consulta que bajara de más: fallaba cómo se lanzaba la prueba.**
- Esta prueba solo vale con el Vite «estable de pruebas» (`scripts/destino/_vite_estable.config.mjs`), que le da a la app un Supabase de MENTIRA. Ese Vite lo arranca la batería (`bateriaParalela`) o a mano con `node node_modules/vite/bin/vite.js --port 5173 --strictPort --config scripts/destino/_vite_estable.config.mjs`.
- En la parte 2 y en la subida de la V96 la pasé contra el Vite normal de desarrollo (el que lleva las claves de verdad). Con ese Vite la app hablaba con otra dirección de Supabase, el Chrome de la prueba no contestaba a esas peticiones, y de ahí los tres fallos: «HOY no abre el viaje», «la barra de abajo sin pestañas» y «el viaje no se guarda» (no llegaba ningún guardado a la «nube» de mentira).
- Además, una pasada anterior cortada por tiempo dejó un candado viejo (`.chrome.lock`) que hacía esperar 15 minutos sin decir nada.
- **Resultado con el Vite estable:** 33 comprobaciones, 0 fallos, sin tocar nada del código de la app (HOY abre, 570 peticiones y 30 KB en el día de 8 h; en segundo plano 0).
- **Arreglo (en la prueba, sin quitar nada):** (1) antes de abrir Chrome mira que el Vite sea el estable (lleva el Supabase de mentira) y, si no, se para con un mensaje claro que dice cómo arrancarlo; (2) rompe el candado viejo a los 20 minutos.
- **Aviso honesto:** esas pasadas contra el Vite normal pudieron hablar con el Supabase real (sesiones anónimas de la app). La prueba no crea viajes ni cuentas por su cuenta, pero con ese Vite la regla de «ninguna prueba toca producción» no estaba protegida. Con el arreglo ya no puede pasar.

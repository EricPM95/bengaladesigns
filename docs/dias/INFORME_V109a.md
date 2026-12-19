# INFORME V109a · Arreglos del repaso (19-dic)

## Qué se hizo
1. **Barra «Viaje eliminado»:** ahora tapa el menú entero también en el Perfil (la causa era una regla que acortaba el Perfil por encima del aviso). Todas las barras de abajo usan la misma pieza y salen igual.
2. **«+ Otro viaje a Roma»:** enlace de texto centrado bajo [Ver destino]/[Ver mis logros] y [Abrir mi viaje]. Con 2 o más viajes, solo «Tienes 2 viajes a Roma».
3. **EXPLORAR sin hueco:** la cuadrícula acaba con su margen normal encima del menú; si todo cabe, no se mueve. En DÍAS y RESERVAS el hueco de la pestaña ahora es el justo (173 px, antes 247). RUTA no tiene hueco.
4. **Luna en el mapa:** las paradas de noche llevan su círculo con número y una lunita (círculo azul noche, borde blanco) arriba a la derecha. La leyenda no va.
5. **Añadir desde EXPLORAR:** aviso de dos líneas («Fontana di Trevi · domingo 21» / «En el hueco que mejor encaja en tu ruta»), con [Deshacer] y 5 s.
6. **Pastilla de RESERVAS:** baja a 1 columna y corta con «…»; nunca se sale.

## Pruebas (0 fallos en todas)
pruebaV109a (72: Roma y Lanzarote, nuestra ruta y «la hago yo», Perfil, código) · pruebaTanda10F 88 · pruebaTanda10S5_J 106 · pruebaV103d 66 · pruebaV31 64 · pruebaV39_bola 28 · pruebaV41_globo 105 · pruebaV81 97 (se actualizó su regla de «tarjeta estrecha»: ahora 1 o 2 columnas) · pruebaV106d 85 · pruebaJutrip 130 · `npx tsc --noEmit` limpio. No se tocó motor ni consultas a Supabase (no hacía falta pruebaV100_rutas ni pruebaV36). No se usó PERMITIR_SUPABASE_REAL. Sin migración.
Capturas en `docs/dias/V109a_capturas/`.

## Dudas para Eric
- No he encontrado el dibujo de Design de la luna: está hecho con la descripción del prompt (círculo azul noche #1C2230, borde blanco, luna del icono `noche`).
- EXPLORAR sin hueco puede dejar la pestaña oscura rozando el borde de la última tarjeta si algún día la cuadrícula se desliza (hoy cabe entera en Roma y Lanzarote). Contradice la V97c; he seguido lo que pedías.
- Una comida o excursión añadida desde EXPLORAR no va «a un hueco»: su segunda línea dice «Se ha sumado a ese día».
- El hueco de 132 px del Perfil es el del [+] flotante y no se ha tocado.

## Procesos
Al empezar había 1 node (la API, pid 21440). Abrí 1 Vite (pid 14652, luego 21000) y un Chrome de prueba cada vez: todos cerrados. La API se reinició (ahora pid 19624). Nada más queda abierto.

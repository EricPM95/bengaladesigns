# INFORME V113g — «Solo por fuera» y «Ya la tengo»

## Qué se ha hecho
- Cuatro estados para un sitio con entrada: Por reservar · Ya la tengo · Reservada · Solo por fuera. Los dos nuevos no cuentan como pendientes (cabecera de RESERVAS, «!» del menú, avisos de entrada, «listo»).
- RESERVAS › Entradas: línea «Solo la veré por fuera» (solo donde el dato del sitio lo admite), secciones «Ya las tienes · N», «Por reservar · N» y «Solo por fuera · N» (cerrada, con [Ver por dentro]), aviso «Coliseo · solo por fuera · Deshacer».
- DÍAS: el botón rojo abre «Tu entrada» (Reservar entrada · Ya la tengo · Solo lo veré por fuera); pregunta «¿También por fuera?» cuando comparten entrada (Coliseo, Foro y Palatino, sacado de los datos); etiqueta «Por fuera» con ojo; el tiempo baja y lo de después se adelanta; con pase, banda «Tu día se ha recolocado · ganas N min».
- Formulario de crear el viaje: paso nuevo «¿Ya tienes alguna entrada?» (tras «Fechas»); lo marcado va a «Ya las tienes».
- Sin migración (todo dentro del viaje). Sin consulta nueva a Supabase (el campo `por_fuera` viaja en la respuesta que ya existía de `/api/destination-excursions`). No se usó `PERMITIR_SUPABASE_REAL`.

## Pruebas
- `pruebaV113g`: roma (sin y con pase) 62/0, roma-a-mano 31/0, lanza (sin y con pase) 56/0, lanza-a-mano 28/0, trazo (D1-D3 en Roma y Lanzarote) 16/0, código 11/0. A 390 px, con capturas a 360 px en `docs/dias/V113g_capturas/`.
- `pruebaJutrip` 130/0 · `pruebaDestinos` roma 104/0 y lanza 104/0 · `pruebaFase6y2` 59/0 · `pruebaFase6y3` 3153/0 · `pruebaFase6y` 458/0 · `pruebaFase6y4_formulario` 1758/0 · `pruebaFase6y5_pantallas` 235/0 · `pruebaV109c` 65/0.
- `pruebaFase6y7_pantallas`: 69/1; el fallo («panel sube 28 px») es de la ficha, no del contador (el contador ya está al día).
- Puestas al día por el contador de pasos nuevo (6 a mano, 8 largo): 6y2, 6y3, 6y7, 6y.
- **Con fallos que NO son de esta tanda** (miran textos de la ficha/billete de antes de la V113d, «Datos de la entrada», o Civitatis): `pruebaTanda10N4_entradas` (11), `pruebaTanda10N6_entradas` (1), `pruebaTanda10N_reservas` (4), `pruebaFase6y4_ficha` (3), `pruebaV107d` (6, Civitatis apagado en la API de pruebas). No las he arreglado: hay que revisarlas con la V113d.
- NO pasadas: batería completa, `pruebaV36` (no hay consulta nueva), `pruebaTanda10J` (no hay tabla nueva).
- `tsc` limpio y `npm run build` completo limpio.

## Procesos
Vite abierto por mí (pid 17464): cerrado. API en 8787 reiniciada por mí tras cambiar `server/` y los datos: queda UNA (sin Civitatis). Chrome de prueba abiertos al final: 0.

Dudas para Eric y choques con V113p/V113q: ver `DECISIONES_V113g.md`.

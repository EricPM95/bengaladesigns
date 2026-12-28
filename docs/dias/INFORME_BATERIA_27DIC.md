# Batería completa del 28 de diciembre

## En corto
- **572 pruebas** en 5 h 32 min (03:49 a 09:23), con **2 Chrome** (el script no usa 3 aunque se le pida). Fallaron **109**; al repetirlas pasaron 3 y siguieron mal **106**.
- De esas 106: **66 eran pruebas antiguas** y ya están al día; **11** quedan con fallo (abajo); **29 sin revisar** (se cortó a mediodía).
- El interruptor del Supabase real **no se usó**; 9 pruebas que lo necesitan se saltaron.

## ¿Había una causa común?
No he encontrado ninguna del entorno. Había 16-18 GB libres; al repetir, fallaron casi las mismas y con los mismos mensajes; y al cambiar lo que cada prueba esperaba, pasan. Los «106 de 109» son solo sobre las que ya habían fallado (109 de 572 en total).

La causa que más se repite: **las pruebas no se habían puesto al día con tandas recientes**, sobre todo:
- V130a: los textos pasaron a `shared/textos` y las pruebas que los buscaban escritos en el código fallan.
- V129h: borrar ya no pregunta «¿Seguro…?», va al momento con [Deshacer].
- V129f, V129n, V125f y V130c: candados de papeles, «¿Quién debe a quién?», hoja del alojamiento y DÍAS sin la hora de salir.

Esto vale para las 77 revisadas. En las 29 sin revisar no está comprobado.

## Fallos de la app (no se ha tocado nada de la app)
1. **Al abrir se descarga demasiado:** 397 KB (tope 340) y 1.157 KB sin comprimir (tope 1.024). Lo cazan 5 pruebas.
2. **`HojaReservaExtra.tsx`:** un `useEffect` (línea 235) va después de un `return` (línea 122). Confirmado con oxlint. Puede dar «Algo ha ido mal» si la ruta cambia con la hoja abierta.
3. **Último día con vuelo a las 15:00:** tras «Adaptar», el día tiene Coliseo y Foro hasta las 15:30.
4. **Lanzarote:** al adaptar a los vuelos, Teguise y el Castillo de Santa Bárbara se separan aunque haya días vacíos.
5. **Datos de Lanzarote:** `van_juntos` se puso a mano sin apuntarlo en `_a_mano.json`; el regenerador se niega.
6. **Un emoji de candado** en `TarjetaBillete.tsx` (el otro, «Te avisaremos ✨», ya esperaba tu decisión).
7. **Sin decidir:** V107d (actividades de Civitatis en el Coliseo: cambia entre pasadas).

**Duda para Eric:** quitar una escala de un vuelo ya no pregunta y tampoco ofrece [Deshacer].

## Las 77 revisadas
| prueba | nº de fallos | app o prueba vieja | qué es | puesta al día |
|---|---|---|---|---|
| pruebaArregloReservas | 2 | prueba vieja | [Buscar vuelos] sale siempre en avión (V119b); «Listo» del coche lo decide mi coche (V120d) | sí, pasa |
| pruebaCuentas3 | 3 | 2 prueba vieja + 1 app | Vieja: hueco del código (V123b) y pantalla del nombre (V128b). App: peso al abrir 397,3 KB (tope 340) | sí; queda el fallo del peso |
| pruebaFase6y3_reservas | 5 | prueba vieja | Borrar una reserva vuelve a llevar [Deshacer] (V129h); «+ Añadirlo» del bebé (V127b) | sí, pasa |
| pruebaLogros2 | 1 | app | Lo que se carga al abrir pesa 1.157 KB sin comprimir (tope 1.024) | no |
| pruebaPantallas8b | 1 | app | Peso al abrir por encima del tope | no |
| pruebaTanda10B | 1 | prueba vieja | [Añadir lugares] con su línea debajo (V113o/V130d) | sí, pasa |
| pruebaTanda10N_compartir | 4 | prueba vieja | Textos de invitar y aviso de permisos (V123b) | sí, pasa |
| pruebaTanda10N10_cuentas | 3 | prueba vieja | «Mi cuenta» enseña mi parte «de» el total; título en mayúsculas (V129n) | sí, pasa |
| pruebaTanda10N11_a | 6 | prueba vieja | Hoja del alojamiento de V125f/V129e (un solo bloque «Dirección») | sí, pasa |
| pruebaTanda10N12_c | 4 | prueba vieja | [Cómo llegar] va al punto puesto solo en el mapa (V126b) | sí, pasa |
| pruebaTanda10N3_cuentas | 4 | prueba vieja | «¿Quién debe a quién?» sin tarjeta de total, de dos en dos (V129n) | sí, pasa |
| pruebaTanda10N3_perfil | 2 | prueba vieja (la prueba esperaba poco) | La portada de la galería tarda en guardarse con la nube bloqueada en desarrollo | sí, pasa |
| pruebaTanda10N4_menus | 1 | prueba vieja | Línea de [Añadir a alguien] (V123b) | sí, pasa |
| pruebaTanda10N6_cuentas | 2 | prueba vieja | «Mi cuenta» y «¿Quién debe a quién?» sin total (V129n) | sí, pasa |
| pruebaTandaHOY3 | 2 | prueba vieja | Los textos viven en shared/textos (V130a) | sí, pasa |
| pruebaV102c | 4 | prueba vieja | Títulos de los días 1 px menores (V130c) | sí, pasa |
| pruebaV124g | 1 | prueba vieja | Deudas de dos en dos (V129n) | sí, pasa |
| pruebaV36_servidor | 1 | prueba vieja | La migración 0114 rehace empezar_de_cero (V128a) | sí, pasa |
| pruebaTanda10N5_perfil | 1 | prueba vieja | Los textos viven en shared/textos (V130a) | sí, pasa |
| pruebaTanda10R_C | 1 | prueba vieja | Subir un papel ya no lleva candado ni mira el pase (V129f) | sí, pasa |
| pruebaTanda6v | 1 | prueba vieja | Nombres cortos completos (V129m); el pie del pase en la hoja del alojamiento (V125f) | sí, pasa |
| pruebaTanda7_conexion | 1 | prueba vieja | «la Galería Borghese» con artículo (V129m) | sí, pasa |
| pruebaTanda7_unificado | 1 | prueba vieja | `sinParadas` es hoy una función nueva (V125g) | sí, pasa |
| pruebaV105a | 4 | prueba vieja | Aerolínea en «Más datos» (V125e) y «¿Aún no tienes hotel?» (V125f) | sí, pasa |
| pruebaV104d | 1 | prueba vieja | «Solo lo veré por fuera» en el menú de la parada (V130c) | sí, pasa |
| pruebaV3 | 1 | prueba vieja | Textos en shared/textos (V130a) | sí, pasa |
| pruebaV34 | 1 | prueba vieja | Textos en shared/textos (V130a) | sí, pasa |
| pruebaV85 | 1 | prueba vieja | Textos en shared/textos (V130a) | sí, pasa |
| pruebaV8 | 1 | prueba vieja | Textos en shared/textos (V130a) | sí, pasa |
| pruebaV12 | 1 | prueba vieja | Textos en shared/textos (V130a) | sí, pasa |
| pruebaV86d | 1 | prueba vieja (medida demasiado justa) | Redondeo de 1 px en la tarjeta de sorpresas | sí, pasa |
| pruebaV123c | 2 | prueba vieja | Guardar desde RESERVAS ya no salta a DÍAS ni dice «colocado» (V129e) | sí, pasa |
| pruebaV75 | 8 | prueba vieja | Borrar va al momento con [Deshacer] y el aviso propio de cada reserva (V129h) | sí, pasa |
| pruebaV103l | 1 (cae entera) | prueba vieja | Ya no sale «Hemos colocado…» (V129e) | sí, pasa |
| pruebaV97d | 1 | prueba vieja + carrera al cargar | Primer tono del dorado (V122); el servidor de mentira se carga aparte | sí, pasa |
| pruebaV45_mapa | 4 | prueba vieja | Hoja y tarjeta del alojamiento (V129e, V125f, V126b) | sí, pasa |
| pruebaTanda10S | 1 | app | Peso al abrir por encima del tope | no |
| pruebaTanda10N9_pantallas | 1 | app | Peso al abrir por encima del tope | no |
| pruebaTanda10S2 | 2 | app | HojaReservaExtra.tsx: un `useEffect` después de un `return` temprano (línea 235 tras la 122) | no |
| pruebaFase6y10_excursion | 1 | vieja | V129h: borrar vuelve a tener [Deshacer] | sí, pasa |
| pruebaFase6y4_reservas | 15 | vieja | V129h: borrar es al momento y con [Deshacer] (la prueba ahora pulsa Deshacer y compara) | sí, pasa |
| pruebaTanda7_reservas | 13 | vieja | V129h/V125d (Deshacer), V125f/V129e (dirección y zona), V123g (coche), V130d (último día) | sí, pasa |
| pruebaCorr6z6_reservas | 2 | vieja | V129h: se quita con la papelera de la tarjeta, ya no con [Eliminar] en la hoja | sí, pasa |
| pruebaTanda6z3 | 1 (2 emojis) | app (🔒) + decisión pendiente (✨) | Candado emoji en TarjetaBillete.tsx:535 (V125c); «Te avisaremos ✨» ya estaba pendiente de Eric (DECISIONES_V120h) | no (no se toca) |
| pruebaV86 | 1 | vieja | V129h: «Eliminar» de la ficha ya no abre hoja, borra con [Deshacer] | sí, pasa |
| pruebaV103k | 1 | vieja | V128a: la regla del pase para leer billetes está ahora en `cobroParaLeer` | sí, pasa |
| pruebaV87 | 1 | app (datos) | `van_juntos` (V125g) se puso a mano en lanzarote.json sin apuntarlo en `_a_mano.json`; el script se niega a regenerar | no |
| pruebaV125g | 1 | app | Lanzarote, al adaptar a los vuelos: Teguise y el Castillo de Santa Bárbara se separan (uno a pendientes) aun con días enteros vacíos (grupo añadido en V127c) | no |
| pruebaTanda6s | 88 | vieja | V129m §1: toda parada con botón de entrada sale en RESERVAS aunque vaya por fuera | sí, pasa |
| pruebaTanda7_vuelta | 1 | vieja | La huella solo difería en un dato nuevo del Free Tour (`se_ve_desde_el_tour`, V125g); rutas idénticas | sí, pasa |
| pruebaV123e | 1 | vieja | V129a: el billete de otra persona se sube por `useSubirTarjetas`, que ya comprueba | sí, pasa (parte de código, como en la batería) |
| pruebaTanda10R_D | 1 | vieja | V126b §2: la lectura añade `total` (null) y `es_bono` (false) | sí, pasa |
| pruebaTandaHOY1_C | 2 | vieja | V130a: los textos de Ajustes salen de `shared/textos` con t() | sí, pasa |
| pruebaV103f | 2 | vieja | V130c: «Sal de tu alojamiento» ya no sale en DÍAS | sí, pasa |
| pruebaTanda10S7c_Y | 1 | app | Vuelo de vuelta a las 15:00 y sin día de vuelta: tras «Adaptar», el último día tiene Coliseo y Foro hasta las 15:30 | no |
| pruebaTanda10N7_moneda | 1 | vieja | V130a: textos de Ajustes con t() | sí, pasa |
| pruebaTanda10P_pase | 1 | vieja | V130a: textos de Ajustes con t() | sí, pasa |
| pruebaV32 | 1 | vieja | V130a: textos de Ajustes con t() | sí, pasa |
| pruebaTanda10F | 1 | vieja | V130a: textos de la hoja de eliminar con t() | sí, pasa |
| pruebaTanda10N5_union | 1 | vieja | V130a: textos del [+] del Perfil con t() | sí, pasa |
| pruebaTanda10N11_b | 1 | vieja | V126b §4: la dirección se pone sola en el mapa y [Ir] va a sus coordenadas | sí, pasa |
| pruebaTanda10N10_reservas | 1 | vieja | V125f: el desplegable de zona se llama «¿Aún no tienes hotel?» | sí, pasa (0 fallos; el proceso tarda en cerrarse) |
| pruebaPantallas8c | 1 | vieja | V130a: «HOY · Día N de M» y [Abrir el viaje] salen de `shared/textos` | sí, pasa |
| pruebaV120g | 1 | vieja | V129n §2: en las líneas vuelve «Pagó X» (cambia la V120g) | sí, pasa |
| pruebaV106a | 1 | vieja | V125f: la tarjeta azul del pase la pinta la propia hoja «Tu alojamiento» | sí, pasa |
| pruebaTanda10N5_cadauno | 1 | vieja | V123f: fuera «Tu billete» de la hoja del vuelo; tarjetas por persona | sí, pasa |
| pruebaTanda10N4_franja | 1 | vieja | V129j §5: «Tu entrada no cuadra» ya no sale en la franja de arriba | sí, pasa |
| pruebaV105b | 4 | vieja | V129f: guardar papeles ya no lleva candado sin pase | sí, pasa |
| pruebaTanda10N_presupuesto | 7 | vieja | V129n: en las líneas vuelve «Pagó X» y en «Mi cuenta» «de N €» en vez de «tu parte» | sí, pasa |
| pruebaP2b | 1 | vieja | V130a: textos del nivel y la EXP con t() | sí, pasa |
| pruebaV76_b | 2 | vieja | V129h: quitar una escala ya no pregunta «¿Seguro…?» (ojo: tampoco ofrece [Deshacer]) | sí, pasa |
| pruebaV83 | 1 | vieja | V130a: texto de la vitrina vacía con t() | sí, pasa |
| pruebaV98 | 1 | vieja | V130a: «Unirme con un código» con t() | sí, pasa |
| pruebaTanda10S5_K | 4 | vieja | V106a (botón general «+ Añadir otra reserva» › Entrada), V114b (sin aviso de disponibilidad), V119b (sin «opcional») | sí, pasa |
| pruebaV100c_a | 2 | vieja | V125f: el botón del mapa lleva una línea debajo | sí, pasa |
| pruebaV104f | 4 | vieja | V130a: textos de «Eliminar viaje» con t() | sí, pasa |
| pruebaV107d | 1 (6 al repetir) | sin decidir | Depende de las actividades de Civitatis (API de pruebas): en Coliseo sale 1 tarjeta y no 4; el resultado cambia entre pasadas | no |

## Las 29 sin revisar
No sé si son pruebas antiguas o fallos de la app. Las marcadas con * tienen cambios a medias que **no se han subido**.

| prueba | nº de fallos |
|---|---|
| pruebaV108d * | 16 |
| pruebaTandaHOY1_B * | 1 |
| pruebaV6 | 11 |
| pruebaV111k * | se cae |
| pruebaV109b | 20 |
| pruebaV107b * | 16 |
| pruebaTanda10S5_L * | 23 |
| pruebaV107a | 36 |
| pruebaV113o | 1 |
| pruebaV113f | 16 |
| pruebaV111c * | se cae |
| pruebaV113n | 16 |
| pruebaV113q | 46 |
| pruebaV109e * | 9 |
| pruebaV104c | 8 |
| pruebaV113g * | 16 |
| pruebaV106c * | 14 |
| pruebaTanda10N3_editar | 2 |
| pruebaV110b | 1 |
| pruebaTanda10S9_D | 1 |
| pruebaV35B_campana | 4 |
| pruebaV111d | 1 |
| pruebaV38_dias | 3 |
| pruebaV105d * | 3 |
| pruebaV103j * | 9 |
| pruebaV40B | 5 |
| pruebaTanda10S10_C | 1 |
| pruebaV38C | 1 |
| pruebaTanda10N2 | se cae |

## Procesos
Cerrados al acabar: el servidor de pruebas (Vite) y la API que dejó la batería. Chrome de prueba abiertos: 0. No se ha apagado el PC.

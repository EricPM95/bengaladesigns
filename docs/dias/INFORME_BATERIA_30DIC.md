# Batería completa del 29 y 30 de diciembre

## En corto
- 593 pruebas corridas. Pasaron 516 a la primera y 77 fallaron.
- Las 77 se repitieron de una en una: 4 pasaron y 73 siguieron fallando.
- Fallos de la app: 3, los tres arreglados.
- Las demás son pruebas viejas (esperan algo que una tanda posterior cambió), del entorno de pruebas, o dudas.
- Quedaron sin correr 9 pruebas que usan el Supabase de verdad (no se tocó).
- La batería se cortó tres veces porque el PC se apagó (14:19, 17:58 y 18:45) y se retomó desde donde estaba.
- Las filas «vieja» se han clasificado leyendo el código y las salidas. No se han puesto al día esas pruebas.

## Fallos de la app, arreglados
| prueba | fallos | qué pasaba | arreglo | comprobado |
|---|---|---|---|---|
| pruebaTanda10S2 | 2 | La tarjeta del coche podía romper la pantalla al dejar de ver el coche | `TarjetaDeCoche.tsx` | pasa |
| pruebaV36_cliente | 1 | Con la app en segundo plano seguía preguntando por el pase | `paseEstado.ts`: espera a que se vuelva a la app | pasa |
| pruebaV113n (detalle) | — | En DÍAS, una reserva «otra» sin datos enseñaba una flecha que no abría nada | `TarjetaDeTransporteHoy.tsx` | compila; sin mirar en pantalla |

Después de arreglar: `pruebaJutrip`, `pruebaDestinos`, `pruebaV111g`, `pruebaV113v` y `pruebaV114a` en 0 fallos, y la app compila. `pruebaV113f` (28) y `pruebaV110e` (1) siguen como antes: son pruebas viejas.

## Dudas para Eric
1. **Privacidad (pruebaV129p).** Con la migración 0120 aplicada, una entrada «solo para mí» deja de ocultarse a los demás del viaje, y les llega con precio y localizador (función `entradas_del_grupo`, 0055). Conviene decidirlo antes de aplicar la 0120. **Preparada la migración 0122** (`supabase/migrations/0122_solo_para_mi_sigue_oculto.sql`, sin aplicar): pégala después de la 0120 y comprueba con `docs/dias/COMPROBAR_0122.sql`. Con ella `pruebaV129p` pasa en 0 fallos.
2. **«Ver cómo» en Lanzarote** (V111d, V113o, V103j, V105d): no aparece nunca. Ya estaba preguntado en la V120h.
3. **Ficha de la parada** (V107a): el botón grande de subir está escondido también ahí, no solo en RESERVAS. Se puede subir con el icono gris.
4. **Coliseo** (V107d): sale 1 actividad en vez de 4 y cambia entre pasadas. Parece que las de Civitatis llegan tarde.
5. Visto de paso: la hoja de un gasto todavía confirma con «Sí, quitar el gasto» dentro de la propia hoja.
6. Solo en desarrollo (pruebaTanda10S7_S): al leer un papel, la hoja pregunta dos veces y puede quedarse con los datos viejos.

## Pasaron al repetirlas solas (entorno)
| prueba | fallos |
|---|---|
| pruebaV99, pruebaV102b, pruebaTanda10G, pruebaV40B | 0 solas |

## Las que se paran a medias
En estas, lo que viene después del punto donde se paran no está comprobado: pruebaTanda10N_reservas, pruebaTanda10N_presupuesto, pruebaTanda10N3_cuentas, pruebaTanda10N6_cuentas, pruebaTanda10N5_gastos, pruebaTanda10N5_gastos_enLaApp, pruebaTanda10N2, pruebaTanda10S5_M, pruebaV86, pruebaV120g y pruebaV45.

## Pruebas viejas
| prueba | fallos | qué es |
|---|---|---|
| pruebaV113n | 80 | En DÍAS ya no hay botón de subir ni candado (V129u, V129f) |
| pruebaV113q | 60 | «Sube…» abre el selector de archivos, sin hoja pequeña (V129o) |
| pruebaV108d | 40 | «Sube tus entradas», botón oculto, sin candado (V129o, V129s, V129f) |
| pruebaV107a | 40 | Un solo QR ya no tiene bloque ni «Ampliar» (V113p, V113x) |
| pruebaV75 | 36 | La papelera vuelve a preguntar (V129x) |
| pruebaV113f | 28 | Sin pase un solo botón; «Más datos» plegado; papelera (V126a, V129u, V119b) |
| pruebaTanda10S5_L | 22 | «Sube tu…», sin candado; el PDF de ejemplo no cuadra (V129o, V123e; lo del PDF sin confirmar) |
| pruebaV109b | 20 | La zona se oculta con dirección; datos en «Más datos» (V125f, V129u) |
| pruebaV107b | 20 | Textos, candado y asiento por persona (V126a, V129o, V123f) |
| pruebaTanda10N10_cuentas | 19 | Una sola «Cuenta común» (V130i) |
| pruebaTanda10S4_F | 12 | Leyenda plegada en «Por categorías» (V130l) |
| pruebaV113d | 12 | Un hotel sin datos no se abre (V129x) |
| pruebaV6 | 11 | Textos, película y tarjeta de EXP (V130a, V111h, V112d, V112c) |
| pruebaV104c | 8 | «Sube tu…», sin candado (V129f, V129o) |
| pruebaV130j | 8 | La línea del gasto enseña caras, no «entre N» (V130l) |
| pruebaTanda10N7_presupuesto | 7 | Textos de la cuenta común (V130i, V130l) |
| pruebaV45 | 7 | «Sube…»; la línea naranja se quitó (V129o, V131b) |
| pruebaTanda7_reservas | 5 | «Añade tu…» es ahora «Sube tu…» (V129o) |
| pruebaTanda10S7b_V | 5 | La 0118 y la 0119 solo dicen «localizador» en un comentario; «Más datos» plegado |
| pruebaV105b | 6 | «Sube tu tarjeta de embarque» (V129o) |
| pruebaV76_b | 6 | Quitar una escala vuelve a preguntar (V129x) |
| pruebaV105a | 4 | Fuera la línea de la dirección; botón como icono (V129x, V129s) |
| pruebaV86 | 4 | Lee un archivo borrado; un fallo es de su propio limpiador (V129x, V130l) |
| pruebaV81 | 4 | DÍAS ya no lleva botón con QR (V129u) |
| pruebaV124a | 4 | Orden nuevo de la hoja (V129o) |
| pruebaV35B_campana | 4 | «Tu primer día», resumen y emblema cambiaron (V113b, V110c, V111h; lo del vuelo, menos seguro) |
| pruebaV45_mapa | 4 | La dirección va en «Más datos» (V129u) |
| pruebaV111c | 3 | Son 4 asteriscos en el vuelo (V125e) |
| pruebaV38_dias | 3 | Con un día abierto no salen las rayitas (V123b) |
| pruebaTanda10S9_D | 3 | El icono del hotel abre el archivo o el selector (V129x, V129z) |
| pruebaV123f | 2 | Fuera la caja resumen del dinero (V131c) |
| pruebaV106c | 2 | El coche va en «Más datos» (V129u) |
| pruebaV105d | 2 | Sin caso de «Ver cómo» en Lanzarote (duda 2) |
| pruebaTanda10N3_editar | 2 | Texto movido; un botón tapado es falso positivo (V130a) |
| pruebaTanda10S4_G | 2 | El precio del hotel va en «Más datos» (V129u) |
| pruebaTanda10S7_S | 2 | «Sube tus entradas» (V129o) y la duda 6 |
| pruebaV107d | 1 | Duda 4 |
| pruebaV110e | 1 | «Sin pase (prueba)» se recuerda a propósito (V129r) |
| pruebaTanda7_mover | 1 | Falso positivo: marca el nombre de un dato del código, no un texto |
| pruebaTanda10B | 1 | Igual que V110e (V129r) |
| pruebaFase6y3_reservas | 1 | «Eliminar reserva» salió de las hojas (V129x) |
| pruebaFase6y4_reservas | 1 | Lo mismo (V129x) |
| pruebaFase6y4_ficha | 1 | «Sube tus entradas» (V129o) |
| pruebaArregloReservas | 1 | Condición del botón del coche (V129x) |
| pruebaFase6z6f | 1 | Filtro «Antes del viaje», puesto a propósito (V130l) |
| pruebaV117b | 1 | «Te avisaremos» sin emoji (V130g) |
| pruebaV110b | 1 | «Buscar vuelos» va dentro del bloque vacío (V123g) |
| pruebaTanda10N5_pase | 1 | Una llamada menos sin respuesta (V131a) |
| pruebaTanda10R_C | 1 | Lo mismo (V131a) |
| pruebaV111d | 1 | Duda 2 |
| pruebaV113o | 1 | Duda 2 |
| pruebaV103j | 1 | Duda 2 |
| pruebaTanda10N4_entradas | 1 | «Sube…» y botón oculto (V129o, V129s) |
| pruebaTanda10N8_reservas | 1 | Ya no existe «Cuenta conjunta» (V130i) |
| pruebaTanda10N9_pantallas | 1 | Texto movido (V130a) |
| pruebaTanda10N11_a | 1 | Zona y dirección en «Más datos» (V129u) |
| pruebaTanda10S10_C | 1 | Cambió el título de la hoja (V124a) |
| pruebaV38C | 1 | Falta apuntar un sonido nuevo en su tabla (V123b) |
| pruebaV129f | 1 | El hotel enseña el icono gris con «+» (V129s) |
| pruebaV129p | 1 | Duda 1 |

## Del entorno de pruebas (no de la app)
| prueba | fallos | qué es |
|---|---|---|
| pruebaTanda7_hoy | 14 | Depende de la hora real a la que corre (sin confirmar a otra hora) |
| pruebaTanda7_unificado | 4 | Lo mismo |
| pruebaTanda10S5_M | se para | Su montaje no define `import.meta.env.DEV` |

## Se paran por un cambio de la app (pruebas viejas)
| prueba | qué es |
|---|---|
| pruebaTanda10N_presupuesto, pruebaTanda10N3_cuentas, pruebaTanda10N5_gastos, pruebaV120g | Leen `ExtrasCompartidos.tsx`, borrado en la V130l |
| pruebaTanda10N6_cuentas | Lee `CajaDeBloque.tsx`, borrado en la V130l |
| pruebaTanda10N5_gastos_enLaApp | Fuera la etiqueta «Va a la cuenta común» (V130l, V131c) |
| pruebaTanda10N_reservas | La misma entrada a la misma hora ya es una sola reserva (V129q) |
| pruebaTanda10N2 | Ya no existe la línea «pendiente» (V129n; probable) |

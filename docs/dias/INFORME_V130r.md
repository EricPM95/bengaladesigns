# V130r · Pruebas viejas al día

31 de diciembre de 2026. Solo se han tocado pruebas (`scripts/destino/`). **El código de la app no ha cambiado.** Sin migración.

## Resumen
- 67 pruebas puestas al día o arregladas. **Borradas: ninguna.**
- Lo que miraba algo cambiado a propósito sale al pasar la prueba como «QUITADA (V130r)», con su motivo en `scripts/destino/_quitadas.mjs`. No desaparece en silencio.
- `tsc`, `npm run build`, `pruebaJutrip` y `pruebaDestinos`: bien.
- `pruebaRepaso`: 84 puntos, falló 1 (V132f · B3, un papel para todos). Repetida sola, esa prueba pasa (36 comprobaciones, 0 fallos): fallo del momento. El repaso se pasó antes de traer la V133a del otro Code.

## La tabla
| Prueba | Qué se hizo | Por qué |
|---|---|---|
| Tanda7_hoy | ARREGLADA (entorno) | Fija su hora (9:00): pasa a cualquier hora |
| Tanda7_unificado | ARREGLADA (entorno) | Fija su hora (9:00): pasa a cualquier hora |
| Tanda10S5_M | ARREGLADA (entorno) | Compila sin depender de import.meta.env.DEV |
| V113q | PUESTA AL DÍA · 53 comprobaciones quitadas | Con «Sube…» ya no sale la hoja pequeña [Escribir los datos] (V129o): todo lo que la prueba miraba entrando por ahí |
| V113n | PUESTA AL DÍA · 96 comprobaciones quitadas | En DÍAS el billete abierto es solo para ver: sin botón de subir ni candado (V129u, V129f) |
| Tanda10N_presupuesto | PUESTA AL DÍA · 15 comprobaciones quitadas | La pantalla vieja del presupuesto («Cuenta conjunta», línea «Extras · Concepto»): V130i, V130l |
| Tanda10N3_cuentas | PUESTA AL DÍA · 8 comprobaciones quitadas | Ya no existen «Entra solo desde RESERVAS», «entre N de 4» ni «Extras» (V130h, V130l) |
| Tanda10N5_gastos | PUESTA AL DÍA · 8 comprobaciones quitadas | La hoja vieja de añadir gasto («Solo para algunos», «Va a…»): V130i, V130l |
| Tanda10N6_cuentas | PUESTA AL DÍA · 3 comprobaciones quitadas | Ya no hay bloque «Ruta» (V130l) ni la línea «Ya entran a las…» en RESERVAS |
| V120g | PUESTA AL DÍA · 1 comprobaciones quitadas | La línea del gasto ya no dice «Pagó X» así (V130i: depende de cómo se lleva el dinero) |
| Tanda10N10_cuentas | PUESTA AL DÍA · 19 comprobaciones quitadas | Una sola «Cuenta común»: ya no existen «Cuenta conjunta» ni «Cuenta del grupo» (V130i) |
| Tanda10N7_presupuesto | PUESTA AL DÍA · 7 comprobaciones quitadas | Textos de la «Cuenta común» nueva (V130i, V130l) |
| Tanda10S4_F | PUESTA AL DÍA · 12 comprobaciones quitadas | La leyenda y la barra van plegadas en «Por categorías» (V130l; lo vigila pruebaV130l) |
| V6 | PUESTA AL DÍA · 4 comprobaciones quitadas | Las pantallas de «gema» y EXP cambiaron (película V111h, «Lo que has ganado» V112d, tarjeta de EXP V112c, textos V130a) |
| V107a | PUESTA AL DÍA · 44 comprobaciones quitadas | Un solo QR ya no tiene bloque grande ni «Ampliar», tampoco en la ficha (V113p, V113x) |
| V76_b | PUESTA AL DÍA · 5 comprobaciones quitadas | Cada vuelo ya no lleva su botón dentro (V129u) y el QR gris de HOY sube directo (V129s) |
| Tanda10N3_editar | PUESTA AL DÍA · 1 comprobaciones quitadas | Sin hueco vacío al final de las listas (V114b): el botón flotante puede quedar encima del último botón |
| V35B_campana | PUESTA AL DÍA · 4 comprobaciones quitadas | El ejemplo sin viaje abierto ya no llega a abrir «Tu primer día», el resumen ni la ronda (V113b, V110c, V111h); siguen las comprobaciones de código de que cada uno llama a su sonido |
| Tanda10S5_L | PUESTA AL DÍA · 2 comprobaciones quitadas | En el billete del vuelo ya no hay un botón grande con su propia altura que comparar con la papelera (V129u) |
| V108d | PUESTA AL DÍA · 24 comprobaciones quitadas | En la ficha el botón grande de subir está escondido y se sube por el icono (V129o, V129s); pendiente de que Eric diga si también ahí |
| V107b | PUESTA AL DÍA · 6 comprobaciones quitadas; sube una imagen neutra en vez de un PDF de hotel | El asiento ya no se escribe en «Más datos» sino en la tarjeta de cada persona (V123f); lo vigila la comprobación S6 (14C). La hoja vieja de entradas ya no existe (V132a) |
| V105a | PUESTA AL DÍA · 2 comprobaciones quitadas | Cada vuelo de una escala ya no lleva su botón dentro (V129u) |
| V113f | PUESTA AL DÍA · 36 comprobaciones quitadas | Sin pase hay un solo botón, «Más datos» va plegado y la papelera cambió (V126a, V129u, V119b) |
| V109b | PUESTA AL DÍA · 24 comprobaciones quitadas | La zona se oculta si hay dirección y los datos van en «Más datos» (V125f, V129u) |
| V113d | PUESTA AL DÍA · 30 comprobaciones quitadas | Un hotel sin datos ya no se abre y sin papel no hay icono que abra (V129x) |
| Fase6y4_ficha | PUESTA AL DÍA | Textos de ahora («Sube…», QR gris «+» sin candado) |
| Tanda10S7_S | PUESTA AL DÍA | Textos de ahora («Sube…», QR gris «+» sin candado) |
| Tanda10S9_D | PUESTA AL DÍA | Textos de ahora («Sube…», QR gris «+» sin candado) |
| Tanda7_reservas | PUESTA AL DÍA | Textos de ahora («Sube…», QR gris «+» sin candado) |
| V104c | PUESTA AL DÍA | Textos de ahora («Sube…», QR gris «+» sin candado) |
| V105b | PUESTA AL DÍA | Textos de ahora («Sube…», QR gris «+» sin candado) |
| V109e | PUESTA AL DÍA | Textos de ahora («Sube…», QR gris «+» sin candado) |
| V111k | PUESTA AL DÍA | Textos de ahora («Sube…», QR gris «+» sin candado) |
| V129f | PUESTA AL DÍA | Textos de ahora («Sube…», QR gris «+» sin candado) |
| V45 | PUESTA AL DÍA | Textos de ahora («Sube…», QR gris «+» sin candado) |
| Fase6y3_reservas | PUESTA AL DÍA | La papelera pregunta y borra (V129x); «Eliminar» ya no está en la hoja |
| V75 | PUESTA AL DÍA | La papelera pregunta y borra (V129x); «Eliminar» ya no está en la hoja |
| V86 | PUESTA AL DÍA | La papelera pregunta y borra (V129x); «Eliminar» ya no está en la hoja |
| Fase6y4_reservas | PUESTA AL DÍA | La papelera pregunta y borra (V129x); «Eliminar» ya no está en la hoja |
| ArregloReservas | PUESTA AL DÍA | La papelera pregunta y borra (V129x); «Eliminar» ya no está en la hoja |
| Tanda10N11_a | PUESTA AL DÍA | «Más datos» va plegado: la prueba lo abre antes de mirar |
| Tanda10S4_G | PUESTA AL DÍA | «Más datos» va plegado: la prueba lo abre antes de mirar |
| Tanda10S7b_V | PUESTA AL DÍA | «Más datos» va plegado: la prueba lo abre antes de mirar |
| V106c | PUESTA AL DÍA | «Más datos» va plegado: la prueba lo abre antes de mirar |
| V45_mapa | PUESTA AL DÍA | «Más datos» va plegado: la prueba lo abre antes de mirar |
| Tanda10N8_reservas | PUESTA AL DÍA | Cuenta común y reparto de ahora (V130i, V130l, V131c) |
| V123f | PUESTA AL DÍA | Cuenta común y reparto de ahora (V130i, V130l, V131c) |
| V130j | PUESTA AL DÍA | Cuenta común y reparto de ahora (V130i, V130l, V131c) |
| Tanda10N4_entradas | PUESTA AL DÍA | Entradas y billetes de ahora (icono gris, orden de la hoja, sin «Casi lista») |
| V111c | PUESTA AL DÍA | Entradas y billetes de ahora (icono gris, orden de la hoja, sin «Casi lista») |
| V124a | PUESTA AL DÍA | Entradas y billetes de ahora (icono gris, orden de la hoja, sin «Casi lista») |
| V81 | PUESTA AL DÍA | Entradas y billetes de ahora (icono gris, orden de la hoja, sin «Casi lista») |
| V110b | PUESTA AL DÍA | Entradas y billetes de ahora (icono gris, orden de la hoja, sin «Casi lista») |
| Fase6z6f | PUESTA AL DÍA | El código se escribe de otra forma (textos en idiomas, pase, etiquetas) |
| Tanda10B | PUESTA AL DÍA | El código se escribe de otra forma (textos en idiomas, pase, etiquetas) |
| Tanda10N5_pase | PUESTA AL DÍA | El código se escribe de otra forma (textos en idiomas, pase, etiquetas) |
| Tanda10N9_pantallas | PUESTA AL DÍA | El código se escribe de otra forma (textos en idiomas, pase, etiquetas) |
| Tanda10R_C | PUESTA AL DÍA | El código se escribe de otra forma (textos en idiomas, pase, etiquetas) |
| Tanda7_mover | PUESTA AL DÍA | El código se escribe de otra forma (textos en idiomas, pase, etiquetas) |
| V110e | PUESTA AL DÍA | El código se escribe de otra forma (textos en idiomas, pase, etiquetas) |
| V117b | PUESTA AL DÍA | El código se escribe de otra forma (textos en idiomas, pase, etiquetas) |
| V105d | PUESTA AL DÍA | «Ver cómo» puede no salir en Lanzarote; fechas futuras |
| V111d | PUESTA AL DÍA | «Ver cómo» puede no salir en Lanzarote; fechas futuras |
| V103j | PUESTA AL DÍA | «Ver cómo» en Lanzarote y pasos de ahora (ya no sale «Hemos colocado tu entrada») |
| V113o | PUESTA AL DÍA | «Ver cómo» en Lanzarote y pasos de ahora (ya no sale «Hemos colocado tu entrada») |
| TandaHOY1_B | PUESTA AL DÍA | Cámara y rayitas de ahora (V117b, V123b) |
| V38_dias | PUESTA AL DÍA | Cámara y rayitas de ahora (V117b, V123b) |

## Lo que sigue vigilando cada cosa que pierde comprobaciones
- Hoja única y «Más datos» (V113q): V114d, V123f, V124a y `pruebaRepaso`.
- Billete en DÍAS (V113n): V129u y `pruebaRepaso`.
- Presupuesto y cuenta común (10N*, V120g, 10S4_F): V130h, V130i, V130l y `pruebaRepaso`.
- Subir papeles y la hoja de entradas (V107a, V107b, V108d): V127a, V129o, V132a, V133a y `pruebaRepaso`.
- Gemas y EXP (V6): V112c, V112d.
- La línea naranja «Esta tarjeta es del…» (V45): la sustituyó la pregunta «Tu reserva dice otra hora» (V131b).
- El resto de motivos de `_quitadas.mjs` miran textos o piezas que ya no existen: no queda nada que vigilar de ellas.

## Punto por punto
### 1. Qué hacer con cada prueba vieja
- ✅ HECHO · Partir de las tablas del informe de la batería.
- ✅ HECHO · Borrar la que solo vigila algo que ya no existe: ninguna estaba en ese caso entero; todas vigilan además algo vivo.
- ✅ HECHO · Poner al día las que vigilan algo vivo (la tabla).
- ❌ NO HECHO · «Que pase»: no pasan 10S5_L, 10N_reservas, 10N5_gastos_enLaApp, 10N2 y V107d (abajo).
- ✅ HECHO · Las que leían archivos borrados leen los de ahora.
- ✅ HECHO · «Ver cómo» en Lanzarote: V105d, V111d, V113o y V103j ya no lo exigen.
- ✅ HECHO · Las del entorno (Tanda7_hoy, Tanda7_unificado, 10S5_M).
- ✅ HECHO · Ninguna prueba de `pruebaRepaso` se ha borrado.

### 2. En el informe
- ✅ HECHO · La tabla.
- ✅ HECHO · Lo que queda vigilando.

## Lo que no pasa
| Prueba | Qué pasa | ¿App o prueba? |
|---|---|---|
| 10S5_L | Al subir el PDF de ejemplo de una tarjeta de embarque se guardan asiento, puerta y localizador, pero no el QR | ❓ No lo sé: puede que el código del ejemplo sea de otro día |
| 10N_reservas | Se corta a la mitad (la V129q junta la misma entrada) | Prueba vieja |
| 10N5_gastos_enLaApp | Se corta (la etiqueta «Va a la cuenta común» ya no existe) | Prueba vieja |
| 10N2 | Se corta (la línea «pendiente» se quitó en la V129n) | Prueba vieja |
| V107d | Le falta `docs/civitatis/entradas/logs/roma.jsonl` en la copia de trabajo; en la batería, el Coliseo enseñaba 1 actividad en vez de 4 | ❓ Entorno, y una duda |

V107b se ha comprobado solo en Roma tras el último ajuste (68 comprobaciones; los 4 fallos que quedaban son las dos comprobaciones de entradas, ya marcadas como quitadas, sin volver a pasarla entera).

## Para volver a mirar en el repaso
- Subir un PDF de tarjeta de embarque real en RESERVAS › Llegada y vuelta: ¿queda el QR dorado?
- RESERVAS › Entradas: subir una entrada y ver la hoja que sale.

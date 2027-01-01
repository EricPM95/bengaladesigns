# Batería completa del 1 de enero: qué son los 30 fallos

## Resumen

- 612 pruebas. En la primera pasada, 574 bien y 38 con fallos.
- Repetidas solas, 8 pasaron. **Quedan 30.**
- De esas 30:
  - **Fallos claros de funcionamiento de la app: ninguno encontrado.**
  - **1 detalle visual de la app** (el billete de avión se parte en dos líneas).
  - **1 que tiene que decidir Eric** (candado en «Subir entrada», de esta noche, V133b).
  - **27 son pruebas viejas** (la app cambió a propósito y la prueba no se ha puesto al día).
  - **1 sin aclarar** (`pruebaV102b`).
  - Ninguna se ha podido achacar con seguridad a la fecha de hoy.
- **Regresiones de las tandas V133 (a-f):** no he encontrado ninguna que rompa algo. Las que vienen de V133 son cambios hechos a propósito, salvo la duda del candado.

Ojo: varias pruebas se paran a mitad al primer fallo. Lo que venía después no se ha comprobado (se marca «se corta»).

No se ha tocado código de la app ni de las pruebas.

## Lo de la app (primero)

| Prueba | Nº de fallos | ¿Fallo de la app o prueba vieja? | Qué es |
|---|---|---|---|
| `pruebaV111k` | se corta | **App, solo visual** (viene de V132h §2, 31-dic) | En el billete de avión, «Barcelona · BCN → Roma · FCO» no cabe y ocupa dos líneas (regla V111k: ciudades cortas en una línea). Pasa en todas las versiones que salen en la prueba. Arreglo pequeño: en el billete, letra más pequeña o solo «BCN → FCO» (`src/lib/aeropuertosCiudad.ts`, `ladoCortoDeBillete`, cerca de la línea 346; lo usa `TarjetaBillete.tsx` cerca de la 294). Como los códigos se pusieron a propósito, Eric elige cuál. |
| `pruebaV113g` | 2 (Roma y Lanzarote) | **Decide Eric** (V133b) | Sin pase, en «Ya las tienes», el botón [Subir entrada] lleva candado y abre el pase (`src/components/route/reservas/TarjetasEntradas.tsx`, líneas 157-167). El informe de V133b dice que es a propósito, pero choca con V129f («ningún candado al subir papeles»). Si se quiere sin candado: arreglo pequeño, quitar esas dos líneas y dejar el selector de archivo. Si se quiere con candado: poner la prueba al día. |

## Sin aclarar

| Prueba | Nº de fallos | ¿Fallo de la app o prueba vieja? | Qué es |
|---|---|---|---|
| `pruebaV102b` | 1 | Sin aclarar (probablemente la prueba o la máquina) | Espera ver la pantalla de carga en «Tarjeta para presumir» al cabo de 1,5 s y no la ve. Falla también sola. El 30-dic falló una vez y pasó sola, y esa pantalla no se ha tocado desde el 14-dic. Posible motivo, sin comprobar: los datos ya están guardados y no hay nada que esperar. |

## Pruebas viejas (27)

| Prueba | Nº de fallos | Qué cambió a propósito |
|---|---|---|
| `pruebaTanda10S5_L` | 28 | V123e: antes de guardar un papel se mira que sea de este viaje. El billete de ejemplo es del 5 de diciembre y el viaje de la prueba es en marzo, así que la app responde «Esta reserva no es de tu viaje» (**comprobado**), y de ahí cuelgan muchos fallos. Los demás: los códigos «BCN» en el billete (V132h) y que sacar el QR sin pase ya es gratis (V120b). |
| `pruebaTanda10N9_vuelo` | 9 | V132h: los botones de aeropuerto llevan debajo el nombre, y la prueba los busca por el texto entero. **Comprobado:** cambiando solo eso en una copia, 29 comprobaciones y 0 fallos. |
| `pruebaTanda10N10_reservas` | 9 | 8 por lo mismo que la anterior (**comprobado:** en una copia quedan 49 bien). El otro: ahora pone «Tiene entrada a las…» en vez de «Ya entra a las…» (V132c). |
| `pruebaTanda10S10_C` | 4 | V133b §3: «Añade tu confirmación» abre la hoja directamente, sin pasar por RESERVAS. |
| `pruebaV75` | 2 | V133d: la hoja nueva propone otras horas de ejemplo (08:30 / 11:15) y guarda la que se ve (regla V55). |
| `pruebaV76_a` | 4 | 2 por las mismas horas (V133d). 2 porque el «+» gris abre ya los archivos (V132a), no lleva a RESERVAS. |
| `pruebaV76_b` | 2 | El «+» gris abre los archivos (V129s / V132a). |
| `pruebaV80_a` | 1 | Lo mismo (ferry). |
| `pruebaV124a` | 1 | V133d: la hoja compartida de tren, bus y ferry cambió el código; el orden en pantalla de «otra reserva» es el correcto. |
| `pruebaV114d` | 1 | V133d: la hoja «Otra reserva» ya solo es para «otra»; las notas siguen ahí. |
| `pruebaV119a` | 1 | V133d: la hora de llegada de tren o ferry es opcional, así que lleva papelera. |
| `pruebaV102e` | 1 | V133a: un archivo nuevo tiene una función propia con el mismo nombre; la letra es la correcta. |
| `pruebaTanda10S8_A` | 1 | V133e: varios archivos a la vez; la prueba busca la línea de código antigua. El comportamiento es el mismo. |
| `pruebaTanda6z2` | 4 | V133c: el signo «€» aparece en reglas para LEER papeles, no se enseña a nadie. |
| `pruebaTanda7_ficha` | 1 | V132h §2: ahora sale «Barcelona · BCN». |
| `pruebaV109c` | 4 | V132c §5: en vez de «Buscando entradas…» sale la pantalla de carga. |
| `pruebaTanda10N4_menus` | 1 | V131e §3: «Añadir a alguien» es un botón dorado, sin la línea gris. |
| `pruebaV123b` | 4 | Lo mismo (V131e). |
| `pruebaTanda10N6_entradas` | 1 | V132c: «Tienen entrada a las…». |
| `pruebaTanda10N6_explorar` | 3 | V130n §4: el menú «···» ya no lleva [Deshacer]; los otros 2 cuelgan de ese. |
| `pruebaTanda10N6_cuentas` | 2 | V130l: ya no hay bloques «Ruta» y «Extras». |
| `pruebaTandaHOY2_A` | 4 | V130n: lo que «no cabía» ya no va a Lugares pendientes. |
| `pruebaV77_motor` | se corta | V130n: lo mismo. No se ha comprobado lo que viene después. |
| `pruebaV111e` | se corta | V130p: busca un archivo que se borró (la ficha de restaurante). No se ha comprobado el resto. |
| `pruebaTanda10N_reservas` | se corta | V129q: junta dos entradas iguales a la misma hora. Ya se sabía. |
| `pruebaTanda10N2` | se corta | V129n: se quitó la línea «pendiente». Ya se sabía. |
| `pruebaTanda10N5_gastos_enLaApp` | se corta | V130l / V131c: la etiqueta «Va a la cuenta común» ya no existe. Ya se sabía. |

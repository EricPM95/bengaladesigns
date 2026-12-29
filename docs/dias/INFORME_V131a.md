# INFORME V131a · Reservas: lo del repaso del 29-dic

Marcas: ✅ hecho y visto en la prueba de pantalla (Roma y Lanzarote, nuestra ruta y «la hago yo») · 👀 hecho sin ver en pantalla · ❌ no hecho · ❓ duda.
Pruebas antes de subir: `pruebaRepaso` 32 puntos, 0 fallan · `tsc` y `npm run build` bien · `pruebaDestinos` 215, 0 fallos · `pruebaV131a` 66, 0 fallos. El api-server se reinicia al acabar la V131b (esta tanda no toca el servidor).

No hay migración nueva. **La 0119 (de la V129z) sigue haciendo falta** (ver punto 7; su SQL está en INFORME_V129z.md).

## 1. Una reserva con ida y vuelta es UN archivo para los dos billetes
- ✅ Sale en «La reserva» de las pestañas Ida y Vuelta. También se guarda en los dos al subirla desde [Subir reserva] del bloque (antes podía quedarse solo en la ida).
- ✅ Al quitarlo desde uno, se quita de los dos.
- 👀 Dos archivos distintos van por separado.
- 👀 Tren, bus y ferry (mismo código).

## 2. El aviso de la reserva, sin hablar de tarjetas si ya están todas
- 👀 Con todas las tarjetas, el aviso se queda en «Ya hemos añadido los datos de tu reserva».
- 👀 Tren, bus y ferry igual.

## 3. «Billetes» con las caras, como el hotel
- ✅ Caras junto a la flecha, con la misma pieza que el hotel.
- ✅ ✓ a la izquierda solo cuando todos tienen la suya.
- 👀 Cambian al marcar en «¿Quién va?» y con [Solo el mío]; tren, bus y ferry.

## 4. Lo que trae la tarjeta de embarque, también a «Más datos»
- ✅ Terminal y embarque pasan a la hoja y a la fila compartida de quien la sube. **Causa:** se guardaban solo en el móvil (se saltaba la copia al grupo), y dentro de la hoja se perdían si no se pulsaba [Guardar].
- 👀 La línea gris «Actualizado con la tarjeta de embarque» y que llegue al otro móvil.
- 👀 La casilla vacía enseña «Ej. 07:50».

## 5. «Leyendo tus tarjetas de embarque…», en grande
- ✅ Tarjeta de embarque: la misma pantalla, con un QR y sin texto gris. «Leyendo tu reserva…» no se ha tocado.
- 👀 Varias tarjetas, entradas y billetes de tren, bus y ferry.

## 6. GRAVE: borrar el hotel «Para todos» deja restos distintos en cada móvil
- ✅ Imitando el borrado desde otro aparato, no queda nombre, reserva ni nº de reserva. **Causa** (arreglada en la V129z): se iba el hotel, pero el nº de reserva guardado en el móvil y las filas del papel se quedaban; con la zona puesta, parecía un hotel «Monti» a medias.
- 👀 Que la zona quede sola y con su papelera. **No se ha probado con dos cuentas reales.**

## 7. «Tu grupo ya las tiene» sigue sin llegar
- 👀 **Causa:** lo que quien administra añade «solo para sí» se guarda en una tabla privada que la consulta del grupo no miraba, y las excursiones no se mandaban. Lo arregla la migración **0119**: hasta que la pegues en Supabase, seguirá igual. No se puede comprobar contra la base de verdad.
- 👀 «Va a otra hora»: misma causa y mismo arreglo.

## 8. Al guardar una entrada, la pantalla va a donde ha ido
- 👀 Desde RESERVAS, al guardar una de «Por reservar», sube al bloque y la resalta.
- 👀 Excursiones igual. Las reservas que no cambian de sitio no se mueven.

## 9. Nunca los botones del pase sin pase
- 👀 **Causa:** si fallaba la pregunta al servidor, se daba todo por abierto. Ahora se queda lo último sabido y, sin nada, ni botones ni candado; vuelve a preguntar (3 veces).

## 10. Quitar a alguien del coche no cambia la cartera
- 👀 **Causa probable:** quien había dicho [Sí] se volvía a sumar al reparto aunque después se le desmarcara. Ahora manda lo último. No he podido repetir tus pasos en pantalla: **mírala tú**. No he tocado `presupuesto/`.
- 👀 [No] en coche, vuelo, tren y hotel: aviso de arriba, sin [Deshacer].

## 11. La aerolínea cambia al momento al escribir el número de vuelo
- ✅ Sale con 2 caracteres, desaparece al borrar y con 1 sale una lista corta.
- 👀 En las escalas. Tren, bus y ferry no tienen código, así que no cambian.

## 12. «Ver la app sin pase» no hace nada en una cuenta de administrador
- ✅ Con el interruptor puesto, la app queda sin pase al momento.
- 👀 **Causas:** al arrancar, mientras cargaba la cuenta, el interruptor se apagaba solo; y la pastilla de RUTA no volvía a preguntar. **Pruébalo con la cuenta de ALI** (yo no puedo entrar en ella).

## Para volver a mirar en el repaso
Tarjetas de vuelo en RESERVAS (fila «Billetes»), subir tarjetas y entradas (pantalla de lectura), hoja del vuelo (aerolínea, «La reserva»), coche y cartera, preguntas de [No], guardar una entrada y «Ver la app sin pase».

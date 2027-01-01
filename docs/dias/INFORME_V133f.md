# V133f · Reservas: con el pase, la IA vuelve a leer sola

## 1. Al conseguir el pase, todo se relee solo

- **La IA vuelve a leer sola, por detrás, los archivos ya subidos. Una vez por archivo (cuenta para el tope invisible).**
  - ✅ HECHO. Al pasar de «sin pase» a «con pase», los archivos guardados del viaje se leen sin que nadie haga nada. Cada archivo, una vez. Cuenta para el tope como cualquier lectura. Probado con una lectura de mentira, nunca con la de pago.
  - 👀 HECHO SIN VER EN PANTALLA: el **día de prueba**. Hasta ahora el servidor no dejaba leer ese día; ahora deja solo esta relectura (`server/billete/lectura.js` y `server/index.js`). Subir un papel a mano sigue siendo del pase. No se ha probado contra el servidor de verdad.
  - ❓ DUDA: solo relee el móvil que ha visto el viaje «sin pase» y después lo ve «con pase». Así no se vuelve a leer lo que ya se leyó al subirlo. Un móvil nuevo, que nunca lo vio sin pase, no relee. Y la marca de «ya leído» es de cada móvil: otra persona del viaje puede volver a leer el mismo archivo una vez. ¿Vale así, o lo guardamos para todo el viaje (haría falta una migración)?
- **Lo claro se coloca solo y en silencio; solo se rellena lo vacío.**
  - ✅ HECHO en pantalla: el nº de reserva de una entrada se rellena solo, sin avisos.
  - 👀 HECHO SIN VER EN PANTALLA: el billete sin dueño cuyo nombre es de alguien del viaje pasa a su fila (probada la regla, no la pantalla); billete (localizador, terminal, puerta, embarque, altura, asiento, coche y equipaje; el asiento y lo personal, solo si el papel es de una persona); tren, autobús o ferry suelto (nº de reserva, compañía, número, asiento, coche y hora de llegada); hotel (dirección, horas de entrada y salida, teléfono y nº de reserva); coche de alquiler (modelo y código).
  - ❌ NO HECHO: la hora del vuelo de «Llegada y vuelta» no se rellena sola (cambiarla reorganiza días y eso pide preguntar). La hora de una reserva nunca está vacía (es obligatoria). Del coche de alquiler no se rellenan horas ni lugares.
- **Lo que necesita respuesta va a la CAMPANA con punto rojo, abre la reserva con su pregunta; «!» en RESERVAS; sin aviso arriba y sin pantallas.**
  - ✅ HECHO: «Hemos leído tus reservas con el pase · 1 cosa por revisar», con punto rojo. Al tocarlo abre RESERVAS y la pregunta «PEPE LOPEZ no está en el viaje · ¿Lo añadimos?». Al decir «Sí», la persona entra con su entrada y el aviso desaparece. No sale ninguna pantalla sola ni aviso arriba. El «!» se ve (ojo: en el viaje de prueba quedan entradas sin reservar, que también lo encienden).
  - 👀 HECHO SIN VER EN PANTALLA: el «papel no cuadra». Si el día del papel no es el de la reserva (entradas, excursiones, reservas sueltas) o el de entrada del hotel, no se cambia nada y sale en la campana; al tocarlo, una hoja con las dos fechas y [Entendido].
  - ❌ NO HECHO: el «no cuadra» de los billetes de «Llegada y vuelta» (ida y vuelta) no se comprueba en la relectura.
- **Apuntar el aviso en `src/lib/politicaDeAvisos.ts`.**
  - ✅ HECHO (`AVISO_DE_RELECTURA`: sin franja arriba, sin sonido, se queda hasta resolverlo).

## 2. Pruebas

- **Sin pase, subir un papel con un nombre de fuera; activar el pase: sin pantallas, campana y pregunta. Roma y Lanzarote. Añadir a `pruebaRepaso`.**
  - ✅ HECHO: `scripts/destino/pruebaV133f.mjs`, en Roma y Lanzarote, con «nuestra ruta» y «la hago yo». Punto «V133f» añadido a `pruebaRepaso`. El papel es inventado (`docs/pruebas/v133f_entrada_de_fuera_inventada.pdf`). El paso al pase se ha hecho con el interruptor «Sin pase (prueba)», no con una compra.
  - Resultados: pruebaV133f (parte con navegador y sin él), 60 bien y 0 mal. pruebaDestinos, 215 y 0. `tsc` y `npm run build`, bien.
  - Red de seguridad, solo los puntos cercanos, todo en 0 fallos: V133f (60), V133e (57), V133d (140), V133c (58), V133b (43), V133a (47) y «Pase» (pruebaV126a 53 y pruebaV125f 30). El resto de `pruebaRepaso` NO se ha pasado.

## 3. Final de la noche: batería y apagar

- **Pasar la batería si el otro Code ya subió su informe.**
  - ❌ NO HECHO: Eric ha pedido no pasar la batería.
- **Si no está, no pasarla y apuntarlo.**
  - ✅ HECHO: queda apuntado aquí. El apagado del PC no lo hace este agente.

## Migración

Ninguna.

## Para volver a mirar en el repaso

- La campana (Avisos): el aviso nuevo, con punto rojo.
- RESERVAS: el «!» del menú y la hoja «¿Lo añadimos?».
- Después de comprar el pase (o el día de prueba) con papeles ya subidos: que los datos que faltaban aparezcan y que no cambie nada de lo escrito a mano.
- En Lanzarote se comporta igual que en Roma (probado con Timanfaya).

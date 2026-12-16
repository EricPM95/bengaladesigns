# V105c · RESERVAS más limpia

Tanda de 6 puntos. Sin diseño nuevo (salvo lo que ya hay en la app).
Antes de empezar haz `git pull`. Todo vale para TODOS los destinos.

Reglas de siempre:
- No abras ni leas ningún archivo `.env*`. Nunca escribas ni enseñes una clave.
- Ninguna prueba toca el Supabase de producción.
- Design es un prototipo: mandan nuestros textos y datos. Un solo botón dorado por pantalla.
- «medalla» y «gema», nunca «sello» (salvo el pasaporte). Fuera solo los nombres de Booking, Civitatis y Stay22 (restaurantes y sitios sí llevan su nombre). Sin palabras con género.
- Todo vale para todos los destinos.
- No quites nada que funcione sin apuntarlo en DECISIONES.
- **Los botones flotantes (la pestaña oscura y el [+] del Perfil) no se mueven ni se rediseñan** salvo lo que diga este prompt.
- Push sin --force. Nada de `git stash`, `git restore` ni `git checkout` de archivos.
- Como mucho 1 Chrome de prueba.
- Si hace falta una migración, para y dímelo.

## 1. Todas las tarjetas de RESERVAS en BLANCO
- Las tarjetas guardadas (vuelo de ida y vuelta, también «Falta añadir la vuelta», alojamiento, entradas, excursiones, coche) y las de «Por reservar» de Entradas y Free Tour: **fondo blanco con su borde**, como la tarjeta del Precio. Hoy salen en crema. Lo de dentro no cambia.
- Dime desde qué tanda salían en crema.

## 2. Bloques CERRADOS: solo la cabecera
- Un bloque cerrado enseña solo icono + título + estado («Listo», «Falta…», «1 de 9 reservadas»). Hoy «Alojamiento · Listo» cerrado enseña la línea del pase debajo: fuera. La línea del pase sale solo con el bloque ABIERTO. En todos los bloques.

## 3. Botones «Reservar entrada»: ninguno dorado en RESERVAS
- Todos como hoy Museos Vaticanos y Panteón (blanco, borde dorado fino, texto oscuro), también el del Coliseo. El dorado de la lista se queda en «¿Ya la tienes? Añádela». Fuera de RESERVAS, la regla de un solo dorado sigue igual. Apúntalo en DECISIONES.

## 4. Botones y flechas
- **[+ Añadir una reserva]** baja: justo encima de «Útil para el viaje» (debajo del último bloque). Mismo botón.
- **Buscador de alojamiento (Stay22):** añade nuestra flecha de volver flotante (el círculo con aro dorado de siempre), arriba a la izquierda encima del buscador, sin tapar sus botones. Vuelve a RESERVAS › Alojamiento. Captura.

## 5. La pestaña «Entradas» de una ficha
- Desde **[Reservar entrada] de RESERVAS**, la ficha se abre con el tirador lo más arriba posible (el mapa, una franja pequeña): las entradas se ven a la primera, en cualquier móvil. Desde el mapa o DÍAS, como ahora.
- Orden de la lista: primero las entradas y visitas de ESE sitio; el **Free Tour siempre el último**, y solo si su recorrido pasa por ese sitio.
- **Un solo «¿Ya la tienes? Añádela»**, al final de toda la lista (hoy hay uno debajo de cada tarjeta).

## 6. «Excursiones y actividades»: sin entradas
- Hoy el carrusel copia «Actividades en Roma» de la página del destino (Coliseo, Vaticanos, Free Tour…), que ya están en «Entradas y Free Tour». Aquí salen **solo excursiones y actividades** (barco, kayak, Vespa, clase de cocina…), nunca una entrada a un sitio ni el Free Tour (`ExcursionesReservas.tsx`).
- Roma: las 8 de `_excursiones.json`, Pompeya primero. Lanzarote: quita las que sean entradas.
- [Ver todas] igual, sin entradas. Cuando llegue la API de Civitatis, de más opiniones a menos (deja una nota en el código).
- La página del destino NO cambia.

Al terminar esta tanda: commit y push (sin --force), apunta lo decidido en `docs/dias/DECISIONES_V105c.md`, capturas a 390 px en `docs/dias/V105c_capturas/`, y **sigue con la siguiente tanda sin esperar**. No apagues el PC todavía.

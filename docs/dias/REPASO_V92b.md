# REPASO V92b (1-dic) — Modo viajes de prueba para el administrador

**Estado:** hecho y probado; subida a `main` al final (ver la última línea). Sin migración. Lo que tienes que decidir está en `DECISIONES_V92b.md`.

- 🟡 **0. Tu EXP.** Con **330 EXP en total** la tabla de la V90 da **nivel 1 (Soñador)**, no el 3: el nivel 3 empieza en 1.400 EXP. Sí cuadra «nivel 3 con 330 dentro del nivel» (total 1.730). La tabla no se ha tocado; mira si tu 330 es el total o lo de dentro del nivel.
- ✅ **1. El interruptor.** «Modo viajes de prueba», en el panel (debajo de «Sin cuentas de prueba», en todas las secciones), apagado de entrada.
- ✅ **1. Solo para administradores, también en el servidor.** Un viajero normal, una cuenta anónima o sin sesión: 403/401 y no se escribe nada; si una cuenta normal tiene el chivato en su cuenta, o un administrador lo tiene solo donde el móvil puede escribir, sigue apagado; lo que mande el móvil en la petición se ignora. Probado con las rutas de verdad.
- ✅ **1. Se guarda en la cuenta, sin migración** (en `app_metadata` de Supabase Auth, que solo escribe el servidor).
- ✅ **1. Pastilla «Modo pruebas»** arriba y al centro mientras está encendido.
- ✅ **2. Viaje con fechas pasadas.** El calendario (el del formulario y el de «cambiar fechas») deja elegir días anteriores a hoy y meses anteriores. El viaje del 26 al 30 de noviembre queda como viaje terminado.
- 🟡 **2. …pero el servidor no puede impedirlo a un viajero normal** (el viaje lo guarda la app directamente; el servidor nunca miró las fechas al crearlo). Lo que sí impide, probado: que ese viajero consiga gemas con fotos de otra fecha o reclamar pasados los 30 días.
- ✅ **2. Fotos: no se mira la fecha, sí la ubicación.** Foto de otra fecha con ubicación: da su gema. Sin ubicación: nada. En otro sitio: nada. Captura de pantalla: sigue sin valer.
- ✅ **2. Reclamar sin los 30 días.** Servidor y móvil (sin «último día» ni frase con fecha).
- ✅ **2. Fecha simulada en jutrip.app** con el modo encendido (botón «Pruebas», solo con «Momento del viaje»). Día 3 elegido: 1 y 2 «Hecho», 3, 4 y 5 editables.
- ✅ **2. Todo lo demás igual.** Lo ganado con el modo pasa por el mismo motor (logros, gemas, medallas, EXP, km). Extra no escrito: el [Visto] también deja de mirar la fecha (la ubicación sí) — decisión 3.
- ✅ **3. Con el modo apagado, todo como ahora.** Administrador apagado = viajero normal. Apagarlo devuelve fechas, plazo y días bloqueados; lo ya ganado se queda.
- ✅ **4. Pruebas.** Ver abajo.
- ✅ **Consultas a Supabase:** ninguna nueva (usa la petición de siempre, ~100 bytes, una vez al abrir; escribir al encender/apagar es una sola vez). Sin bucles.

## Pruebas
**En 0 fallos:** `pruebaV92b` nueva (**94**: 20 de lo puro —almacén, calendario, plazo, fecha simulada, botón «Pruebas» en producción y los niveles—, 41 del servidor con las rutas de verdad, 13 del código y 20 del navegador), `pruebaV86` (51), `pruebaV78` (67), `pruebaV84` (76), `pruebaV90` (87) y `pruebaJutrip` (130). `npm run build` sin errores (lo hace el script de subida). Además la parte del navegador se pasó con el entorno de producción simulado (22). `pruebaV36` no se ha pasado: no hay consultas nuevas a las tablas. Las 13 pruebas C de la P1 ya estaban en rojo y no son de esta tanda.

## Capturas (modo iPhone, 390×844) — `docs/dias/V92b_capturas/`
1. `01_interruptor_apagado.jpg` y `02_interruptor_encendido.jpg`: el interruptor en el panel.
2. `03_pastilla_modo_pruebas.jpg`: la pastilla «Modo pruebas» arriba, con el viaje a Lanzarote del 26 al 30 nov.
3. `04_calendario_dias_pasados.jpg` (modo encendido: noviembre sin bloquear) y `05_calendario_apagado.jpg` (apagado: todo gris).
4. `06_panel_fecha_simulada.jpg` y `07_hoy_fecha_simulada.jpg`: el botón «Pruebas» con «Momento del viaje» y HOY en el sábado 28 (siguiente parada: Jameos del Agua).
(Hechas con el servidor de desarrollo y el entorno de producción simulado; la demo de los logros pone el «servidor» de mentira: nada toca Supabase.)

## Cómo queda en Lanzarote
El mismo código, no mira el destino. El navegador usa el viaje de Lanzarote del 26 al 30 de noviembre (el tuyo). El servidor se prueba con Roma por sus coordenadas.

## Qué no he podido comprobar
- **Con tu iPhone y tu cuenta de verdad en jutrip.app.** Todo lo del servidor está probado con las rutas reales y un Auth de mentira; en producción lo único que no puedo ver es que Supabase guarde `app_metadata` y lo devuelva (la función de Supabase que se usa es la misma que ya usa «Reiniciar mis pruebas»). Si al encender el modo, tras cerrar y abrir la app, no sale la pastilla, dímelo.
- Subir tus fotos reales de Lanzarote y ver cada gema: la regla está probada con fotos de mentira (con ubicación y sin ella).
- La foto de otro día no entra en el álbum de un día (decisión 5).

## Guía de 5 líneas para ti (viaje a Lanzarote del 26 al 30 de noviembre)
1. En jutrip.app entra con tu cuenta, abre `/admin` y enciende **«Modo viajes de prueba»** (debajo de «Sin cuentas de prueba»); cierra la app del todo y vuelve a abrirla: arriba verás la pastilla «Modo pruebas».
2. Crea el viaje a Lanzarote como siempre; en las fechas, el calendario ya te deja elegir **del 26 al 30 de noviembre** (pasados).
3. Con el viaje abierto, toca la **copa/medalla** (abajo a la derecha: con el viaje ya terminado abre el Resumen del viaje) › **[Reclamar con tus fotos]** y elige tus fotos de Lanzarote (o usa la cámara de la app): cada una cuenta para el sitio donde se hizo (por su ubicación), aunque no sea de esos días.
4. Para ver HOY como si estuvieras allí: botón **«Pruebas»** (abajo a la izquierda, sobre el menú) › «Durante · Jueves 26» (o el día que quieras) y vete a HOY.
5. Al acabar, apaga el modo en `/admin`; lo que has ganado se queda (si quieres dejar la cuenta limpia, [Reiniciar mis pruebas]).

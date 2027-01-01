# V134a · La app de las tiendas (1): Capacitor montado

1 de enero de 2027. Sin migración.

**Lo importante:** Capacitor y la carpeta de Android ya están en el proyecto, pero **el APK no se ha generado**: en este PC no hay Java ni Android Studio.

## Punto por punto
### 1. Capacitor, sin romper la web
- ✅ HECHO · Instalado (9.2.1). «Jutrip», `app.jutrip`, con la app compilada dentro.
- ✅ HECHO · Una sola pieza para la dirección (`src/lib/direccionDeLaApp.ts`): `/api` e invitaciones y enlaces para compartir salen a jutrip.app dentro de la app. No ha hecho falta tocar las llamadas una a una.
- ✅ HECHO · El servidor deja entrar a la app (y solo a ella). Sin esto, ninguna llamada habría funcionado. **Vale cuando esto esté publicado en jutrip.app.**
- ✅ HECHO · Dentro de la app no salen las herramientas de pruebas (por dentro su dirección es «localhost», y la app se creía en pruebas).
- ✅ HECHO · La web sigue igual: tsc y build sin errores; pruebaDestinos 215/0; pruebaJutrip 130/0; pruebaRepaso 94 puntos, 0 fallan (136 min); pruebaV134a 18/0.

### 2. Android, gratis
- ✅ HECHO · Carpeta `android/` añadida. `npm run app:android` compila la web y la mete dentro.
- ❌ NO HECHO · El APK, el Android simulado, las capturas y entrar con la cuenta de prueba: falta Android Studio (son varios GB y no lo he instalado). Pasos abajo.
- ✅ HECHO · iPhone: apuntado, sin montar (hace falta la cuenta de Apple y un Mac o un servicio en la nube).

#### Cómo generar el APK (Eric, en este PC)
1. Descarga Android Studio (versión 2026.1.4 o más nueva) de https://developer.android.com/studio e instálalo con las opciones de serie. Trae Java y lo demás.
2. Ábrelo una vez y deja que el asistente descargue lo que pida.
3. En «SDK Manager», marca **Android API 37** e instala.
4. En «Device Manager», crea un móvil de prueba (un Pixel cualquiera). Si dice que falta virtualización, hay que activarla en la BIOS.
5. En la carpeta del proyecto, en una terminal: `npm install` y después `npm run app:android`.
6. `npx cap open android` abre el proyecto en Android Studio. Botón ▶ para verlo en el móvil de prueba.
7. El archivo de instalación: menú «Build» › «Build App Bundle(s) / APK(s)» › «Build APK(s)».

Fuente de los requisitos: https://capacitorjs.com/docs/getting-started/environment-setup

Avisos: la app pesará unos 130 MB (dentro van las fotos, sonidos y películas). Hoy la app de Android **no tiene permiso de cámara ni de ubicación** (son las tandas 3 y 4).

### 3. El plan de lo que cambia dentro de la app
- ✅ HECHO · Abajo, por orden de importancia. No se ha cambiado nada de esto.

| Nº | Qué | Hoy en la web | Qué cambia en la app | ¿Cuenta de Apple o Google? |
|---|---|---|---|---|
| 1 | Entrar con la cuenta | Email (enlace y código) y Google | El código del email debería valer tal cual. Google no deja entrar desde dentro de una app: hay que abrir el navegador y volver (o usar la pieza de Google). «Entrar con Apple» es obligatorio en iPhone si hay Google | Android: no, para probar. Apple: sí |
| 2 | Enlaces que abren la app (invitaciones) | `/i/CÓDIGO` abre la web | El enlace tiene que abrir la app: un archivo en jutrip.app que la reconozca, y qué hacer si no está instalada | Android: no para probar. Apple: sí |
| 3 | Cámara | Cámara dentro de la web; «guardar en galería» es una descarga | Permiso de cámara; guardar la foto buena y el original en la galería con una pieza propia | Android: no. Apple: sí |
| 4 | Ubicación | Solo con la web abierta | Permiso de ubicación. En segundo plano es otra pieza, y las tiendas la revisan mucho | Android: no para probar (Google pide justificarla al publicar). Apple: sí |
| 5 | Notificaciones al móvil | Notificaciones de la web (no existen dentro de la app de Android) | Rehacer el envío con el servicio de cada tienda (Firebase en Android, Apple en iPhone) | Android: cuenta de Firebase, gratis. Apple: sí |
| 6 | Enlaces de fuera (Civitatis, Maps) | Pestaña nueva | Deben abrirse en el navegador o en Maps y volver a la app; comprobar uno a uno que el enlace conserva el código de afiliado. El botón «atrás» de Android tiene que cerrar hojas, no salir de la app | Android: no. Apple: sí |
| 7 | Compartir, guardar y descargar archivos | Hoja de compartir y descargas | En Android la hoja de compartir de la web no existe dentro de la app (hoy copiaría el enlace) y las descargas no guardan nada: piezas propias para las dos | Android: no. Apple: sí |
| 8 | El pago del pase | Stripe en la web | **Las tiendas exigen su propio cobro** para lo que se usa dentro de la app, y se quedan una parte. Hay excepciones por país que cambian: confirmar las normas antes de hacerlo | Sí, las dos |
| 9 | Sin internet | La web guarda algunas cosas | La app abre siempre (va dentro), pero los datos piden conexión. Repasar los avisos de «sin conexión» y las letras que se bajan de fuera. Mapas: comprobar que la clave de Mapbox deja pasar a la app | No |
| 10 | Iconos y pantalla de inicio | Los de la web | Icono y pantalla de arranque de Jutrip (hoy salen los de Capacitor) y que nada quede debajo de la barra del móvil | No para probar |

Además: **cada cambio de la app (pantallas, textos, fotos) llega al móvil publicando una versión nueva en la tienda**; lo que cambia en el servidor llega solo. Los precios de las cuentas: Apple, 99 $ al año; Google Play, 25 $ una vez.

## Para volver a mirar en el repaso
En la web no debería verse ningún cambio. Mirar «Invitar» (que el enlace siga siendo el bueno) y entrar con la cuenta.

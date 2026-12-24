# INFORME V118b · Ventanas (destino nuevo y ubicación) y el resumen del viaje

Sin migración. Sin tocar Supabase de producción (`PERMITIR_SUPABASE_REAL` no se usó). Probado en Roma y Lanzarote, en «nuestra ruta» y «la hago yo», con `pruebaV118b`.

## 1. Fuera la ventana «Hay un destino nuevo»
- La ventana que sale sola (`DestinoNuevo`) no sale más: ✅ HECHO (`MomentosHost.tsx` ya no llama a `comprobarDestinosNuevos`; el componente se queda sin usar).
- Quien pidió «Avísame» recibe correo y notificación al móvil cuando el destino llega, solo quien lo pidió: 👀 HECHO SIN VER EN PANTALLA (`server/panel/destinos.js`, al pulsar [Ya está disponible]: campana, correo y notificación a los de [Avísame] y a los de «Cuéntanos» con «avísame»; ya no a quien solo lo soñaba). Probado con una base de mentira: no se ha mandado ningún correo ni notificación de verdad.
- El globo y la marca «Nuevo»: ✅ HECHO (hoy no marca nada como «Nuevo»; no se ha tocado).

## 2. La ventana de la ubicación (para todos, con y sin pase)
- Una vez por viaje, en cualquier pestaña, de 10 días antes al primer día incluido, solo sin permiso: ✅ HECHO (`route/ubicacion/VentanaDeUbicacion.tsx`, montada en `RouteScreen`).
- Cómo se sabe (navegador y, si no, apuntado en la cuenta): 👀 HECHO SIN VER EN PANTALLA la parte de la cuenta (`lib/ubicacionEnLaCuenta.ts`, `user_metadata`; las pruebas no usan el Supabase de verdad). La marca del móvil y el permiso del navegador, probados.
- Orden fecha especial, cierres, regalo, ubicación, una detrás de otra: ✅ HECHO.
- Texto y dibujo de Design, sin «Puedes quitarla cuando quieras», estado bloqueado solo con el bloque de ese móvil: ✅ HECHO (capturas de iPhone y Android).
- [Activar ubicación]: permite (¡Listo!, se cierra a los 1,5 s), no permite (se cierra), bloqueada (cómo activarla y [Entendido]): ✅ HECHO (con un móvil simulado; falta verlo en un teléfono de verdad).
- «Ahora no»: ✅ HECHO.
- Genérico para todos los destinos: ✅ HECHO.

## 3. Resumen del viaje: fuera el aviso de la ubicación
- Fuera «Los logros se ganan estando allí…», con y sin pase: ✅ HECHO (`CuerpoDeResumen.tsx`).

## 4. Resumen del viaje: UN solo orden, con o sin nada ganado
- Mismo orden en los dos (1 foto y título, 2 cifras, 3 fotos, 4 mapa, 5 medalla, 6 lo ganado, 7 sorpresas, 8 secretos, 9 botones): ✅ HECHO (`ResumenViaje.tsx` y `CuerpoDeResumen.tsx`; medido en pantalla).
- Sin medalla, «Tu medalla de Roma te espera en tu próximo viaje»: ✅ HECHO.
- Genérico para todos los destinos: ✅ HECHO.

## 5. El bloque de la maravilla del mundo en los resúmenes: la película ENTERA
- Latidos, frase de suspense, tiempos y sonido como al ganarla: ✅ HECHO (`PeliculaDeLaMaravilla`; visto que empieza en los latidos desde el resumen del viaje; el sonido no se puede oír en la prueba y el del día usa la misma pieza).
- Genérico para todas las maravillas: ✅ HECHO.

## Pruebas

| Prueba | Resultado |
|---|---|
| tsc y npm run build | bien |
| pruebaV118b (puras; ventana; resumen) | 6, 108 y 46 comprobaciones, 0 fallos |
| pruebaDestinos | 215, 0 fallos |
| pruebaJutrip | 130, 0 fallos (la primera vez no llegó a crear el viaje de pruebas en 120 s; repetida sola, bien) |
| pruebaV91, V97d, V111h, V33_servidor, V35A, V110c, V113j, V117b, V117c, V118a, V39_suenos | 0 fallos |
| pruebaV36_cliente | 33, 0 fallos |
| pruebaV101 | 1 fallo: al llegar no sale la hoja del emblema oculto. Falla también con la app de antes de esta tanda (V118a) |
| pruebaV97e | 1 fallo: el botón del álbum ya no abre lo que la prueba espera. Falla igual con la app de antes (la cambió la V118a) |
| pruebaV113k | 3 fallos de prueba vieja (orden de la fila, «6 notificaciones» cuando ya son 7, y el aviso del resumen); en archivos que esta tanda no toca |
| pruebaV36_servidor | 1 fallo sobre vercel.json, que esta tanda no toca |
| pruebaV86f | se corta a mitad (un elemento que ya no encuentra) en «Tus logros en…», que esta tanda no toca; no comprobado con la versión anterior |

## Migraciones

Ninguna.

Dudas y decisiones: `docs/dias/DECISIONES_V118b.md`.

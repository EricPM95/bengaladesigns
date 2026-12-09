# DECISIONES V97g · Por dentro: producción, pruebas y sonidos

## 1. Desde desarrollo no se manda nada a producción
- **Qué pasaba:** el servidor de 8787 y las pruebas usan las claves de verdad, así que un error de pantalla de una prueba acababa en la tabla `errores_pantalla` de producción (5 filas en la V97c). Esas 5 filas NO se han borrado: lo decide Eric.
- **Cómo se sabe que es desarrollo (sin leer ningún `.env`):** `NODE_ENV !== 'production'` y sin `VERCEL` (la misma regla del contador de Supabase, `server/medidorSupabase.js`). En Vercel `VERCEL` está puesta, así que producción nunca queda frenada. Sin interruptor para saltarse el freno. En el cliente, `import.meta.env.DEV`.
- **El freno** (`server/sinEnvios.js`, montado en `server/index.js` ANTES de las rutas): estos POST contestan `202 { ok, guardado: false, desarrollo: true }` sin tocar Supabase y dejan una línea `[sin-envios]` en el registro: `/api/error-pantalla`, `/api/uso`, `/api/unete`, `/api/proponer-sitio`, `/api/avisos-destino`, `/api/avisos-viajeros`, `/api/avisos/subida`, `/api/avisos/push/suscribir`, `/api/avisos/enviar`. Toda `/api/cron/*` contesta 403.
- **Otros envíos encontrados y apagados:** correo (Resend, `server/correo.js`: sin `fetch` de mentira no sale nada), aviso al móvil (web-push, `server/avisos.js`: el paquete ni se carga), la subida de fotos de un reporte, las tareas programadas, y en el navegador el aviso de error de pantalla (`errorDePantalla.ts`) y apuntar un móvil a los avisos (`permisoAvisos.ts`, tabla `push_suscripciones`).
- **No se frena (y por qué):** el trabajo normal de una cuenta de prueba (viajes, vistos, reservas, gastos, likes…): son datos de esa cuenta, no envíos, y las pruebas con Supabase real los necesitan. El contador de peticiones ya solo corre en desarrollo.
- Consultas nuevas a Supabase: ninguna (el freno responde antes de llegar a la base).
- **Pregunta para Eric:** el navegador de desarrollo sigue escribiendo con la sesión de una cuenta real (viajes, vistos…) si alguien inicia sesión en 5173 contra el Supabase de verdad. Las pruebas bloquean `*.supabase.co`; ¿quieres que el desarrollo también lo bloquee salvo con `PERMITIR_SUPABASE_REAL=1`?
- Para que el servidor de 8787 que ya está en marcha use el freno hay que reiniciar la API (lo hace quien sube).

## 2. `pruebaPantallas8c`: 4 fallos de logros → eran pruebas viejas, no fallos de la app
- «cada hueco de Mi colección mide al menos 44»: el hueco ya no usa `minHeight` sino `height: 236` (V97d). La prueba buscaba el texto viejo.
- «la chapa pasa el año del escalón y la ciudad»: desde la V96 `Chapa.tsx` calcula `anio` y `ciudad` arriba y pasa `<ExclusivoHolo kind="roma" … anio ciudad />`. Prueba al día.
- Los dos «demo»: `src/lib/logrosDemo_ganados_datos.json` se había quedado atrás del servidor (V96/V97). Se regeneró con `node scripts/destino/generarDemoGanados.mjs` (el paso que la propia prueba indica).
- Resultado: 1719 comprobaciones, 0 fallos.

## 3. Sonidos más ligeros
- `scripts/sonidos/aligerarEstudio.mjs`: cada `.m4a` (AAC) y `.mp3` de `public/sonidos/estudio` se vuelve a codificar en su MISMO formato y con el MISMO nombre (así `data/sonidos/estudio.json`, el estudio y lo que Eric eligió no cambian) a 128 kbps (112 los de 6 s o más); misma tasa y canales. Cada archivo se acepta solo si la duración queda a ±25 ms y el volumen medio a ±0,6 dB (si no, sube de 32 en 32 kbps; uno, `emblema_maravilla_3.mp3`, pidió 160).
- Peso del estudio: **7,68 MB → 4,44 MB** (-42 %); toda la carpeta de sonidos 8,8 → 5,6 MB. 78 archivos, mismos nombres.
- Se cargan solo cuando hacen falta: ni `index.html` ni `main.tsx` precargan sonidos; el service worker no guarda sonidos al instalarse; al abrir la app no se pide ningún archivo de sonido (el de la apertura suena al tocar). `pruebaV97g` lo mide en un Chrome.
- `pruebaV40`: el tope baja de 10 a 4,7 MB y los archivos mp3/m4a del zip ya no se comparan por bytes sino por «mismo sonido» (tasa, duración ±25 ms, volumen ±0,6 dB).
- Los originales quedan en git (`git show HEAD~:public/sonidos/estudio/<archivo>`) y en el zip de Eric.

# Informe V109c

Sin migración (no hace falta). `PERMITIR_SUPABASE_REAL`: no se usó. Consultas nuevas a Supabase: ninguna (solo a nuestra API; comentadas con cuánto y cada cuánto).

## 1. Adaptar los días al elegir la zona
Con pase, en un destino de ciudad, elegir o cambiar solo la zona calcula si algún día cambia; si cambia, sale «¿Adaptamos tus días a tu zona? · Sí, adaptarlos», que hace lo mismo que Reorganizar con [Deshacer]. Sin cambios o sin pase, no sale nada. Lanzarote, comprobado: no sale la hoja nueva (ya se adapta sola), sin tocarlo.

## 2. Civitatis sin esperas
- El servidor contesta en 2,5 s como mucho y termina por detrás; la app pregunta cada 4 s (solo visible) hasta que llegan. Mientras, la ficha dice «Buscando entradas…»; la píldora de DÍAS sale al llegar.
- Renovación antes de las 4 h (a las 3 h, con la siguiente petición) y cron diario de Vercel.
- **Plan de Vercel:** Hobby sirve (cron diario + renovación al usarla), pero sin garantía de renovar cada 3 h. Para eso hace falta Pro (`0 */3 * * *`) o un pg_cron de Supabase (migración, no hecha).
- En Vercel: con caché fría, la primera persona ve «Buscando entradas…» unos segundos y las siguientes ya lo tienen (la caché se comparte por la tabla de Supabase).

## 3. Licencias de sonido
Los `claude_*.wav` constan como propios de JUTRIP (hechos con Claude, sin terceros) en el generador y en `docs/sonidos/LICENCIAS_SONIDOS.md`.

## Extra
Import sobrante de `AddToTripScreen` ya subido (c2c3a08a). `logs109b/` borrada (solo registros).
Aviso: `npm run build` pilló un fallo de tipos que `tsc --noEmit` no ve (id de la hoja); corregido.

## Pruebas (0 fallos en todas)
pruebaV109c (código 20, Roma y Lanzarote «Buscando» a mano y en nuestra ruta 10+10+10+10, zona 5), pruebaJutrip 130, pruebaV40 261, pruebaV107d 79, `npx tsc --noEmit` y `npm run build` completos. No toca el motor (pruebaV100_rutas no hace falta).

## Dudas para Eric
1. ¿Pasamos a Vercel Pro para renovar cada 3 h, o basta con lo de ahora?
2. En mis rutas de prueba el motor nunca cambia días solo por la zona: ¿tienes un caso real de Roma donde lo veas? Díselo al siguiente.

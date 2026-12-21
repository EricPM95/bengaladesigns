# INFORME V112a (21-dic) — día de prueba, avisos al empezar y borrar

Las decisiones, las dudas y los sitios cambiados están en `DECISIONES_V112a.md`.

## Qué se hizo, por punto
1. **Orden al abrir el primer día:** fiestas → lo cerrado → el día de prueba. La franja «Hoy es tu día de prueba» solo sale con la pantalla limpia; «Tu primer día» espera a la tarjeta de las fiestas.
2. **X en «Hoy es tu día de prueba»:** pequeña, se acuerda ese día en el móvil.
3. **«Te queda medio día…»:** una vez, al abrir HOY desde las 12:00; no se pregunta si ya se empezó a usar el día. El servidor no cambia.
4. **Pase como libro:** la portada «Tienes un día de prueba» solo desde 3 días antes (misma regla que HOY).
5. **Borrar el último viaje:** la persona se queda en el Perfil, con «Mis viajes» de viajero nuevo.
6. **Confirmación o [Deshacer]:** quitados en 6 sitios (lista en DECISIONES): eliminar viaje, quitar día, recuperar día, recuperar la ruta, cambiar un día por la excursión, pasar el día a la excursión.
7. **Mármol en las hojas de abajo:** la lista de EXPLORAR y otras 11 hojas (lista en DECISIONES).
8. **Comprobación:** `pruebaV112a` (Roma y Lanzarote, nuestra ruta y a mano, con «Sin pase (prueba)»: antes y después de las 12:00, B1 a 10, 4, 3, 1 y 0 días, X de la franja, pregunta con el día ya usado). Borrar el último viaje: `pruebaTanda10F`.

## Pruebas (resultados reales)
- `pruebaV112a`: código 28/0; Roma 32/0 (tras arreglar un montaje de la propia prueba); Lanzarote 26/0.
- `pruebaTanda10F` 84/0 · `pruebaV106d` 85/0 · `pruebaFase6y10_excursion` 102/0 · `pruebaV111i` 440/0 (actualizada: hoy simulado a 3 días del viaje).
- `pruebaJutrip` 130/0.
- `npx tsc -p tsconfig.app.json --noEmit` limpio; `npm run build` completo, limpio.
- **NO pasadas:** `pruebaV111g`, `pruebaV43`, `pruebaTanda10N6_confirmar`, `pruebaV102c`, `pruebaTandaHOY2_*`, `pruebaV36` (no tocan nada nuevo de lo que miran; sin consultas nuevas a Supabase). Conocidos no míos: V45, P2b, V3, V40B, V40D, Pantallas8b.
- **No hay captura de la hoja de EXPLORAR** (el intento salió con otra hoja); el cambio es de una clase y está comprobado en el código por `pruebaV112a`.

## Supabase real
No se usó el interruptor `PERMITIR_SUPABASE_REAL`. Sin migración. Sin cambios en `server/` (API sin reiniciar).

## Capturas
`docs/dias/V112a_capturas/` (HOY a las 11 y la pregunta a las 13; la portada del pase a 10, 4, 3, 1 y 0 días; Roma y Lanzarote).

# Informe V111j · «Tu primer día» en mármol y oro

## Qué se ha hecho
- **1. La pantalla:** `PrimerDia.tsx` pasa de azul noche a **mármol y oro** (capturas A y B). Cabecera «LUNES 21 · TU PRIMER DÍA», «Tu primer día en *Roma*», la medalla del destino «por ganar», la pastilla «HOY ya está activo». [Empezar mi día] dorado y fijo abajo; el resto hace scroll. Sale cuando sale ahora (también el día de prueba).
- **2. Lo que lleva:** «Tu día de hoy» (nuevo; datos reales del día), exclusivos bajo el título, colecciones y secretos, maravilla, UNESCO, **5 Dorados escondidos** (nuevo), los tres logros reales con medalla del escalón y los textos de «¡Tu colección crece!», **la vuelta al mundo con su medalla** y «a 140 km de «Los primeros mil»», «Logros de viajero de este viaje» sin repetir la capital y «+33 más por ganar». Sin pastillas «NUEVO».
- **3. «Cómo funciona»** solo en el primer viaje de la cuenta.
- **4. Comprobado** en Roma y Lanzarote, «nuestra ruta» y «la hago yo», sin pase, con día de prueba y con pase, primer y segundo viaje, iPhone pequeño (360) y grande (430). Capturas en `docs/dias/V111j_capturas/`.

## Dónde se cambia el destino del año
Panel › Logros y sonidos › Exclusivos (`app_config`, clave `edicion_del_anio`). Por defecto, 2027 = Roma (`server/logros/exclusivos.js`).

## Archivos
`src/components/logros/momentos/PrimerDia.tsx`, `.../primerDia/TuDiaDeHoy.tsx` (nuevo), `src/lib/coleccionCrece.ts`, `src/components/logros/dorados/Escudo.tsx` (`liso`), `server/logros/primerDia.js`, `server/logros/servicio.js`, `scripts/destino/pruebaV111j.mjs` (nueva), `pruebaV91.mjs` y `pruebaV86i.mjs` (actualizadas).

## Migración
Ninguna. Supabase: «no se usó» `PERMITIR_SUPABASE_REAL`.

## Pruebas
Ver el resumen final del agente (resultados reales).

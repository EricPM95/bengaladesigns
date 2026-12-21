# Informe V111g: el regalo de HOY desde 3 días antes y que se pueda probar

## Qué se ha hecho
1. **De 5 a 3 días.** El aviso «Te regalamos un día / tu primer día con HOY…» sale desde 3 días antes (`DIAS_ANTES_DE_LA_PRUEBA = 3`). Con 4 días o más, solo la cuenta atrás. Si el viaje se crea con 3 días o menos, sale igual. La previsión del tiempo sigue desde 5 días antes.
2. **«Sin pase (prueba)» como un viajero nuevo.** El servidor ya no dice «prueba siempre gastada» con ese modo: lee la prueba real. [Reiniciar mis pruebas] devuelve el regalo y se puede probar todo el recorrido (regalo, «Mañana es tu día de prueba», día de prueba, «¿Qué tal ayer con HOY?» y «Ya has usado tu día de prueba»). El día de prueba abre SOLO HOY; la zona, los documentos, adaptar días y el resto siguen con candado.
3. Decisiones en `docs/dias/DECISIONES_V111g.md` (incluye el cambio respecto a la V110e).

## Pruebas (reales)
- `pruebaV111g` (nueva): Roma y Lanzarote, nuestra ruta y «la hago yo»: código 7/0 y navegador 22/0 en cada una de las 4 combinaciones. Con y sin pase: «sin pase» cubierto con el modo encendido; «con pase» lo cubre `pruebaV110e`.
- `pruebaLogros1` 462/0, `pruebaV110e` 79/0, `pruebaTanda10H` 50/0, `pruebaTanda10N12_b` 63/0, `pruebaJutrip` 130/0.
- `tsc -p tsconfig.app.json` limpio y `npm run build` completo limpio.
- NO pasadas: batería completa (la tanda dice sin batería), `pruebaV36` (no hay consulta nueva a Supabase), `pruebaV100_rutas` (no se toca el motor), `pruebaV45` y `pruebaP2b` (conocidos, no son de esta tanda).
- Supabase real: no se usó (`PERMITIR_SUPABASE_REAL` no se usó).

## Migración
No hace falta ninguna.

## Capturas
`docs/dias/V111g_capturas/` (tres días antes, día de prueba y tras la prueba, en Roma y Lanzarote, nuestra ruta y a mano).

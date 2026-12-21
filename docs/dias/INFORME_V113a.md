# INFORME V113a · Cada destino con lo suyo

## Qué se hizo
1. **Búsqueda y arreglo** (src/, server/, shared/): lista completa en `DECISIONES_V113a.md` (archivo · qué ponía · qué pone). Lo principal:
   - «Tu primer día en Lanzarote» con «Tu día de hoy · Empiezas en el Coliseo… 14 paradas»: la tarjeta sacaba las paradas de la ruta que hubiera abierta en el móvil. Ahora solo las enseña si esa ruta es la del viaje de la pantalla (`rutaEsDeEsteViaje`); la fecha de arriba, igual.
   - HOY sin pase («Pase Roma», «Cuando estés en Roma»): los textos ya salían del destino de la ruta; con la ruta del viaje abierta no sale nada de Roma en Lanzarote (lo comprueba la prueba nueva, también el día de la víspera). El origen de que la ruta abierta no fuera la del viaje no se pudo reproducir sin los datos de Eric (ver dudas).
   - Escritos a mano que se han quitado: «Día pasado a Roma», «Pasar este día a Roma» (respaldo), ejemplos «Hotel Palatino» / «Via Cavour 12, Roma» / «Ciampino» / «Aeropuerto de Lanzarote», «Pompeya, Florencia…» y «La Graciosa, Fuerteventura…» del menú del día (ahora de los datos del destino, `excursions.ejemplos_linea`; añadido a Lanzarote) y la foto del Coliseo fija en la página del sorteo (ahora la portada del destino del año).
2. **`pruebaDestinos`** (`scripts/destino/pruebaDestinos.mjs`): viaje a Lanzarote y viaje a Roma, «nuestra ruta» y «la hago yo»; RUTA, DÍAS, EXPLORAR, RESERVAS, HOY antes/durante/después (sin pase, día de prueba y con pase), «Tu primer día» y el pase como libro; falla si sale una palabra o una foto del otro destino. 104 comprobaciones de navegador por destino (unos 3 minutos cada uno) + 7 de código. Comprueba también el caso de Eric (ruta de otro destino abierta → «Tu día de hoy» no sale).
3. **Regla en CLAUDE.md** (sección V113a): nada de un destino escrito a mano; antes de subir, `pruebaDestinos`; limpieza grande cada dos destinos nuevos.
4. **Capturas** en `docs/dias/V113a_capturas/`: «Tu primer día» y HOY sin pase (víspera), en Roma y Lanzarote, nuestra ruta y «la hago yo».

## Pruebas
- `pruebaDestinos`: Roma 104/0, Lanzarote 104/0, código 7/0.
- `pruebaJutrip`, `pruebaV111j` (Tu primer día; 219/0), `pruebaTanda10P_sorteo` (foto del sorteo) y `pruebaTandaLZ2b1_B` (actualizada): ver resultados en el resumen final.
- `tsc -p tsconfig.app.json` y `npm run build`: limpios.
- No pasadas: la batería completa (no se pide en esta tanda), `pruebaV100_rutas` (no se tocó el motor).
- Un Vite abierto muchas horas con HMR hace que una pantalla lazy no se abra (la nueva y V111j fallaban); con un Vite recién arrancado pasan. No es un fallo de la app.

## Migración
No hay. Cambio de datos: `data/pipeline_v2/lanzarote.json` (`excursions.ejemplos_linea`); la API se reinicia al acabar.

## Supabase real
No se usó el interruptor (`PERMITIR_SUPABASE_REAL`).

## Dudas para Eric
- ¿Recuerdas qué viaje era el de las capturas (cuenta real, viaje a Lanzarote creado cómo)? La ruta abierta no era la del viaje: si vuelve a pasar, el viaje abierto en HOY y RUTA sería de Roma. La guarda de «Tu primer día» evita lo visto; el origen (sincronización al cambiar de viaje) necesita su caso.
- Lo que se deja para la limpieza de después de Madrid (motor de coche, avisos del tiempo por nombre, fotos de «Fuentes»/«Hoteles» de EXPLORAR): ver `DECISIONES_V113a.md`.

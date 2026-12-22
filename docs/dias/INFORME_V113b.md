# INFORME V113b · «Tu primer día», borrar viajes y fecha simulada

**Qué se ha hecho**
1. «Tu primer día en…» solo sale si ese día HOY está abierto (pase, cobro apagado o su día de prueba). Sin pase y con la prueba gastada, el día 1 va directo a HOY sin pase, con arriba «Hoy empieza tu viaje a {destino}». No se apunta como visto (si luego hay pase, sale).
2. Borrar un viaje quita todo lo pendiente de enseñar (Tu primer día, sorpresas, resúmenes, logros de viajero, vuelta al mundo, destinos nuevos, hoja de logros). Con 0 viajes, «Tu primer día» nunca. El caso exacto de Eric no se pudo reproducir (10 min); se arregló la causa que sí se encontró (ver DECISIONES).
3. La franja de arriba enseña «Fecha simulada: 31 dic» (con la fecha real, no sale).
4. «Guarda tus recuerdos» con el círculo de mármol.

**Pruebas:** pruebaV113b 54/0 (Roma y Lanzarote, nuestra ruta y a mano) · pruebaJutrip 130/0 · pruebaDestinos roma 104/0 y lanza 104/0 · pruebaV111j 219/0 · pruebaV112a (código) 28/0 · pruebaTanda10F 84/0 · pruebaV92b 94/0 · pruebaV86i 59 con 1 fallo (sonido nivel/rango, no de esta tanda). tsc y build limpios. No pasadas: batería completa (no se pide).
**Migración:** ninguna. **Supabase real:** no se usó. **Capturas:** `docs/dias/V113b_capturas/`.

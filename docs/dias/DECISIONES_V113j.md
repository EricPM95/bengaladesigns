# Decisiones de la V113j (el regalo del día de prueba)

## Lo que se decidió
1. **«Tarde» = las paradas del día 1 que empiezan desde la hora útil de llegada** (aterrizas + 45 + trayecto + 60). El tope de las 15:00 es para esa hora útil, no para cuando empieza cada parada. Así el resumen del día siempre tiene al menos 1 emblema y 2 gemas.
2. **«Imprescindible con emblema»** = parada de la colección cuyo id acaba en `imprescindibles` y que tiene emblema oculto (igual que `es_importante`). En Roma, Vaticano y San Pedro tienen emblema pero NO son «imprescindibles» de los datos; el Castillo de Sant'Angelo sí. Por eso el ejemplo del prompt (Vaticano + San Pedro + Castillo) cumple gracias al Castillo. En Lanzarote lo son los 7 de `lz_imprescindibles`.
3. Una parada puede contar a la vez como imprescindible con emblema y como una de las 2 gemas.
4. **Se sustituye la regla vieja** «llegada antes de las 10:00 → día 1». Una ruta sin paradas («la hago yo» vacía) da el día 2 salvo que no haya vuelo puesto (día 1, como siempre).
5. **«Te queda medio día…»** no sale si el motivo es `tarde_del_dia_1` (servidor y app).
6. **Ventana**: una vez por viaje (marca en el móvil), también si se cierra sin tocar; espera a la fecha especial, a los cierres y a cualquier ventana de avisos. Sin cuenta (modo demo) usa el id del viaje del móvil.
7. **Campana**: primera fila, con icono de regalo; el título no repite el emoji (ya va en el icono). Al tocarla abre HOY.
8. **Notificación**: 3 días antes a las 10:00 del destino, solo título, icono del regalo a la derecha. Se salta si el servidor no ve regalo (con pase, cobro apagado o prueba gastada). No se salta aunque ya se haya visto la ventana.

## Dudas para Eric
- Un viaje creado con menos de 3 días de margen no recibe la notificación (la hora ya pasó), pero sí ventana y campana. ¿Está bien?
- En Roma, Vaticano y San Pedro no cuentan como imprescindibles (no están en esa colección). ¿Los quieres dentro para esta regla? Sería añadir un campo en los datos, no cambiar el código.
- La ventana usa `z-84` (debajo de la fecha especial, 85, y los cierres, 80 ya cerrados por orden). Si quieres que también espere a «Tu primer día», decídelo.

## Choques con la V113p / V113q
Ninguno: esta tanda no toca el billete ni los formularios. Sin pase se puede escribir todo a mano; el regalo no cambia eso.

## Migración
No hace falta ninguna (el motivo se calcula en cada llamada; `hoy_prueba` no cambia). Sin tablas nuevas, nada que añadir a «Empezar de cero».

## Consultas a Supabase
Ninguna nueva en el móvil. En el servidor, `regaloDe` (solo al tocar enviar la notificación, 1 vez por viaje) reusa la carga de viajes del servicio de logros (30-60 KB).

# Informe: tandas V93c a V95a (3 y 4 de diciembre)

## Commits (subidos a main, sin --force)
| Tanda | Commit |
|---|---|
| V93c · pantallas, Perfil, sonidos, fotos | 3da53bfa |
| V93d · arreglos del iPhone | 2d405914 |
| V94a · el compañero: las frases | 0f538e98 |
| V94b · el compañero: las piezas | 0d58bf0a |
| V95a · los Dorados | 952988e3 |

La V95b (mapa de logros) queda para otro día, y con ella la batería entera.

## Pruebas
- Antes de la cadena (V93): batería de 377, 360 bien y 17 caídas que salieron en 0 al repetirlas solas.
- En cada tanda se pasaron sus pruebas y las de lo tocado, en 0 fallos. En la V95a: 48 archivos.
- La batería entera de después **no se ha pasado**: queda para el final de la V95b.

## Migraciones
- Ninguna nueva en estas cinco tandas.
- `0096_fechas_del_viaje.sql` (de la tanda anterior): sin aplicar, salvo que ya lo hayas hecho tú. Comprobación en `COMPROBAR_0096.sql`.

## Listas para revisar
- Ganchos: `DECISIONES_V94a.md`, apartado 7.
- Paradas que no tenían foto: `DECISIONES_V93c.md`, apartado 1.
- Dorados de Roma y Lanzarote con sus fuentes: `DECISIONES_V95a.md`.
- Foto de cada Dorado: `V95a_DORADOS_FOTOS.html`.
- La hoja de los trofeos quietos es de la V95b: todavía no existe.

## Lo que tienes que decidir
1. Veleta de Arrieta: se dañó hacia el 30-sep-2025 y no hay noticia de arreglo. No sale, así que la colección de Lanzarote aún no se puede completar.
2. Diablo de Timanfaya: puesto el de la entrada del parque (LZ-67). El otro está frente al Centro de Visitantes de Mancha Blanca.
3. Pasquino («primer periódico») y Madama Lucrezia («contestaba») tienen poca o ninguna fuente.
4. Abate Luigi: desde 2013 está sin cabeza y la foto (2005) la enseña con ella.
5. El Róbalo no tiene foto libre.
6. Textos nuevos de los Dorados de Lanzarote.
7. El aviso del tiempo cuenta para el tope del día: uno de lluvia que llegue tarde podría no salir.
8. El último día llega además la notificación del resumen del viaje, 2 horas después del vuelo.

## Dibujos no copiados
- V93d: título ML2 «Fontana de Trevi» y textos del dibujo; se perdió la línea «Te quedan N días para reclamar tu premio».
- V94a: detalle en `DECISIONES_V94a.md`, apartado 5.
- V94b: posición y colores de la pastilla del tiempo, la línea «Toca el corazón…» con la estrellita, y la cabecera con grados del calor. La historia en coche no tiene dibujo: se copió la tarjeta del compañero.
- V95a: DR7, DR8b, DR9a, DR9b y la loba (descartados). La pantalla de «encontrado» conserva [Saltar]. No hay bloque de emblemas ocultos en «Todos mis logros»: los Dorados van después de «Por destino».

## Qué mirar en el iPhone
La lista completa está en `CHECKLIST_V93c_V95.md`. Lo principal:
- Pantallas de logros a pantalla completa y el menú en el Perfil.
- El bloque de buenos días, la historia al llegar, «¿Te ha gustado?» y un día de 30 °C o más.
- Los Dorados andando con GPS real, y en Lanzarote en coche.
- Todos los sonidos nuevos (son provisionales).
- Las notificaciones en un móvil de verdad.

## Sin comprobar
Notificaciones reales, sonidos en iPhone, GPS andando, «me gusta» con cuenta real y los Dorados en producción con una cuenta.

## Estado de la carpeta
No queda código sin subir. En `docs/` siguen archivos modificados y sin añadir (capturas y salidas que reescriben las pruebas, y algunos informes antiguos): no se han tocado ni subido.

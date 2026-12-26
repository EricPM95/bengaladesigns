# Informe V124 (V124a a V124g): para leerlo de una vez

Las siete tandas están subidas a `main`. El detalle punto por punto de cada una está en `INFORME_V124a.md` … `INFORME_V124g.md` (misma carpeta).
No se ha pasado la batería completa. Ninguna prueba ha usado el Supabase real.

## 1. Lo que tienes que hacer tú
1. **Pegar la migración 0110** en el SQL Editor de Supabase: `supabase/migrations/0110_aviso_persona_quitada.sql`. Después, `docs/dias/COMPROBAR_0110.sql` (tres filas en `true`). Sin ella la app funciona; solo no sale el aviso «ha quitado a … del viaje».
2. Repasar en el móvil lo del punto 4.
3. Contestar las dudas del punto 3.

## 2. Qué se ha hecho
| Tanda | Qué cambia | Commit |
|---|---|---|
| V124a | Entrada, excursión, free tour, tren, autobús, ferry y «otra» en una sola hoja; mismo orden en todas; caras con el estilo nuevo; fuera «¿A qué cuenta lo sumamos?» | a0092218 |
| V124b | El archivo subido se lee entero; «¿Es la misma para todos?»; con «Recomendar» puedes poner tu propio coche | d14ddd53 |
| V124c | La ficha de una parada con un solo fondo; todas las entradas con foto, nombre, «desde N €» y botón | 61e3ee81 |
| V124d | «Noche» solo para cosas nocturnas; lista de días con títulos más grandes | 8b0b5c44 |
| V124e | «Tu viaje en el mapa» con portada fija, [Ver mapa], animación y círculos al alejar | f7428df9 |
| V124f | «+» en el círculo de la foto; fotos antes del viaje en gris; Álbum dentro de su bloque; el día del mapa se cierra a las 22:00 | bc640175 |
| V124g | «Mi cuenta» o «Cuenta conjunta» en cada gasto; «Pago compartido»; [Ya está pagado] pregunta cuánto; tu saldo en el presupuesto | 68fcce31 |

## 3. Dudas (contesta con el número)
**Reservas y papeles**
1. En «Otras reservas», tren, autobús y ferry guardan un solo billete (el tuyo). ¿Quieres uno por persona?
2. Las tarjetas de embarque de avión no preguntan «¿Es la misma para todos?». ¿Está bien?
3. Con «Recomendar» no se puede cambiar un hotel que pusiste cuando aún podías editar, y solo se puede tener uno propio. ¿Se deja así?
4. En la base de datos, cualquiera del viaje puede leer el coche y el hotel propios de otro (la app no los enseña). ¿Lo cierro con una migración?

**Ficha y entradas**

5. Hay dos botones dorados a la vez: «+ Añadir» de «Tus recuerdos» y el de reservar. ¿Pongo «+ Añadir» en blanco?
6. La búsqueda de Domus Aurea, Villa Farnesina y parecidos puede no encontrar nada de ese sitio. ¿Vale?
7. La actividad de las Termas de Caracalla no contesta en el entorno de pruebas. ¿Reviso con la API real las que no contesten y las quito de los datos?

**Días**

8. Al reservar una hora con pase, la app no pasa nada a otro día (lo hace Reorganizar). ¿Se queda así?
9. Al mover una parada solo se miran los días siguientes. ¿Bien?
10. «Añade tus sitios» («la hago yo») solo se ve con el día abierto. ¿También con el día cerrado?

**Mapa**

11. Faltaba el dibujo «La animación al abrir · 4 momentos»; se hizo con tu descripción. ¿Te vale?
12. La animación sale la primera vez y con cada día nuevo. ¿La quieres siempre?
13. En el resumen del viaje, arriba pone 49 paradas y el mapa 44 (viaje de prueba de Roma). Ya pasaba. ¿Las igualo?
14. En Roma, al abrir casi todo son círculos dorados. ¿Marcas más pequeñas para ver más fotos?

**Mis viajes y cierre del día**

15. Antes del viaje, el «+» de la tarjeta abre el álbum, donde aún no se puede añadir. ¿Mejor «Podrás añadirlas desde el…»?
16. Un «Visto» en la última parada también cierra el día, y deshacerlo lo vuelve a abrir. ¿Vale?
17. «Momento del viaje» solo cambia la fecha, no la hora. ¿Quieres un selector de hora?
18. En un móvil nuevo, «Aquí irán…» puede cambiar una vez al Álbum. ¿Vale?

**Presupuesto**

19. Si un gasto lo pagaron dos o más, no se puede pasar a «Mi cuenta». ¿Vale?
20. Un invitado con «Recomendar» no puede pasar a «Mi cuenta» una reserva del viaje que pagó. ¿Hace falta? (pide otra migración)
21. Un gasto que ya es solo tuyo no se puede pasar a la cuenta conjunta. ¿Debería?
22. Entrando como ALI, ¿ves en RESERVAS el billete de 150 €? Si no existe de verdad, bórralo allí: la limpieza de la V123d no borra filas ya guardadas.

## 4. Hecho pero sin verlo en pantalla (repasar en el móvil)
**Reservas:** free tour y excursión; fila de una entrada desplegada y QR ampliado; «¿Esta entrada vale para los N?»; una cara bloqueada en gris.
**Papeles:** un PDF de varias páginas; reparto de QR por nombre y en excursiones; que con una sola persona no pregunte; coche y hotel propios en el presupuesto.
**Ficha:** resumen de un free tour; actividades cercanas de un sitio sin entradas; «No necesitas entrada» (Fontana de Trevi); un iPhone de verdad.
**Días:** la regla de la Noche en HOY.
**Mapa:** el bloque al lado del Álbum con fotos; sin conexión; dos paradas en el mismo punto y el «+1» de fotos; márgenes de un iPhone.
**Mis viajes:** el cierre a las 22:00; las fotos del Álbum en tu iPhone (el fallo no se reprodujo antes de arreglarlo).
**Presupuesto:** el interruptor en un gasto apuntado a mano y apagado para quien no pagó; «Debes» y «Estás en paz»; el menú de una persona sin Jutrip; la tarjeta común con deudas de otros; el aviso en la campana; quien entra tarde; el billete que faltaba en la cuenta conjunta.

## 5. Lo que no se ha hecho o sigue fallando
- El dato de la entrada de las Termas de Caracalla no se puede recuperar desde la app (la tarjeta sale completa).
- Pruebas que ya fallaban antes y siguen: `pruebaV103j` (6; la franja «Ver cómo» no sale en Lanzarote), `pruebaV105d` (2), `pruebaTanda10S10_C` (1).
- `pruebaV36_cliente` no se pasó en la V124g (no termina).
- Los textos de «Privacidad y condiciones» siguen como «Texto pendiente»: hay que escribirlos antes del lanzamiento.
- Las reglas de la V124 no están apuntadas en `CLAUDE.md`.

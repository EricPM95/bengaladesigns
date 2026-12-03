# V93d: decisiones y cosas que se han quitado o cambiado

## 1. La tira debajo de la parada, fuera (orden de Eric)
Se ha quitado en DÍAS y en HOY, con sus tres variantes: «Guarda un recuerdo», «Te espera una sorpresa: sube tu foto» y «Haz una foto y gana tu gema». El archivo `PendienteDeParada.tsx` se ha borrado.

Con la tira se va también la línea «Te quedan N días para reclamar tu premio», que solo vivía en ella. El plazo se sigue diciendo en el resumen del viaje («Te quedan N sorpresas por reclamar», «Hasta…»).

La hoja «Guarda un recuerdo» que sale al tocar [He terminado] sigue igual, con las reglas de la V93c.

## 2. Por dónde se reclama ahora
Antes de esta tanda, una foto subida desde «Tus recuerdos» iba solo al álbum: **no ganaba** la gema ni el emblema pendiente. Se ha conectado, para poder quitar la tira.

- Reclama la foto de «Tus recuerdos» de una parada **ya vista**, **de un día que ya pasó** o **con algo apuntado como pendiente**. Nunca antes de empezar el viaje, ni una parada de hoy o de más adelante sin ver.
- Lo decide el servidor con la regla de siempre: fecha de la foto dentro del viaje y, si trae ubicación, en el sitio.
- «Hacer una foto» abre la **cámara de la app** (con la hora y el sitio de ahora, como hacía la tira) solo si la parada espera la foto de un emblema o de una gema. Si no, la cámara del móvil, como siempre. «Elegir de la galería» no cambia.
- El motivo por el que una foto no vale («Esta foto no es de Piazza Navona.») solo se enseña si la parada esperaba esa foto. La foto se queda igualmente en el álbum.
- Una foto por sitio sin pase: no cambia.

## 3. Lo que no cubre el resumen del viaje (para que Eric lo sepa)
- La tarjeta «Te quedan N sorpresas por reclamar» cuenta solo **gemas** (ya era así). Si lo único pendiente de un sitio es un emblema oculto, después del viaje se reclama desde la ficha del sitio («Tus recuerdos») o con [Reclamar con tus fotos].
- Cosa que ya pasaba y **no se ha cambiado**: si en esa hoja del resumen se sube con [Subir foto] una foto que no vale, el motivo se guarda pero no se ve en pantalla. Se puede arreglar en otra tanda.

## 4. «Mañana» sin «Hoy»
- El nombre del día de la vuelta pasa a ser **«Vuelves a casa»** en toda la app (lista de DÍAS, menú del día, PDF y «Mañana»). **«Hoy vuelves a casa»** queda cuando el día que se mira es hoy: HOY el día de la vuelta y su tarjeta en DÍAS.
- Mirados los demás títulos de «Mañana»: la llegada y la excursión usan el nombre del día, que no dice «Hoy».
- No se han tocado los textos de dentro de las tarjetas («Hoy es tu día de volver a casa en coche», «Hoy es día de irse con calma», «Hoy cierra»…) ni los avisos al móvil: no son títulos de «Mañana».
- **La frase del día de la vuelta no se ha cambiado:** la trae la guía nueva y va en la V94a (lo dice el prompt). Por eso, sin paradas, todavía puede salir «Vamos a aprovecharlo».
- En ML3 (vuelta sin paradas) no salen ni las filas ni los consejos, como en el dibujo.
- La pieza sigue llamándose `TarjetaMananaOscura` (nombre interno), aunque ahora es clara.

## 5. Orden de HOY con el día acabado
«Lugares pendientes» queda encima de «Hasta aquí, hoy», y debajo de esa línea solo «Mañana». Con el día abierto nada se mueve.

## 6. «TU COMPAÑERO»
Quitada de «Ideas para esta noche», sin poner otra. La única otra etiqueta igual está en la tarjeta del tiempo (`TarjetaDelTiempo.tsx`), que está en la pantalla principal de HOY y se queda. «Tu compañero» como nombre de un amigo y «Tu compañero de viaje» del pase no se tocan.

## 7. Consultas a Supabase (regla V36)
Una nueva: un envío por cada foto que el viajero sube desde la ficha de una parada que reclama (unos 0,3 KB de ida y menos de 2 KB de vuelta, además de la subida al álbum). Nada en bucle. Sin migración.

## 8. Otros cambios pequeños
- Los logros de prueba (solo desarrollo, `logrosDemo.ts`) no decían qué colecciones daba cada sitio pendiente; sin ese dato la hoja «Sorpresas por reclamar» se rompía en la prueba. Ahora lo dicen, como el servidor de verdad.
- La pantalla antigua de HOY (la que sale con HOY v2 apagado) también dice «Hoy vuelves a casa».
- Pruebas antiguas puestas al día, solo la prueba: `Fase6y7_titulos`, `Tanda10B`, `Tanda10S11_C`, `Tanda7_ficha`, `Tanda7_reservas`, `Tanda7_unificado`, `V42` y `Visto8b3`.
- `pruebaTanda10N6_recuerdos` no se ha corrido: usa el Supabase de verdad.

# Decisiones de la V100c (11-dic)

## Parte B: socios, «Desde Arrecife», fotos de EXPLORAR y el título

### Nombres de los socios (punto 5)
- Solo había un texto que lo viera la persona: la parada «Kayak y snorkel en Papagayo (Civitatis)» y su descripción, en el motor de Lanzarote. Ahora va sin el nombre. (Hoy no hay ningún botón que active esa variante.)
- **No se tocan:** `/privacidad` (`src/lib/privacidad.ts`: la ley pide nombrar a quien recibe datos); el «Propulsado por Stay22», que va dentro del mapa de alojamientos; el panel de administrador (Ventas: «Civitatis y Stay22»), que no ve el viajero; las instrucciones al lector de billetes; los enlaces; y las notas internas de los datos (`sin_coche`, que no se enseña desde la LZ2b-1, y la nota del día del ferry, que la app no lee).
- Restaurantes, bodegas, sitios y compañías (Hertz, Alsa, Fred. Olsen…) conservan su nombre.

### De dónde se cuentan los minutos (punto 8)
- Orden: alojamiento guardado («Desde el alojamiento»), zona («Desde Costa Teguise») y, si no hay ninguna, la ciudad que diga el destino. Está en `data/destinos/salida_sin_alojamiento.json` (hoy solo Lanzarote: Arrecife). Roma y los demás siguen con «Desde el centro».
- Los minutos salen de verdad de Arrecife, con la tabla en coche del motor (antes, sin zona, la cifra era la de una zona supuesta y la etiqueta decía «Desde el centro»). Vale en la primera parada de HOY, en «Nos quedan N min de carretera» y en la caja del aeropuerto del día de vuelta sin vuelo.

### Fotos de EXPLORAR de Lanzarote
- «Restaurantes»: un plato servido en Lanzarote (GerritR, CC BY-SA 4.0). «Hoteles»: piscina de un hotel de Playa Blanca, sin personas ni rótulos (Mark, CC BY 2.0). Las dos de Wikimedia Commons, miradas, guardadas sin metadatos en `public/fotos/lanzarote/`, apuntadas en `_fotos.json` y en «Créditos».

### El título de la tarjeta de temporada
- La letra se ajusta al ancho de la tarjeta y deja al menos 23 px a cada lado a 390 y a 360. «Navidad en Roma» pasa de 56 a 49 px (44 en 360). Vale igual para Semana Santa y el cumpleaños.

## Parte A: botones dorados, «Presumir», textos y el aviso largo

- **Entradas (punto 1):** solo la primera que falta lleva [Reservar entrada] dorado; las demás, en claro con borde. Las del grupo siguen en su azul. El texto del botón pasa de 14 a 13 px y ya cabe en una línea. En «Excursiones y actividades», igual: solo la primera [Reservar excursión] en dorado.
- **El botón del mapa del alojamiento (punto 2):** en claro (cambia el dibujo de la V45, por decisión de Eric). El dorado de la hoja es [Guardar el alojamiento].
- **«Presumir de mi colección» (punto 3):** se quita el de arriba. Queda abajo, tras «Son tuyos para siempre». **Quien no tiene ningún exclusivo no ve ese bloque**: para no quitarle el botón, le sale igual al final de la página.
- **«La vuelta al mundo» sin km (punto 4):** «Tus kilómetros empiezan a sumar en cuanto acabes tu primer viaje.»
- **«Pool» (punto 6):** «Toca para añadirlo a tu viaje». Era el único texto visible con «pool» (lo demás son nombres internos, que no se renombran).
- **El aviso largo (punto 7):** 3 sitios y «y N más» en la hoja «Hoy ya no da tiempo a todo» y, por ser lo mismo, en el aviso «Hoy ya no llegas a N sitios», en su hoja y en las dos frases de arriba de la hoja de retraso. Las tarjetas siguen enseñando todos al tocar «y N más». Apuntado en la guía del compañero (§3.1).
- **«Mis viajes»:** en la fila «Antes de la app» se quita la pastilla «4 países», que repetía la línea de debajo del título.
- Pruebas puestas al día: `pruebaV45_mapa` (el botón del mapa ya no es dorado) y `pruebaV82` (un solo [Presumir], abajo).
- Visto de paso: `pruebaV83` da 2 fallos que no son de esta tanda (aún espera que «Mi vitrina» del Perfil no tenga botón; desde la V99 su título sí lo es). No se ha tocado.

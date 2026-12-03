# V93c §6b: fotos de las paradas (agente de apoyo)

## Causa (mirada en el código; el iPhone de Eric no se puede mirar, así que cuál de ellas le pasó no está confirmado)
Terraza del Pincio y Piazza del Popolo SÍ tenían foto propia guardada. El degradado salía por cómo se cargaba:
1. La tarjeta de HOY pedía solo la foto grande (Pincio 248 KB, Popolo 614 KB; algunas pasan de 1 MB). Con 3G, mientras baja, solo se ve el degradado oscuro.
2. Si una foto fallaba, la tarjeta se quedaba en «fallo» también para las paradas siguientes (la pieza no se reiniciaba al cambiar de parada): una que falla dejaba sin foto a la otra.
3. Si la parada venía sin foto y la petición fallaba (6 s sin contestar o sin red), se apuntaba como «sin foto» para toda la sesión.
Además, 22 paradas de Roma y Lanzarote no tenían ninguna foto guardada (dependían de Wikipedia o Unsplash en el momento; en Lanzarote, degradado seguro), y el Free Tour pedido por su nombre tampoco.

## Arreglo
- `FotoDeLaParada` (archivo nuevo, sale de ParadaHoy): miniatura, tarjeta y grande por capas; el fallo es de cada dirección y parada; si no cargan, la que diga el servidor; solo sin ninguna, degradado; al volver la red se reintenta. `src/lib/capasDeFoto.ts`.
- «Tu día» (`ParadaFotoDeParada`): si la guardada no carga, prueba la del servidor antes del degradado.
- `placePhoto.ts`: un fallo de red no se guarda como «sin foto». `useFotoDeParada`: reintenta al volver la red.
- Servidor: `fotoPropiaDeParada` (writtenDays.js) incluye el Free Tour por su nombre; Lanzarote tiene `photo_from: "Teguise (villa)"` en su Free Tour.
- Viajes ya creados: al abrirse, `/api/fotos-viaje` (ya existía) les pone la foto guardada. Sin migración.
- «Créditos»: sección nueva «Fotos de Wikimedia Commons» (38, también las 16 que ya había de Commons y no se citaban en ningún sitio). Se baja solo al abrir Créditos.
- `Borgo Pio` sale de `fotos_rechazadas` (ya tiene foto propia).

## Paradas que no tenían foto y de dónde sale ahora (todas de Wikimedia Commons, miradas una a una)
| Parada | Archivo de Commons | Autor | Licencia |
|---|---|---|---|
| Isla Tiberina | Isola Tiberina 2014.JPG | Livioandronico2013 | CC BY-SA 3.0 |
| Fuente de las Tortugas | The Turtle Fountain.jpg | Livioandronico2013 | CC BY-SA 4.0 |
| Largo di Torre Argentina | PICT0510 - Largo di Torre Argentina.jpg | Adam Carr (Wikipedia en inglés) | Dominio público |
| Elefantino de Bernini | Elephant and Obelisk - Bernini.jpg | Petar Milošević | CC BY-SA 4.0 |
| Santa Maria sopra Minerva | Santa Maria sopra Minerva.jpg | Merulana | CC BY-SA 4.0 |
| Campo de' Fiori | Campo dei Fiori.jpg | Myrabella | CC BY-SA 3.0 |
| San Luigi dei Francesi | Église San Luigi Francesi - Rome (IT62) - 2021-08-28 - 2.jpg | Chabe01 | CC BY-SA 4.0 |
| San Pietro in Montorio y Tempietto | Tempietto di San Pietro in Montorio.jpg | Labicanense | CC BY 4.0 |
| Monti | Monti - via Panisperna 1040339.JPG | Lalupa | CC BY-SA 3.0 |
| Plaza Farnese | Piazza Farnese Rome.jpg | Jensens | Dominio público |
| Via del Corso | Via del Corso (cropped).jpg | Gil | CC BY 2.0 |
| Plaza Trilussa | Fontana di Ponte Sisto.jpg | Peter1936F | CC BY-SA 4.0 |
| Bioparque de Roma | Ingresso bioparco 2.JPG | Alinti | CC BY-SA 3.0 |
| Santa Maria della Vittoria | Santa Maria della Vittoria in Rome - Front.jpg | Architas | CC BY-SA 4.0 |
| Quartiere Coppedè | Quartiere Coppedé 13.jpg | Andrea Bertozzi | CC BY-SA 4.0 |
| Borgo Pio (la que Eric eligió el 19-nov) | Borgo 2947.JPG | Carlomorino | CC BY-SA 3.0 |
| Colle Oppio (la que Eric eligió el 19-nov) | Il Colosseo dal parco di Colle Oppio.JPG | Shardan | CC BY-SA 3.0 |
| Mercadillo de Navidad de Piazza Navona | PIAZZA DE NAVONA, ROME.JPG | Mitravabanerjee | CC BY-SA 3.0 |
| Atardecer en El Golfo | Lanzarote Sundown at El Golfo.jpg | Schertelk | CC BY-SA 4.0 |
| El atardecer en Famara (1) | Famara (5).jpg | Alberto-g-rovi | CC BY 4.0 |
| La Laja o El Salado (2) | Graciosa R01.jpg | Marc Ryckaert | CC BY 3.0 |
| Charco del Palo (solo EXPLORAR) | Coast at Charco del Palo - Lanzarote.JPG | H. Zell | CC BY-SA 3.0 |

(1) Es Caleta de Famara con luz de tarde de invierno, no una puesta de sol: no se encontró una de atardecer.
(2) Es una vista de Caleta del Sebo y su orilla, no un primer plano de la playa: no se encontró ninguna que se pueda comprobar que sea La Laja o El Salado. Eric puede cambiarla.

Free Tour: Roma usa la de la Plaza de España y Lanzarote la de Teguise.

## Sin cubrir
- Museo Atlántico (Lanzarote): no es una parada (solo EXPLORAR, sin coordenadas, «solo buceando») y no se encontró foto libre.
- Excursiones (tarjeta de excursión, no parada): no se han tocado.
- Lugares de descanso: sin foto por regla (V93a).

## Para que Eric sepa
- 67 fotos de Roma que ya estaban (entre ellas Pincio y Popolo) no tienen apuntado autor ni licencia. No se ha inventado nada: la prueba las lleva en una lista cerrada y cualquier foto nueva sin crédito falla.

## No comprobado
- Nada en la app ni en iPhone (sin servidor ni Chrome para este agente, salvo el aviso de pruebaV23 del informe), ni `npm run build`.
- Pruebas con la API en marcha (reiniciada).

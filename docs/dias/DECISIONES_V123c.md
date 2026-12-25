# Decisiones de la V123c (avisos)

## Cosas que se han quitado (porque el prompt lo pide)
- **«Deshacer» al AÑADIR una reserva:** «Hemos colocado tu entrada / excursión / Free Tour» y «Tren, Autobús, Ferry, Coche colocado · Reserva colocada» salen sin [Deshacer] (cambia la V103l y la V106c). Se quita con la papelera. Siguen con [Deshacer]: «Hemos ordenado tu día…», mover la excursión, «ya no está en la de las…», quitar y mover.
  - Al no tener [Deshacer] se quitó el código que devolvía el billete guardado (`restaurarBilleteDeEntrada`).
  - Sin [Deshacer] el aviso de abajo dura 3 s (antes 4 s), como los demás avisos sin botón.
- **Avisos antiguos que la 0109 deja de crear** (se siguen enseñando los que ya existan):
  - «X ha reservado Y para ti» y «¿Reservas la tuya?» con [Reservar la mía a la misma hora] / [Ya la tengo] a quien NO va en la reserva: «si no vas en ella, nada».
  - «X ha puesto el vuelo / el alojamiento para todos / para ti / para algunos», «Se ha cambiado el tuyo», «X ha puesto su propio vuelo».
  - Al administrador, cuando quien va invitado pone un vuelo o una entrada en la que el administrador no va.
- El aviso «tu entrada no cuadra con la ruta» (`no_cuadra`) no se ha tocado.

## Elecciones
- La ida y la vuelta guardadas a la vez son un solo aviso.
- Completar en menos de 2 minutos lo que se acaba de poner (precio, datos leídos del documento) no saca otro aviso mientras el de «te ha añadido» está sin leer.
- Guardar un vuelo, tren… ya no crea «ha cambiado el viaje», aunque el pase mueva sitios al adaptar: el aviso dice la acción («ha cambiado el vuelo»).
- El asiento, el embarque y la terminal viven en el billete de cada persona, no en la reserva del grupo: cambiarlos no avisa a los demás.

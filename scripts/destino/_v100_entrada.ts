// (V100) Lo que revisarRutas.mjs empaqueta de la app de verdad: la misma generación del formulario, el mismo paso de «mis vuelos» (Reorganizar) y las mismas fotos.
export { runGeneration } from '../../src/lib/routeGenerationOrchestrator'
export { mapGeneratedRouteToRoute } from '../../src/lib/mapGeneratedRoute'
export { propuestaDeVuelos, adaptarDiasDeCoche } from '../../src/lib/adaptarVuelos'
export { enrichRoutePhotos } from '../../src/lib/placePhoto'
export { sitiosRepetidos } from '../../src/lib/sinSitiosRepetidos'
export { useRouteStore } from '../../src/store/useRouteStore'
// (V100d) Para reservar como el viajero en RESERVAS y volver a poner lo reservado tras «mis vuelos».
export { reapplyReservations } from '../../src/lib/bookings'
export { cargaDatosDeHorario } from '../../src/lib/horarioDeParada'
// (V103f) «Añadir otra reserva» como en la app: el sitio entra en el día elegido ANTES de guardar la reserva.
export { anadirComoPrimeraParada } from '../../src/lib/otraReserva'
export { fetchDestinationPlaces, catalogoEnMemoria } from '../../src/lib/destinationPlacesApi'

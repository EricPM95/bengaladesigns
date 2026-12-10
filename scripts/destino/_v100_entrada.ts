// (V100) Lo que revisarRutas.mjs empaqueta de la app de verdad: la misma generación del formulario, el mismo paso de «mis vuelos» (Reorganizar) y las mismas fotos.
export { runGeneration } from '../../src/lib/routeGenerationOrchestrator'
export { mapGeneratedRouteToRoute } from '../../src/lib/mapGeneratedRoute'
export { propuestaDeVuelos, adaptarDiasDeCoche } from '../../src/lib/adaptarVuelos'
export { enrichRoutePhotos } from '../../src/lib/placePhoto'
export { sitiosRepetidos } from '../../src/lib/sinSitiosRepetidos'
export { useRouteStore } from '../../src/store/useRouteStore'

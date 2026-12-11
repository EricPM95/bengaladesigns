// Entrada que empaqueta la prueba de la Tanda 6y5, parte del MOTOR (scripts/destino/pruebaFase6y5_motor.mjs): el almacén de la ruta de verdad, con sus reservas, para repetir lo que hace el viajero.
import { useRouteStore } from '../../src/store/useRouteStore'
import { mapGeneratedRouteToRoute } from '../../src/lib/mapGeneratedRoute'

// (V100e) Los datos del destino con los que el día se ordena alrededor de una reserva: la app los tiene cargados al guardar.
import { cargaDatosDeHorario } from '../../src/lib/horarioDeParada'

export { useRouteStore, mapGeneratedRouteToRoute, cargaDatosDeHorario }

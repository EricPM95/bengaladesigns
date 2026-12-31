import { useRouteStore } from '../store/useRouteStore'
import { useAnadirReservaStore } from '../store/useAnadirReservaStore'
import { useReservasFocusStore } from '../store/useReservasFocusStore'
import { useSubirReservaStore } from '../store/useSubirReservaStore'
import type { BloqueDeSubida } from './subirReserva'

/**
 * (V107b) «Esto parece la reserva de un hotel · ¿La añadimos en Alojamiento?» → [Sí, en Alojamiento]: el archivo que ya se subió pasa al bloque que toca, que lo lee sin pedirlo otra vez (`useSubirReservaStore.mandar`).
 *   · Alojamiento, coche, vuelo: abre la «Subir reserva» de ese bloque, que recoge el archivo.
 *   · Tren, autobús y ferry: abre la hoja de añadir de ese medio, que recoge el archivo.
 *   · Entrada y excursión: lleva al bloque (ahí cada entrada se sube desde su sitio; el archivo no se arrastra).
 * El archivo solo vive en memoria un minuto; no se guarda en el servidor ni en ningún sitio.
 */
export function mandarAOtroBloque(tipo: BloqueDeSubida, archivo: File): void {
  const sub = useSubirReservaStore.getState()
  const foco = useReservasFocusStore.getState()
  // (V133d §2) Desde DÍAS, HOY o la ficha, el bloque al que va el papel está en RESERVAS.
  useRouteStore.getState().setMode('bookings')
  switch (tipo) {
    case 'alojamiento':
      sub.mandar(tipo, archivo)
      foco.pedir('aloj')
      sub.pedirPuerta('alojamiento')
      break
    case 'coche':
      sub.mandar(tipo, archivo)
      sub.pedirPuerta('coche')
      break
    case 'vuelo':
      sub.mandar(tipo, archivo)
      foco.pedir('llegada')
      break
    case 'tren':
    case 'bus':
    case 'ferry':
      sub.mandar(tipo, archivo)
      useAnadirReservaStore.getState().abrirFormulario(tipo)
      break
    // (V129q §2) Con lo ya leído, la hoja de esa entrada se abre rellena (`useEntradaQueLlega`).
    case 'entrada':
      sub.mandar(tipo, archivo)
      foco.pedir('entradas')
      break
    case 'excursion':
      sub.mandar(tipo, archivo)
      foco.pedir('excursiones')
      break
    default:
      break
  }
}

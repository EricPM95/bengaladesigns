import { usePaseParaDocumentos } from '../../../lib/pago'
import { LeyendoTuReserva } from './PuertaSubirReserva'

/** (V131a §5) «Leyendo tu tarjeta de embarque…», en grande, con el QR: la misma pantalla que al leer una reserva. Solo con pase (es cuando se lee). Sin consultas. */
export function LeyendoConQr({ que, varias = false }: { que: 'tarjeta' | 'entrada' | 'billete'; varias?: boolean }) {
  const pase = usePaseParaDocumentos()
  if (pase !== 'con') return null
  const nombre = que === 'tarjeta' ? (varias ? 'tus tarjetas de embarque' : 'tu tarjeta de embarque') : que === 'entrada' ? (varias ? 'tus entradas' : 'tu entrada') : 'tu billete'
  return <LeyendoTuReserva titulo={`Leyendo ${nombre}…`} qr z={340} />
}

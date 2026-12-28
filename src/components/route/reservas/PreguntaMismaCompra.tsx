import { usePreguntaMismaCompra } from '../../../lib/mismaReserva'
import { BotonHoja, DosBotonesHoja, Hoja } from '../../ui/Hoja'

/** (V129q §1) «¿La comprasteis juntos?»: solo cuando ni el nº de reserva ni los nombres lo dicen. */
export function PreguntaMismaCompra() {
  const { de, responder } = usePreguntaMismaCompra()
  if (!de || !responder) return null
  return (
    <Hoja titulo={`¿La comprasteis junto con ${de}?`} z={140} baja sinCerrar datos="misma-compra">
      <p style={{ font: "500 14px/1.45 'Geist'", margin: '0 0 14px' }}>Si fue una sola compra, el precio se reparte. Si la tuya fue aparte, va en tu cuenta.</p>
      <DosBotonesHoja>
        <BotonHoja datos="misma-compra-juntos" onClick={() => responder(true)}>Sí, juntos</BotonHoja>
        <BotonHoja tipo="secundario" datos="misma-compra-aparte" onClick={() => responder(false)}>No, aparte</BotonHoja>
      </DosBotonesHoja>
    </Hoja>
  )
}

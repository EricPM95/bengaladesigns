import { libroDelPaseVisto } from '../../lib/botonDelPase'
import { lazy, Suspense } from 'react'
import { createPortal } from 'react-dom'
import { abrirPase } from '../../lib/pago'
import { useVentanaDelPase } from '../../store/useVentanaDelPase'

/** (V103j) La ventana se baja solo cuando va a salir. */
const VentanaDelPase = lazy(() => import('./VentanaDelPase').then((m) => ({ default: m.VentanaDelPase })))

/** (V105d) Ya no sale sola: solo cuando el viajero toca «Ver cómo» en la franja del día. */
export function VentanaDelPaseHost() {
  const datos = useVentanaDelPase((s) => s.datos)
  const cerrar = useVentanaDelPase((s) => s.cerrar)
  if (!datos) return null
  return createPortal(
    <Suspense fallback={null}>
      <VentanaDelPase
        datos={datos}
        onCerrar={cerrar}
        onVerPase={() => {
          const destino = datos.destino
          cerrar()
          abrirPase(destino, { comprar: libroDelPaseVisto(datos.ciudad) })
        }}
      />
    </Suspense>,
    document.body,
  )
}

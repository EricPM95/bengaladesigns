import { lazy, Suspense, useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { hayCapaAbierta } from '../../lib/capasSeguras'
import { abrirPase, pagoActivo } from '../../lib/pago'
import { marcarVentanaVista, ventanaYaVista, type DatosDeLaVentana } from '../../lib/ventanaDelPase'
import { useRouteStore } from '../../store/useRouteStore'
import { useVentanaDelPase } from '../../store/useVentanaDelPase'

/** (V103j) La ventana se baja solo cuando va a salir. */
const VentanaDelPase = lazy(() => import('./VentanaDelPase').then((m) => ({ default: m.VentanaDelPase })))

/** Desde que DÍAS baja hasta la parada (0,35 s) hasta un segundo después. */
const ESPERA_MS = 1350

/** Espera a que se vea el día (DÍAS, sin hojas encima) y la enseña una sola vez. */
export function VentanaDelPaseHost() {
  const datos = useVentanaDelPase((s) => s.datos)
  const cerrar = useVentanaDelPase((s) => s.cerrar)
  const mode = useRouteStore((s) => s.mode)
  const [abierta, setAbierta] = useState<DatosDeLaVentana | null>(null)
  useEffect(() => {
    if (!datos || abierta || mode !== 'days') return
    const t = window.setInterval(() => {
      if (hayCapaAbierta()) return
      window.clearInterval(t)
      // (Si entretanto ha comprado el pase o ya la ha visto, no sale.)
      if (pagoActivo() || ventanaYaVista()) return cerrar()
      marcarVentanaVista()
      setAbierta(datos)
    }, ESPERA_MS)
    return () => window.clearInterval(t)
  }, [datos, abierta, mode, cerrar])
  if (!abierta) return null
  const fuera = () => {
    setAbierta(null)
    cerrar()
  }
  return createPortal(
    <Suspense fallback={null}>
      <VentanaDelPase
        datos={abierta}
        onCerrar={fuera}
        onVerPase={() => {
          const destino = abierta.destino
          fuera()
          abrirPase(destino)
        }}
      />
    </Suspense>,
    document.body,
  )
}

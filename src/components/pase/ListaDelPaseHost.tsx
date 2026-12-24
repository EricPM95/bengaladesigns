import { anotarPaseAbierto, tocanLosPrecios } from '../../lib/botonDelPase'
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { EVENTO_PAGAR } from '../../lib/pago'
import { usePaseEstado } from '../../lib/paseEstado'
import { useRouteStore } from '../../store/useRouteStore'
import { useSyncStore } from '../../store/useSyncStore'

const ListaDelPase = lazy(() => import('./ListaDelPase').then((m) => ({ default: m.ListaDelPase })))

/**
 * EL ANFITRIÓN DE LA LISTA DEL PASE (Tanda 10I; 10N10, 8b: antes, de la película). Siempre montado. `abrirPase()` (la función única que usan todos los candados, la pastilla de RUTA, [Ver el Pase Roma]
 * y [Escuchar historia] cerrado) abre SIEMPRE la lista del pase con [Elegir mi pase], la primera vez y las siguientes. Al cerrarla se vuelve a la pantalla donde se estaba.
 */
export function ListaDelPaseHost() {
  // (Tanda 10N5 §0.2) El guardián del pase: siempre montado, pregunta al servidor si el viaje abierto tiene pase para que TODA la app (candados, cajas, RESERVAS, DÍAS…) lo sepa aunque no esté RUTA ni HOY a la vista.
  usePaseEstado(useSyncStore((st) => st.activeTripId))
  const [abierta, setAbierta] = useState<{ destino: string; tripId: string | null; comprar: boolean } | null>(null)

  const yaAbierta = useRef(false)
  useEffect(() => {
    const alPedir = (e: Event) => {
      // (V103h) Un candado puede ser de otro destino que el del viaje abierto (lo dice quien lo abre).
      const destino = (e as CustomEvent<{ destino?: string }>).detail?.destino || (useRouteStore.getState().route?.destination ?? null)
      if (!destino) return
      const tripId = useSyncStore.getState().activeTripId
      // (V121a §5) Las 3 primeras veces, el libro; desde la 4.ª, directo a los precios. Vale para todo lo que abre el pase. Con el pase ya abierto, otro toque no cuenta.
      if (yaAbierta.current) return
      yaAbierta.current = true
      const comprar = tocanLosPrecios(destino)
      anotarPaseAbierto(destino)
      setAbierta({ destino, tripId, comprar })
    }
    window.addEventListener(EVENTO_PAGAR, alPedir)
    return () => window.removeEventListener(EVENTO_PAGAR, alPedir)
  }, [])

  if (!abierta) return null
  return (
    <Suspense fallback={null}>
      <ListaDelPase destino={abierta.destino} tripId={abierta.tripId} desde={abierta.comprar ? 'compra' : 'lista'} onCerrar={() => {
        yaAbierta.current = false
        setAbierta(null)
      }} />
    </Suspense>
  )
}

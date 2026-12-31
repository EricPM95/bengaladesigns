import { lazy, Suspense } from 'react'
import { useRouteStore } from '../../../store/useRouteStore'
import { useDirecta } from './excursionDirecta'

const HojaDeExcursionDirecta = lazy(() => import('./HojaDeExcursionDirecta'))

/** (V133b §3) Donde se abre la hoja directa de una excursión, en cualquier pestaña. Solo se baja al pedirla. */
export function HuecoDeExcursionDirecta() {
  const pedida = useDirecta((s) => Boolean(s.pedida))
  const route = useRouteStore((s) => s.route)
  if (!pedida || !route) return null
  return (
    <Suspense fallback={null}>
      <HojaDeExcursionDirecta route={route} />
    </Suspense>
  )
}

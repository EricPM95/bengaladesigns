import type { ReactNode } from 'react'
import { usePasePintable } from '../../lib/pago'
import type { DayPlan, Route } from '../../lib/types'
import { minutosDeGanancia, ordenDelDia } from '../../lib/ventanaDelPase'
import { useRouteStore } from '../../store/useRouteStore'
import { useVentanaDelPase } from '../../store/useVentanaDelPase'

/**
 * (V105d, Eric; Design «Aviso del pase en el día», versión A) La franja fina bajo la cabecera del día: «Puedes ahorrarte 40 min este día · Ver cómo ›». No nombra el pase (sale dentro de las
 * 3 páginas). Solo sin pase, en el día de la reserva y mientras los números sigan siendo verdad; la cruz la quita para todo el viaje.
 */
export function FranjaDelPase({ route, day }: { route: Route; day: DayPlan }): ReactNode {
  const aviso = useVentanaDelPase((s) => s.avisos[route.id])
  const reserva = useRouteStore((s) => s.reservations.find((r) => r.id === aviso?.reservaId))
  const pase = usePasePintable()
  if (pase !== 'sin' || !aviso || aviso.quitado || aviso.dayId !== day.id || !reserva || !day.stops.some((s) => s.reservedId === reserva.id) || ordenDelDia(day, reserva) !== aviso.orden) return null
  return (
    <div data-franja-del-pase className="flex items-center gap-2 rounded-xl py-[7px] pl-2.5 pr-2" style={{ background: '#FBF6EA', border: '1px solid rgba(181,138,46,.25)' }}>
      <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#B58A2E" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
        <circle cx="12" cy="12" r="8.5" />
        <path d="M12 7.5V12l3 2" />
      </svg>
      <button type="button" data-ver-como onClick={() => useVentanaDelPase.getState().abrir(aviso.datos)} className="zona-toque min-w-0 flex-1 text-left text-[12px] font-medium leading-[1.3] text-[#5F6470]">
        {`Puedes ahorrarte ${minutosDeGanancia(aviso.datos.gananciaMin)} este día · `}
        <span className="whitespace-nowrap font-semibold text-[#8E6820]">Ver cómo ›</span>
      </button>
      <button type="button" data-quitar-franja aria-label="Quitar" onClick={() => useVentanaDelPase.getState().quitar(route.id)} className="zona-toque flex h-5 w-5 shrink-0 items-center justify-center rounded-full">
        <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#A3A7AE" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true">
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      </button>
    </div>
  )
}

import type { ReactNode } from 'react'
import { usePasePintable } from '../../lib/pago'
import type { DayPlan, Route, Stop } from '../../lib/types'
import { minutosDeGanancia, ordenDelDia } from '../../lib/ventanaDelPase'
import { useRouteStore } from '../../store/useRouteStore'
import { useVentanaDelPase } from '../../store/useVentanaDelPase'
import { Icono } from '../ui/Icono'
import { ESTILO_ICONO_MARMOL } from '../ui/marmol'

/**
 * (V105d, Eric; Design «Aviso del pase en el día», versión A → V111d, Design «Mármol y oro» U) La franja «Puedes ahorrarte 40 min este día · Ver cómo ›» ya NO va suelta bajo la cabecera del día: va PEGADA DEBAJO de la parada que la causa
 * (la de la entrada con hora que se ha guardado), como una pestaña que sale de detrás de su tarjeta. No nombra el pase (sale dentro de las 3 pantallas de «Ver cómo»). Solo sin pase, en el día de la reserva y mientras los números sigan siendo verdad;
 * la cruz la quita para todo el viaje. Sin consultas: sale de lo guardado en el móvil.
 *
 * Se usa envolviendo la tarjeta de cada parada (`children`): si esa parada es la de la reserva, la pestaña va detrás y debajo; si no, se pinta tal cual.
 */
export function ConFranjaDelPase({ route, day, stop, children }: { route: Route | null; day: DayPlan; stop: Pick<Stop, 'reservedId'> | undefined; children: ReactNode }): ReactNode {
  const aviso = useVentanaDelPase((s) => s.avisos[route?.id ?? ''])
  const reserva = useRouteStore((s) => s.reservations.find((r) => r.id === aviso?.reservaId))
  const pase = usePasePintable()
  if (!route || pase !== 'sin' || !aviso || aviso.quitado || aviso.dayId !== day.id || !reserva || !stop?.reservedId || stop.reservedId !== reserva.id || ordenDelDia(day, reserva) !== aviso.orden) return children
  return (
    // `isolate` + la pestaña con z-index negativo: se mete 18 px detrás de la tarjeta de la parada (su fondo la tapa) y sobresale por abajo.
    <div style={{ position: 'relative', isolation: 'isolate' }}>
      {children}
      <div
        data-franja-del-pase
        className="relative mx-4 flex items-center gap-2 rounded-b-[20px] pb-2 pl-2.5 pr-2"
        style={{ zIndex: -1, marginTop: -16, paddingTop: 22, background: 'var(--marmol-crema)', border: '1px solid rgba(181,138,46,.28)', borderTop: 'none', boxShadow: '0 10px 18px -16px rgba(110,80,24,.55)' }}
      >
        <span aria-hidden="true" className="flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-full" style={ESTILO_ICONO_MARMOL}>
          <Icono nombre="reloj" size={14} />
        </span>
        <button type="button" data-ver-como onClick={() => useVentanaDelPase.getState().abrir(aviso.datos)} className="zona-toque min-w-0 flex-1 text-left text-[12.5px] font-medium leading-[1.3] text-[#4A4F5A]">
          {`Puedes ahorrarte ${minutosDeGanancia(aviso.datos.gananciaMin)} este día · `}
          <span className="whitespace-nowrap font-bold text-[#8E6820]">Ver cómo ›</span>
        </button>
        <button type="button" data-quitar-franja aria-label="Quitar" onClick={() => useVentanaDelPase.getState().quitar(route.id)} className="zona-toque flex h-5 w-5 shrink-0 items-center justify-center rounded-full">
          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="var(--azul-noche)" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </div>
    </div>
  )
}

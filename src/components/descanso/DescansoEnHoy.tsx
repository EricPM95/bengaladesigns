import type { Coordinates, DayPlan, Route, Stop } from '../../lib/types'
import { frasecitaDelDescanso, textoDuracion, tituloDelDescanso } from '../../lib/descanso'
import { displayStopName } from '../../lib/format'
import { contraer } from '../../lib/articulos'
import { conArticuloDe } from '../../lib/hoyQueHago'
import { DESCANSO } from '../../lib/textosCompanero'
import { useRouteStore } from '../../store/useRouteStore'
import { ParadaFotoDeParada } from '../route/hoy/v2/ParadaFoto'
import { BotonIr, CirculoDelDescanso, NAVEGAR } from './BloqueDescanso'

/**
 * (V93a; Design «Que hago ahora», Q2a y Q2b) EL DESCANSO EN HOY.
 *  · Antes de su hora: debajo de la parada de ahora, «Después: un café o una pausa · 30 min» (solo texto).
 *  · Cuando es lo de ahora: su tarjeta, con [Ir] y [Seguir] (claros: en HOY el dorado es otro), y debajo lo que viene.
 */

const CLARO = { background: '#FFFDF8', border: '1px solid rgba(28,34,48,.18)', color: '#1C2230' }
const IR = { background: '#FFFDF8', border: '1.5px solid #B58A2E', color: '#4A3510' }
const MONO = { font: "600 9px 'Geist Mono',monospace", letterSpacing: '.14em' } as const

export function TarjetaDescansoAhora({ route, day, stop, siguiente, dateIso, ahoraMin, ubicacion }: { route: Route; day: DayPlan; stop: Stop; siguiente: Stop | null; dateIso: string; ahoraMin: number; ubicacion: Coordinates | null }) {
  const acabarDescanso = useRouteStore((s) => s.acabarDescanso)
  return (
    <div data-hoy-descanso-ahora={stop.descanso?.tipo} className="flex flex-none flex-col gap-2.5">
      <div className="rounded-[28px] p-2.5" style={{ background: '#FFFDF8', border: '1px solid rgba(28,34,48,.08)', boxShadow: '0 18px 30px -24px rgba(28,34,48,.45)' }}>
        <div className="flex flex-col gap-3 rounded-3xl px-3.5 py-4" style={{ background: '#F6EBD0', border: '1.5px dashed rgba(181,138,46,.7)', color: '#1C2230' }}>
          <div className="flex items-center gap-3">
            <CirculoDelDescanso stop={stop} tam={52} />
            <span className="flex min-w-0 flex-1 flex-col gap-1">
              <span style={{ ...MONO, color: '#8A6A2C' }}>DESCANSO · AHORA</span>
              <b data-hoy-descanso-titulo style={{ font: "400 24px/1.1 'Instrument Serif',serif", textWrap: 'balance' as never }}>
                {tituloDelDescanso(stop)} · {textoDuracion(stop.durationMinutes)}
              </b>
            </span>
          </div>
          <div className="flex gap-2">
            <BotonIr stop={stop} route={route} dateIso={dateIso} horaMin={ahoraMin} ubicacion={ubicacion} className="flex h-[50px] min-w-0 flex-1 items-center justify-center gap-2 rounded-[15px] text-[14.5px] font-bold" style={IR}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d={NAVEGAR} />
              </svg>
              Ir
            </BotonIr>
            <button type="button" onClick={() => acabarDescanso(day.id, stop.id)} data-hoy-descanso-seguir className="flex h-[50px] min-w-0 flex-1 items-center justify-center rounded-[15px] text-[14.5px] font-bold" style={CLARO}>
              Seguir
            </button>
          </div>
        </div>
      </div>
      {siguiente && (
        <div data-hoy-descanso-siguiente className="flex items-center gap-3 rounded-[18px] bg-white p-2" style={{ border: '1px solid rgba(28,34,48,.08)' }}>
          <ParadaFotoDeParada parada={siguiente} ciudad={day.city} dateIso={dateIso} vista marca={false} size={52} carga="eager" />
          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span style={{ ...MONO, color: 'rgba(28,34,48,.5)' }}>SIGUIENTE</span>
            <b className="truncate text-[15px]">{displayStopName(siguiente.name)}</b>
          </span>
        </div>
      )}
    </div>
  )
}

/** (V94a, guía §4.3) Al acabar el descanso: «¿Seguimos? Ahora toca el Panteón.», solo texto, encima de la parada. */
export function LineaSeguimos({ siguiente }: { siguiente: Stop }) {
  return (
    <p data-hoy-descanso-seguimos className="flex-none px-1" style={{ font: "400 18px/1.25 'Instrument Serif',serif", color: '#1C2230' }}>
      {contraer(DESCANSO.seguimos(conArticuloDe(siguiente.name)))}
    </p>
  )
}

export function LineaDespues({ stop }: { stop: Stop }) {
  return (
    <div data-hoy-descanso-despues={stop.descanso?.tipo} className="flex flex-none items-center gap-3 rounded-2xl px-3 py-[9px]" style={{ background: '#F6EBD0', border: '1.5px dashed rgba(181,138,46,.7)', color: '#1C2230' }}>
      <CirculoDelDescanso stop={stop} tam={36} />
      <span className="min-w-0 flex-1" style={{ font: "400 18px/1.15 'Instrument Serif',serif" }}>
        Después: {frasecitaDelDescanso(stop)} · {textoDuracion(stop.durationMinutes)}
      </span>
    </div>
  )
}

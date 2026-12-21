import type { ReactNode } from 'react'
import { lugarCon } from '../../../../lib/articulos'
import { hoyDelViaje } from '../../../../lib/diasPasados'
import { horaCorta } from '../../../../lib/hoyParada'
import { numberedStopsOf } from '../../../../lib/stopKind'
import { usePrevisionDeHoy } from '../../../../hooks/usePrevisionDeHoy'
import { useRouteStore } from '../../../../store/useRouteStore'
import { kmAPie } from '../../../../lib/kmAPie'
import { displayStopName } from '../../../../lib/format'
import { useFotoDeParada } from '../../../route/hoy/v2/useFotoDeParada'
import { CuadradoFecha } from '../../../ui/CuadradoFecha'
import { ImagenConFundido } from '../../../ui/ImagenConFundido'
import { ESTILO_TARJETA } from '../../../ui/marmol'
import type { DayPlan, Route } from '../../../../lib/types'

/**
 * (V111j, Design «Tu primer dia», A y B) «TU DÍA DE HOY»: la fecha, «7 paradas · 12,4 km», «Empiezas en el Coliseo a las 9:15», la foto de la primera parada y el tiempo (14° / 9°).
 * Todo con los datos REALES del día de la ruta abierta (las mismas cuentas de HOY y DÍAS: `numberedStopsOf`, `kmAPie`, `usePrevisionDeHoy`). Sin paradas, la tarjeta no sale; sin tiempo, sin esa parte; en un día en coche no se dice «km» (los km a pie no son los del coche).
 * Consultas: ninguna a Supabase. El tiempo lo pide a NUESTRO servidor (/api/tiempo/horas, ya guardado en memoria por HOY: una vez por lugar y día, < 2 KB).
 */
const MAYUS = (s: string) => s.toLocaleUpperCase('es')

/** El día de la ruta que es «hoy» (o el primero del viaje, si el simulado cae fuera): lo que enseña la tarjeta. */
export function diaDeHoyDe(route: Route | null | undefined, simulada?: string | null): { dia: DayPlan; fecha: string } | null {
  const inicio = route?.answers?.dateRange?.start
  if (!route || !inicio) return null
  const hoy = hoyDelViaje(route, simulada)
  const dia = route.days.find((d) => {
    const f = new Date(`${inicio}T12:00:00Z`)
    f.setUTCDate(f.getUTCDate() + d.dayNumber - 1)
    return f.toISOString().slice(0, 10) === hoy
  }) ?? route.days[0]
  if (!dia) return null
  const f = new Date(`${inicio}T12:00:00Z`)
  f.setUTCDate(f.getUTCDate() + dia.dayNumber - 1)
  return { dia, fecha: f.toISOString().slice(0, 10) }
}

/**
 * (V113a) ¿La ruta abierta es la del viaje de la pantalla? «Tu primer día en Lanzarote» se pide por el viaje activo, pero la ruta abierta en el móvil puede ser otra un instante (la de un viaje anterior):
 * sin esta comprobación salía «Empiezas en el Coliseo» con 14 paradas de Roma. Se compara el destino de la ruta con la ciudad de la pantalla (sin mayúsculas ni tildes); sin ciudad (estudio de sonidos), vale.
 */
const sinTildes = (t: string): string => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
export function rutaEsDeEsteViaje(route: Route | null | undefined, ciudad: string | null | undefined): boolean {
  if (!route) return false
  const pedida = sinTildes(String(ciudad ?? '').split(',')[0]!)
  if (!pedida) return true
  const destino = sinTildes(String(route.destination ?? '').split(',')[0]!)
  if (!destino) return true
  return destino === pedida || destino.includes(pedida) || pedida.includes(destino)
}

export const fechaLarga = (iso: string): string => new Intl.DateTimeFormat('es', { weekday: 'long', day: 'numeric', timeZone: 'UTC' }).format(new Date(`${iso}T12:00:00Z`))

function Nube(): ReactNode {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#2F6FB0" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 18a4.5 4.5 0 0 1-.6-8.96A6 6 0 0 1 18 10.5 3.75 3.75 0 0 1 17.25 18z" /></svg>
  )
}

export default function TuDiaDeHoy({ ciudad }: { ciudad: string }): ReactNode {
  const route = useRouteStore((s) => s.route)
  const simulada = useRouteStore((s) => s.dev_simulated_today_iso)
  const d = rutaEsDeEsteViaje(route, ciudad) ? diaDeHoyDe(route, simulada) : null
  const paradas = d ? numberedStopsOf(d.dia).filter((s) => !s.saltada) : []
  const primera = paradas[0] ?? null
  const prevision = usePrevisionDeHoy(primera?.coordinates, d?.fecha ?? '', Boolean(primera))
  const foto = useFotoDeParada(primera, ciudad, d?.fecha ?? null)
  if (!d || !primera) return null
  const temps = (prevision?.temp ?? []).filter((x): x is number => typeof x === 'number')
  const km = d.dia.coche?.activo ? 0 : kmAPie(d.dia)
  const iso = d.fecha
  const semana = new Intl.DateTimeFormat('es', { weekday: 'short', timeZone: 'UTC' }).format(new Date(`${iso}T12:00:00Z`)).replace('.', '')
  const kmTxt = km > 0 ? ` · ${km.toFixed(1).replace('.', ',')} km` : ''
  return (
    <div data-primer-dia-hoy style={{ ...ESTILO_TARJETA, borderRadius: 24, padding: '14px 16px 16px', textAlign: 'left', display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span style={{ font: "600 11px 'Geist Mono',monospace", letterSpacing: '.16em', color: '#8A6A2C' }}>TU DÍA DE HOY</span>
        {temps.length > 0 && (
          <span data-primer-dia-tiempo style={{ display: 'flex', alignItems: 'center', gap: 6, font: "600 15px 'Geist'", color: '#1C2230' }}>
            <Nube />
            <b>{Math.round(Math.max(...temps))}°</b>
            <span style={{ color: 'rgba(28,34,48,.6)', fontWeight: 500 }}>/ {Math.round(Math.min(...temps))}°</span>
          </span>
        )}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
        <CuadradoFecha semana={semana} numero={Number(iso.slice(8, 10))} datos={{ 'data-primer-dia-fecha': iso }} />
        <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
          <span data-primer-dia-cifras style={{ font: "400 24px/1.1 'Instrument Serif',serif", color: '#1C2230' }}>{paradas.length} {paradas.length === 1 ? 'parada' : 'paradas'}{kmTxt && <span style={{ whiteSpace: 'nowrap' }}>{kmTxt}</span>}</span>
          <span data-primer-dia-empiezas style={{ font: "500 13.5px/1.3 'Geist'", color: 'rgba(28,34,48,.66)' }}>
            Empiezas {lugarCon('en', displayStopName(primera.name))}{primera.time ? <> a las <b style={{ color: '#1C2230' }}>{horaCorta(primera.time)}</b></> : null}
          </span>
        </span>
        {foto && (
          <span style={{ position: 'relative', flex: 'none', width: 64, height: 64, borderRadius: 16, overflow: 'hidden', background: 'linear-gradient(150deg,#C9B68E,#8C7A56)', boxShadow: '0 6px 14px -8px rgba(40,30,10,.6)' }}>
            <ImagenConFundido src={foto} fondo="transparent" />
          </span>
        )}
      </div>
    </div>
  )
}
export { MAYUS }

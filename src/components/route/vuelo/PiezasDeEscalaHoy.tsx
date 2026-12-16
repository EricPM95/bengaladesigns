import type { Route } from '../../../lib/types'
import { useRouteStore } from '../../../store/useRouteStore'
import { escalasDe, type MitadDelViaje } from '../../../lib/escalasYUnion'
import { ciudadSola, duracionCorta, minutosDeEscala, ESCALA_JUSTA_MIN, type VueloDelViaje } from '../../../lib/vuelosConEscala'
import { segunGrupo } from '../../../lib/viajaEnGrupo'
import { Icono, IconoRuta } from '../../ui/Icono'

/** (V105b; Design «La llegada en HOY» L2e y «La vuelta en HOY» VL2e) En la escala: a qué hora sale el siguiente vuelo y cuánto queda. */
export function SiguienteVuelo({ rotulo, hora, faltan }: { rotulo: string; hora: string; faltan: number | null }) {
  return (
    <div data-hoy-siguiente-vuelo className="flex items-center gap-3 rounded-[20px] px-3.5 py-3" style={{ background: 'linear-gradient(135deg,#232A3C,#1C2230)', boxShadow: '0 14px 22px -16px rgba(28,34,48,.8)' }}>
      <span className="flex h-10 w-10 flex-none items-center justify-center rounded-full" style={{ background: 'rgba(243,216,143,.16)', color: '#F3D88F' }}>
        <IconoRuta d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2" size={20} grosor={2} />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-[3px]">
        <span style={{ font: "600 9px 'Geist Mono',monospace", letterSpacing: '.04em', color: '#F3D88F' }}>{rotulo}</span>
        <span data-hoy-siguiente-hora style={{ font: "400 32px/1 'Instrument Serif',serif", color: '#FFFDF8' }}>{hora}</span>
      </span>
      {faltan != null && faltan > 0 && (
        <span data-hoy-siguiente-faltan className="flex h-7 flex-none items-center whitespace-nowrap rounded-full px-2.5 text-[12.5px] font-semibold" style={{ background: 'rgba(243,216,143,.16)', color: '#F3D88F' }}>
          quedan {duracionCorta(faltan)}
        </span>
      )}
    </div>
  )
}

/** El índice en las escalas guardadas del vuelo `i` (en el orden del viaje); null si es el vuelo de siempre. */
const indiceGuardado = (kind: MitadDelViaje, i: number, total: number): number | null => (kind === 'arrival' ? (i < total - 1 ? i : null) : i > 0 ? i - 1 : null)

/** Cambia una hora del vuelo `i` EN LA RESERVA de RESERVAS (una escala; del vuelo de siempre, solo su «otra hora»). */
export function cambiarHoraDeUnVuelo(route: Route, kind: MitadDelViaje, i: number, total: number, campo: 'salida' | 'llegada', hora: string): void {
  const n = indiceGuardado(kind, i, total)
  if (n == null) return useRouteStore.getState().setLegOtraHora(kind, hora)
  useRouteStore.getState().setEscalas(kind, escalasDe(route, kind).map((e, j) => (j === n ? { ...e, [campo]: hora } : e)))
}

/** La frase del aviso ámbar (L3e) de la escala `j`, o null: solo si se ha cambiado a mano una hora de sus vuelos y quedan menos de 45 min. */
export function avisoDeEscalaJusta(route: Route, kind: MitadDelViaje, vuelos: readonly VueloDelViaje[], j: number): string | null {
  if (j < 0 || j >= vuelos.length - 1) return null
  const min = minutosDeEscala(vuelos, j)
  if (min == null || min >= ESCALA_JUSTA_MIN) return null
  const escalas = escalasDe(route, kind)
  const cambiada = [j, j + 1].some((i) => {
    const n = indiceGuardado(kind, i, vuelos.length)
    return n != null && escalas[n]?.aMano
  })
  if (!cambiada) return null
  const ciudad = ciudadSola(vuelos[j].a)
  const en = ciudad ? ` en ${ciudad}` : ''
  if (min <= 0) return segunGrupo(`Con esa hora no llegáis al siguiente vuelo${en} · Hablad con vuestra aerolínea`, `Con esa hora no llegas al siguiente vuelo${en} · Habla con tu aerolínea`)
  return segunGrupo(`Vuestra escala${en} se queda en ${duracionCorta(min)} · Id directos a vuestra puerta`, `Tu escala${en} se queda en ${duracionCorta(min)} · Ve directo a tu puerta`)
}

export function AvisoDeEscalaJusta({ texto }: { texto: string }) {
  return (
    <div role="status" data-hoy-escala-justa className="flex items-center gap-2.5 rounded-2xl px-3 py-[11px]" style={{ background: '#FFF3C4', border: '1px solid #E8C04A' }}>
      <span className="flex h-8 w-8 flex-none items-center justify-center rounded-full" style={{ background: '#F2C230', color: '#4A3500' }}>
        <Icono nombre="alerta" size={17} grosor={2.2} />
      </span>
      <span className="text-[13.5px] font-semibold leading-[1.3]" style={{ color: '#5C4300' }}>{texto}</span>
    </div>
  )
}

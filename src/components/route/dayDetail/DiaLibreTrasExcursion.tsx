import { useEffect, useState, type ReactNode } from 'react'
import type { DayPlan, Excursion, Route } from '../../../lib/types'
import { useRouteStore } from '../../../store/useRouteStore'
import { useDestinationExcursions } from '../../../lib/destinationExcursions'
import { paginaEnMemoria, pedirPaginaDeDestino, type ActividadDeDestino } from '../../../lib/paginaDestino'
import { fotoDeLaExcursion } from '../reservas/ExcursionesReservas'
import { TodasLasActividades } from '../reservas/TodasLasActividades'
import { elegirExcursionParaElDia, ponerOtraVezLaExcursion } from '../../../lib/quitarExcursion'

/**
 * (V106b, Design «Día tras quitar la excursión» A y B) Lo que se ve en un día tras quitar su excursión: la pregunta «¿Qué hacemos este día?» con dos tarjetas, y nada más
 * (ya no sale la misma excursión en grande):
 *   · «Elegir otra excursión» (blanca, siempre 4 fotitos, «N excursiones desde {destino}» con el número real): abre LA MISMA pantalla que [Ver todas] de RESERVAS › «Excursiones y actividades»
 *     (sin entradas ni Free Tour) y, al elegir una, se pone en este día;
 *   · «Crear mi propio día» (azul oscuro, «Elige tus sitios en el mapa»): abre el flujo de siempre de «Crear mi propio día».
 *   B: si la que se quitó estaba reservada, debajo, «✓ Tu reserva de {excursión} sigue guardada · Ponerla otra vez» (la vuelve a poner en este día).
 * Vale para todos los destinos y las dos formas de crear el viaje. Datos: la misma petición de /api/destino-pagina de siempre (datos estáticos, ~5-15 KB, una vez por destino y sesión, queda en memoria); sin consultas nuevas.
 */

const DEGRADADOS = ['linear-gradient(135deg,#E8B070,#B8602A)', 'linear-gradient(135deg,#7AD0C0,#1A7A8A)', 'linear-gradient(135deg,#D8C3A2,#8A6E4E)', 'linear-gradient(135deg,#A8C8E8,#4A7AA8)']

/** Las 4 fotitos de la tarjeta: las de las primeras excursiones del destino; las que falten, el color de Design (nunca menos de 4 círculos). */
export function fotitosDeExcursiones(excursiones: Excursion[], actividades: ActividadDeDestino[]): (string | null)[] {
  const fotos = excursiones.map((e) => fotoDeLaExcursion(e, actividades)).filter((f): f is string => Boolean(f))
  return Array.from({ length: 4 }, (_, i) => fotos[i] ?? null)
}

export function DiaLibreTrasExcursion({ route, day, onCrearMiDia }: { route: Route; day: DayPlan; onCrearMiDia: () => void }): ReactNode {
  const info = useDestinationExcursions(route.destination)
  const reservations = useRouteStore((state) => state.reservations)
  const [todas, setTodas] = useState<ActividadDeDestino[]>(() => paginaEnMemoria(route.destination)?.todas ?? [])
  const [abierta, setAbierta] = useState(false)
  useEffect(() => {
    let vivo = true
    setTodas(paginaEnMemoria(route.destination)?.todas ?? [])
    void pedirPaginaDeDestino(route.destination).then((p) => vivo && setTodas(p.todas))
    return () => {
      vivo = false
    }
  }, [route.destination])
  const excursiones = info.excursions
  const fotos = fotitosDeExcursiones(excursiones, todas)
  const quitada = day.libreTrasExcursion ?? null
  const guardada = quitada ? (reservations.find((r) => r.kind === 'excursion' && r.refId === quitada.excursionId && r.noMueve) ?? null) : null
  const excursionGuardada = guardada ? (guardada.excursionData ?? excursiones.find((e) => e.id === guardada.refId) ?? null) : null
  const n = excursiones.length

  return (
    <div data-dia-libre-tras-excursion={guardada ? 'con-reserva' : 'sin-reserva'} className="flex flex-col gap-3.5 pt-1">
      <span data-que-hacemos className="px-0.5" style={{ font: "400 27px/1.05 'Instrument Serif',serif" }}>
        ¿Qué hacemos <em style={{ color: '#8E6820' }}>este día</em>?
      </span>
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          data-elegir-otra-excursion
          disabled={n === 0}
          onClick={() => setAbierta(true)}
          className="relative h-[168px] overflow-hidden rounded-[22px] text-left disabled:opacity-60"
          style={{ background: '#FFFDF8', border: '1px solid rgba(28,34,48,.12)', boxShadow: '0 10px 22px -18px rgba(28,34,48,.4)', color: '#1C2230' }}
        >
          <span aria-hidden="true" className="absolute inset-x-0 top-0" style={{ height: 80, clipPath: 'polygon(0 0,100% 0,100% 100%,0 72%)', background: '#F1EADC' }} />
          <span data-fotitos className="absolute left-3.5 top-[18px] flex" aria-hidden="true">
            {fotos.map((foto, i) => (
              <span
                key={i}
                data-fotito={foto ? 'foto' : 'color'}
                style={{ width: 30, height: 30, marginLeft: i ? -10 : 0, borderRadius: '50%', border: '2px solid #FFFDF8', background: foto ? `url("${foto}") center/cover, ${DEGRADADOS[i]}` : DEGRADADOS[i] }}
              />
            ))}
          </span>
          <span className="absolute bottom-3.5 left-3.5 right-3 flex flex-col gap-[3px]">
            <span style={{ font: "400 20px/1.05 'Instrument Serif',serif" }}>Elegir otra excursión</span>
            <span data-numero-excursiones style={{ font: "400 11.5px 'Geist'", color: 'rgba(28,34,48,.55)' }}>
              {n === 1 ? '1 excursión' : `${n} excursiones`} desde {route.destination}
            </span>
          </span>
        </button>
        <button
          type="button"
          data-crear-mi-dia
          onClick={onCrearMiDia}
          className="relative h-[168px] overflow-hidden rounded-[22px] text-left"
          style={{ background: '#1C2230', color: '#F3EEE4', boxShadow: '0 16px 26px -16px rgba(28,34,48,.8), inset 0 0 0 1px rgba(243,216,143,.4)' }}
        >
          <svg aria-hidden="true" viewBox="0 0 160 80" preserveAspectRatio="none" className="absolute inset-x-0 top-0 w-full" style={{ height: 80 }}>
            <path d="M14 56 C 40 14, 64 62, 92 32 S 138 18, 148 44" fill="none" stroke="#F3D88F" strokeWidth="1.8" strokeDasharray="2 5" strokeLinecap="round" />
            <circle cx="14" cy="56" r="4" fill="#F3D88F" />
            <circle cx="92" cy="32" r="3.2" fill="#F3EEE4" />
            <circle cx="148" cy="44" r="4" fill="#F3D88F" />
          </svg>
          <span className="absolute bottom-3.5 left-3.5 right-3 flex flex-col gap-[3px]">
            <span style={{ font: "400 20px/1.05 'Instrument Serif',serif" }}>Crear mi propio día</span>
            <span style={{ font: "400 11.5px 'Geist'", color: 'rgba(243,238,228,.7)' }}>Elige tus sitios en el mapa</span>
          </span>
        </button>
      </div>
      {guardada && excursionGuardada && (
        <p data-reserva-sigue-guardada className="px-0.5" style={{ margin: 0, font: "500 13px/1.45 'Geist'", color: 'oklch(0.45 0.1 150)' }}>
          <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'inline-block', verticalAlign: '-2px', marginRight: 6 }}>
            <path d="M5 12.5l4.5 4.5L19 7.5" />
          </svg>
          Tu reserva de {excursionGuardada.title} sigue guardada ·{' '}
          <button type="button" data-ponerla-otra-vez onClick={() => void ponerOtraVezLaExcursion(day.id, excursionGuardada)} className="zona-toque inline border-none bg-transparent p-0 underline" style={{ font: "600 13px 'Geist'", color: '#6E5018', textUnderlineOffset: 3 }}>
            Ponerla otra vez
          </button>
        </p>
      )}
      {abierta && (
        <TodasLasActividades
          destino={route.destination}
          todas={todas}
          onCerrar={() => setAbierta(false)}
          elegir={{
            excursiones,
            onElegir: (excursion) => {
              setAbierta(false)
              void elegirExcursionParaElDia(day.id, excursion)
            },
          }}
        />
      )}
    </div>
  )
}

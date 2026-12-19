import { useMemo } from 'react'
import { useRouteStore } from '../../../store/useRouteStore'
import { useDestinationExcursions } from '../../../lib/destinationExcursions'
import { listaDeCoches } from '../../../lib/cochesDelViaje'
import { coincidenciasDelCoche, reservasQueCoinciden, textoParaDias, textoParaReservas, type Coincidencia } from '../../../lib/reservasQueCoinciden'

/**
 * (V108e) «Coincide con tu visita a…»: el aviso de dos reservas ya hechas y con hora que se pisan (la cuenta es UNA, `reservasQueCoinciden`). Se calcula del estado cada vez: al cambiar la hora o borrar la otra reserva, se va solo. Nunca prohíbe.
 * Consultas a Supabase: ninguna (todo sale de la ruta y las reservas del móvil).
 */
export function useCoincidencias(): { de: (id: string) => Coincidencia[]; delCoche: (id: string) => Coincidencia[] } {
  const route = useRouteStore((s) => s.route)
  const reservations = useRouteStore((s) => s.reservations)
  const principal = useRouteStore((s) => s.rentalVehicleBooking)
  const otros = useRouteStore((s) => s.otrosCoches)
  const nombresCortos = useDestinationExcursions(route?.destination).nombresCortos
  const mapa = useMemo(() => (route ? reservasQueCoinciden(route, reservations, listaDeCoches(principal, otros), nombresCortos) : new Map<string, Coincidencia[]>()), [route, reservations, principal, otros, nombresCortos])
  return { de: (id) => mapa.get(id) ?? [], delCoche: (id) => coincidenciasDelCoche(mapa, id) }
}

function Triangulo({ tam }: { tam: number }) {
  return (
    <svg aria-hidden="true" width={tam} height={tam} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="flex-none">
      <path d="M12 3.5 2.8 19.5h18.4z" />
      <path d="M12 10v4.2M12 17.2v.1" />
    </svg>
  )
}

/** DÍAS (B): dentro de la tarjeta de la reserva suelta, debajo del título: franja naranja suave con triángulo, «Coincide con tu visita al Coliseo» en negrita y debajo «Entras a las 9:15 y acabas hacia las 10:30». */
export function FranjaCoincideEnDias({ coincidencias }: { coincidencias: Coincidencia[] }) {
  if (coincidencias.length === 0) return null
  return (
    <div className="flex flex-col gap-1.5" data-coincide-dias>
      {coincidencias.map((c) => {
        const t = textoParaDias(c)
        return (
          <div key={c.con.id} role="status" data-coincide-franja className="flex items-start gap-2 rounded-[12px] px-2.5 py-[9px]" style={{ background: '#FDEBD8', border: '1px solid rgba(180,87,15,.2)', color: '#B4570F' }}>
            <span className="mt-[1px]">
              <Triangulo tam={16} />
            </span>
            <span className="flex min-w-0 flex-col">
              <span data-coincide-titulo className="text-[13px] font-bold leading-[1.25]" style={{ color: '#6A3206' }}>
                {t.titulo}
              </span>
              {t.detalle && (
                <span data-coincide-detalle className="text-[12.5px] font-medium leading-[1.3]" style={{ color: '#8A4A14' }}>
                  {t.detalle}
                </span>
              )}
            </span>
          </div>
        )
      })}
    </div>
  )
}

/** RESERVAS (C): una línea pequeña al final de la tarjeta de siempre: triángulo + «Coincide con tu visita al Coliseo (9:15)». */
export function LineaCoincideEnReservas({ coincidencias }: { coincidencias: Coincidencia[] }) {
  if (coincidencias.length === 0) return null
  return (
    <div className="flex flex-col gap-1 pt-2.5" data-coincide-reservas style={{ borderTop: '1px dashed rgba(181,138,46,.4)' }}>
      {coincidencias.map((c) => (
        <span key={c.con.id} role="status" data-coincide-linea className="flex items-center gap-[7px] text-[12.5px] font-semibold leading-[1.3]" style={{ color: '#8A4A14' }}>
          <span style={{ color: '#B4570F', display: 'flex' }}><Triangulo tam={14} /></span>
          {textoParaReservas(c)}
        </span>
      ))}
    </div>
  )
}

/** La línea de RESERVAS de una reserva por su id (para las tarjetas que no reciben nada más). */
export function CoincideDeReserva({ id }: { id: string }) {
  const co = useCoincidencias()
  return <LineaCoincideEnReservas coincidencias={co.de(id)} />
}

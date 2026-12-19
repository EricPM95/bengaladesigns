import { lazy, Suspense } from 'react'
import { useRouteStore } from '../../../store/useRouteStore'
import { quitarConDeshacer } from '../../../store/useAddFlowStore'
import { adaptarDiasDeCoche } from '../../../lib/adaptarVuelos'
import { HojaReservaCoche } from '../reservas/ReservaDelCoche'
import type { TipoExtra } from '../../../lib/reservasExtra'

const HojaReservaExtra = lazy(() => import('../reservas/HojaReservaExtra'))

/** Lo que se edita desde el lápiz de DÍAS: una reserva suelta (ferry, tren, autobús, «otra») o un coche de alquiler (su posición en la lista de coches). */
export type SueltoEnEdicion = { t: 'extra'; tipo: TipoExtra; id: string } | { t: 'coche'; indice: number }

/**
 * (V108e) El lápiz de las reservas sueltas de DÍAS abre LA MISMA hoja de editar que el lápiz de RESERVAS (`HojaReservaExtra` con `editar`; `HojaReservaCoche`, con los mismos guardados que `CochesDeAlquiler`). Al guardar, la reserva está en el estado
 * del viaje y DÍAS la recoloca en su hora nueva. Consultas a Supabase: ninguna (todo sale del viaje).
 */
export function EditorDeSueltoEnDias({ editando, onCerrar }: { editando: SueltoEnEdicion; onCerrar: () => void }) {
  const route = useRouteStore((s) => s.route)
  const principal = useRouteStore((s) => s.rentalVehicleBooking)
  const otros = useRouteStore((s) => s.otrosCoches)
  const cambiarCocheEn = useRouteStore((s) => s.cambiarCocheEn)
  const quitarCocheEn = useRouteStore((s) => s.quitarCocheEn)
  if (editando.t === 'extra') {
    return (
      <Suspense fallback={null}>
        <HojaReservaExtra key={`dias-${editando.id}`} tipo={editando.tipo} editar={editando.id} onClose={onCerrar} />
      </Suspense>
    )
  }
  const lista = [...(principal ? [principal] : []), ...otros]
  const reserva = lista[editando.indice] ?? null
  if (!route || !reserva) return null
  return (
    <HojaReservaCoche
      key={`dias-coche-${editando.indice}`}
      reserva={reserva}
      leidos={null}
      fechasDelViaje={{ start: route.answers.dateRange?.start ?? '', end: route.answers.dateRange?.end ?? '' }}
      onGuardar={(nueva) => {
        const cambiaLaHora = editando.indice === 0 && (nueva.horaRecogida !== (principal?.horaRecogida ?? null) || nueva.horaDevolucion !== (principal?.horaDevolucion ?? null))
        cambiarCocheEn(editando.indice, nueva)
        onCerrar()
        if (cambiaLaHora) void adaptarDiasDeCoche({ cambioDeCoche: true })
      }}
      onQuitar={() => {
        const i = editando.indice
        onCerrar()
        quitarConDeshacer('Alquiler quitado del viaje', () => quitarCocheEn(i))
      }}
      onClose={onCerrar}
    />
  )
}

import { useMemo, type ReactNode } from 'react'
import { useSyncStore } from '../../../store/useSyncStore'
import { useRouteStore } from '../../../store/useRouteStore'
import { usePerfilUi } from '../../../store/usePerfilUi'
import { viajePorId, viajesDelPerfil } from '../../../lib/viajesPerfil'
import { PaginaDelViaje } from '../../perfil/PaginaDelViaje'
import { Capa } from './Capa'
import { BarraDelPerfil } from '../../layout/BarraDelPerfil'
import { useLogrosPantallas, type PantallaDe } from './useLogrosPantallas'

/**
 * UN VIAJE DE «MIS VIAJES» con los logros encendidos. (V118a §1) Lo que se ve es `PaginaDelViaje` (Design «La página de un viaje»); fuera «Lo que ganaste en este viaje»: lo enseña el resumen.
 */
export default function ViajeGuardado({ pantalla }: { pantalla: PantallaDe<'viaje'> }): ReactNode {
  const savedTrips = useSyncStore((s) => s.savedTrips)
  const rutaAbierta = useRouteStore((s) => s.route)
  const viaje = useMemo(() => viajePorId(viajesDelPerfil(savedTrips ?? [], rutaAbierta), pantalla.tripId), [savedTrips, rutaAbierta, pantalla.tripId])
  return (
    <Capa etiqueta="ViajeGuardado">
      <main className="relative min-h-0 flex-1 overflow-y-auto pb-[calc(var(--alto-menu)+1.5rem)]" style={{ scrollbarWidth: 'none' }} data-viaje-guardado={pantalla.tripId}>
        {viaje && (
          <PaginaDelViaje
            viaje={viaje}
            onVolver={() => useLogrosPantallas.getState().volver()}
            // Desde el álbum, la flecha vuelve a esta página.
            onAlbum={() => {
              const tripId = pantalla.tripId
              useLogrosPantallas.getState().cerrarTodo()
              usePerfilUi.getState().abrirAlbum(viaje.id, 'album', () => useLogrosPantallas.getState().abrir({ t: 'viaje', tripId }))
            }}
          />
        )}
      </main>
      <BarraDelPerfil />
    </Capa>
  )
}

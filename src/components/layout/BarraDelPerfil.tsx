import { useMemo, type ReactNode } from 'react'
import { useRouteStore } from '../../store/useRouteStore'
import { useSyncStore } from '../../store/useSyncStore'
import { usePerfilUi } from '../../store/usePerfilUi'
import { useLogrosPantallas } from '../logros/pantallas/useLogrosPantallas'
import { viajeDelMenu, viajesDelPerfil } from '../../lib/viajesPerfil'
import { abrirViajeEnPestana } from '../../lib/abrirViaje'
import { BottomBar } from './BottomBar'

/**
 * (V93c §2, Eric) EL MENÚ DE ABAJO EN EL PERFIL y en las demás pantallas por las que se navega desde él («Mis viajes», los recuerdos de un viaje): el mismo menú de siempre, sin ninguna pestaña marcada.
 * Al tocar una, se cierra el Perfil y se abre en esa pestaña EL ÚLTIMO VIAJE ABIERTO (si no hay ninguno abierto, el que está en curso; si no, el próximo). Sin ningún viaje no hay menú.
 * Las pantallas de logros van a pantalla completa y NO lo llevan (se cierran con su cruz). No pregunta nada a Supabase.
 */
export function BarraDelPerfil(): ReactNode {
  const rutaAbierta = useRouteStore((s) => s.route)
  const savedTrips = useSyncStore((s) => s.savedTrips)
  const viaje = useMemo(() => viajeDelMenu(viajesDelPerfil(savedTrips ?? [], rutaAbierta), rutaAbierta?.id ?? null), [savedTrips, rutaAbierta])
  if (!viaje) return null
  return (
    <div className="w-full shrink-0" data-menu-del-perfil={viaje.id}>
      <BottomBar
        sinActiva
        alElegir={(pestana) => {
          useLogrosPantallas.getState().cerrarTodo()
          usePerfilUi.getState().cerrar()
          abrirViajeEnPestana(viaje, pestana)
        }}
      />
    </div>
  )
}

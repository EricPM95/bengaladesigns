import { usePagoActivo } from '../../lib/pago'
import { useRouteStore } from '../../store/useRouteStore'
import { useReorganizarStore } from '../../store/useReorganizarStore'
import { usePermisosDelViaje } from '../../hooks/usePermisosDelViaje'
import { usePuedeCambiarLaRuta } from '../../hooks/usePuedeCambiarLaRuta'

/**
 * (Tanda 10S7, apartado 2) ¿Se ve el botón flotante «Reorganizar»? Solo con pase, para quien puede editar la ruta y (V125g) para quien solo recomienda antes del viaje (no cambia nada: manda la propuesta), solo en las pantallas
 * del viaje y solo si ya se ha calculado que reorganizar cambiaría algo (`useReorganizarStore.dias`).
 */
export function useBotonReorganizarVisible(): boolean {
  const conPase = usePagoActivo()
  const { puedeEditar } = usePermisosDelViaje()
  const { propone } = usePuedeCambiarLaRuta()
  const hayDias = useReorganizarStore((s) => s.dias.length > 0)
  const pantalla = useRouteStore((s) => s.screen)
  return conPase && (puedeEditar || propone) && hayDias && pantalla === 'route'
}

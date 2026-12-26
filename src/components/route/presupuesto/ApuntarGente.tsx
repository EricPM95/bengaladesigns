import { useEffect } from 'react'
import { useCuentasDelGrupo } from '../../../hooks/useCuentasDelGrupo'
import { apuntarGente } from '../../../lib/cuentaPersonal'
import { useGastosCompartidos } from '../../../store/useGastosCompartidos'
import { useRouteStore } from '../../../store/useRouteStore'
import { useSyncStore } from '../../../store/useSyncStore'
import { useViajeCompartido } from '../../../store/useViajeCompartido'

/**
 * (V124g §5) QUIEN ENTRA MÁS TARDE NO CARGA CON LOS GASTOS DE ANTES: el administrador apunta en el viaje quiénes están en las cuentas y, al ver a alguien nuevo, lo que no decía «entre quién»
 * se queda entre quienes estaban. Sin consultas propias: usa lo que ya está cargado (espera a saber los gastos apuntados).
 */
export function ApuntarGente() {
  const gente = useViajeCompartido((s) => s.gente)
  // Las personas y los gastos, del MISMO viaje que está abierto (al cambiar de viaje, los del anterior aún están cargados un momento).
  const abierto = useSyncStore((s) => s.activeTripId)
  const genteDeEste = useViajeCompartido((s) => s.tripId) === abierto
  const gastosDeEste = useGastosCompartidos((s) => s.disponible !== null && s.tripId === abierto)
  const sabidos = genteDeEste && gastosDeEste
  const { sinDecir } = useCuentasDelGrupo()
  const clave = sinDecir.join('|')
  useEffect(() => {
    const ruta = useRouteStore.getState().route
    if (!ruta || !sabidos) return
    const cambio = apuntarGente(ruta, gente, clave ? clave.split('|') : [])
    if (cambio) useRouteStore.setState((s) => (s.route ? { route: { ...s.route, ...cambio } } : s))
  }, [gente, sabidos, clave])
  return null
}

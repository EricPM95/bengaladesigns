/**
 * (V131a §2) ¿TIENEN YA SU TARJETA (o su billete) TODOS LOS QUE VAN en esos tramos? Sin consultas: mira las filas que ya se sincronizan y el billete del móvil.
 */
import { useBilleteStore } from '../store/useBilleteStore'
import { useDocumentosDeEntrada } from '../store/useDocumentosDeEntrada'
import { useRouteStore } from '../store/useRouteStore'
import { useViajeCompartido } from '../store/useViajeCompartido'
import { tipoDelTramo } from './espejoDeBilletes'
import { esDelVuelo } from './vuelosDelGrupo'

export function yaEstanTodas(tramos: readonly ('arrival' | 'departure')[]): boolean {
  const route = useRouteStore.getState().route
  const gente = useViajeCompartido.getState().gente
  if (!route || tramos.length === 0) return false
  const { docs } = useDocumentosDeEntrada.getState()
  return tramos.every((kind) => {
    const tipo = tipoDelTramo(kind)
    const suya = (id: string) => docs.find((d) => d.tipo === tipo && d.refId === kind && d.clave === id)
    if (gente.length <= 1) return Boolean(useBilleteStore.getState().datos[kind]?.codigo || (gente[0] && suya(gente[0].id)?.codigo))
    const van = gente.filter((p) => esDelVuelo(route, kind, p.id, suya(p.id)?.datos))
    return van.length > 0 && van.every((p) => Boolean(suya(p.id)?.codigo))
  })
}

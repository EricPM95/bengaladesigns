import type { Coordinates, DayPlan, Route } from '../../lib/types'
import { huecoDeAhora } from '../../lib/descanso'
import { aplicarPropuesta } from '../../lib/hoyCambiarPlanAplicar'
import { FlujoDeDescanso } from './HojasDeDescanso'

/** (V93a) «Un descanso» desde HOY («¿Qué hago ahora?» y «¿Cómo vais?»): entra AHORA, se guarda en DÍAS y sale «Descanso añadido ahora · Deshacer». */
export function DescansoDesdeHoy({ route, day, dateIso, ahoraMin, ubicacion, llegadoA, onCerrar }: { route: Route; day: DayPlan; dateIso: string; ahoraMin: number; ubicacion: Coordinates | null; /** La parada en la que ya está el viajero (si lo está). */ llegadoA: string | null; onCerrar: () => void }) {
  return (
    <FlujoDeDescanso
      route={route}
      day={day}
      hueco={{ indice: huecoDeAhora(day, llegadoA) }}
      ahoraMin={ahoraMin}
      desde={ubicacion}
      onHecho={(plan) => {
        aplicarPropuesta(route.id, dateIso, { ...plan.propuesta, ops: plan.ops, avisoTexto: 'Descanso añadido ahora' })
        onCerrar()
      }}
      onCerrar={onCerrar}
    />
  )
}

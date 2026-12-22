/**
 * (V113g) Las dos acciones de «Solo por fuera», UNA para RESERVAS y DÍAS: ponerlo (aviso «Coliseo · solo por fuera · Deshacer» y, con pase, la banda de DÍAS) y volver a verlo por dentro.
 * La cuenta de los tiempos y de las horas está en `entradasPorFuera.ts` (pura); aquí solo el aviso y la banda.
 */
import { withUndo } from '../store/useAddFlowStore'
import { useBandaRecolocada } from '../store/useBandaRecolocada'
import { useRouteStore } from '../store/useRouteStore'
import { nombreParaAviso } from './entradasPorFuera'
import { pagoActivo } from './pago'

/** `lugares`: los nombres de lugar de las paradas; `entrada`: el nombre de la entrada de RESERVAS (para el aviso). */
export function marcarSoloPorFuera(lugares: string[], entrada: string): void {
  withUndo(`${nombreParaAviso(entrada)} · solo por fuera`, () => {
    const { ganados } = useRouteStore.getState().ponerPorFuera(lugares, true)
    const dayId = Object.keys(ganados).sort((a, b) => ganados[b] - ganados[a])[0]
    // Con pase, la banda de DÍAS dice cuánto se gana; sin él, solo se adelantan las de después (sin banda).
    if (dayId && ganados[dayId] >= 5 && pagoActivo()) useBandaRecolocada.getState().poner(dayId, ganados[dayId])
  })
}

export function volverAVerPorDentro(lugares: string[], entrada: string): void {
  withUndo(`${nombreParaAviso(entrada)} · la verás por dentro`, () => {
    useRouteStore.getState().ponerPorFuera(lugares, false)
    useBandaRecolocada.getState().quitar()
  })
}

/**
 * (V113g) Las dos acciones de «Solo por fuera», UNA para RESERVAS y DÍAS: ponerlo (con pase, la banda de DÍAS) y volver a verlo por dentro.
 * (V131e) La primera vez sale antes la hoja que lo explica; y ya no hay aviso con [Deshacer] en ninguno de los dos sentidos (cambiarlo otra vez es un toque).
 * La cuenta de los tiempos y de las horas está en `entradasPorFuera.ts` (pura).
 */
import { useBandaRecolocada } from '../store/useBandaRecolocada'
import { conPrimeraVez } from '../store/usePorFueraPrimeraVez'
import { useRouteStore } from '../store/useRouteStore'
import { nombreParaAviso } from './entradasPorFuera'
import { pagoActivo } from './pago'

/** `lugares`: los nombres de lugar de las paradas; `entrada`: el nombre de la entrada de RESERVAS. */
export function marcarSoloPorFuera(lugares: string[], entrada: string): void {
  conPrimeraVez(lugares[0] ?? nombreParaAviso(entrada), () => {
    const { ganados } = useRouteStore.getState().ponerPorFuera(lugares, true)
    const dayId = Object.keys(ganados).sort((a, b) => ganados[b] - ganados[a])[0]
    // Con pase, la banda de DÍAS dice cuánto se gana; sin él, solo se adelantan las de después (sin banda).
    if (dayId && ganados[dayId] >= 5 && pagoActivo()) useBandaRecolocada.getState().poner(dayId, ganados[dayId])
  })
}

export function volverAVerPorDentro(lugares: string[], _entrada?: string): void {
  useRouteStore.getState().ponerPorFuera(lugares, false)
  useBandaRecolocada.getState().quitar()
}

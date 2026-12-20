import type { ReactNode } from 'react'
import { Chapa, Emblema } from '../dibujos'
import { ORDEN_EMBLEMAS_LANZAROTE, idDeDibujoLanzarote } from '../dibujos/emblemasLanzarote'

/**
 * (V110c, Design «Resúmenes») Los dibujos de lo ganado que comparten el resumen del día y el del viaje: un emblema oculto (sin el círculo oscuro de antes: ahora va sobre su tarjeta clara, como en Design)
 * y una maravilla (el Coliseo es su propio emblema de oro; las demás, la medalla de las siete con las que lleva). Sin consultas: solo dibujos.
 */
export function DibujoDeEmblema({ id, lanza, tam }: { id: string; lanza: boolean; tam: number }): ReactNode {
  return (
    <span style={{ display: 'flex', width: tam, height: tam, alignItems: 'center', justifyContent: 'center' }}>
      <Emblema id={lanza && ORDEN_EMBLEMAS_LANZAROTE.includes(id) ? idDeDibujoLanzarote(id) : id} tam={tam - 6} animado={false} />
    </span>
  )
}

export function DibujoDeMaravilla({ id, n, tam }: { id: string; n: number; tam: number }): ReactNode {
  if (id === 'coliseo') return <Emblema id="coliseo" tam={tam} animado={false} />
  return <Chapa logro="maravillas" escalon={n} tam={tam} igual />
}

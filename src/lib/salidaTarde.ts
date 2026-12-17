import { useSyncExternalStore } from 'react'

/**
 * (V106e §3) Cuando la tarjeta de la parada dice «Vas tarde…» (`avisoDeSalida` = 'tarde'), el aviso del compañero de arriba no puede ir en verde
 * («Tranquilo, tienes margen»): ParadaHoy apunta aquí la parada que va tarde y `AvisoDeEntradas` pasa su aviso a ámbar. Solo vive en memoria, sin consultas.
 */
let paradaTarde: string | null = null
const oyentes = new Set<() => void>()

export function marcarSalidaTarde(stopId: string | null): void {
  if (paradaTarde === stopId) return
  paradaTarde = stopId
  oyentes.forEach((o) => o())
}

export function useSalidaTarde(): string | null {
  return useSyncExternalStore(
    (o) => {
      oyentes.add(o)
      return () => {
        oyentes.delete(o)
      }
    },
    () => paradaTarde,
    () => null,
  )
}

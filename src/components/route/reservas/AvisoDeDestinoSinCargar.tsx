import { useState } from 'react'
import { reintentarDestino, useDestinationExcursions } from '../../../lib/destinationExcursions'

/**
 * (V107c) «No hemos podido cargar Roma · [Reintentar]»: la línea pequeña que sale cuando, tras los intentos, no llega la información del destino (entradas, excursiones, horarios…).
 * Misma forma que las líneas de aviso de RESERVAS (la naranja de los documentos: fondo ámbar, texto pequeño en negrita y un botón pequeño de borde); nunca un botón dorado.
 * No sale mientras llega ni cuando todo ha ido bien. Lo guardado por el viajero se ve igual; esto solo dice que falta lo del destino.
 * CADA CUÁNTO y CUÁNTO BAJA: [Reintentar] pide /api/destination-excursions a NUESTRA API (no a Supabase), una vez por toque, ~30 KB (Roma); nada en bucle.
 */
export function AvisoDeDestinoSinCargar({ destino, className = '' }: { destino: string | null | undefined; className?: string }) {
  const info = useDestinationExcursions(destino)
  const [probando, setProbando] = useState(false)
  if (!destino || !info.cargado || !info.fallo) return null
  return (
    <div
      data-aviso-destino-sin-cargar
      role="status"
      className={`flex items-center justify-between gap-3 rounded-[14px] px-3 py-2 ${className}`}
      style={{ background: '#FDECD9', border: '1px solid rgba(194,88,28,.4)' }}
    >
      <span className="text-[13px] font-semibold leading-[1.3]" style={{ color: '#9A4A12' }}>
        No hemos podido cargar {destino}
      </span>
      <button
        type="button"
        data-reintentar-destino
        disabled={probando}
        onClick={() => {
          setProbando(true)
          void reintentarDestino(destino).finally(() => setProbando(false))
        }}
        className="zona-toque flex-none rounded-full px-3 py-1.5 text-[12.5px] font-bold disabled:opacity-60"
        style={{ background: '#fff', border: '1px solid rgba(194,88,28,.4)', color: '#9A4A12' }}
      >
        {probando ? 'Probando…' : 'Reintentar'}
      </button>
    </div>
  )
}

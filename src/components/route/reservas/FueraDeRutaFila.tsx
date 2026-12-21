import { useState, type ReactNode } from 'react'
import { AVISO_FUERA_DE_RUTA, volverAPonerEnSuDia } from '../../../lib/quitarConEntrada'

/**
 * (Tanda 10N6, 1c; V111b §6) La línea de una reserva que se quedó en RESERVAS cuando el viajero quitó su parada «solo de la ruta»: va DENTRO de su tarjeta, «Ya no está en tu ruta» y [Ponerla otra vez].
 * La reserva NUNCA desaparece de RESERVAS (ni en «Entradas y Free Tour» ni en «Excursiones y actividades»). Sin palabras con género: el mismo botón para la entrada, el Free Tour y la excursión.
 */
export function LineaFueraDeRuta({ children, datos = 'fuera-de-ruta' }: { children: ReactNode; datos?: string }) {
  return (
    <div data-fuera-de-ruta="1" data-fuera-de-ruta-linea={datos} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 rounded-[16px] px-3.5 py-2.5" style={{ background: '#FBF1DC', border: '1px solid rgba(181,138,46,.45)' }}>
      <span className="flex items-center gap-2 text-[13.5px] font-semibold leading-snug" style={{ color: '#6E5018' }}>
        <svg className="flex-none" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#B58A2E" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 21s-6-5.5-6-10a6 6 0 0 1 12 0c0 4.5-6 10-6 10zM4 4l16 16" />
        </svg>
        {AVISO_FUERA_DE_RUTA}
      </span>
      {children}
    </div>
  )
}

export function BotonPonerlaOtraVez({ onClick, deshabilitado = false, datos = 'poner-otra-vez' }: { onClick: () => void; deshabilitado?: boolean; datos?: string }) {
  return (
    <button type="button" disabled={deshabilitado} onClick={onClick} data-poner-otra-vez={datos} className="zona-toque h-9 whitespace-nowrap rounded-full px-4 text-[13px] font-bold transition-opacity disabled:opacity-50" style={{ background: '#FFFDF8', border: '1px solid rgba(181,138,46,.65)', color: '#4A3510' }}>
      Ponerla otra vez
    </button>
  )
}

export function FueraDeRutaFila({ reservaId }: { reservaId: string; esFreeTour?: boolean }) {
  const [ocupado, setOcupado] = useState(false)
  return (
    <LineaFueraDeRuta>
      <BotonPonerlaOtraVez
        deshabilitado={ocupado}
        onClick={() => {
          setOcupado(true)
          void volverAPonerEnSuDia(reservaId).finally(() => setOcupado(false))
        }}
      />
    </LineaFueraDeRuta>
  )
}

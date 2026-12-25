import type { KeyboardEvent } from 'react'
import type { ArrivalBarText, ArrivalMode } from '../../../lib/arrivalReturn'
import { Icono } from '../../ui/Icono'
import type { NombreIcono } from '../../../lib/iconos'

/** Azul petróleo de la llegada y la vuelta (PROMPT_UI, Parte 3): el de los iconos y las cabeceras de la ventana. */
export const ARRIVAL_PETROL = '#1F5F78'

/** El verde de la pastilla «✓ 11:20» (la barra va ahora en el azul de Design). */
const VERDE = 'oklch(0.55 0.11 150)'

/** El icono de cada medio: el de la familia única (avión, tren, autobús, barco, coche). El autobús es SOLO la llegada y la vuelta en autobús. */
export const ARRIVAL_MODE_ICON: Record<ArrivalMode, NombreIcono> = {
  avion: 'avion',
  tren: 'tren',
  bus: 'bus',
  ferry: 'barco',
  coche: 'coche',
}

export function ModeIcon({ mode, size = 20 }: { mode: ArrivalMode; size?: number }) {
  return (
    <Icono nombre={ARRIVAL_MODE_ICON[mode]} size={size} />
  )
}

interface ArrivalReturnBarProps {
  mode: ArrivalMode
  text: ArrivalBarText
  onOpen: () => void
  /** «+ Vuelo»: a Reservas, al bloque de llegada y vuelta. Sin él (la versión gratis) no sale el botón. */
  onAdd?: () => void
}

/**
 * La llegada y la vuelta cerradas (Tanda 6t, diseño «1b · Línea y pase azul»): una barra blanca con el borde azul suave; a la izquierda el bloque azul con su diagonal y el icono del medio; dos líneas de
 * texto (la de arriba, pequeña y en mayúsculas; la de debajo, en grande); y a la derecha el botón azul «+ Vuelo» (de pago, sin hora), la pastilla verde «✓ 11:20» (de pago, con la hora del viajero) o solo la flecha
 * «›» (la versión gratis y el coche). Sin número y sin hora en la columna de las paradas: no es una parada. Ninguna hora la calcula la app.
 */
export function ArrivalReturnBar({ mode, text, onOpen, onAdd }: ArrivalReturnBarProps) {
  const handleKey = (event: KeyboardEvent) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      onOpen()
    }
  }
  const boton = text.add && onAdd ? text.add : null
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onOpen}
      onKeyDown={handleKey}
      aria-label={[text.eyebrow, text.main, text.pill].filter(Boolean).join(' · ')}
      data-llegada-barra
      className="relative flex w-full cursor-pointer items-center gap-3 rounded-[20px] p-2.5 transition-transform active:scale-[.99]"
      // (V104c §1, Design «Llegada a Roma» A) El bloque del vuelo: franja azul con el círculo del medio, la línea pequeña y el título en grande, y a la derecha el botón blanco «+ Vuelo».
      style={{ background: 'linear-gradient(135deg,#123E6B,#1C5A96 60%,#2A73B8)', boxShadow: '0 12px 22px -14px rgba(18,62,107,.8)' }}
    >
      <span aria-hidden="true" className="flex h-[42px] w-[42px] flex-none items-center justify-center rounded-full text-white" style={{ background: 'rgba(255,255,255,.14)', boxShadow: 'inset 0 0 0 1px rgba(255,255,255,.3)' }}>
        <ModeIcon mode={mode} size={20} />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-[3px]">
        <span data-barra-arriba className="font-mono text-[10px] font-semibold uppercase leading-snug tracking-[.14em] [overflow-wrap:anywhere]" style={{ color: 'rgba(255,255,255,.7)' }}>
          {text.eyebrow}
        </span>
        <span data-barra-titulo className="font-display text-[21px] leading-[1.1] text-white [overflow-wrap:break-word] max-[479px]:text-[19px]">{text.main}</span>
      </span>
      {boton && (
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation()
            onAdd?.()
          }}
          className="zona-toque flex h-10 shrink-0 items-center whitespace-nowrap rounded-full border-0 px-4 text-[14.5px] font-bold transition-transform active:scale-[.97]"
          style={{ background: '#fff', color: '#123E6B', boxShadow: '0 6px 12px -6px rgba(0,0,0,.4)' }}
        >
          {boton}
        </button>
      )}
      {text.pill && (
        <span className="flex h-10 shrink-0 items-center whitespace-nowrap rounded-full px-3.5 text-[13px] font-semibold text-white" style={{ background: VERDE }}>
          {text.pill}
        </span>
      )}
      {!boton && !text.pill && (
        <span className="shrink-0 pr-2 text-[22px] leading-none text-white/70" aria-hidden="true">
          ›
        </span>
      )}
    </div>
  )
}

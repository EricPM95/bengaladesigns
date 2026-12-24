import { useEffect, useRef, useState } from 'react'
import { DayPicker } from 'react-day-picker'
import 'react-day-picker/style.css'
import { es } from 'date-fns/locale'
import { isoToLocalDate, localDateToIso } from '../../lib/dateRange'
import { FIELD_BUTTON_CLASS } from './PickerSheet'
import { BORDE_DE_CAMPO_ABIERTO, CirculoGuardar, PanelEnLinea } from './PanelEnLinea'
import { Icono } from './Icono'
import { PapeleraRoja } from '../route/reservas/BotonesDeReserva'

const LONG = new Intl.DateTimeFormat('es-ES', { weekday: 'short', day: 'numeric', month: 'short' })

/** «jue 31 dic». */
export function formatDateField(iso: string): string {
  return LONG.format(isoToLocalDate(iso)).replace(/\./g, '')
}

/**
 * El selector de fecha de toda la app (Tanda 6k, punto 8): un botón que abre una hoja desde abajo con el mismo calendario que el formulario («Añadir fechas»),
 * con los colores de la app. `min` / `max` (ISO) dejan tocar solo los días del viaje: los demás, en gris. Sustituye al campo de fecha del sistema.
 */
export function DateField({
  value,
  onChange,
  title = 'Elige el día',
  min,
  max,
  placeholder = 'Elige el día',
  format = formatDateField,
  className = FIELD_BUTTON_CLASS,
  ariaLabel,
  rotulo,
  quitable = false,
}: {
  /** (V119a §3) Solo en un campo opcional: la papelera lo deja vacío. */
  quitable?: boolean
  value: string
  onChange: (iso: string) => void
  title?: string
  min?: string
  max?: string
  placeholder?: string
  /** Cómo se escribe la fecha elegida en el botón («Día 2 · mar 12 ene · aquí está ahora»). */
  format?: (iso: string) => string
  className?: string
  ariaLabel?: string
  /** (V109d) Rótulo pequeño encima de la fecha (ENTRADA) y sin el icono del calendario, como las cajas de Design Varios alojamientos. */
  rotulo?: string
}) {
  const [open, setOpen] = useState(false)
  const ancla = useRef<HTMLButtonElement>(null)
  const [draft, setDraft] = useState<string>(value)
  const disabled = [...(min ? [{ before: isoToLocalDate(min) }] : []), ...(max ? [{ after: isoToLocalDate(max) }] : [])]
  const close = () => setOpen(false)
  return (
    <>
      <button
        ref={ancla}
        type="button"
        aria-label={ariaLabel ?? title}
        aria-expanded={open}
        className={className}
        style={open ? BORDE_DE_CAMPO_ABIERTO : undefined}
        onClick={() => {
          setDraft(value)
          setOpen((o) => !o)
        }}
      >
        {rotulo ? (
          <span className="flex min-w-0 flex-col gap-0.5">
            <span style={{ font: "600 9px 'Geist Mono',monospace", letterSpacing: '.12em', color: '#6F4E37' }}>{rotulo}</span>
            <span className={value ? '' : 'text-text-muted'}>{value ? format(value) : placeholder}</span>
          </span>
        ) : (
          <>
            <span className={value ? '' : 'text-text-muted'}>{value ? format(value) : placeholder}</span>
            <Icono nombre="dias" className="h-4 w-4 shrink-0 text-text-soft" />
          </>
        )}
      </button>
      {open && (
        <PanelEnLinea ancla={ancla}>
          {/* (V114b) El calendario se despliega dentro de la misma hoja, bajo el campo, con el círculo azul noche y el ✓ dorado abajo a la derecha. */}
          <EscapeCierra onCerrar={close} />
          <div className="relative mt-2 rounded-[22px] bg-white p-2 pb-14 shadow-[0_6px_22px_-10px_rgba(28,34,48,.28)]" role="group" aria-label={title} data-fecha-en-linea>
            <div className="date-field-calendar flex justify-center">
              <DayPicker
                mode="single"
                selected={draft ? isoToLocalDate(draft) : undefined}
                onSelect={(date) => date && setDraft(localDateToIso(date))}
                defaultMonth={draft ? isoToLocalDate(draft) : min ? isoToLocalDate(min) : undefined}
                disabled={disabled.length > 0 ? disabled : undefined}
                locale={es}
                weekStartsOn={1}
                showOutsideDays
                numberOfMonths={1}
              />
            </div>
            <div className="absolute bottom-3 right-3 flex items-center gap-2">
              {quitable && value ? <PapeleraRoja enLinea sinHoja onClick={() => { onChange(''); close() }} etiqueta="Quitar la fecha" datos="fecha" atributos={{ 'data-fecha-quitar': '1' }} /> : null}
              <CirculoGuardar
                etiqueta="Guardar la fecha"
                deshabilitado={!draft}
                onClick={() => {
                  if (draft) onChange(draft)
                  close()
                }}
              />
            </div>
          </div>
        </PanelEnLinea>
      )}
    </>
  )
}


/** Escape cierra el calendario de dentro de la hoja sin cerrar la hoja ni guardar. */
function EscapeCierra({ onCerrar }: { onCerrar: () => void }) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation()
        onCerrar()
      }
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [onCerrar])
  return null
}

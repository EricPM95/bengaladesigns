import { useState } from 'react'
import { DayPicker } from 'react-day-picker'
import 'react-day-picker/style.css'
import { es } from 'date-fns/locale'
import { isoToLocalDate, localDateToIso } from '../../lib/dateRange'
import { FIELD_BUTTON_CLASS, PickerSheet } from './PickerSheet'
import { Icono } from './Icono'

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
}: {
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
  const [draft, setDraft] = useState<string>(value)
  const disabled = [...(min ? [{ before: isoToLocalDate(min) }] : []), ...(max ? [{ after: isoToLocalDate(max) }] : [])]
  const close = () => setOpen(false)
  return (
    <>
      <button
        type="button"
        aria-label={ariaLabel ?? title}
        className={className}
        onClick={() => {
          setDraft(value)
          setOpen(true)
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
        <PickerSheet
          title={title}
          onClose={close}
          doneDisabled={!draft}
          onDone={() => {
            if (draft) onChange(draft)
            close()
          }}
        >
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
        </PickerSheet>
      )}
    </>
  )
}

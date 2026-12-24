import { useState } from 'react'
import type { GeneralBooking } from '../../../lib/readiness'
import { Modal } from '../../ui/Modal'
import { Button } from '../../ui/Button'
import { DateField } from '../../ui/DateField'
import { ConfirmDeleteButton } from '../../ui/ConfirmDeleteButton'
import { CampoPrecio } from '../../ui/CampoPrecio'
import { usePrecioEditable } from '../../../lib/useMoneda'
import { precioGuardado } from '../../../lib/dinero'

interface GeneralBookingModalProps {
  open: boolean
  title: string
  /** Ej. "el seguro de viaje" — para la confirmación "¿Seguro que quieres eliminar {itemLabel}?". */
  itemLabel: string
  providerLabel: string
  providerPlaceholder: string
  initial: GeneralBooking | null
  onSave: (booking: GeneralBooking) => void
  onRemove: () => void
  onClose: () => void
}

const inputClasses = 'w-full rounded-xl border border-border bg-bg px-3 py-2 text-body text-text focus:border-accent focus:outline-none'

/** Ficha genérica de reserva por rango de fechas — reutilizada para Seguro de viaje y Vehículo de alquiler (mismos campos, distinto label). */
export function GeneralBookingModal({ open, title, itemLabel, providerLabel, providerPlaceholder, initial, onSave, onRemove, onClose }: GeneralBookingModalProps) {
  const [provider, setProvider] = useState(initial?.provider ?? '')
  const [startDate, setStartDate] = useState(initial?.startDate ?? '')
  const [endDate, setEndDate] = useState(initial?.endDate ?? '')
  const precio = usePrecioEditable(precioGuardado(initial))

  const handleSave = () => {
    if (!provider.trim()) return
    onSave({ provider: provider.trim(), startDate, endDate, precio: precio.importe })
    onClose()
  }

  return (
    <Modal open={open} onClose={onClose}>
      <div className="space-y-4">
        <h2 data-titulo-de-hoja="1" className="titulo-de-hoja text-[21px] text-text">{title}</h2>

        <div className="space-y-3">
          <label className="block space-y-1.5">
            <span className="text-small font-medium text-text">{providerLabel}</span>
            <input value={provider} onChange={(event) => setProvider(event.target.value)} placeholder={providerPlaceholder} className={inputClasses} />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <div className="block space-y-1.5">
              <span className="text-small font-medium text-text">Desde</span>
              <DateField quitable value={startDate} onChange={setStartDate} title="Desde" max={endDate || undefined} className="flex w-full items-center justify-between rounded-xl border border-border bg-bg px-3 py-2 text-left text-body text-text" />
            </div>
            <div className="block space-y-1.5">
              <span className="text-small font-medium text-text">Hasta</span>
              <DateField quitable value={endDate} onChange={setEndDate} title="Hasta" min={startDate || undefined} className="flex w-full items-center justify-between rounded-xl border border-border bg-bg px-3 py-2 text-left text-body text-text" />
            </div>
          </div>
          <CampoPrecio estado={precio} />
        </div>

        <Button onClick={handleSave} disabled={!provider.trim()} className="w-full font-bold shadow-sm">
          {initial ? 'Guardar cambios' : 'Guardar reserva'}
        </Button>

        {initial && (
          <ConfirmDeleteButton
            itemLabel={itemLabel}
            onConfirm={() => {
              onRemove()
              onClose()
            }}
          />
        )}
      </div>
    </Modal>
  )
}

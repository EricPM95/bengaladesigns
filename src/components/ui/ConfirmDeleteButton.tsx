import { ConHojaDeEliminar } from '../route/reservas/BotonesDeReserva'

interface ConfirmDeleteButtonProps {
  /** Ej. "el alojamiento en Roma" — completa "¿Seguro que quieres eliminar {itemLabel}?". */
  itemLabel: string
  onConfirm: () => void
}

/**
 * Botón "Eliminar" discreto (texto/enlace rojo, no compite con el CTA principal de guardar) para el final de una ficha de reserva.
 * (V86 §1) Al pulsarlo sale la hoja de confirmar de siempre (`HojaEliminarReserva`: «¿Seguro que quieres eliminar …?», [Cancelar] y [Sí, eliminar]); antes era una confirmación en línea distinta.
 */
export function ConfirmDeleteButton({ itemLabel, onConfirm }: ConfirmDeleteButtonProps) {
  return (
    <ConHojaDeEliminar que={itemLabel} datos="ficha" onEliminar={onConfirm}>
      {(abrir) => (
        <button type="button" onClick={abrir} data-eliminar-ficha className="w-full text-center text-small font-medium text-accent-red hover:underline">
          Eliminar
        </button>
      )}
    </ConHojaDeEliminar>
  )
}

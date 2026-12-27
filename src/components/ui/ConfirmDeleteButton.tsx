import { quitarConDeshacer } from '../../store/useAddFlowStore'

interface ConfirmDeleteButtonProps {
  /** Ej. «el alojamiento en Roma»: sale en el aviso de abajo. */
  itemLabel: string
  onConfirm: () => void
}

/**
 * Botón «Eliminar» discreto para el final de una ficha de reserva.
 * (V129h §2) Sin hoja de confirmar: borra al momento y deja [Deshacer] abajo, como todas las papeleras.
 */
export function ConfirmDeleteButton({ itemLabel, onConfirm }: ConfirmDeleteButtonProps) {
  return (
    <button type="button" onClick={() => quitarConDeshacer(`Eliminado: ${itemLabel}`, onConfirm)} data-eliminar-ficha className="w-full text-center text-small font-medium text-accent-red hover:underline">
      Eliminar
    </button>
  )
}

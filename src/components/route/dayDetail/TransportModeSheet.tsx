import { TRANSPORT_MODE_LABEL, type TransportMode, type TransportModeOption } from '../../../lib/mockDayDetail'
import { HojaOpciones, OpcionTarjeta } from '../../ui/HojaOpciones'
import { EnlaceHoja } from '../../ui/Hoja'
import { TransportModeIcon } from './TransportModeIcons'

interface TransportModeSheetProps {
  open: boolean
  onClose: () => void
  options: TransportModeOption[]
  selectedMode: TransportMode
  onSelectMode: (mode: TransportMode) => void
  onHide: () => void
  onSetDefaultForDay: (mode: TransportMode) => void
}

/**
 * Panel inferior "Modo de transporte" — una opción por modo con icono+tiempo+distancia, más
 * "Ocultar rutas" (oculta este conector concreto) y "Cambiar predeterminado en todos los lugares"
 * (aplica el modo elegido a todos los conectores del día, no solo este).
 */
export function TransportModeSheet({ open, onClose, options, selectedMode, onSelectMode, onHide, onSetDefaultForDay }: TransportModeSheetProps) {
  if (!open) return null
  return (
    <HojaOpciones titulo="Modo de transporte" onCerrar={onClose} datos="modo-transporte" z={96}>
      {options.map((option) => (
        <OpcionTarjeta
          key={option.mode}
          icono={<TransportModeIcon mode={option.mode} className="h-5 w-5" />}
          titulo={option.line ?? TRANSPORT_MODE_LABEL[option.mode]}
          linea={`${option.durationLabel} · ${option.distanceLabel}`}
          elegida={option.mode === selectedMode}
          datos={`transporte-${option.mode}`}
          onClick={() => {
            onSelectMode(option.mode)
            onClose()
          }}
        />
      ))}
      <EnlaceHoja
        onClick={() => {
          onHide()
          onClose()
        }}
      >
        Ocultar rutas
      </EnlaceHoja>
      <EnlaceHoja
        onClick={() => {
          onSetDefaultForDay(selectedMode)
          onClose()
        }}
      >
        Cambiar predeterminado en todos los lugares
      </EnlaceHoja>
    </HojaOpciones>
  )
}

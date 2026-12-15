import { TRANSPORT_MODE_LABEL, type TransportMode, type TransportModeOption } from '../../../lib/mockDayDetail'
import { HojaOpciones, OpcionTarjeta } from '../../ui/HojaOpciones'
import { TransitKindIcon, TransportModeIcon } from './TransportModeIcons'

interface TransportModeSheetProps {
  open: boolean
  onClose: () => void
  options: TransportModeOption[]
  selectedMode: TransportMode
  onSelectMode: (mode: TransportMode) => void
}

/**
 * Panel inferior "Modo de transporte" — una opción por modo con icono+tiempo+distancia.
 * (V104a, Eric 15-dic) Solo salen las opciones que tienen sentido (las filtra `opcionesDelTrayecto`: nada que tarde más que andar, ni un taxi de tiempo dudoso) y solo se abre
 * cuando hay más de una. Fuera «Ocultar rutas» (quitaba la línea del trayecto y no había forma de recuperarla) y «Cambiar predeterminado en todos los lugares»: el modo por defecto es andando.
 */
export function TransportModeSheet({ open, onClose, options, selectedMode, onSelectMode }: TransportModeSheetProps) {
  if (!open) return null
  return (
    <HojaOpciones titulo="Modo de transporte" onCerrar={onClose} datos="modo-transporte" z={96}>
      {options.map((option) => (
        <OpcionTarjeta
          key={option.mode}
          icono={option.mode === 'transit' ? <TransitKindIcon kind={option.kind ?? 'bus'} className="h-5 w-5" /> : <TransportModeIcon mode={option.mode} className="h-5 w-5" />}
          titulo={option.line ?? TRANSPORT_MODE_LABEL[option.mode]}
          linea={[option.durationLabel, option.distanceLabel].filter(Boolean).join(' · ')}
          elegida={option.mode === selectedMode}
          datos={`transporte-${option.mode}`}
          onClick={() => {
            onSelectMode(option.mode)
            onClose()
          }}
        />
      ))}
    </HojaOpciones>
  )
}

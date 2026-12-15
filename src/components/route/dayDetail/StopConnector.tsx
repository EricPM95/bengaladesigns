import { useState } from 'react'
import type { ConnectorInfo, TransportMode } from '../../../lib/mockDayDetail'
import { TransitKindIcon, TransportModeIcon } from './TransportModeIcons'
import { TransportModeSheet } from './TransportModeSheet'
import { OpenInMapsSheet } from './OpenInMapsSheet'
import { Icono } from '../../ui/Icono'
import { FilaCoche } from './CocheDelDia'
import type { TrayectoCoche } from '../../../lib/types'

interface StopConnectorProps {
  /** Desplazamiento a mostrar en este hueco, o `null` si aquí no hay ninguno que mostrar: el hueco
      anterior a la primera parada del día, un cambio de franja (la cabecera "TARDE · …" ya separa),
      el hueco junto a un bloque de comida/cena, o un conector que el viajero ha ocultado. El hueco
      se pinta igual en todos esos casos — lo único que desaparece es la información de transporte. */
  connector: ConnectorInfo | null
  fromName: string
  toName: string
  mode: TransportMode
  onSelectMode: (mode: TransportMode) => void
  /** «+ Añadir» (V93a: parada o descanso) — en línea con el resto de la fila, pegado al extremo derecho. */
  onAddStop: () => void
  /** (LZ2a) Destinos de coche: el trayecto en coche («En coche · 25 min · 18 km» + [Rutas]). Va en lugar del paseo o el bus. */
  trayectoCoche?: TrayectoCoche | null
  /** (6-nov) La ciudad del día (Lanzarote): para buscar la consulta de Maps de cada sitio («Jameos del Agua, Haría») en «Rutas». */
  ciudad?: string
}

/** Cómo se lee el modo en la fila cuando NO se va andando — el sitio de la distancia lo ocupa el
    modo, que es la información que de verdad falta ahí (la distancia es la misma vaya como vaya). */
const MODE_LABEL: Record<TransportMode, string> = {
  walking: 'a pie',
  transit: 'transporte público',
  driving: 'en taxi',
}

/** El botón de la derecha de cada hueco. Ver `StopConnector`: el hueco se pinta siempre, así que este botón está en TODOS los huecos del día, con o sin información de desplazamiento al lado. */
export function AddStopButton({ onAddStop }: { onAddStop: () => void }) {
  return (
    <button
      type="button"
      onClick={onAddStop}
      data-edit-tool="1"
      className="zona-toque ml-auto shrink-0 py-2 text-[12.5px] font-medium text-text/50 transition-colors hover:text-text"
    >
      + Añadir
    </button>
  )
}

/**
 * El HUECO entre dos elementos del timeline de un día: línea punteada vertical, la información de
 * desplazamiento cuando la hay, y "+ Añadir parada" cerrando la fila por la derecha (`ml-auto`), en
 * vez de ser su propia fila aparte.
 *
 * Este componente SIEMPRE pinta la fila, incluso sin `connector` — de eso depende que la cadena
 * "+ Añadir parada / parada / + Añadir parada / parada / + Añadir parada" no se rompa nunca. Antes,
 * todo el hueco (botón incluido) desaparecía cuando no había desplazamiento que mostrar: al borrar
 * una parada, ocultar un conector o al empezar una franja nueva, el hueco correspondiente se
 * quedaba sin su botón y no había forma de insertar nada justo ahí. Lo que se muestra dentro del
 * hueco es opcional; el hueco no.
 */
export function StopConnector({ connector, fromName, toName, mode, onSelectMode, onAddStop, trayectoCoche, ciudad }: StopConnectorProps) {
  const [modeSheetOpen, setModeSheetOpen] = useState(false)
  const [mapsSheetOpen, setMapsSheetOpen] = useState(false)
  if (trayectoCoche) {
    return (
      <div className="flex min-h-[44px] items-center gap-1.5 text-[12.5px] text-text/60">
        {/* (6-nov, RETOQUES_TARJETAS §1) Solo: vehículo · minutos · km · [Rutas] · [+ Añadir parada]. */}
        <FilaCoche texto={trayectoCoche.texto} desde={fromName || null} hasta={toName || null} ciudad={ciudad} />
        <AddStopButton onAddStop={onAddStop} />
      </div>
    )
  }

  // (V104a) Las opciones ya vienen filtradas por `opcionesDelTrayecto`: menos de 15 min andando, solo andando; con más, andando por defecto y solo lo que no tarda más que andar.
  const opciones = connector?.modeOptions ?? []
  const selectedOption = opciones.find((option) => option.mode === mode) ?? opciones.find((option) => option.mode === 'walking') ?? opciones[0] ?? null
  // Solo cuando lo que se enseña NO es ir andando: el tiempo a pie es la alternativa y va en la MISMA línea («· o 🚶 33 min»).
  const walkingAlternative = selectedOption && selectedOption.mode !== 'walking' ? (opciones.find((option) => option.mode === 'walking') ?? null) : null
  const puedeElegir = opciones.length > 1

  const contenido = selectedOption && (
    <>
      {selectedOption.mode === 'transit' ? <TransitKindIcon kind={selectedOption.kind ?? 'bus'} className="h-[15px] w-[15px] shrink-0" /> : <TransportModeIcon mode={selectedOption.mode} className="h-[15px] w-[15px] shrink-0" />}
      <span className="font-mono text-[12px] font-medium">
        {selectedOption.mode === 'transit' ? (
          <>
            {/* Los números de línea sin la palabra «Bus»/«Metro» (el icono ya lo dice). A 360 px solo el primero: la línea nunca pasa a dos. */}
            {selectedOption.lineas?.[0] ?? selectedOption.line}
            {selectedOption.lineas?.slice(1).map((numero) => (
              <span key={numero} className="max-[379px]:hidden">
                {' · '}
                {numero}
              </span>
            ))}
            {` · ${selectedOption.durationLabel}`}
          </>
        ) : selectedOption.mode === 'walking' ? (
          [selectedOption.durationLabel, selectedOption.distanceLabel].filter(Boolean).join(' · ')
        ) : (
          `${selectedOption.durationLabel} · ${MODE_LABEL[selectedOption.mode]}`
        )}
      </span>
      {walkingAlternative && (
        <span className="flex shrink-0 items-center gap-1 opacity-70">
          <span>· o</span>
          <TransportModeIcon mode="walking" className="h-[15px] w-[15px] shrink-0" />
          <span className="font-mono text-[12px] font-medium">{walkingAlternative.durationLabel}</span>
        </span>
      )}
      {puedeElegir && <Icono nombre="abajo" className="h-3 w-3 shrink-0" />}
    </>
  )

  return (
    // Diseño "Trazo Itinerario": la línea punteada del día la pinta el contenedor; aquí solo la fila.
    // (Tanda 6i: un hueco sin nada que enseñar —solo «+ Añadir parada»— no deja la línea punteada suelta, como un puntito: tapa la línea con el fondo y es más bajo.)
    // (V44 §9: en el móvil la línea va a 6 px fuera de la fila, no a 26: la franja que la tapa mide 9 px y ya no se sale de la tarjeta.) (V27) El hueco que solo trae «+ Añadir parada» (`data-hueco-solo-anadir`) se quita cuando esa herramienta no se ve (día pasado, o quien solo mira): antes quedaba una FRANJA BLANCA vacía entre una parada y la comida.
    // (V104a) UNA sola línea, nunca dos: «🚌 40 · 64 · 33 min · o 🚶 33 min · Rutas · + Añadir».
    <div data-hueco-solo-anadir={connector ? undefined : '1'} data-trayecto-linea="1" className={`flex flex-nowrap items-center gap-1.5 whitespace-nowrap text-[12.5px] text-text/60 ${connector ? 'min-h-[44px]' : 'relative -ml-[26px] min-h-[36px] bg-bg-card pl-[26px] max-[430px]:-ml-[9px] max-[430px]:pl-[9px]'}`}>
      {connector && !selectedOption && <span className="text-[12.5px] text-text/55">{connector.label}</span>}

      {selectedOption &&
        (puedeElegir ? (
          <button type="button" onClick={() => setModeSheetOpen(true)} data-trayecto-modo={selectedOption.mode} className="zona-toque zt-sin-x flex min-w-0 items-center gap-1.5 text-text/60 hover:text-text">
            {contenido}
          </button>
        ) : (
          <span data-trayecto-modo={selectedOption.mode} className="flex min-w-0 items-center gap-1.5">
            {contenido}
          </span>
        ))}
      {selectedOption && (
        <button
          type="button"
          onClick={() => setMapsSheetOpen(true)}
          className="zona-toque ml-1 shrink-0 text-[12.5px] font-medium text-accent underline underline-offset-[3px] hover:text-accent-hover"
        >
          Rutas
        </button>
      )}

      <AddStopButton onAddStop={onAddStop} />

      {connector?.modeOptions && selectedOption && (
        <>
          {puedeElegir && <TransportModeSheet open={modeSheetOpen} onClose={() => setModeSheetOpen(false)} options={opciones} selectedMode={selectedOption.mode} onSelectMode={onSelectMode} />}
          <OpenInMapsSheet open={mapsSheetOpen} onClose={() => setMapsSheetOpen(false)} origin={fromName} destination={toName} mode={selectedOption.mode} />
        </>
      )}
    </div>
  )
}

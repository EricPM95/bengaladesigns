import { useState } from 'react'
import type { ConnectorInfo, TransportMode, TransportModeOption } from '../../../lib/mockDayDetail'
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
  /** (V104g) Lo que eligió el viajero en la hoja, o `null` si no ha elegido: entonces la opción por defecto es la primera de la lista. */
  mode: TransportMode | null
  onSelectMode: (mode: TransportMode) => void
  /** «+ Añadir» (V93a: parada o descanso) — en línea con el resto de la fila, pegado al extremo derecho. */
  onAddStop: () => void
  /** (LZ2a) Destinos de coche: el trayecto en coche («En coche · 25 min · 18 km» + [Rutas]). Va en lugar del paseo o el bus. */
  trayectoCoche?: TrayectoCoche | null
  /** (6-nov) La ciudad del día (Lanzarote): para buscar la consulta de Maps de cada sitio («Jameos del Agua, Haría») en «Rutas». */
  ciudad?: string
  /** (V113n) El hueco junto a una reserva suelta: sobre el mármol, SIN la franja blanca (`bg-bg-card`) ni los márgenes que tapan la línea punteada del día (aquí no hay línea). */
  sobreMarmol?: boolean
}

/** Cómo se lee el modo en la fila cuando NO se va andando — el sitio de la distancia lo ocupa el
    modo, que es la información que de verdad falta ahí (la distancia es la misma vaya como vaya). */
const MODE_LABEL: Record<TransportMode, string> = {
  walking: 'a pie',
  transit: 'transporte público',
  driving: 'en taxi',
}

function IconoDeOpcion({ option }: { option: TransportModeOption }) {
  return option.mode === 'transit' ? <TransitKindIcon kind={option.kind ?? 'bus'} className="h-[15px] w-[15px] shrink-0" /> : <TransportModeIcon mode={option.mode} className="h-[15px] w-[15px] shrink-0" />
}

/** (V104g) El texto de una opción: el transporte, «40 · 64 · 33 min» (sin la palabra Bus/Metro: el icono ya lo dice; a 360 px solo el primer número); andando, «33 min» y, si va sola, «· 2.7 km». */
function textoDeOpcion(option: TransportModeOption, conDistancia: boolean) {
  if (option.mode === 'transit') {
    return (
      <>
        {option.lineas?.[0] ?? option.line}
        {option.lineas?.slice(1).map((numero) => (
          <span key={numero} className="max-[379px]:hidden">
            {' · '}
            {numero}
          </span>
        ))}
        {` · ${option.durationLabel}`}
      </>
    )
  }
  if (option.mode === 'walking') return [option.durationLabel, conDistancia ? option.distanceLabel : ''].filter(Boolean).join(' · ')
  return `${option.durationLabel} · ${MODE_LABEL[option.mode]}`
}

/** El botón de la derecha de cada hueco. Ver `StopConnector`: el hueco se pinta siempre, así que este botón está en TODOS los huecos del día, con o sin información de desplazamiento al lado. */
export function AddStopButton({ onAddStop }: { onAddStop: () => void }) {
  return (
    <button
      type="button"
      onClick={onAddStop}
      data-edit-tool="1"
      className="zona-toque ml-auto shrink-0 py-2 text-[13px] font-semibold text-[#9A7228] transition-colors hover:text-text"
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
export function StopConnector({ connector, fromName, toName, mode, onSelectMode, onAddStop, trayectoCoche, ciudad, sobreMarmol = false }: StopConnectorProps) {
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
  const selectedOption = opciones.find((option) => option.mode === mode) ?? opciones[0] ?? null
  // (V104g) La otra opción va en la MISMA línea: «🚇 A · 18 min · o 🚶 50 min» (transporte delante) o «🚶 17 min · o 🚌 64 · 20 min» (andando delante).
  const alternativa = selectedOption ? (opciones.find((option) => option.mode !== selectedOption.mode) ?? null) : null
  const puedeElegir = opciones.length > 1

  const contenido = selectedOption && (
    <>
      <IconoDeOpcion option={selectedOption} />
      <span className="font-mono text-[12px] font-medium">{textoDeOpcion(selectedOption, !alternativa)}</span>
      {alternativa && (
        <span className="flex shrink-0 items-center gap-1 opacity-70">
          <span>· o</span>
          <IconoDeOpcion option={alternativa} />
          <span className="font-mono text-[12px] font-medium">{textoDeOpcion(alternativa, false)}</span>
        </span>
      )}
      {puedeElegir && <Icono nombre="abajo" className="h-3 w-3 shrink-0" />}
    </>
  )

  return (
    // (V114c, punto 1) NINGÚN «+ Añadir» lleva fondo propio: antes el hueco sin trayecto llevaba `bg-bg-card` para tapar la línea punteada y, sobre el mármol, era una franja blanca que salía justo donde se insertaba o quitaba algo movido (ahí no hay trayecto calculado). La línea pasa por detrás, como en los huecos con trayecto.
    // Diseño "Trazo Itinerario": la línea punteada del día la pinta el contenedor; aquí solo la fila.
    // (Tanda 6i: un hueco sin nada que enseñar —solo «+ Añadir parada»— no deja la línea punteada suelta, como un puntito: tapa la línea con el fondo y es más bajo.)
    // (V44 §9: en el móvil la línea va a 6 px fuera de la fila, no a 26: la franja que la tapa mide 9 px y ya no se sale de la tarjeta.) (V27) El hueco que solo trae «+ Añadir parada» (`data-hueco-solo-anadir`) se quita cuando esa herramienta no se ve (día pasado, o quien solo mira): antes quedaba una FRANJA BLANCA vacía entre una parada y la comida.
    // (V104a) UNA sola línea, nunca dos: «🚌 40 · 64 · 33 min · o 🚶 33 min · Rutas · + Añadir».
    <div data-hueco-solo-anadir={connector ? undefined : '1'} data-hueco-sobre-marmol={sobreMarmol ? '1' : undefined} data-trayecto-linea="1" className={`flex flex-nowrap items-center gap-1.5 whitespace-nowrap text-[12.5px] text-text/60 ${connector ? 'min-h-[44px]' : 'relative min-h-[36px]'}`}>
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

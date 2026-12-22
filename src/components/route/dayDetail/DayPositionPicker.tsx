import { useMemo, useState } from 'react'
import { diaDeCamino, hoyParaDias } from '../../../lib/mejorHueco'
import { todayIso } from '../../../lib/dateRange'
import { fechaDelDia } from '../../../lib/nombreDeDia'
import type { Route, Stop } from '../../../lib/types'
import { useRouteStore } from '../../../store/useRouteStore'
import { resolveDisplayStops, seedStopsFromTemplate } from '../../../lib/mockDayDetail'
import { ponerParadaEnElDia, llevarALaParada } from '../../../lib/cambiarParada'
import { Modal } from '../../ui/Modal'
import { HojaDia, filasDeDias } from '../../ui/HojaDia'
import { delDia, diaCorto } from '../../../lib/nombreDeDia'
import { tituloSimpleDelDia } from '../../../lib/tituloDelDia'
import { cierraEseDia } from '../../../lib/cierreAlAnadir'
import { avisarSiCierra } from '../../../lib/avisoDeCierre'
import { useUltimoDiaParaElegir } from '../../../lib/ultimoDiaParaElegir'

interface DayPositionPickerProps {
  route: Route
  /** El `Stop` ya elegido (por el pool o el buscador) — este panel solo decide DÓNDE va, no QUÉ es. `null` = cerrado. */
  stop: Stop | null
  onClose: () => void
  onInserted: () => void
}

/**
 * "¿En qué día y en qué punto?" — usado por EXPLORAR (pestaña global, sin día ya fijado) tras
 * elegir una tarjeta. El "+" entre paradas de DIAS NO necesita este paso (ya sabe día+posición por
 * el conector en el que se pulsó) — ambos acaban en la misma acción de store, `insertStopAt`.
 */
export function DayPositionPicker({ route, stop, onClose, onInserted }: DayPositionPickerProps) {
  const [selectedDayId, setSelectedDayId] = useState<string | null>(null)
  // (V9) El día «que te pilla de camino»: el que pasa más cerca del sitio y al que aún le cabe (solo días que quedan). Sale marcado y ya elegido.
  const deCamino = useMemo(() => (stop ? diaDeCamino(route, stop, hoyParaDias(route, todayIso())) : null), [route, stop])
  const [elegidoAMano, setElegido] = useState<string | null>(null)
  const elegido = elegidoAMano ?? deCamino?.dayId ?? null
  const insertStopAt = useRouteStore((state) => state.insertStopAt)
  const seedDayStops = useRouteStore((state) => state.seedDayStops)

  const ultimoDia = useUltimoDiaParaElegir(route)
  const selectedDay = selectedDayId ? (route.days.find((day) => day.id === selectedDayId) ?? null) : null
  const displayStops = selectedDay ? resolveDisplayStops(selectedDay) : []

  const handleClose = () => {
    setSelectedDayId(null)
    onClose()
  }

  const handleInsertAt = (index: number) => {
    if (!selectedDay || !stop) return
    if (selectedDay.stops.length === 0) seedDayStops(selectedDay.id, seedStopsFromTemplate(selectedDay))
    insertStopAt(selectedDay.id, index, stop)
    avisarSiCierra(selectedDay.id, stop)
    setSelectedDayId(null)
    onInserted()
  }

  // (10S7) Desde EXPLORAR la parada va de PRIMERA del día elegido y se ilumina un momento: ya no se pregunta el punto del día.
  const anadirDePrimera = (dayId: string) => {
    if (!stop) return
    const dia = route.days.find((d) => d.id === dayId)
    if (dia && dia.stops.length === 0) seedDayStops(dia.id, seedStopsFromTemplate(dia))
    // (V9) En el mejor hueco del día (menor rodeo, abierto), ya no «de primera».
    const id = ponerParadaEnElDia(dayId, { ...stop, addedByUser: true }, { mejorHueco: true })
    avisarSiCierra(dayId, stop)
    setSelectedDayId(null)
    setElegido(null)
    onInserted()
    if (id) llevarALaParada(dayId, id)
  }

  // (10N8, 3i) El primer paso, «¿A qué día?», es la hoja de elegir día de la app (`HojaDia`); el segundo, el punto del día, sigue como estaba.
  if (stop && !selectedDay) {
    return (
      <HojaDia
        etiqueta={stop.name}
        titulo="¿A qué día lo añadimos?"
        filas={filasDeDias(
          route,
          // (V113o) El último día también sale, con su línea (solo se apaga con pase si no da tiempo o falta el vuelo).
          route.days,
          // (V9) Solo días que quedan: nunca un día ya pasado.
          (day) => {
            const f = fechaDelDia(route, day.dayNumber)
            const hoy = hoyParaDias(route, todayIso())
            return (hoy && f && f < hoy ? 'Ese día ya ha pasado.' : null) ?? ultimoDia(day)?.bloqueo ?? null
          },
          // (V63 §12) El día en que el sitio cierra se avisa, sin impedir elegirlo.
          (day) => [stop && cierraEseDia(route, day.dayNumber, stop) ? 'Cerrado ese día' : null, deCamino?.dayId === day.id ? 'Te pilla de camino' : null, ultimoDia(day)?.nota ?? null].filter(Boolean).join(' · ') || null,
        )}
        elegido={elegido}
        onElegir={setElegido}
        boton={elegido ? 'Añadir a este día' : 'Elige un día'}
        onConfirmar={() => elegido && anadirDePrimera(elegido)}
        onCerrar={handleClose}
        datos="day-position-picker"
      />
    )
  }

  return (
    <Modal open={stop !== null} onClose={handleClose}>
      <div className="space-y-4">
        <h2 data-titulo-de-hoja="1" className="titulo-de-hoja text-[21px] text-text">¿Dónde añadimos "{stop?.name}"?</h2>

        {!selectedDay ? (
          <div className="space-y-1.5">
            <p className="text-small text-text-soft">Elige el día</p>
            {route.days
              .filter((day) => !day.isReturnLeg)
              .map((day) => (
                <button
                  key={day.id}
                  type="button"
                  onClick={() => setSelectedDayId(day.id)}
                  className="block w-full rounded-lg border border-border px-3 py-2 text-left text-small text-text hover:bg-bg-hover"
                >
                  {diaCorto(route, day.dayNumber)} — {tituloSimpleDelDia(route, day)}
                </button>
              ))}
          </div>
        ) : (
          <div className="space-y-1.5">
            <button type="button" onClick={() => setSelectedDayId(null)} className="text-caption text-text-muted hover:text-text">
              ← Elegir otro día
            </button>
            <p className="text-small text-text-soft">Elige en qué punto {delDia(route, selectedDay.dayNumber)}</p>
            <button
              type="button"
              onClick={() => handleInsertAt(0)}
              className="block w-full rounded-lg border border-dashed border-border px-3 py-2 text-left text-small text-text-soft hover:bg-bg-hover"
            >
              Al principio del día
            </button>
            {displayStops.map((stopDetail, index) => (
              <button
                key={stopDetail.id}
                type="button"
                onClick={() => handleInsertAt(index + 1)}
                className="block w-full rounded-lg border border-dashed border-border px-3 py-2 text-left text-small text-text-soft hover:bg-bg-hover"
              >
                Después de "{stopDetail.name}"
              </button>
            ))}
          </div>
        )}
      </div>
    </Modal>
  )
}

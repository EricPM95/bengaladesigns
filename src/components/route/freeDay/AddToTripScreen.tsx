import { useEffect, useRef, useState } from 'react'
import type { Route } from '../../../lib/types'
import { useDestinationPool } from '../../../lib/useDestinationPool'
import { useAlojamientoUi } from '../../../store/useAlojamientoUi'
import { addDaysToIso } from '../../../lib/dateRange'
import { alDia, diaProsa } from '../../../lib/nombreDeDia'
import { useRouteStore } from '../../../store/useRouteStore'
import { normalizeName } from '../../../lib/routeStopsIndex'
import { useAddFlowStore } from '../../../store/useAddFlowStore'
import { llevarALaParada } from '../../../lib/cambiarParada'
import { PlaceExplorerScreen } from '../placeExplorer/PlaceExplorerScreen'
import { AddStopScreen } from '../addStop/AddStopScreen'
import { FreeTourSheet, freeTourAvailable } from '../reservas/FreeTourSheet'
import { AddToDaySheet, dayName, type AddItem, type AddedResult } from './AddToDaySheet'

/**
 * La pantalla de añadir del viaje (decisión del usuario, 2026-09-28): la misma de Explorar y "Añadir parada", en modo
 * añadir. Cada sitio lleva "+ Añadir", que pregunta a qué día; al añadir se vuelve a la pestaña Días con ese día abierto
 * y el aviso "Añadido al día 3 · Compras" (con fechas, "Añadido al martes 14 · Compras"), con "Deshacer".
 */
export function AddToTripScreen({ route }: { route: Route }) {
  const addFlow = useAddFlowStore((state) => state.addFlow)
  const closeAddFlow = useAddFlowStore((state) => state.closeAddFlow)
  const day = addFlow?.dayId ? (route.days.find((candidate) => candidate.id === addFlow.dayId) ?? null) : null
  const city = day?.city ?? route.days[0]?.city ?? route.destination
  const { places, excursions, resolved } = useDestinationPool(city, addFlow !== null)
  const [item, setItem] = useState<AddItem | null>(null)
  const [freeTourOpen, setFreeTourOpen] = useState(false)
  // Desde la hoja de logros («Añadir a mi ruta») el sitio ya viene puesto: se busca en el catálogo y se pregunta a qué día va. Una sola vez por apertura.
  const lugarPuesto = useRef<string | null>(null)
  useEffect(() => {
    const lugar = addFlow?.lugar
    if (!lugar) {
      lugarPuesto.current = null
      return
    }
    if (!resolved || lugarPuesto.current === lugar) return
    lugarPuesto.current = lugar
    const objetivo = normalizeName(lugar)
    const place = places.find((p) => p.kind === 'place' && normalizeName(p.name) === objetivo) ?? places.find((p) => p.kind === 'place' && (normalizeName(p.name).startsWith(objetivo) || objetivo.startsWith(normalizeName(p.name))))
    if (place) setItem({ kind: 'place', place })
  }, [addFlow?.lugar, resolved, places])

  if (!addFlow) return null

  const open = (next: AddItem) => setItem(next)
  const title = day ? `Añadiendo ${alDia(route, day.dayNumber)} · ${dayName(route, day)}` : `Añadir a tu viaje`
  const range = route.answers.dateRange

  const done = (result: AddedResult) => {
    confirmAddedStaying(result)
    setItem(null)
  }

  return (
    <>
      {resolved && places.length > 0 ? (
        <PlaceExplorerScreen
          open
          destination={city}
          places={places}
          excursions={excursions}
          title={title}
          // (V104c §3) Fuera la línea del destino (la ciudad) de debajo del título cuando se añade a un día; más aire arriba.
          subtitle={day ? undefined : city}
          aireArriba={Boolean(day)}
          initialFilters={['atracciones']}
          route={route}
          dayNumber={day?.dayNumber ?? null}
          dateIso={day && range ? addDaysToIso(range.start, day.dayNumber - 1) : null}
          onHotels={() => useAlojamientoUi.getState().abrirMapa()}
          onAddFreeTour={freeTourAvailable(route) ? () => setFreeTourOpen(true) : undefined}
          onQuickAdd={(place) => open({ kind: 'place', place })}
          onQuickAddExcursion={(excursion) => open({ kind: 'excursion', excursion })}
          onClose={closeAddFlow}
        />
      ) : (
        resolved &&
        day && (
          // Sin catálogo del destino: el buscador de siempre, que añade al día directamente con la hora sugerida.
          <AddStopScreen
            route={route}
            city={city}
            dayNumber={day.dayNumber}
            open
            beforeStopName={day.stops.at(-1)?.name ?? null}
            afterStopName={null}
            anchorCoordinates={day.stops.at(-1)?.coordinates ?? null}
            dayMarkers={[]}
            onPick={(stop) => {
              const before = route
              useRouteStore.getState().addPlaceToDay(day.id, stop, null)
              finishAdd({ dayId: day.id, stopId: stop.id }, before)
            }}
            onClose={closeAddFlow}
          />
        )
      )}
      {freeTourOpen && <FreeTourSheet route={route} onClose={() => setFreeTourOpen(false)} />}
      {item && <AddToDaySheet route={route} item={item} initialDayId={addFlow.dayId} onClose={() => setItem(null)} onAdded={done} />}
    </>
  )
}

/**
 * Al añadir desde el pool, la pantalla se queda donde está para seguir eligiendo (PARA_CODE_UI_DIAS, 5): solo sale una confirmación corta,
 * «Añadido al Día 3 ✓». No se cierra ni lleva al día.
 */
export function confirmAddedStaying(result: AddedResult): void {
  const actual = useRouteStore.getState().route
  const target = actual?.days.find((candidate) => candidate.id === result.dayId)
  // (Tanda 10N: para quien solo recomienda es un cambio de su propuesta, con su [Deshacer], que lo quita de la propuesta.)
  // (V109a §5, Eric) Al añadir desde EXPLORAR el aviso dice QUÉ se ha añadido y A QUÉ DÍA («Fontana de Trevi · domingo 21», sin palabras con género), con [Deshacer] (quita lo añadido y deja el día como estaba) y 5 s.
  // Sin la ruta de antes (quien llama no la dio), se quita solo la parada nueva.
  const sinLoNuevo = actual && result.stopId ? { ...actual, days: actual.days.map((d) => (d.id === result.dayId ? { ...d, stops: d.stops.filter((s) => s.id !== result.stopId) } : d)) } : null
  const nombre = result.nombre ?? target?.stops.find((s) => s.id === result.stopId)?.name ?? null
  // (V113o) Un restaurante en una comida o cena: «Cena cambiada: A en vez de B» (si ya había uno) o «Cena añadida: A».
  const palabraDeComida = result.comida ? (result.comida.cual === 'dinner' ? 'Cena' : 'Comida') : null
  const mensajeDeComida = palabraDeComida && nombre ? (result.comida?.antes ? `${palabraDeComida} cambiada: ${nombre} en vez de ${result.comida.antes}` : `${palabraDeComida} añadida: ${nombre}`) : null
  useAddFlowStore.setState({
    toast: target
      ? {
          message: mensajeDeComida ?? (nombre ? `${nombre} · ${diaProsa(actual, target.dayNumber)}` : `Añadido ${alDia(actual, target.dayNumber)}`),
          detalle: mensajeDeComida ? diaProsa(actual, target.dayNumber) : result.stopId ? 'En el hueco que mejor encaja en tu ruta' : 'Se ha sumado a ese día',
          plazoMs: 5000,
          previous: result.previous ?? sinLoNuevo,
          id: Date.now(),
        }
      : null,
  })
  // (10N8, 3f) Al acabar de añadir, la app lleva al viajero hasta la parada nueva (baja hasta ella y la marca un momento) para que vea dónde ha quedado.
  if (target && result.stopId) llevarALaParada(result.dayId, result.stopId)
}

/** Vuelta al día: pestaña Días con el día abierto, desplazado hasta lo nuevo, y el aviso con "Deshacer". */
export function finishAdd(result: AddedResult, previous: Route): void {
  const store = useRouteStore.getState()
  const target = store.route?.days.find((candidate) => candidate.id === result.dayId)
  useAddFlowStore.setState({
    addFlow: null,
    focusStopId: result.stopId,
    toast: target ? { message: `Añadido ${alDia(store.route, target.dayNumber)} · ${dayName(store.route, target)}`, previous, id: Date.now() } : null,
  })
  store.setMode('days')
  store.setActiveDayId(result.dayId)
}

import { useEffect, useMemo, useState } from 'react'
import type { Route } from '../../../lib/types'
import type { TodayTripContext } from '../../../lib/todayMode'
import { catalogoEnMemoria, fetchDestinationPlaces } from '../../../lib/destinationPlacesApi'
import { conSuEntradaReservada } from '../../../lib/bookings'
import { huecoDeAhora, planearEnHueco } from '../../../lib/descanso'
import { displayStopName } from '../../../lib/format'
import { stopDeCandidato, type Propuesta } from '../../../lib/hoyCambiarPlan'
import { aplicarPropuesta } from '../../../lib/hoyCambiarPlanAplicar'
import { trayectoHasta } from '../../../lib/hoyParada'
import { zonaDeUbicacion } from '../../../lib/ubicacionHoy'
import { esDestinoDeCoche } from '../../../lib/experienceCategoryBank'
import { esDiaDeExcursion } from '../../../lib/tituloDelDia'
import { useRouteStore } from '../../../store/useRouteStore'
import { HojaPropuesta, useContexto } from '../../route/hoy/v2/CambiarPlan'
import { useAhoraMin } from '../../route/hoy/v2/ParadaHoy'
import { AddToDaySheet } from '../../route/freeDay/AddToDaySheet'
import { confirmAddedStaying } from '../../route/freeDay/AddToTripScreen'
import type { DatosDelMapa, GemaDelMapa } from './api'
import { gemaTuya, type EnLaRuta } from './logica'
import { FichaDeGema } from './Fichas'

/**
 * (V95b §3) LA FICHA DE UNA GEMA DURANTE EL VIAJE: los minutos de las que no están en la ruta y sus dos botones, que usan lo de siempre.
 *   · [Añadir a hoy]: como lo siguiente del día, con la regla de los 15 minutos (V93a): si mueve algo más, antes la hoja de propuesta; siempre con [Deshacer].
 *   · [Añadir a mi viaje]: la elección de día de siempre (`AddToDaySheet`).
 * El catálogo del destino se pide como en el resto de la app (una vez por destino y se guarda en memoria).
 */
const normal = (t: string): string => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()

interface Props {
  datos: DatosDelMapa
  gema: GemaDelMapa
  durante: boolean
  tripId: string | null
  reto: string | null
  onCerrar: () => void
  onVerEnHoy: () => void
  onVerEnDias: (e: EnLaRuta) => void
  route: Route
  hoyCtx: TodayTripContext | null
  enRuta: EnLaRuta | null
  posicion: { lat: number; lng: number } | null
  onSalir: () => void
}

export function GemaDeHoy({ route, hoyCtx, enRuta, posicion, onSalir, ...ficha }: Props) {
  const { gema } = ficha
  const enCoche = esDestinoDeCoche(route.destination)
  const ctx = useContexto(route, enCoche)
  const ahoraMin = useAhoraMin()
  const [catalogo, setCatalogo] = useState(() => catalogoEnMemoria(route.destination))
  const fuera = !gemaTuya(gema) && !enRuta
  useEffect(() => {
    if (!fuera) return undefined
    let vivo = true
    void fetchDestinationPlaces(route.destination).then((c) => vivo && setCatalogo(c))
    return () => {
      vivo = false
    }
  }, [route.destination, fuera])
  const lugar = catalogo?.places.find((p) => p.kind === 'place' && normal(p.name) === normal(gema.nombre)) ?? null
  const stop = useMemo(() => (lugar ? stopDeCandidato({ nombre: lugar.name, coordinates: lugar.coordinates, duracionMin: lugar.duration_min ?? 45, metros: 0, logro: true, lugar: lugar as { category_label?: string } }) : null), [lugar])
  const day = hoyCtx?.day ?? null
  const hueco = day ? huecoDeAhora(day, null) : 0

  // «a 8 min»: desde donde estás si estás en la ruta; si no, desde la parada del día (el tiempo del plan). Sin poder contarlo, no se dice.
  const minutos = useMemo(() => {
    if (!fuera || !stop || !day) return null
    const siguiente = day.stops[hueco] ?? null
    const anterior = day.stops[hueco - 1] ?? siguiente
    const enZona = posicion && zonaDeUbicacion({ ubicacion: posicion, route, referencia: siguiente ?? anterior, enCoche }) === 'ruta'
    const t = trayectoHasta({ siguiente: stop, ubicacion: enZona ? posicion : null, anterior, enCoche, casa: null, ida: null })
    return t && t.totalMin > 0 && t.totalMin < 24 * 60 ? t.totalMin : null
  }, [fuera, stop, day, hueco, posicion, route, enCoche])

  const [propuesta, setPropuesta] = useState<Propuesta | null>(null)
  const [enViaje, setEnViaje] = useState(false)
  const aplicar = (p: Propuesta) => {
    if (!hoyCtx) return
    aplicarPropuesta(route.id, hoyCtx.dateIso, p)
    ficha.onCerrar()
  }
  const anadirAHoy = () => {
    if (!stop || !day || !lugar) return
    const plan = planearEnHueco({ route, day, indice: hueco, stop: conSuEntradaReservada(route, useRouteStore.getState().reservations, { ...stop, addedByUser: true }), ctx, ahoraMin })
    const p = { ...plan.propuesta, avisoTexto: `${displayStopName(lugar.name)}, en tu día` }
    if (plan.preguntar) setPropuesta(p)
    else aplicar(p)
  }
  const sePuedeHoy = fuera && Boolean(lugar && day) && !(day && esDiaDeExcursion(day))

  return (
    <>
      <FichaDeGema {...ficha} enRuta={enRuta} minutos={minutos} acciones={{ aHoy: sePuedeHoy ? anadirAHoy : null, aMiViaje: fuera && lugar ? () => setEnViaje(true) : null }} />
      {propuesta && <HojaPropuesta titulo={ahoraMin >= 14 * 60 ? 'Así queda tu tarde' : 'Así queda tu día'} propuestas={[propuesta]} indice={0} onOtra={() => undefined} onAplicar={(p) => { setPropuesta(null); aplicar(p) }} onCerrar={() => setPropuesta(null)} />}
      {enViaje && lugar && (
        <AddToDaySheet route={route} item={{ kind: 'place', place: lugar }} initialDayId={null} onClose={() => setEnViaje(false)} onAdded={(r) => { setEnViaje(false); onSalir(); confirmAddedStaying(r) }} />
      )}
    </>
  )
}

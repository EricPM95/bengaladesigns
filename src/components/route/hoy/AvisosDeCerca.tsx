import { useEffect, useState } from 'react'
import { esDestinoDeCoche } from '../../../lib/experienceCategoryBank'
import { useCompaneroStore } from '../../../lib/hoyCompanero'
import type { DayPlan, Route } from '../../../lib/types'
import { numberedStopsOf } from '../../../lib/stopKind'
import { usePagoActivoEnHoy } from '../../../lib/pago'
import { alCambiarSugerencias, sugerenciasDelCompanero } from '../../../lib/sugerenciasCompanero'
import { useSyncStore } from '../../../store/useSyncStore'
import { useRouteStore } from '../../../store/useRouteStore'
import { useVistoStore } from '../../logros/visto/vistoStore'
import { FueraDeRuta, yaDijoAhoraNo } from './FueraDeRuta'
import { AvisoDeHoy, AvisoDelCompanero, avisoCerrado, cerrarAvisoDelDia } from './v2/AvisosHoy'
import { useAbiertoAhora } from './v2/useAbiertoAhora'
import { HojaLlegadaOculta } from './JuegoCerca'
import { anotarQueSalio, yaSalio } from '../../../lib/marcasDelJuego'
import { useCercaDeAqui, type SitioCerca } from './useCercaDeAqui'

/**
 * LO QUE EL COMPAÑERO TE SUGIERE POR DONDE ESTÁS (Tanda HOY1, apartados 3-fuera de ruta y 5): el reto del día (C18), la hoja de llegada de los emblemas ocultos (V94b: solo al llegar; las tarjetas de arriba se quitaron) y «Estás en… / Estás junto a…» (H8, H8b).
 * Un solo componente para enganchar en HOY con UNA línea: `<AvisosDeCerca route={route} day={day} dateIso={dateIso} />`. No pinta nada si no hay nada que decir.
 * Solo con el pase (o en el día de prueba) y con «Sugerencias del compañero» encendido. Nada cambia el día salvo [Añadir a mi ruta], que lleva [Deshacer].
 */
export { yaSalio, anotarQueSalio }

/** «Por la mañana»: antes de las 12 en el móvil (en desarrollo, `window.__hoy1HoraLocal` pone otra hora). */
export function esDeManana(): boolean {
  const falsa = import.meta.env.DEV ? (window as unknown as { __hoy1HoraLocal?: number }).__hoy1HoraLocal : undefined
  return (typeof falsa === 'number' ? falsa : new Date().getHours()) < 12
}

const sinAcentos = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()

export function AvisosDeCerca({ route, day, dateIso, ahoraMin, llegadoA = null }: { route: Route; day: DayPlan; dateIso: string; ahoraMin: number; llegadoA?: string | null }) {
  const abierto = useAbiertoAhora(route.destination, dateIso)
  const tripId = useSyncStore((s) => s.activeTripId) ?? route.id
  const [sugerencias, setSugerencias] = useState(sugerenciasDelCompanero())
  useEffect(() => alCambiarSugerencias(() => setSugerencias(sugerenciasDelCompanero())), [])
  const conPaseHoy = usePagoActivoEnHoy()
  const activo = conPaseHoy && sugerencias
  const sitiosHoy = numberedStopsOf(day).map((s) => s.name)
  const datos = useCercaDeAqui({ tripId, sitiosHoy, activo, enCoche: esDestinoDeCoche(route.destination), sitiosSaltados: day.stops.filter((s) => s.saltada).map((s) => s.name) })
  // (V63 §4) El emblema oculto de una parada SALTADA no sale: si el viajero salta el Foro y está ya en la siguiente, a dos pasos, el juego no le habla del Foro. Se compara por el nombre del sitio con las paradas saltadas de hoy.
  const saltadas = day.stops.filter((s) => s.saltada).map((s) => sinAcentos(s.name))
  const esDeSaltada = (nombre: string | undefined | null) => {
    const n = sinAcentos(nombre ?? '')
    return n.length >= 4 && saltadas.some((x) => x === n || x.includes(n) || n.includes(x))
  }
  const [llegada, setLlegada] = useState<SitioCerca | null>(null)
  const [cerradas, setCerradas] = useState<Set<string>>(new Set())

  // (V94b §4b; sustituye a las tarjetas de V86i) El emblema oculto SOLO sale al llegar: la hoja de siempre, esté o no el sitio en la ruta, una vez por sitio y día. Ya no hay «Algo brilla cerca de aquí…» ni «Más cerca…»
  // (sus tarjetas y sonidos siguen en el estudio para los Dorados). Si el sitio no está en la ruta y se pasa cerca, lo propone «Cerca de aquí» sin decir que hay emblema.
  useEffect(() => {
    if (!tripId || datos?.juego !== 'llegada' || !datos.juego_sitio) return
    const sitio = datos.juego_sitio
    const s = datos.cerca.find((x) => x.sitio === sitio)
    if (!s || esDeSaltada(s.nombre) || yaSalio(tripId, dateIso, sitio, 'llegada')) return
    anotarQueSalio(tripId, dateIso, sitio, 'llegada')
    setLlegada(s)
  }, [datos?.juego, datos?.juego_sitio, tripId, dateIso, datos?.cerca, saltadas.join('|')]) // eslint-disable-line react-hooks/exhaustive-deps

  // (HOY2b, E) Lo que sabe el compañero se comparte con el reto del día y con [¿Qué hago ahora?] (debajo de la tarjeta principal); aquí ya no sale el reto.
  const sitioOfrecido = datos ? (datos.cerca?.find((s) => s.sitio === (datos.fuera_de_ruta ?? datos.junto_a))?.nombre ?? null) : null
  useEffect(() => {
    useCompaneroStore.getState().poner(activo ? datos : null, activo ? sitioOfrecido : null)
  }, [activo, datos, sitioOfrecido])
  useEffect(() => () => useCompaneroStore.getState().poner(null, null), [])
  if (!activo || !tripId || !datos) return null
  const fuera = datos.fuera_de_ruta ? datos.cerca.find((s) => s.sitio === datos.fuera_de_ruta) : null
  const junto = !fuera && datos.junto_a && !yaDijoAhoraNo(tripId, dateIso, datos.junto_a) ? datos.cerca.find((s) => s.sitio === datos.junto_a) : null
  const diaClave = `${tripId}:${dateIso}`
  const cerrar = (clave: string) => {
    cerrarAvisoDelDia(diaClave, clave)
    setCerradas((a) => new Set(a).add(clave))
  }
  const cerrada = (clave: string) => cerradas.has(clave) || avisoCerrado(diaClave, clave)
  // (V94a, guía §3.6) Nunca un sitio cerrado ahora.
  const candidato = fuera ?? junto ?? null
  const tarjetaFuera = candidato && abierto(candidato.nombre, ahoraMin) !== 'cerrado' ? candidato : null
  const esEmblema = Boolean(fuera && tarjetaFuera?.hay_emblema && tarjetaFuera.emblema_nombre)
  const tarjetaDeCerca = tarjetaFuera && !cerrada(tarjetaFuera.sitio) ? <FueraDeRuta sitio={tarjetaFuera} tipo={fuera ? 'fuera' : 'junto'} route={route} day={day} tripId={tripId} fecha={dateIso} ahoraMin={ahoraMin} llegadoA={llegadoA} enCoche={esDestinoDeCoche(route.destination)} onCerrar={() => cerrar(tarjetaFuera.sitio)} /> : null
  return (
    <>
      {/* El juego del emblema oculto no cuenta para el tope; «cerca de aquí» es un mensaje del compañero. */}
      {tarjetaDeCerca &&
        (esEmblema ? (
          <AvisoDeHoy id="cerca:fuera" prio={3}>{tarjetaDeCerca}</AvisoDeHoy>
        ) : (
          <AvisoDelCompanero id={`cerca:${tarjetaFuera?.sitio}`} tipo="cerca" viaje={route.id} dateIso={dateIso}>{tarjetaDeCerca}</AvisoDelCompanero>
        ))}
      {llegada && <HojaLlegadaOculta sitio={llegada} stopId={numberedStopsOf(day).find((s) => sinAcentos(s.name) === sinAcentos(llegada.nombre))?.id} onCerrar={() => setLlegada(null)} onDesmarcar={() => { const p = numberedStopsOf(day).find((s) => sinAcentos(s.name) === sinAcentos(llegada.nombre)); if (p) { useRouteStore.getState().setStopVisto(day.id, p.id, false); useVistoStore.getState().quitarPendiente(p.id) } }} />}
    </>
  )
}

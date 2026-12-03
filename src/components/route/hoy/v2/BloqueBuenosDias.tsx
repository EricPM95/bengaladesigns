import { useEffect, useState } from 'react'
import type { DayPlan, Route } from '../../../../lib/types'
import { dayOfReservation, excursionDeUnDia, type Reservation } from '../../../../lib/bookings'
import { contraer, elSitio } from '../../../../lib/articulos'
import { ANTES_DE_LA_ENTRADA_MIN, buenosDias, cerrarBuenosDias, ENTRADA_TEMPRANO_MIN, tocaBuenosDias, type SitioDelDia } from '../../../../lib/buenosDias'
import { consejosDelDia, leerArchivoDeConsejos, tiempoDelDia, type ArchivoDeConsejos } from '../../../../lib/consejosDelDia'
import { destinoRepetido } from '../../../../lib/destinoRepetido'
import { displayStopName } from '../../../../lib/format'
import { horaCorta, minutosDe } from '../../../../lib/hoyParada'
import { useNombreDelDestino } from '../../../../lib/nombreDelDestino'
import type { HourlyRain } from '../../../../lib/rainForecast'
import { numberedStopsOf } from '../../../../lib/stopKind'
import { esDiaDeExcursion } from '../../../../lib/tituloDelDia'
import { useVoz } from '../../../../lib/useVoz'
import { useSyncStore } from '../../../../store/useSyncStore'
import { CruzDeAviso } from './AvisosHoy'
import { BloqueDeConsejos } from './ConsejosDelDia'
import { kmAPie } from './TarjetaMananaOscura'

/**
 * (V94a, guía §2.1; Design «HOY · un día con el compañero») «¡BUENOS DÍAS, ERIC!», la única pieza nueva: debajo de la cabecera de HOY, por la mañana y hasta la primera parada hecha (o la cruz).
 * El título grande, la frase de la guía y los consejos del día con sus iconos (el mismo bloque de «Mañana»). El día de la vuelta es la despedida: «¡Hasta pronto, Eric!».
 * Cuenta como 1 del tope del compañero. Sin consultas nuevas: el tiempo es el mismo de HOY y los consejos salen del archivo del destino en el móvil.
 */
const TINTA = '#3E2A0C'
const sumar = (h: string, d: number) => {
  const t = (minutosDe(h) ?? 0) + d
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`
}

export function BloqueBuenosDias({ route, day, dateIso, reservations, ganchos, previsionDeHoy, ahoraMin, esVuelta, conVuelo, soloExcursion = false }: {
  route: Route
  day: DayPlan
  dateIso: string
  reservations: Reservation[]
  ganchos: Record<string, string>
  previsionDeHoy: HourlyRain | null
  ahoraMin: number
  esVuelta: boolean
  conVuelo: boolean
  /** En el día de excursión los consejos ya van en su tarjeta: aquí no se repiten. */
  soloExcursion?: boolean
}) {
  const voz = useVoz()
  const destino = useNombreDelDestino()
  const tripId = useSyncStore((s) => s.activeTripId)
  const viajes = useSyncStore((s) => s.savedTrips)
  const paradas = numberedStopsOf(day).filter((s) => !s.saltada)
  const empezado = numberedStopsOf(day).some((s) => s.checkedInAt || s.saltada)
  const [cerrado, setCerrado] = useState(false)
  const toca = !cerrado && tocaBuenosDias({ viaje: route.id, dateIso, ahoraMin, empezado: esVuelta ? numberedStopsOf(day).some((s) => s.checkedInAt) : empezado })

  const [archivo, setArchivo] = useState<ArchivoDeConsejos | null>(null)
  useEffect(() => {
    let vivo = true
    void leerArchivoDeConsejos(route.destination).then((a) => vivo && setArchivo(a))
    return () => {
      vivo = false
    }
  }, [route.destination])

  if (!toca) return null
  const excursion = esDiaDeExcursion(day) ? excursionDeUnDia(day) : null
  const delDia = reservations.filter((r) => dayOfReservation(route, r)?.id === day.id && !r.fueraDeRuta)
  const reservaExcursion = delDia.find((r) => r.kind === 'excursion')
  const sitio = (nombre: string): SitioDelDia => ({ nombre, conArticulo: elSitio(displayStopName(nombre)) })
  const primera = paradas[0]
  const entrada = primera ? delDia.find((r) => r.kind === 'entrada' && r.time && (r.id === primera.reservedId || r.placeNames.includes(primera.name))) : undefined
  const entradaMin = minutosDe(entrada?.time ?? null)
  const texto = buenosDias({
    voz,
    viaje: route.id,
    dateIso,
    destino,
    ganchos,
    paradas: paradas.map((s) => sitio(s.name)),
    ultimoDia: esVuelta ? { destinoNuevo: destinoRepetido(viajes, tripId, route.destination) === false, conVuelo } : null,
    excursion: esDiaDeExcursion(day) && !esVuelta ? { lugar: (excursion?.title ?? day.curatedTitle ?? day.city).replace(/^excursi[oó]n (a|al) /i, ''), hora: reservaExcursion?.time ? horaCorta(reservaExcursion.time) : null } : null,
    reserva: entrada && primera && entradaMin != null && entradaMin <= ENTRADA_TEMPRANO_MIN ? { sitio: sitio(primera.name), hora: horaCorta(entrada.time), llegada: sumar(entrada.time, -ANTES_DE_LA_ENTRADA_MIN) } : null,
    primerDia: route.days[0]?.id === day.id,
  })
  if (!texto) return null

  const playa = paradas.find((x) => x.tags?.includes('playa'))
  const entradas = delDia.filter((r) => r.kind === 'entrada' && r.refId !== 'Free Tour').map((r) => elSitio(displayStopName(r.placeNames[0] ?? r.name)))
  const consejos = soloExcursion || esDiaDeExcursion(day)
    ? []
    : consejosDelDia({
        archivo,
        voz,
        cuando: 'hoy',
        destino,
        mes: Number(dateIso.slice(5, 7)),
        paradas: paradas.map((x) => ({ nombre: x.name, porFuera: x.visitMode === 'fuera' })),
        ids: [day.diaEscritoId],
        titulos: [day.curatedTitle],
        entradas,
        tiempo: tiempoDelDia(previsionDeHoy),
        km: kmAPie(day),
        playa: playa ? elSitio(displayStopName(playa.name)) : null,
        enLaCiudad: !day.coche?.activo,
      })
  const fecha = new Intl.DateTimeFormat('es', { weekday: 'short', day: 'numeric' }).format(new Date(`${dateIso}T12:00:00`)).replace('.', '').replace(',', '')

  return (
    <div data-hoy-buenos-dias={texto.caso} className="relative flex flex-none flex-col gap-2.5 overflow-hidden rounded-[26px] px-4 pb-3.5 pt-[18px]" style={{ background: 'linear-gradient(165deg,#FFF6D6 0%,#FFE7A8 55%,#F7D488 100%)', border: '1px solid rgba(201,160,74,.45)', boxShadow: '0 16px 26px -20px rgba(160,110,20,.7)', color: TINTA }}>
      <span aria-hidden="true" className="pointer-events-none absolute" style={{ right: -26, top: -30, width: 130, height: 130, borderRadius: '50%', background: 'radial-gradient(circle,rgba(255,236,170,.95),rgba(255,236,170,0) 68%)' }} />
      <span className="absolute right-3 top-1.5 z-10 flex">
        <CruzDeAviso onClick={() => { cerrarBuenosDias(route.id, dateIso); setCerrado(true) }} />
      </span>
      <span className="relative flex items-center gap-2" style={{ font: "600 10px 'Geist Mono',monospace", letterSpacing: '.16em', color: '#8A6A2C', textTransform: 'uppercase' }}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#8A6A2C" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M17 18a5 5 0 0 0-10 0M12 9V4M4.2 11.2l1.4 1.4M19.8 11.2l-1.4 1.4M2 18h20" />
        </svg>
        {fecha}
      </span>
      <b data-hoy-buenos-dias-titulo className="relative pr-9" style={{ font: "400 32px/1.05 'Instrument Serif',serif", textWrap: 'balance' as never }}>{texto.titulo}</b>
      <span data-hoy-buenos-dias-frase className="relative" style={{ font: "500 14.5px/1.45 'Geist'", textWrap: 'pretty' as never }}>{contraer(texto.frase)}</span>
      {consejos.length > 0 && (
        <div className="relative">
          <BloqueDeConsejos consejos={consejos} cuando="hoy" tono="claro" />
        </div>
      )}
    </div>
  )
}

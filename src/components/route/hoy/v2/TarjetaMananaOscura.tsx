import { useEffect, useState, type KeyboardEvent, type MouseEvent } from 'react'
import { avisoDeManana, type TipoAviso } from '../../../../lib/avisosDelTiempo'
import { leerDatosDeExcursion, type DatosDeExcursion } from '../../../../lib/datosDelDiaEscrito'
import type { LineaManana, MananaH13 } from '../../../../lib/hoyParada'
import { excursionDeUnDia } from '../../../../lib/bookings'
import { fetchHourlyRain, type HourlyRain } from '../../../../lib/rainForecast'
import type { DayPlan, Route } from '../../../../lib/types'
import { useReservasFocusStore } from '../../../../store/useReservasFocusStore'
import { useRouteStore } from '../../../../store/useRouteStore'
import { BOTON_CLARO } from '../../../ui/botonesOro'
import { Icono, IconoRuta } from '../../../ui/Icono'
import { ICONO as ICONO_TIEMPO, esDeLanzarote } from '../AvisosDelTiempo'
import { TarjetaOscura } from '../piezas'
import { BloqueDeConsejos } from './ConsejosDelDia'
import { contraer, elSitio } from '../../../../lib/articulos'
import { consejosDelDia, leerArchivoDeConsejos, tiempoDelDia, type ArchivoDeConsejos } from '../../../../lib/consejosDelDia'
import { hasRealCoordinates, haversineMeters } from '../../../../lib/distanceMock'
import { displayStopName } from '../../../../lib/format'
import { useNombreDelDestino } from '../../../../lib/nombreDelDestino'
import { numberedStopsOf } from '../../../../lib/stopKind'
import { fraseDeManana, type CasoDeManana } from '../../../../lib/textosCompanero'
import { useVoz } from '../../../../lib/useVoz'

/**
 * (V73, «Hoy Al Acabar» AC1-AC3; V93b) «Mañana, viernes 27 · La Graciosa»: la tarjeta oscura de lo de mañana (solo cuando no queda nada por hacer hoy).
 *  · Debajo del título, UNA frase de la guía §2.5 que no lo repite («Mañana empezamos visitando el Coliseo: cuanto antes lleguemos, menos gente.»; con entrada: «…tenemos entrada a las 9:00, así que llega a las 8:30.»).
 *  · Filas, solo lo que la frase no dice y falta o preocupa: «Aún no tienes la reserva de La Graciosa» con [Añadir tu reserva] (RESERVAS en esa excursión), el puerto del ferry, otra entrada con turno, el viento o las nubes.
 *  · Los consejos de mañana (`consejosDelDia`): lo obligatorio, el tiempo de mañana y los sitios del día. Sin nada nuevo, sin filas.
 * Al tocarla: DÍAS, abierto en mañana. Si un dato no existe, su línea no sale.
 */
const ORO_CLARO = '#F3D88F'
const MARFIL = '#FBF3E2'
/** Km andando de un día: en coche, los tramos que el motor marca «a pie»; si no, la línea recta entre paradas seguidas con el rodeo de la ciudad (la misma cuenta que `estimatedWalkMinutes`). */
export function kmAPie(dia: DayPlan): number {
  const paradas = numberedStopsOf(dia).filter((s) => !s.saltada)
  if (dia.coche?.activo) return paradas.reduce((m, s) => m + (s.trayectoCoche?.modo === ('walk' as never) ? (s.trayectoCoche?.minutos ?? 0) * 80 : 0), 0) / 1000
  const con = paradas.filter((s) => hasRealCoordinates(s.coordinates))
  return con.slice(1).reduce((m, s, i) => m + haversineMeters(con[i].coordinates, s.coordinates) * 1.3, 0) / 1000
}

type Fila = { clave: string; icono: LineaManana['icono'] | TipoAviso; texto: string }

export function TarjetaMananaOscura({ route, cuando, manana, dateIso }: { route: Route; cuando: string; manana: MananaH13; /** El día de mañana (AAAA-MM-DD): para pedir su previsión. */ dateIso: string }) {
  const setMode = useRouteStore((s) => s.setMode)
  const setActiveDayId = useRouteStore((s) => s.setActiveDayId)
  const dia = route.days.find((d) => d.id === manana.diaId)
  const [datos, setDatos] = useState<DatosDeExcursion | null>(null)
  const [tiempo, setTiempo] = useState<{ tipo: TipoAviso; texto: string } | null>(null)
  const [horas, setHoras] = useState<HourlyRain | null>(null)
  const nombreDelDestino = useNombreDelDestino()

  // Los datos de la excursión se leen del archivo del destino en el móvil (un trozo aparte, una vez al enseñar la tarjeta): ni Supabase ni red.
  useEffect(() => {
    let vivo = true
    if (manana.esExcursion) void leerDatosDeExcursion(route.destination, manana.diaEscritoId).then((d) => vivo && setDatos(d))
    return () => {
      vivo = false
    }
  }, [manana.esExcursion, manana.diaEscritoId, route.destination])

  // (V36) El tiempo de mañana: UNA petición a nuestro servidor (no a Supabase) al enseñar la tarjeta (con el día acabado y la pantalla visible), nunca en bucle; baja ~1,5 KB (24 horas de lluvia, nubes, rachas y temperatura) y el servidor la guarda ~3 h.
  useEffect(() => {
    let vivo = true
    // Dónde mirar el tiempo: una parada de mañana; en una excursión sin paradas, su destino; si no, el del viaje o, en último caso, cualquier parada del viaje (la misma ciudad o isla).
    const at =
      dia?.stops.find((s) => hasRealCoordinates(s.coordinates))?.coordinates ??
      dia?.excursions?.map((x) => x.destinationCoords).find((c): c is NonNullable<typeof c> => Boolean(c && hasRealCoordinates(c))) ??
      (route.destinationCoordinates && hasRealCoordinates(route.destinationCoordinates) ? route.destinationCoordinates : null) ??
      route.days.flatMap((d) => d.stops).find((s) => hasRealCoordinates(s.coordinates))?.coordinates ??
      null
    if (dia && at && document.visibilityState === 'visible')
      void fetchHourlyRain(at, dateIso).then((m) => {
        if (!vivo || !m) return
        setHoras(m)
        setTiempo(avisoDeManana(dia, m, esDeLanzarote(route)))
      })
    return () => {
      vivo = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [manana.diaId, dateIso])

  const voz = useVoz()
  // (V93b, guía §2.5) La frase de debajo del título: no repite el día ni la zona. Con una entrada que abre el día lo dice todo; con el Free Tour de primera no hay frase y queda su fila.
  const lugar = manana.titulo.replace(/^excursi[oó]n (a|al) /i, '')
  const caso: CasoDeManana | null = manana.reservaPrimera
    ? { caso: 'reserva', sitio: manana.reservaPrimera.quien, hora: manana.reservaPrimera.hora, llegada: manana.reservaPrimera.llegada }
    : manana.esExcursion
      ? { caso: 'excursion', lugar, hora: manana.salida?.hora ?? null, madruga: (manana.salida?.minutos ?? 24 * 60) < 10 * 60 }
      : manana.esUltimo
        ? { caso: 'ultimo' }
        : manana.libre
          ? { caso: 'libre' }
          : manana.primeraParada && !manana.primeraEsFreeTour
            ? { caso: 'normal', primera: elSitio(manana.primeraParada) }
            : null
  const frase = caso ? contraer(fraseDeManana(voz, caso)) : null

  // Las filas: solo lo que la frase no dice y falta o preocupa (como mucho 3 con los consejos).
  const filas: Fila[] = []
  const traslado = manana.esExcursion && !manana.salida && !manana.primera && datos?.traslado ? ({ icono: 'excursion', texto: datos.traslado } as LineaManana) : null
  const primera = manana.esExcursion ? (manana.primera ?? traslado) : caso ? null : manana.primera
  if (primera) filas.push({ clave: 'sales', icono: primera.icono, texto: primera.texto })
  if (manana.turno) filas.push({ clave: 'reserva', icono: 'reservas', texto: manana.turno })
  // La lluvia ya la dice el consejo del paraguas.
  if (tiempo && tiempo.tipo !== 'lluvia') filas.push({ clave: 'tiempo', icono: tiempo.tipo, texto: tiempo.texto })

  // (V93b, guía §2.1) Los consejos de mañana, con el dato de ese día: el tiempo (Open-Meteo), los km a pie, los sitios (TODAS las paradas), las entradas guardadas y la excursión.
  const [archivo, setArchivo] = useState<ArchivoDeConsejos | null>(null)
  useEffect(() => {
    let vivo = true
    void leerArchivoDeConsejos(route.destination).then((a) => vivo && setArchivo(a))
    return () => {
      vivo = false
    }
  }, [route.destination])
  const excursionDeMañana = dia ? excursionDeUnDia(dia) : null
  const paradas = dia ? numberedStopsOf(dia).filter((x) => !x.saltada) : []
  const playa = paradas.find((x) => x.tags?.includes('playa'))
  const obligatoriosYResto = consejosDelDia({
    archivo,
    voz,
    cuando: 'mañana',
    destino: nombreDelDestino,
    mes: Number(dateIso.slice(5, 7)),
    paradas: paradas.map((x) => ({ nombre: x.name, porFuera: x.visitMode === 'fuera' })),
    ids: [manana.diaEscritoId, excursionDeMañana?.id],
    titulos: [manana.titulo, dia?.curatedTitle, excursionDeMañana?.title],
    entradas: manana.entradas,
    tiempo: tiempoDelDia(horas),
    km: dia && !manana.esExcursion ? kmAPie(dia) : null,
    playa: playa ? elSitio(displayStopName(playa.name)) : manana.esExcursion && datos?.playa ? '' : null,
    enLaCiudad: !manana.esExcursion && !dia?.coche?.activo,
  })
  const consejos = obligatoriosYResto.slice(0, Math.max(3 - filas.length, Math.min(3, obligatoriosYResto.filter((c) => c.obligatorio).length)))

  const abrirDias = () => {
    setActiveDayId(manana.diaId)
    setMode('days')
  }
  const anadirReserva = (e: MouseEvent) => {
    e.stopPropagation()
    if (!manana.anadirReserva) return
    // RESERVAS, abierto en esa excursión (la misma petición que el botón de «Excursiones y actividades» de DÍAS).
    setMode('bookings')
    useReservasFocusStore.getState().pedirExcursion(manana.anadirReserva.excursion, manana.anadirReserva.dayId)
  }
  const alTeclear = (e: KeyboardEvent) => {
    if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault()
      abrirDias()
    }
  }

  return (
    <div data-hoy-manana role="button" tabIndex={0} onClick={abrirDias} onKeyDown={alTeclear} aria-label={`${cuando} · ${manana.titulo}`} className="flex flex-none cursor-pointer flex-col text-left">
      <TarjetaOscura brillo="rgba(243,216,143,.55)">
        <div className="relative flex flex-col gap-2.5" style={{ color: MARFIL }}>
          <span className="flex items-center gap-1.5" style={{ font: "600 10.5px 'Geist Mono',monospace", letterSpacing: '.16em', color: ORO_CLARO, textTransform: 'uppercase' }}>
            <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full" style={{ background: ORO_CLARO }} />
            Mañana
          </span>
          <b data-hoy-manana-titulo style={{ font: "400 26px/1.12 'Instrument Serif',serif", textWrap: 'balance' as never }}>
            {cuando} · {manana.titulo}
          </b>
          {frase && (
            <span data-hoy-manana-frase style={{ font: "500 14.5px/1.45 'Geist'", color: 'rgba(251,243,226,.86)', textWrap: 'pretty' as never }}>
              {frase}
            </span>
          )}
          {filas.length > 0 && (
            <div data-hoy-manana-lineas className="mt-1 flex flex-col rounded-[20px] px-3" style={{ background: 'rgba(255,253,248,.06)', border: '1px solid rgba(251,243,226,.12)' }}>
              {filas.map((f, i) => (
                <span key={f.clave} data-hoy-manana-linea={f.clave} {...(f.clave === 'sales' ? { 'data-hoy-manana-sales': '' } : f.clave === 'reserva' ? { 'data-hoy-manana-reserva': '' } : {})} className="flex items-center gap-3 py-3 text-[14.5px] font-medium leading-[1.3]" style={i > 0 ? { borderTop: '1px solid rgba(251,243,226,.1)' } : undefined}>
                  <span aria-hidden="true" className="flex h-9 w-9 flex-none items-center justify-center rounded-[11px]" style={{ background: ORO_CLARO, color: '#6E5018' }}>
                    {f.icono === 'viento' || f.icono === 'lluvia' || f.icono === 'nubes' ? <IconoRuta d={ICONO_TIEMPO[f.icono]} size={19} grosor={1.8} /> : <Icono nombre={f.icono} size={19} grosor={1.8} />}
                  </span>
                  <span className="min-w-0 flex-1">{f.texto}</span>
                </span>
              ))}
            </div>
          )}
          <BloqueDeConsejos consejos={consejos} cuando="mañana" tono="oscuro" />
          {manana.anadirReserva && (
            <button type="button" onClick={anadirReserva} data-hoy-manana-anadir-reserva className="flex h-12 items-center justify-center gap-1.5 rounded-2xl text-[14px] font-bold" style={BOTON_CLARO}>
              <Icono nombre="anadir" size={15} grosor={2.2} />
              Añadir tu reserva
            </button>
          )}
        </div>
      </TarjetaOscura>
    </div>
  )
}

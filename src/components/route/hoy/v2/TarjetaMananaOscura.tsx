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
import { BloqueDeConsejos } from './ConsejosDelDia'
import { contraer, elSitio } from '../../../../lib/articulos'
import { consejosDelDia, leerArchivoDeConsejos, tiempoDelDia, type ArchivoDeConsejos } from '../../../../lib/consejosDelDia'
import { hasRealCoordinates, haversineMeters } from '../../../../lib/distanceMock'
import { displayStopName } from '../../../../lib/format'
import { useNombreDelDestino } from '../../../../lib/nombreDelDestino'
import { numberedStopsOf } from '../../../../lib/stopKind'
import { fraseDeManana, type CasoDeManana } from '../../../../lib/textosCompanero'
import { useVoz } from '../../../../lib/useVoz'
import { tripModes } from '../../../../lib/arrivalReturn'
import { horaCorta, minutosDe } from '../../../../lib/hoyParada'

/**
 * (V73, «Hoy Al Acabar» AC1-AC3; V93b) «Mañana, viernes 27 · La Graciosa»: la tarjeta de lo de mañana (solo cuando no queda nada por hacer hoy).
 *  · (V93d, Design «Mañana con luz» ML1-ML3) Ya no es oscura: fondo de mañana temprano (crema, rosa y dorado suave) con un sol que sube; los consejos en su caja clara. El archivo conserva su nombre.
 *  · El día de la vuelta: el título es «· Vuelves a casa» (nunca «Hoy») y, sin paradas, no hay filas ni consejos.
 *  · Debajo del título, UNA frase de la guía §2.5 que no lo repite («Mañana empezamos visitando el Coliseo: cuanto antes lleguemos, menos gente.»; con entrada: «…tenemos entrada a las 9:00, así que llega a las 8:30.»).
 *  · Filas, solo lo que la frase no dice y falta o preocupa: «Aún no tienes la reserva de La Graciosa» con [Añadir tu reserva] (RESERVAS en esa excursión), el puerto del ferry, otra entrada con turno, el viento o las nubes.
 *  · Los consejos de mañana (`consejosDelDia`): lo obligatorio, el tiempo de mañana y los sitios del día. Sin nada nuevo, sin filas.
 * Al tocarla: DÍAS, abierto en mañana. Si un dato no existe, su línea no sale.
 */
const TINTA_LUZ = '#2C2438'
const TEXTO_LUZ = '#4A4058'
const TEJA_LUZ = '#9A5A52'
const CIRCULO_LUZ = 'linear-gradient(135deg,#FFE3D0,#F4B9A6 60%,#E39A8E)'
const ESTILOS_LUZ = `@keyframes mlRise{0%,100%{transform:translateY(0);opacity:.9}50%{transform:translateY(-4px);opacity:1}}
@media (prefers-reduced-motion: reduce){[data-manana-sol]{animation:none!important}}`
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
  // (V94a, guía §2.5) El día de la vuelta: con paradas antes del vuelo, cuál da tiempo a ver; sin paradas, la despedida (nunca «Vamos a aprovecharlo»). Con otro medio no se dice «aeropuerto».
  const vuelo = tripModes(route).departure === 'avion' && route.departureFlightTime ? horaCorta(route.departureFlightTime) : null
  const diaEnteroAntes = Boolean(vuelo) && (minutosDe(route.departureFlightTime ?? null) ?? 0) >= 20 * 60 && (dia ? numberedStopsOf(dia).filter((x) => !x.saltada).length >= 3 : false)
  const casoDeLaVuelta: CasoDeManana = diaEnteroAntes
    ? { caso: 'ultimo' }
    : { caso: 'vuelta', primera: manana.primeraParada ? elSitio(manana.primeraParada) : null, vuelo, destino: nombreDelDestino }
  const caso: CasoDeManana | null = manana.reservaPrimera
    ? { caso: 'reserva', sitio: manana.reservaPrimera.quien, hora: manana.reservaPrimera.hora, llegada: manana.reservaPrimera.llegada }
    : manana.esExcursion
      ? { caso: 'excursion', lugar, hora: manana.salida?.hora ?? null, madruga: (manana.salida?.minutos ?? 24 * 60) < 10 * 60 }
      : manana.esVuelta
        ? casoDeLaVuelta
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

  // (V93d, ML3) El día de la vuelta sin paradas: ni filas ni consejos, solo la frase.
  const soloDespedida = manana.esVuelta && !manana.esExcursion && !manana.primeraParada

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
      <style>{ESTILOS_LUZ}</style>
      <div data-manana-luz className="relative overflow-hidden" style={{ borderRadius: 30, background: 'linear-gradient(180deg,#D9E6F4 0%,#EADFF0 30%,#F8DCDC 62%,#FCE6CC 100%)', border: '1px solid rgba(255,255,255,.8)', boxShadow: '0 22px 34px -22px rgba(120,80,100,.5)' }}>
        {/* El sol que sube y la bruma de abajo: son adorno (sin sonido; quietos con «reducir movimiento»). */}
        <span aria-hidden="true" data-manana-sol className="pointer-events-none absolute rounded-full" style={{ right: -50, top: -60, width: 220, height: 220, background: 'radial-gradient(circle,rgba(255,250,240,1) 0%,rgba(255,214,190,.7) 34%,rgba(255,190,200,.25) 56%,transparent 70%)', animation: 'mlRise 5s ease-in-out infinite' }} />
        <span aria-hidden="true" className="pointer-events-none absolute" style={{ left: -30, right: -30, bottom: -40, height: 90, borderRadius: '50%', background: 'rgba(255,255,255,.45)', filter: 'blur(14px)' }} />
        <div className="relative flex flex-col gap-3 p-5" style={{ color: TINTA_LUZ }}>
          <span className="flex items-center gap-2" style={{ font: "600 11px 'Geist Mono',monospace", letterSpacing: '.2em', color: TEJA_LUZ, textTransform: 'uppercase' }}>
            <span aria-hidden="true" className="h-[7px] w-[7px] rounded-full" style={{ background: '#E2907E' }} />
            Mañana
          </span>
          <b data-hoy-manana-titulo style={{ font: "400 32px/1.08 'Instrument Serif',serif", textWrap: 'balance' as never }}>
            {cuando} · {manana.titulo}
          </b>
          {frase && (
            <span data-hoy-manana-frase style={{ font: "500 15px/1.4 'Geist'", color: TEXTO_LUZ, textWrap: 'pretty' as never }}>
              {frase}
            </span>
          )}
          {filas.length > 0 && !soloDespedida && (
            <div data-hoy-manana-lineas className="flex flex-col rounded-[20px] px-3.5" style={{ background: 'rgba(255,255,255,.62)', border: '1px solid rgba(255,255,255,.9)' }}>
              {filas.map((f, i) => (
                <span key={f.clave} data-hoy-manana-linea={f.clave} {...(f.clave === 'sales' ? { 'data-hoy-manana-sales': '' } : f.clave === 'reserva' ? { 'data-hoy-manana-reserva': '' } : {})} className="flex items-center gap-3 py-3 text-[14px] font-medium leading-[1.35]" style={i > 0 ? { borderTop: '1px solid rgba(154,90,82,.16)' } : undefined}>
                  <span aria-hidden="true" className="flex h-[42px] w-[42px] flex-none items-center justify-center rounded-full" style={{ background: CIRCULO_LUZ, color: '#6A2F34', border: '1.5px solid rgba(255,255,255,.9)', boxShadow: '0 6px 10px -6px rgba(160,70,70,.5)' }}>
                    {f.icono === 'viento' || f.icono === 'lluvia' || f.icono === 'nubes' ? <IconoRuta d={ICONO_TIEMPO[f.icono]} size={22} grosor={1.8} /> : <Icono nombre={f.icono} size={22} grosor={1.8} />}
                  </span>
                  <span className="min-w-0 flex-1">{f.texto}</span>
                </span>
              ))}
            </div>
          )}
          {!soloDespedida && <BloqueDeConsejos consejos={consejos} cuando="mañana" tono="luz" />}
          {manana.anadirReserva && (
            <button type="button" onClick={anadirReserva} data-hoy-manana-anadir-reserva className="flex h-12 items-center justify-center gap-1.5 rounded-2xl text-[14px] font-bold" style={BOTON_CLARO}>
              <Icono nombre="anadir" size={15} grosor={2.2} />
              Añadir tu reserva
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

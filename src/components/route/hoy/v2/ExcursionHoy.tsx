import { useDirecta } from '../../reservas/excursionDirecta'
import { useSubirPapelDeReserva } from '../../reservas/useSubirPapelDeReserva'
import { alTerminarLaExcursion, excursionHechaDe } from '../../../../lib/excursionesHechas'
import { Suspense, lazy, useEffect, useMemo, useState, type CSSProperties, type ReactNode, useRef } from 'react'
import type { DayPlan, Coordinates, Route, Stop } from '../../../../lib/types'
import { useRouteStore } from '../../../../store/useRouteStore'
import { useSyncStore } from '../../../../store/useSyncStore'
import { useReservasFocusStore, type BloqueReservasId } from '../../../../store/useReservasFocusStore'
import { excursionReservationOf, viewedExcursion } from '../../../../lib/dayInterruptor'
import { dateOfDay, excursionDeUnDia, type Reservation } from '../../../../lib/bookings'
import { nombreDeLaExcursion, unidasAUnaExcursion, filasDeBilletes, horaSinCero, indiceDeLaVuelta } from '../../../../lib/reservasUnidas'
import { trayectoDeLaReservaExtra, type ReservaExtra } from '../../../../lib/reservasExtra'
import { useDestinationExcursions } from '../../../../lib/destinationExcursions'
import { salidaSinAlojamiento } from '../../../../lib/salidaSinAlojamiento'
import { fechaCorta } from '../../../../lib/nombreDeDia'
import { openTicketShop } from '../../reservas/EntradaCard'
import { IconoDeDocumento } from '../../reservas/BotonesDeReserva'
import { CodigoPantallaCompleta } from '../../reservas/TarjetaBillete'
import { useExcursionesCompletas } from '../../../../lib/excursionesDatos'
import { excursionConCodigo } from '../../../../store/useBilleteStore'
import { useBilletesDeExcursiones } from '../../../../hooks/useBilleteExcursion'
import { formatWeekdayAbbrEs } from '../../../../lib/dateRange'
import { enlaceComoLlegarAlojamiento } from '../../../../lib/direccionAlojamiento'
import { haversineMeters } from '../../../../lib/distanceMock'
import { marcarDicho, yaDicho } from '../../../../lib/avisosUnaVez'
import { logrosActivos } from '../../../../lib/logros'
import { useFichaDeSitio } from '../../../../lib/historia'
import { abrirAvisoPase } from '../../../../lib/avisoPase'
import { usePaseEstado } from '../../../../lib/paseEstado'
import { segunGrupo } from '../../../../lib/viajaEnGrupo'
import {
  ESTADO_VACIO,
  avisoDelUltimo,
  cajasDeLaForma,
  cajasOrganizada,
  cajasPorTuCuenta,
  formaDeLaExcursion,
  NOMBRE_DE_FORMA,
  formasDelLugar,
  type FormaDeIr,
  type IdeaDeExcursion,
  gpsEnElDestino,
  leerDatosHoyDeExcursion,
  leerDiaEscritoDeExcursion,
  leerLugarDeUnaExcursion,
  type LugarDeExcursion,
  modoDeLaExcursion,
  pasosDeLaExcursion,
  type CajaDeExcursion,
  type DatosHoyDeExcursion,
  type DiaEscritoDeExcursion,
  type EstadoDeExcursion,
  type MedioDeExcursion,
  type PasoDeExcursion,
} from '../../../../lib/excursionHoy'
import { Icono } from '../../../ui/Icono'
import { ImagenConFundido } from '../../../ui/ImagenConFundido'
import { BOTON_CLARO, BOTON_ORO } from '../../../ui/botonesOro'
import { HojaDeHora } from '../../../ui/HojaDeHora'
import { fotoDeParada } from '../../../logros/visto/VistoFlujo'
import { BOTON_VERDE } from '../piezas'
import { BarraDeHistoria, BloqueDePedazos, BotonIcono, CajaDeParada, TARJETA_PARADA } from './ParadaHoy'
import { CabeceraDeTrayecto, FilaDeBilleteHoy, columnas } from './TarjetaDeTransporteHoy'
import { BloqueDeConsejos, useConsejos } from './ConsejosDelDia'
import { AvisoDeHoy, D_AVISO, FilaDeAviso, ZonaDeAvisos } from './AvisosHoy'
import { emblemaDeParada, piezaDeParada, usePedazosDeParada } from './usePedazosDeParada'
import { useHistoriaDeParada } from './useHistoriaDeParada'
import { FichaCompletaDeHoy } from './BloquesHoy'
import { IdeasYPendientesHoy } from './IdeasYPendientesHoy'
import { marcarUsoDelDia } from '../../../../lib/usoDelDiaDePrueba'

/**
 * (V80, apartados 1 a 3; Design «Día de excursión en HOY», EX1 a EX6) EL DÍA DE EXCURSIÓN EN HOY, PASO A PASO.
 *  · Por tu cuenta (ferry, tren, bus o coche): la tarjeta de la excursión como la de la llegada (foto, «EXCURSIÓN · VIE 27», las cajas SALIDA / FERRY (TREN) / VUELTA), los consejos (con X) y los PASOS, cada uno su tarjeta,
 *    sacados de los datos del día (`partes`) y de los billetes: coche hasta la salida · transporte de ida · «Tu tiempo en…» (ideas, no órdenes, sin [He terminado]) · transporte de vuelta · «Vuelta a tu alojamiento».
 *    El paso de ahora lleva su botón ([Cómo llegar] / [Ya he llegado]; en un ferry o tren, [He embarcado]). El aviso rojo del último barco o tren, desde 1 h 30 antes (`FilaDeAviso`).
 *  · Organizada (una empresa): la tarjeta con las cajas RECOGIDA, DURACIÓN y TRANSPORTE (de la ficha del operador o de la reserva; si no se sabe, la caja no sale), la reserva con su QR, los consejos, «Aquí ganas X pedazos» (la pieza
 *    de la parada), qué ver / escuchar / cámara (solo con contenido) y [He terminado] de punta a punta. Sin [Necesito más tiempo] ni «Saltar parada».
 * HOY y RESERVAS, los mismos datos: la hora, el puerto y el billete salen de la reserva guardada; aquí solo se guarda (en el móvil) lo que se ha hecho hoy: [Ya he llegado], [He embarcado], la hora que se cambió y [He terminado].
 * Consultas a Supabase: ninguna (archivos del destino y el móvil). `/api/place-detail` y `/api/logros/cerca` los pregunta la tarjeta de la parada igual: una vez por sitio y viaje.
 */

/* ── Lo guardado hoy, en el móvil (por viaje y día) ── */
type Guardado = EstadoDeExcursion & { terminada: boolean }
const VACIO: Guardado = { ...ESTADO_VACIO, terminada: false }
const claveDe = (rutaId: string, dateIso: string) => `jutrip:excursion-hoy:${rutaId}:${dateIso}`
const MEMORIA = new Map<string, Guardado>()
function leer(rutaId: string, dateIso: string): Guardado {
  const k = claveDe(rutaId, dateIso)
  try {
    const t = window.localStorage.getItem(k)
    return t ? { ...VACIO, ...(JSON.parse(t) as Partial<Guardado>) } : VACIO
  } catch {
    /* sin almacenamiento: vale la memoria de esta sesión */
  }
  return MEMORIA.get(k) ?? VACIO
}
function useGuardado(rutaId: string, dateIso: string): [Guardado, (p: Partial<Guardado>) => void] {
  const [g, setG] = useState<Guardado>(() => leer(rutaId, dateIso))
  useEffect(() => setG(leer(rutaId, dateIso)), [rutaId, dateIso])
  const poner = (p: Partial<Guardado>) =>
    setG((antes) => {
      const nuevo = { ...antes, ...p }
      MEMORIA.set(claveDe(rutaId, dateIso), nuevo)
      try {
        window.localStorage.setItem(claveDe(rutaId, dateIso), JSON.stringify(nuevo))
      } catch {
        /* solo la memoria */
      }
      return nuevo
    })
  return [g, poner]
}

export interface DatosCargados { cargado: boolean; hoy: DatosHoyDeExcursion | null; dia: DiaEscritoDeExcursion | null; lugarId: string | null; lugar: LugarDeExcursion | null; hermanas: string[] }
/** Los datos de HOY de la excursión y su día escrito (archivos del destino, en un trozo aparte). `cargado` false mientras llegan. */
export function useDatosDeExcursion(destino: string, excursionId: string | null, diaEscritoId: string | null | undefined): DatosCargados {
  const [d, setD] = useState<DatosCargados & { clave: string }>({ cargado: false, hoy: null, dia: null, lugarId: null, lugar: null, hermanas: [], clave: '' })
  const clave = `${destino}|${excursionId}|${diaEscritoId}`
  useEffect(() => {
    let vivo = true
    void (async () => {
      const hoy = await leerDatosHoyDeExcursion(destino, excursionId)
      const dia = await leerDiaEscritoDeExcursion(destino, hoy?.dia_escrito ?? diaEscritoId)
      const l = await leerLugarDeUnaExcursion(destino, excursionId)
      if (vivo) setD({ cargado: true, hoy, dia, ...l, clave })
    })()
    return () => {
      vivo = false
    }
  }, [clave]) // eslint-disable-line react-hooks/exhaustive-deps
  return d.clave === clave ? d : { cargado: false, hoy: null, dia: null, lugarId: null, lugar: null, hermanas: [] }
}

const TINTA = '#1C2230'
const ORO_TEXTO = '#8E6820'
const TARJETA_DE_PASO: CSSProperties = { background: '#FFFDF8', border: '1px solid rgba(28,34,48,.07)', boxShadow: '0 12px 22px -18px rgba(28,34,48,.4)' }
const OJO_MONO: CSSProperties = { font: "600 10px 'Geist Mono',monospace", letterSpacing: '.14em', textTransform: 'uppercase' }

const ICONO_DE_PASO: Record<PasoDeExcursion['tipo'], Parameters<typeof Icono>[0]['nombre']> = { salida: 'coche', ida: 'barco', tiempo: 'arena', vuelta: 'barco', casa: 'casa' }

/** Un paso: su círculo (✓ verde si ya está hecho), «PASO 1 · AHORA», el título y lo que lleva dentro. El de ahora, con borde dorado; el hecho, apagado. */
function TarjetaDePaso({ paso, medio, children, derecha, subFijo }: { paso: PasoDeExcursion; medio: MedioDeExcursion; children?: ReactNode; /** (V89) El icono del billete a la derecha de la línea del paso. */ derecha?: ReactNode; /** (V89) La línea gris de debajo del título («Falta tu billete»); en un paso de transporte sustituye al `sub`. */ subFijo?: string }) {
  const icono = paso.tipo === 'ida' || paso.tipo === 'vuelta' ? (medio === 'tren' ? 'tren' : medio === 'autobus' ? 'bus' : 'barco') : ICONO_DE_PASO[paso.tipo]
  const estilo: CSSProperties = paso.ahora ? { ...TARJETA_DE_PASO, border: '1.5px solid rgba(181,138,46,.75)', boxShadow: '0 16px 26px -20px rgba(110,80,24,.7)' } : paso.hecho ? { background: '#F6F0E2', border: '1px solid rgba(28,34,48,.05)' } : TARJETA_DE_PASO
  return (
    <div data-hoy-paso={paso.tipo} data-hoy-paso-numero={paso.numero} data-hoy-paso-estado={paso.hecho ? 'hecho' : paso.ahora ? 'ahora' : 'luego'} className="flex flex-none flex-col gap-3 rounded-[22px] p-3.5" style={estilo}>
      <div className="flex items-center gap-3">
        <span aria-hidden="true" data-hoy-paso-icono className="flex h-10 w-10 flex-none items-center justify-center rounded-full" style={paso.hecho ? { background: '#4E9A66', color: '#fff' } : { background: TINTA, color: '#F3D88F' }}>
          <Icono nombre={paso.hecho ? 'hecho' : icono} size={19} grosor={paso.hecho ? 2.4 : 1.8} />
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span data-hoy-paso-etiqueta style={{ ...OJO_MONO, color: paso.ahora ? '#8E6820' : 'rgba(28,34,48,.4)' }}>
            PASO {paso.numero}
            {paso.ahora ? ' · AHORA' : ''}
          </span>
          <span data-hoy-paso-titulo className="[overflow-wrap:anywhere] text-[17px] font-bold leading-[1.2]" style={{ color: paso.hecho ? 'rgba(28,34,48,.55)' : TINTA }}>
            {paso.titulo}
          </span>
          {subFijo ? (
            <span data-hoy-paso-sub-linea className="text-[12.5px] font-medium" style={{ color: 'rgba(28,34,48,.55)' }}>
              {subFijo}
            </span>
          ) : null}
        </span>
        {derecha}
      </div>
      {paso.sub && (
        <span data-hoy-paso-sub className="text-[13.5px] leading-[1.35]" style={{ color: paso.hecho ? 'rgba(28,34,48,.45)' : 'rgba(28,34,48,.65)' }}>
          {paso.sub}
        </span>
      )}
      {children}
    </div>
  )
}

const BotonLink = ({ href, children, datos, flex = 1 }: { href: string; children: ReactNode; datos?: string; flex?: number }) => (
  <a href={href} target="_blank" rel="noopener noreferrer" {...(datos ? { [datos]: '' } : {})} className="flex h-[52px] min-w-0 items-center justify-center gap-1.5 rounded-2xl px-2 text-center text-[13.5px] font-bold leading-[1.15] no-underline" style={{ ...BOTON_ORO, flex }}>
    <Icono nombre="comoIr" size={16} grosor={2} />
    {children}
  </a>
)

/** Los botones de contenido del sitio (Qué ver, Escuchar, Hacer foto), SOLO los que tienen algo detrás (nunca un botón que no hace nada, V69); en la organizada, antes, «Aquí ganas X pedazos». */
function ContenidoDelSitio({ route, day, dateIso, nombre, coords, id, conPedazos, bloqueSinApp = true }: { route: Route; day: DayPlan; dateIso: string; nombre: string; coords: Coordinates | null; id: string; conPedazos: boolean; /** (V89, EX13) La cámara con su frase cuando el lugar aún no está en la app (solo en «Tu tiempo en…» de una excursión por libre; en la organizada, EX10, no sale). */ bloqueSinApp?: boolean }) {
  const parada = useMemo(() => ({ id: `excursion:${id}`, name: nombre, coordinates: coords ?? { lat: 0, lng: 0 } }) as unknown as Stop, [id, nombre, coords?.lat, coords?.lng]) // eslint-disable-line react-hooks/exhaustive-deps
  const tripId = useSyncStore((s) => s.activeTripId) ?? route.id
  const ficha = useFichaDeSitio(route.destination, nombre)
  const historia = useHistoriaDeParada(route.destination, parada)
  const pedazos = usePedazosDeParada(tripId, parada, true)
  const pieza = piezaDeParada(tripId, parada.id)
  const [fichaAbierta, setFichaAbierta] = useState(false)
  const queVer = (ficha?.what_to_see?.length ?? 0) > 0
  const camara = logrosActivos() && (pedazos.length > 0 || Boolean(emblemaDeParada(tripId, parada)))
  const alEscuchar = () => {
    if (historia.candado) abrirAvisoPase('escuchar_historia', { destino: route.destination })
    else if (historia.estado === 'parado') historia.escuchar()
    else if (historia.estado === 'hablando') historia.pausar()
    else historia.seguir()
  }
  const hacerFoto = () => fotoDeParada({ tripId: route.id, dayId: day.id, dayNumber: day.dayNumber, stopId: parada.id, nombre }, 'pedazo')
  const hayBotones = queVer || historia.hay || camara
  // (V89, EX13) Un lugar que aún no está en la app: sin qué ver ni escuchar, y la cámara DENTRO del bloque con su frase.
  const sinContenido = !queVer && !historia.hay && pedazos.length === 0 && !emblemaDeParada(tripId, parada)
  return (
    <>
      {conPedazos && pedazos.length > 0 && <BloqueDePedazos pedazos={pedazos} pieza={pieza} />}
      {historia.hay && !historia.candado && historia.estado !== 'parado' && <BarraDeHistoria h={historia} />}
      {bloqueSinApp && sinContenido && logrosActivos() && (
        <div data-hoy-lugar-sin-app className="flex flex-col gap-2.5 rounded-[16px] p-3" style={{ background: '#FBF3E2', border: '1px solid rgba(181,138,46,.4)' }}>
          <button type="button" onClick={hacerFoto} data-hoy-excursion-camara aria-label="Haz tu foto" className="flex h-11 items-center justify-center rounded-xl" style={BOTON_CLARO}>
            <Icono nombre="camara" size={19} grosor={1.8} />
          </button>
          <span className="text-center text-[13px] leading-[1.35]" style={{ color: 'rgba(28,34,48,.65)' }}>Tus fotos de hoy cuentan: cuando {nombre} llegue a Jutrip, te darán sus recompensas.</span>
        </div>
      )}
      {hayBotones && (
        <div data-hoy-excursion-botones className="flex gap-[9px]">
          {queVer && <BotonIcono icono="ojo" etiqueta={`Qué ver en ${nombre}`} dato="que-vas-a-ver" texto="Qué ver" onClick={() => setFichaAbierta(true)} />}
          {historia.hay && <BotonIcono icono={historia.estado === 'hablando' ? 'pausa' : 'altavoz'} etiqueta={historia.estado === 'parado' ? 'Escuchar historia' : historia.estado === 'hablando' ? 'Pausar la historia' : 'Seguir con la historia'} dato="escuchar" texto={historia.estado === 'hablando' ? 'Pausar historia' : 'Escuchar historia'} candado={historia.candado} sonando={!historia.candado && historia.estado !== 'parado'} onClick={alEscuchar} />}
          {camara && <BotonIcono icono="camara" etiqueta="Haz tu foto" dato="haz-tu-foto" texto="Hacer foto" oro onClick={hacerFoto} />}
        </div>
      )}
      {fichaAbierta && <FichaCompletaDeHoy route={route} day={day} dateIso={dateIso} parada={parada} onCerrar={() => setFichaAbierta(false)} />}
    </>
  )
}

/** Una idea de «Tu tiempo en…»: foto pequeña (si hay; si no, el color de la tarjeta), nombre, una línea y [Cómo llegar]. */
function FilaDeIdea({ idea, foto }: { idea: { nombre: string; sub?: string; buscar: string }; foto?: string | null }) {
  const enlace = enlaceComoLlegarAlojamiento(idea.buscar)
  return (
    <div data-hoy-idea-excursion className="flex items-center gap-3 rounded-[16px] py-2 pl-2 pr-2" style={{ background: '#FBF3E2', border: '1px solid rgba(181,138,46,.4)' }}>
      <span aria-hidden="true" className="relative h-11 w-11 flex-none overflow-hidden rounded-[12px]" style={{ background: 'linear-gradient(160deg,#BFE0D8,#5E9FB0)' }}>
        {foto && <ImagenConFundido src={foto} fondo="#5E9FB0" loading="lazy" alt="" />}
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-px">
        <span data-hoy-idea-nombre className="text-[14.5px] font-bold leading-[1.2]" style={{ color: TINTA }}>{idea.nombre}</span>
        {idea.sub && <span className="text-[12px]" style={{ color: 'rgba(28,34,48,.6)' }}>{idea.sub}</span>}
      </span>
      {enlace && (
        <a href={enlace} target="_blank" rel="noopener noreferrer" data-hoy-idea-como-llegar className="flex h-9 flex-none items-center gap-1.5 whitespace-nowrap rounded-xl px-3 text-[12.5px] font-bold no-underline" style={BOTON_CLARO}>
          <Icono nombre="comoIr" size={14} grosor={2} />
          Cómo llegar
        </a>
      )}
    </div>
  )
}

const dateIsoDe = (route: Route, day: DayPlan, dateIso: string): string => dateIso || route.answers.dateRange?.start || String(day.id)

export interface PropsExcursionHoy {
  route: Route
  day: DayPlan
  dateIso: string
  /** El GPS en crudo (la excursión lo mira para saber si ya estás en la isla, en la ciudad…). */
  ubicacion: Coordinates | null
  ahoraMin: number
  enCoche: boolean
  /** Desde dónde se cuentan los minutos de «al volver»: el GPS útil o el alojamiento. */
  desde: Coordinates | null
  /** (V80, apartado 4) El enlace «¿Se ha cancelado la excursión?», al final de la tarjeta. */
  pieDeTarjeta?: ReactNode
  datos: DatosCargados
}

/** (V89) Radio para decir «está en el puerto / la estación de salida»: dentro de la estación (no el barrio: un hotel junto a Termini no cuenta). */
const RADIO_DE_SALIDA_M = 400
/** La forma cuyo punto de salida (puerto o estación con coordenadas en los datos) tiene el GPS al lado; null si ninguna. */
export function formaConElGpsEnLaSalida(ubicacion: Coordinates | null, lugar: LugarDeExcursion | null, puerto: { lat: number; lng: number } | null | undefined): FormaDeIr | null {
  if (!ubicacion) return null
  const cerca = (p: { lat?: number; lng?: number } | null | undefined) => p?.lat != null && p?.lng != null && haversineMeters(ubicacion, { lat: p.lat, lng: p.lng }) <= RADIO_DE_SALIDA_M
  for (const f of ['tren', 'autobus', 'barco'] as const) {
    if (cerca(lugar?.[f]?.salida)) return f
  }
  if (cerca(puerto)) return 'barco'
  return null
}

export function ExcursionHoy({ route, day, dateIso: dateIsoIn, ubicacion, ahoraMin, enCoche, desde, pieDeTarjeta, datos }: PropsExcursionHoy) {
  const dateIso = dateIsoDe(route, day, dateIsoIn)
  const reservations = useRouteStore((s) => s.reservations)
  const base = viewedExcursion(day) ?? excursionDeUnDia(day)
  const [excursion] = useExcursionesCompletas(base ? [base] : [])
  const reservation = excursionReservationOf(route, reservations, day)
  const unidas = excursion ? unidasAUnaExcursion(reservations, excursion.id) : []
  const { hoy, dia, lugar, lugarId } = datos
  const gps = gpsEnElDestino(ubicacion, hoy?.destino)
  // (V89) La forma de ir: un billete unido manda; luego lo que eligió el viajero (en la cuenta); luego el GPS (sin molestar); luego «Con una excursión».
  const elegida = lugarId ? (route.excursionesComoVas?.[lugarId] ?? null) : null
  const { forma, porGps } = formaDeLaExcursion({ unidas, elegida, lugar, gps, gpsEnSalidaDe: formaConElGpsEnLaSalida(ubicacion, lugar, hoy?.puerto) })
  const modo = modoDeLaExcursion({ reserva: reservation, unidas, forma })
  const nombre = hoy?.nombre ?? lugar?.nombre ?? (excursion ? nombreDeLaExcursion(excursion) : null) ?? day.curatedTitle?.replace(/\s*\(.*$/, '') ?? `Excursión desde ${day.city}`
  const foto = excursion?.photoUrlBig ?? excursion?.photoUrl ?? null
  const ojo = `${formatWeekdayAbbrEs(dateIso).toUpperCase()} ${Number(dateIso.slice(8, 10))}`
  const [guardado, poner] = useGuardado(route.id, dateIso)
  const consejos = useConsejos(route.destination, [day.diaEscritoId, excursion?.id], [day.curatedTitle, excursion?.title])
  const [consejosCerrados, setConsejosCerrados] = useState(() => yaDicho(route.id, dateIso, 'consejos-excursion'))
  const cerrarConsejos = () => {
    marcarDicho(route.id, dateIso, 'consejos-excursion')
    setConsejosCerrados(true)
  }
  const bloqueConsejos = consejos.length > 0 && !consejosCerrados ? <BloqueDeConsejos consejos={consejos} cuando="la excursión" tono="claro" onCerrar={cerrarConsejos} /> : null
  const imprescindibles = hoy?.ideas?.length ? hoy.ideas : (lugar?.imprescindibles ?? [])

  if (modo === 'organizada' && reservation) {
    return <ExcursionOrganizada {...{ route, day, dateIso, ojo, nombre, foto, excursion, reservation, bloqueConsejos, guardado, poner, pieDeTarjeta, desde, enCoche, ahoraMin, imprescindibles }} />
  }
  if (forma === 'excursion' || forma === 'coche') {
    return <ExcursionEligiendo {...{ route, day, dateIso, ojo, nombre, foto, excursion, lugar, lugarId, forma, bloqueConsejos, pieDeTarjeta, datos, unidas }} />
  }
  return <ExcursionPorTuCuenta {...{ route, day, dateIso, ojo, nombre, foto, excursion, unidas, hoy, dia, lugar, lugarId, forma, porGps, bloqueConsejos, guardado, poner, pieDeTarjeta, desde, enCoche, ahoraMin, ubicacion, datos }} />
}

/* ═══════════════ «¿CÓMO VAS A…?» (EX14): lo que se ve mientras no hay nada guardado ═══════════════ */
const ICONO_DE_FORMA: Record<FormaDeIr, Parameters<typeof Icono>[0]['nombre']> = { tren: 'tren', autobus: 'bus', coche: 'coche', barco: 'barco', excursion: 'bolsa' }
const HojaReservaExtraPerezosa = lazy(() => import('../../reservas/HojaReservaExtra'))

/** Los tours de ese lugar (los que ya propone la app) para reservar, con su enlace y SIN nombre de empresa en ningún texto. */
function ToursDelLugar({ route, hermanas }: { route: Route; hermanas: string[] }) {
  const info = useDestinationExcursions(route.destination)
  const tours = info.excursions.filter((e) => hermanas.includes(e.id))
  if (tours.length === 0) return null
  return (
    <div data-hoy-tours-del-lugar className="flex flex-col gap-2">
      <span style={{ ...OJO_MONO, color: 'rgba(28,34,48,.55)' }}>Para reservar</span>
      {tours.map((e) => {
        const href = e.page?.affiliateUrl ?? e.bookUrl ?? null
        return (
          <div key={e.id} data-hoy-tour={e.id} className="flex items-center gap-3 rounded-[16px] py-2 pl-2 pr-2" style={{ background: '#FBF3E2', border: '1px solid rgba(181,138,46,.4)' }}>
            <span aria-hidden="true" className="relative h-11 w-11 flex-none overflow-hidden rounded-[12px]" style={{ background: 'linear-gradient(160deg,#BFE0D8,#5E9FB0)' }}>
              {(e.photoUrl || e.photoUrlBig) && <ImagenConFundido src={(e.photoUrl || e.photoUrlBig) as string} fondo="#5E9FB0" loading="lazy" alt="" />}
            </span>
            <span className="flex min-w-0 flex-1 flex-col gap-px">
              <span className="text-[14px] font-bold leading-[1.2] [overflow-wrap:anywhere]" style={{ color: TINTA }}>{e.title}</span>
                          </span>
            {href && (
              <button type="button" onClick={() => openTicketShop(href, 'Abriendo…')} data-hoy-tour-ver className="flex h-9 flex-none items-center whitespace-nowrap rounded-xl px-3 text-[12.5px] font-bold" style={BOTON_CLARO}>
                Ver
              </button>
            )}
          </div>
        )
      })}
    </div>
  )
}

/** La tarjeta «¿Cómo vas a Pompeya?»: los iconos para elegir (solo los que existen para ese lugar), y debajo lo de esa forma. Lo elegido se guarda en la cuenta, por lugar. */
function TarjetaComoVas({ route, day, dateIso, excursion, nombre, lugar, lugarId, forma, unidas, hermanas, conBillete }: { route: Route; day: DayPlan; dateIso: string; excursion: ExcursionDelDia; nombre: string; lugar: LugarDeExcursion | null; lugarId: string | null; forma: FormaDeIr; unidas: ReservaExtra[]; hermanas: string[]; /** Para esa forma hay un billete que añadir (tren, autobús, ferry) y aún no se está en el lugar. */ conBillete: boolean }) {
  const formas = formasDelLugar(lugar)
  const [hoja, setHoja] = useState(false)
  // (V132h §1) [Añadir tu billete] abre los archivos; al elegir, la hoja con el papel ya puesto.
  const elegirBillete = useRef<HTMLInputElement>(null)
  const [papelElegido, setPapelElegido] = useState<File | null>(null)
  const datosForma = forma === 'excursion' || forma === 'coche' ? null : (lugar?.[forma] ?? null)
  const tramos = datosForma?.tramos ?? []
  // (V133b §3) La hoja de esa excursión, directa; si aún no hay ninguna elegida, a RESERVAS.
  const aReservas = () => {
    if (excursion) return useDirecta.getState().abrir(excursion, day.id)
    useRouteStore.getState().setMode('bookings')
    useReservasFocusStore.getState().pedir('excursiones' as BloqueReservasId)
  }
  const elegir = (f: FormaDeIr) => {
    if (lugarId) useRouteStore.getState().setComoVas(lugarId, f)
  }
  const nombreDeLaForma = NOMBRE_DE_FORMA[forma]
  const tipoDeReserva = forma === 'tren' ? 'tren' : forma === 'autobus' ? 'bus' : 'ferry'
  const enlaceCoche = datosCocheEnlace(route, lugar, nombre)
  return (
    <div data-hoy-como-vas data-hoy-como-vas-forma={forma} className="flex-none rounded-[28px] p-3.5" style={{ background: '#FFFDF8', border: '1.5px solid rgba(181,138,46,.7)', boxShadow: '0 14px 24px -18px rgba(110,80,24,.6)' }}>
      <span data-hoy-como-vas-titulo style={{ font: "400 26px/1.1 'Instrument Serif',serif", color: TINTA }}>¿Cómo vas a {nombre}?</span>
      {formas.length > 1 && (
        <div data-hoy-como-vas-iconos className="mt-3 grid gap-2" style={{ gridTemplateColumns: `repeat(${formas.length}, minmax(0, 1fr))` }}>
          {formas.map((f) => {
            const marcada = f === forma
            return (
              <button key={f} type="button" onClick={() => elegir(f)} aria-pressed={marcada} data-hoy-forma={f} data-marcada={marcada ? '1' : '0'} className="flex min-h-[68px] flex-col items-center justify-center gap-1.5 rounded-2xl px-1 py-2 text-center text-[12.5px] font-bold leading-[1.1]" style={marcada ? { background: TINTA, color: '#F3D88F', border: '1.5px solid ' + TINTA } : { background: '#FFFDF8', color: TINTA, border: '1px solid rgba(28,34,48,.14)' }}>
                <Icono nombre={ICONO_DE_FORMA[f]} size={20} grosor={1.8} />
                <span>{NOMBRE_DE_FORMA[f]}{marcada ? ' ✓' : ''}</span>
              </button>
            )
          })}
        </div>
      )}
      <div className="mt-3 flex flex-col gap-3">
        {forma === 'excursion' && (
          <>
            <div data-hoy-sin-reserva className="flex flex-col gap-2.5 rounded-[18px] p-3" style={{ border: '1.5px dashed rgba(181,138,46,.6)', background: '#FFFDF8' }}>
              <span className="text-[14px] font-bold" style={{ color: TINTA }}>{segunGrupo('Aún no tenéis', 'Aún no tienes')} la reserva de la excursión</span>
              <button type="button" onClick={aReservas} data-hoy-anadir-reserva className="flex h-[46px] items-center justify-center gap-2 rounded-2xl text-[14.5px] font-bold" style={BOTON_ORO}>
                <Icono nombre="anadir" size={16} grosor={2.2} />
                Añadir tu reserva
              </button>
            </div>
            <ToursDelLugar route={route} hermanas={hermanas} />
          </>
        )}
        {forma === 'coche' && enlaceCoche && (
          <a href={enlaceCoche} target="_blank" rel="noopener noreferrer" data-hoy-como-llegar-coche className="flex h-[52px] items-center justify-center gap-2 rounded-2xl text-[14.5px] font-bold no-underline" style={BOTON_ORO}>
            <Icono nombre="comoIr" size={16} grosor={2} />
            Cómo llegar
          </a>
        )}
        {conBillete && datosForma && (
          <div data-hoy-sin-billete className="flex flex-col gap-2.5 rounded-[18px] p-3" style={{ border: '1.5px dashed rgba(181,138,46,.6)', background: '#FFFDF8' }}>
            <span className="text-[14px] font-bold" style={{ color: TINTA }}>{segunGrupo('Aún no tenéis', 'Aún no tienes')} el billete{forma === 'barco' ? ' del ferry' : ''}</span>
            {tramos.length > 1 && (
              <ul data-hoy-tramos className="m-0 flex list-none flex-col gap-0.5 p-0 text-[12.5px]" style={{ color: 'rgba(28,34,48,.65)' }}>
                {tramos.map((t, i) => (
                  <li key={t.titulo}>Tramo {i + 1} · {t.titulo}</li>
                ))}
              </ul>
            )}
            <input ref={elegirBillete} type="file" accept="application/pdf,image/*" hidden data-hoy-billete-archivo onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) { setPapelElegido(f); setHoja(true) } }} />
            <button type="button" onClick={() => elegirBillete.current?.click()} data-hoy-anadir-billete className="flex h-[46px] items-center justify-center gap-2 rounded-2xl text-[14.5px] font-bold" style={BOTON_ORO}>
              <Icono nombre="anadir" size={16} grosor={2.2} />
              Añadir tu billete
            </button>
          </div>
        )}
      </div>
      {hoja && (
        <Suspense fallback={null}>
          <HojaReservaExtraPerezosa
            key={`como-vas-${forma}`}
            archivoInicial={papelElegido}
            tipo={tipoDeReserva}
            unirA={{ excursionId: excursion?.id ?? day.id, dateIso: dateOfDay(route, day) ?? dateIso, dayNumber: day.dayNumber, origen: (tramos[0]?.desde ?? datosForma?.salida?.nombre) || undefined, destino: (tramos[0]?.hasta ?? datosForma?.llegada?.nombre) || undefined, titulo: `Añadir tu billete · ${nombreDeLaForma}` }}
            onClose={() => { setHoja(false); setPapelElegido(null) }}
          />
        </Suspense>
      )}
      {unidas.length > 0 && <span hidden />}
    </div>
  )
}

/** El enlace [Cómo llegar] en coche al lugar (a partir de sus coordenadas generales del destino); sin ellas, la búsqueda por nombre. */
function datosCocheEnlace(route: Route, lugar: LugarDeExcursion | null, nombre: string): string | null {
  // (V92) En coche, camino en coche hasta el punto de llegada del lugar (los datos: Scavi di Pompei); sin él, por el nombre como antes.
  const l = lugar?.coche?.llegada
  if (l?.buscar) return enlaceComoLlegarAlojamiento(l.buscar, null, typeof l.lat === 'number' && typeof l.lng === 'number' ? { lat: l.lat, lng: l.lng } : null, 'driving')
  return enlaceComoLlegarAlojamiento(`${nombre}, ${route.destination}`)
}

/** Nada guardado y «Con una excursión» (o «Coche»): la tarjeta de la excursión SIN cajas inventadas (solo datos reales), los consejos y «¿Cómo vas a…?». */
function ExcursionEligiendo({ route, day, dateIso, ojo, nombre, foto, excursion, lugar, lugarId, forma, bloqueConsejos, pieDeTarjeta, datos, unidas }: { route: Route; day: DayPlan; dateIso: string; ojo: string; nombre: string; foto: string | null; excursion: ExcursionDelDia; lugar: LugarDeExcursion | null; lugarId: string | null; forma: FormaDeIr; bloqueConsejos: ReactNode; pieDeTarjeta?: ReactNode; datos: DatosCargados; unidas: ReservaExtra[] }) {
  return (
    <div data-hoy-excursion="eligiendo" className="flex flex-col gap-3">
      <div data-hoy-excursion-eligiendo={excursion?.id ?? day.id} data-tarjeta="clara" className="flex-none overflow-hidden rounded-[28px]" style={TARJETA_PARADA}>
        <CabeceraDeTrayecto etiqueta={`EXCURSIÓN · ${ojo}`} titulo={nombre} foto={foto} />
        <div className="flex flex-col gap-3 px-3.5 pb-4 pt-3.5">
          {bloqueConsejos}
          {pieDeTarjeta}
        </div>
      </div>
      <TarjetaComoVas {...{ route, day, dateIso, excursion, nombre, lugar, lugarId, forma, unidas, hermanas: datos.hermanas }} conBillete={false} />
    </div>
  )
}

/* ═══════════════════════════ POR LIBRE (tren, autobús o ferry) ═══════════════════════════ */
type ExcursionDelDia = ReturnType<typeof viewedExcursion>

/** El icono del billete a la derecha de un paso (EX11, EX13): dorado si está (al tocar, el QR), gris con «+» si falta (lleva a RESERVAS). */
function IconoDeBilleteDelPaso({ reserva }: { reserva: ReservaExtra }) {
  const billetes = useBilletesDeExcursiones()
  const billete = billetes.de(reserva.id)
  const hay = Boolean(excursionConCodigo(billete)) && Boolean(billete?.codigo)
  const [ampliado, setAmpliado] = useState(false)
  const papel = useSubirPapelDeReserva(reserva)
  return (
    <>
      <IconoDeDocumento hay={hay} tipo="qr" onAbrir={() => setAmpliado(true)} directo onAnadir={papel.pedir} etiqueta={hay ? 'Ver el código en grande' : 'Sube tu billete'} datos={`hoy-paso-${reserva.kind}`} />
      {papel.nodos}
      {ampliado && hay && billete?.codigo && <CodigoPantallaCompleta codigo={billete.codigo} titulo={reserva.name} cuando={`${reserva.dateIso ? fechaCorta(reserva.dateIso) : ''} · ${reserva.time}`.replace(/^ · /, '')} pie={trayectoDeLaReservaExtra(reserva)} onClose={() => setAmpliado(false)} />}
    </>
  )
}

function ExcursionPorTuCuenta({ route, day, dateIso, ojo, nombre, foto, excursion, unidas, hoy, dia, lugar, lugarId, forma, porGps, bloqueConsejos, guardado, poner, pieDeTarjeta, desde, enCoche, ahoraMin, ubicacion, datos }: { route: Route; day: DayPlan; dateIso: string; ojo: string; nombre: string; foto: string | null; excursion: ExcursionDelDia; unidas: ReservaExtra[]; hoy: DatosHoyDeExcursion | null; dia: DiaEscritoDeExcursion | null; lugar: LugarDeExcursion | null; lugarId: string | null; forma: FormaDeIr; porGps: boolean; bloqueConsejos: ReactNode; guardado: Guardado; poner: (p: Partial<Guardado>) => void; pieDeTarjeta?: ReactNode; desde: Coordinates | null; enCoche: boolean; ahoraMin: number; ubicacion: Coordinates | null; datos: DatosCargados }) {
  const medio: MedioDeExcursion = forma === 'tren' ? 'tren' : forma === 'autobus' ? 'autobus' : 'barco'
  const gps = gpsEnElDestino(ubicacion, hoy?.destino)
  const salidaPunto = hoy?.puerto ?? (day.coche?.ida?.destino ? { nombre: day.coche.ida.destino.nombre, lat: day.coche.ida.destino.lat, lng: day.coche.ida.destino.lng } : null)
  const gpsEnSalida = Boolean(ubicacion && salidaPunto && haversineMeters(ubicacion, salidaPunto) <= 1500) || formaConElGpsEnLaSalida(ubicacion, lugar, hoy?.puerto) === forma
  useEffect(() => {
    if (gps === 'destino' && !guardado.estuvo) poner({ estuvo: true })
  }, [gps]) // eslint-disable-line react-hooks/exhaustive-deps
  // (V89 §2) La visita por libre también se guarda: cuando el GPS la ve en el lugar, se apunta con su fecha, igual que la organizada (V86). Una vez por día (el dato ya se guarda sin duplicar).
  useEffect(() => {
    if (gps !== 'destino') return
    if (excursionHechaDe(useRouteStore.getState().route, day.id, dateIso)) return
    alTerminarLaExcursion({ route, dayId: day.id, fecha: dateIso, excursion: excursion ?? null, nombre })
  }, [gps]) // eslint-disable-line react-hooks/exhaustive-deps
  const entrada = { nombre, medio, dia, coche: day.coche ?? null, unidas, dateIso, ahoraMin, gps, gpsEnSalida, estado: guardado as EstadoDeExcursion, desdeNombre: salidaSinAlojamiento(route, useRouteStore.getState().accommodationSelections)?.nombre ?? null }
  const r = pasosDeLaExcursion(entrada)
  // Las cajas: con billete o con el día escrito (La Graciosa), las de siempre; sin ninguno, solo los nombres reales de la estación o el puerto (nada de horas inventadas).
  const cajas = unidas.length === 0 && !dia ? cajasDeLaForma(forma, lugar) : cajasPorTuCuenta(entrada, r)
  const aviso = avisoDelUltimo({ ultimaMin: r.ultimaMin, ahoraMin, idaHecha: r.idaHecha, vueltaHecha: r.vueltaHecha })
  const [horaAbierta, setHoraAbierta] = useState(false)
  const [abierto, setAbierto] = useState(false)
  const primeraVuelta = unidas[indiceDeLaVuelta(unidas)] ?? null
  // (V93a) Con transbordo, [He embarcado] en un tramo de antes del último solo da ese por hecho.
  const embarcar = (p: PasoDeExcursion) => {
    if (p.ultimoTramo === false) poner(p.tipo === 'ida' ? { tramosIda: (p.tramo ?? 0) + 1 } : { tramosVuelta: (p.tramo ?? 0) + 1 })
    else poner(p.tipo === 'ida' ? { embarcado: true } : { vuelto: true })
  }
  const nombreMedio = medio === 'barco' ? 'barco' : medio === 'tren' ? 'tren' : 'autobús'
  const billetes = useBilletesDeExcursiones()
  const filas = filasDeBilletes(unidas, (x) => Boolean(excursionConCodigo(billetes.de(x.id))) && Boolean(billetes.de(x.id)?.codigo))
  // «Falta tu billete» solo mientras NO se está ya en el lugar (§3): allí, nunca más.
  const enElLugar = gps === 'destino'
  const subDe = (i: number): string => (filas[i]?.sub === 'Falta tu billete' ? (enElLugar ? '' : 'Falta tu billete') : (unidas[i]?.compania ?? filas[i]?.sub ?? ''))
  const virtual = (esVuelta: boolean): ReservaExtra =>
    ({ id: `virtual:${excursion?.id ?? day.id}:${esVuelta ? 'vuelta' : 'ida'}`, kind: medio === 'tren' ? 'tren' : medio === 'autobus' ? 'bus' : 'ferry', refId: 'virtual', name: nombre, placeNames: [], dateIso, dayNumber: null, time: (esVuelta ? r.ultima : r.horaIda) ?? '', unidaA: excursion?.id ?? day.id, origen: null }) as unknown as ReservaExtra
  const cambiarHora = (h: string | null) => {
    if (!h) return
    const ida = unidas[indiceDeLaVuelta(unidas) - 1] // con transbordo, la del último tren de ida
    if (ida) useRouteStore.setState((s) => ({ reservations: s.reservations.map((x: Reservation) => (x.id === ida.id ? { ...x, time: h } : x)) }))
    else poner({ horaIda: h, embarcado: false })
    setHoraAbierta(false)
  }
  const enlacePuerto = salidaPunto ? `https://www.google.com/maps/dir/?${new URLSearchParams({ api: '1', destination: `${salidaPunto.lat},${salidaPunto.lng}`, travelmode: enCoche ? 'driving' : 'transit', ...(ubicacion ? { origin: `${ubicacion.lat},${ubicacion.lng}` } : {}) }).toString()}` : null
  const buscarVuelta = hoy?.puerto_de_vuelta?.buscar ?? (primeraVuelta?.origen ? `${medio === 'tren' ? 'Estación ' : ''}${primeraVuelta.origen}` : unidas[0]?.destinoDeViaje ? `${medio === 'tren' ? 'Estación ' : ''}${unidas[0].destinoDeViaje}` : (lugar?.[forma as 'tren']?.llegada?.buscar ?? null))
  const enlaceSalida = unidas[0]?.origen ? enlaceComoLlegarAlojamiento([unidas[0].origen, route.destination].join(', ')) : lugar?.[forma as 'tren']?.salida?.buscar ? enlaceComoLlegarAlojamiento(lugar[forma as 'tren']!.salida!.buscar as string) : null
  const enlaceVuelta = buscarVuelta ? enlaceComoLlegarAlojamiento(buscarVuelta) : null
  const puntoDeVuelta = medio === 'barco' ? 'al puerto' : medio === 'tren' ? 'a la estación' : 'a la parada'
  const hechos = r.pasos.filter((p) => p.hecho).length
  const centro = hoy?.destino ? { lat: hoy.destino.lat, lng: hoy.destino.lng } : null
  // Los pasos salen con un billete guardado o cuando el GPS ya decidió que va por libre; antes, solo la tarjeta «¿Cómo vas a…?» (EX14).
  const conPasos = unidas.length > 0 || porGps || guardado.llegado || guardado.embarcado
  const imprescindibles = hoy?.ideas?.length ? hoy.ideas : (lugar?.imprescindibles ?? [])

  return (
    <div data-hoy-excursion="por-tu-cuenta" data-hoy-forma-activa={forma} className="flex flex-col gap-3">
      <ZonaDeAvisos>
        {aviso && (
          <AvisoDeHoy id="ultimo-transporte" prio={1} urgente={`${route.id}:${day.id}:ultimo-transporte`}>
            <FilaDeAviso
              tono="rojo"
              icono={D_AVISO.reloj}
              titulo={r.ultimaEsBillete ? `${segunGrupo('Vuestro', 'Tu')} ${nombreMedio} de vuelta sale a las ${horaSinCero(r.ultima ?? '')}` : `El último ${nombreMedio} sale a las ${horaSinCero(r.ultima ?? '')}`}
              sub={aviso.quedan > 0 ? `${segunGrupo('Os quedan', 'Te quedan')} ${aviso.quedan} min` : 'Ya es la hora'}
              boton={enlaceVuelta ? { icono: 'comoIr', texto: `Cómo llegar ${puntoDeVuelta}`, onClick: () => window.open(enlaceVuelta, '_blank', 'noopener'), datos: { 'data-hoy-ultimo-como-llegar': '1' } } : undefined}
              datos={{ 'data-hoy-aviso-ultimo': '1' }}
            />
          </AvisoDeHoy>
        )}
      </ZonaDeAvisos>
      <div data-hoy-excursion-transporte={excursion?.id ?? day.id} data-tarjeta="clara" className="flex-none overflow-hidden rounded-[28px]" style={TARJETA_PARADA}>
        <CabeceraDeTrayecto etiqueta={`EXCURSIÓN · ${ojo}`} titulo={nombre} foto={foto} />
        <div className="flex flex-col gap-3 px-3.5 pb-4 pt-3.5">
          {cajas.length > 0 && (
            <div data-hoy-cajas className="grid gap-2" style={columnas(cajas.length)}>
              {cajas.map((c: CajaDeExcursion) => (
                <CajaDeParada key={c.dato} dato={c.dato} icono={c.dato === 'salida' ? (day.coche?.activo ? 'coche' : medio === 'tren' ? 'tren' : medio === 'autobus' ? 'bus' : 'barco') : c.dato === 'transporte' ? (medio === 'tren' ? 'tren' : medio === 'autobus' ? 'bus' : 'barco') : 'reloj'} etiqueta={c.etiqueta} grande={c.grande} sub={c.sub} />
              ))}
            </div>
          )}
          {bloqueConsejos}
          {pieDeTarjeta}
        </div>
      </div>

      {unidas.length === 0 && !enElLugar && <TarjetaComoVas {...{ route, day, dateIso, excursion, nombre, lugar, lugarId, forma, unidas, hermanas: datos.hermanas }} conBillete />}

      {conPasos && r.pasos.map((p) => {
        // (V89, EX11/EX13) Un paso de transporte es UNA línea: su título, «Falta tu billete» debajo en gris pequeño y el icono del billete a la derecha.
        const esTransporte = p.tipo === 'ida' || p.tipo === 'vuelta'
        const suyo = p.billete ?? null
        const billeteDelPaso = esTransporte ? (suyo ?? (p.tipo === 'vuelta' && r.ultima ? virtual(true) : null)) : null
        const faltaDelPaso = esTransporte && !enElLugar && !suyo
        const subDelPaso = suyo ? subDe(unidas.indexOf(suyo)) : ''
        // El [Cómo llegar] de un tramo con transbordo lleva a su propia estación.
        const salidaDelTramo = (p.tramo ?? 0) > 0 && suyo?.origen ? enlaceComoLlegarAlojamiento(suyo.origen) : null
        return (
          <TarjetaDePaso key={`${p.tipo}-${p.tramo ?? 0}`} paso={p} medio={medio} derecha={esTransporte && billeteDelPaso && !(enElLugar && !suyo) ? <IconoDeBilleteDelPaso reserva={billeteDelPaso} /> : null} subFijo={esTransporte ? (faltaDelPaso ? 'Falta tu billete' : subDelPaso) : undefined}>
            {p.tipo === 'salida' && p.ahora && (
              <div className="flex gap-[9px]">
                {enlacePuerto ? <BotonLink href={enlacePuerto} datos="data-hoy-excursion-como-llegar">Cómo llegar</BotonLink> : null}
                <button type="button" onClick={() => { marcarUsoDelDia(); poner({ llegado: true }) }} data-hoy-ya-he-llegado-salida className="flex h-[52px] flex-1 items-center justify-center whitespace-nowrap rounded-2xl text-[14.5px] font-bold btn-claro" >
                  Ya he llegado
                </button>
              </div>
            )}
            {p.tipo === 'ida' && (
              <>
                {p.ahora && (
                  <div className="flex gap-[9px]">
                    {(salidaDelTramo || (r.pasos[0].tipo === 'ida' && enlaceSalida)) && <BotonLink href={(salidaDelTramo ?? enlaceSalida) as string} datos="data-hoy-excursion-como-llegar">Cómo llegar</BotonLink>}
                    <button type="button" onClick={() => embarcar(p)} data-hoy-he-embarcado className="flex h-[50px] min-w-0 flex-1 items-center justify-center gap-2 rounded-2xl text-[14.5px] font-bold" style={BOTON_VERDE}>
                      <Icono nombre="hecho" size={17} grosor={2.4} />
                      He embarcado
                    </button>
                  </div>
                )}
                {p.hecho && r.idaPorLaHora && p.ultimoTramo !== false && (
                  <span data-hoy-no-lo-cogiste className="text-[13px]" style={{ color: 'rgba(28,34,48,.6)' }}>
                    {segunGrupo('¿No habéis cogido', '¿No has cogido')} este {nombreMedio}?{' '}
                    <button type="button" onClick={() => setHoraAbierta(true)} data-hoy-cambiar-hora className="inline-flex min-h-11 items-center font-bold underline underline-offset-[3px]" style={{ color: ORO_TEXTO }}>
                      Cambiar la hora
                    </button>
                  </span>
                )}
              </>
            )}
            {p.tipo === 'tiempo' && !p.hecho && (
              <>
                {imprescindibles.length > 0 && (
                  <div className="flex flex-col gap-2">
                    {imprescindibles.slice(0, 3).map((i) => (
                      <FilaDeIdea key={i.nombre} idea={i} />
                    ))}
                  </div>
                )}
                {hoy?.comer && <span data-hoy-comer className="text-[13.5px] leading-[1.35]" style={{ color: 'rgba(28,34,48,.7)' }}>{hoy.comer}</span>}
                {dia?.en_la_isla && (
                  <span data-hoy-nota-isla className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-[13px] font-medium" style={{ background: '#F1EAD8', color: 'rgba(28,34,48,.75)' }}>
                    <Icono nombre="alerta" size={15} grosor={1.8} style={{ flex: "none" }} />
                    {dia.en_la_isla}
                  </span>
                )}
                <ContenidoDelSitio route={route} day={day} dateIso={dateIso} nombre={nombre} coords={centro} id={excursion?.id ?? day.id} conPedazos={false} />
              </>
            )}
            {p.tipo === 'vuelta' && p.ahora && (
              <div className="flex gap-[9px]">
                {enlaceVuelta && <BotonLink href={enlaceVuelta} datos="data-hoy-vuelta-como-llegar" flex={1.3}>Cómo llegar {puntoDeVuelta}</BotonLink>}
                <button type="button" onClick={() => embarcar(p)} data-hoy-he-embarcado-vuelta className="flex h-[52px] min-w-0 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-2xl px-2 text-[14px] font-bold" style={BOTON_VERDE}>
                  <Icono nombre="hecho" size={17} grosor={2.4} />
                  He embarcado
                </button>
              </div>
            )}
          </TarjetaDePaso>
        )
      })}

      {conPasos && r.vueltaHecha && <IdeasYPendientesHoy route={route} day={day} dateIso={dateIso} desde={desde} enCoche={enCoche} ahoraMin={ahoraMin} />}

      {conPasos && (
        <div data-hoy-excursion-resumen className="flex-none rounded-[18px] px-3.5 py-3" style={TARJETA_DE_PASO}>
          <button type="button" onClick={() => setAbierto((v) => !v)} aria-expanded={abierto} className="flex min-h-11 w-full items-center justify-between text-left text-[14px] font-semibold" style={{ color: TINTA }}>
            <span data-hoy-excursion-cuenta>
              Tu día · {hechos} de {r.pasos.length}
            </span>
            <span className="flex items-center gap-1 text-[13.5px] font-bold" style={{ color: ORO_TEXTO }}>
              {abierto ? 'ocultar' : 'ver todo'}
              <Icono nombre={abierto ? 'arriba' : 'abajo'} size={14} grosor={2} />
            </span>
          </button>
          {abierto && (
            <ul className="mt-1 flex flex-col gap-1.5 pb-1">
              {r.pasos.map((p) => (
                <li key={`${p.tipo}-${p.tramo ?? 0}`} className="flex items-baseline gap-2 text-[13.5px]" style={{ color: p.hecho ? 'rgba(28,34,48,.5)' : TINTA }}>
                  <span className="w-4 flex-none">{p.hecho ? '✓' : ''}</span>
                  {p.titulo}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      {horaAbierta && <HojaDeHora titulo={`¿A qué hora sale tu ${nombreMedio}?`} valor={unidas[indiceDeLaVuelta(unidas) - 1]?.time ?? r.horaIda} quitable={false} onElegir={cambiarHora} onCerrar={() => setHoraAbierta(false)} />}
    </div>
  )
}

/* ═══════════════════════════ ORGANIZADA ═══════════════════════════ */
function ExcursionOrganizada({ route, day, dateIso, ojo, nombre, foto, excursion, reservation, bloqueConsejos, guardado, poner, pieDeTarjeta, desde, enCoche, ahoraMin, imprescindibles }: { route: Route; day: DayPlan; dateIso: string; ojo: string; nombre: string; foto: string | null; excursion: ExcursionDelDia; reservation: Reservation | null; bloqueConsejos: ReactNode; guardado: Guardado; poner: (p: Partial<Guardado>) => void; pieDeTarjeta?: ReactNode; desde: Coordinates | null; enCoche: boolean; ahoraMin: number; imprescindibles: IdeaDeExcursion[] }) {
  const duracion = excursion?.durationText ?? (excursion?.durationHours ? `${excursion.durationHours} h` : null)
  const cajas = cajasOrganizada({
    recogida: excursion?.recogida,
    meetingPoint: reservation?.meetingPoint ?? excursion?.meetingPoint,
    horaDeRecogida: reservation?.time ?? null,
    duracion,
    incluye: excursion?.incluye,
    descripcion: excursion?.description,
    conGuia: /con gu[ií]a|gu[ií]a/i.test(`${excursion?.incluye ?? ''} ${excursion?.description ?? ''}`),
  })
  const coords = excursion?.destinationCoords ?? null
  const nombreDelSitio = excursion?.page?.nameDestination ?? nombre
  const titulo = excursion?.page?.nameDestination ?? nombre
  const iconoDe = { recogida: 'ubicacion', duracion: 'reloj', transporte: 'bus' } as const
  const tripId = useSyncStore((s) => s.activeTripId)
  const pase = usePaseEstado(tripId)
  // Sin el pase, el código no se enseña (como «Tu excursión» de siempre). El billete de una excursión se guarda con la clave de la excursión (refId).
  const reservaComoFila = reservation && (!pase.cobro || pase.conPase) ? ({ ...reservation, id: reservation.refId, kind: 'otra', unidaA: reservation.refId }) as unknown as ReservaExtra : null
  return (
    <div data-hoy-excursion="organizada" className="flex flex-col gap-3">
      <div data-hoy-excursion-organizada={excursion?.id ?? day.id} data-tarjeta="clara" className="flex-none overflow-hidden rounded-[28px]" style={TARJETA_PARADA}>
        <CabeceraDeTrayecto etiqueta={`EXCURSIÓN · ${ojo}`} titulo={titulo} foto={foto} />
        <div className="flex flex-col gap-3 px-3.5 pb-4 pt-3.5">
          {cajas.length > 0 && (
            <div data-hoy-cajas className="grid gap-2" style={columnas(cajas.length)}>
              {cajas.map((c) => (
                <CajaDeParada key={c.dato} dato={c.dato} icono={iconoDe[c.dato]} etiqueta={c.etiqueta} grande={c.grande} sub={c.sub} />
              ))}
            </div>
          )}
          {/* (V89) Nunca el nombre de la compañía de la excursión: solo «Tu reserva de la excursión» y su localizador. */}
          {reservaComoFila && reservation && <FilaDeBilleteHoy reserva={reservaComoFila} titulo="Tu reserva de la excursión" sub={reservation.locator ? `Reserva ${reservation.locator}` : ''} />}
          {bloqueConsejos}
          <ContenidoDelSitio route={route} day={day} dateIso={dateIso} nombre={nombreDelSitio} coords={coords} id={excursion?.id ?? day.id} conPedazos bloqueSinApp={false} />
          {guardado.terminada ? (
            <span data-hoy-excursion-hecha className="flex h-[50px] items-center justify-center gap-2 rounded-2xl text-[14.5px] font-bold" style={{ background: '#E6F1E7', color: '#1F5A33' }}>
              <Icono nombre="hecho" size={17} grosor={2.4} />
              Excursión hecha
            </span>
          ) : null}
          {pieDeTarjeta}
        </div>
      </div>
      {/* (V89, EX10) «Si tienes tiempo libre»: 3 o 4 imprescindibles del destino con [Cómo llegar] en botón claro. */}
      {imprescindibles.length > 0 && (
        <div data-hoy-tiempo-libre className="flex flex-none flex-col gap-3 rounded-[24px] p-3.5" style={TARJETA_DE_PASO}>
          <span className="flex flex-col gap-0.5">
            <span style={{ ...OJO_MONO, color: 'rgba(28,34,48,.45)' }}>En {nombreDelSitio}</span>
            <span className="text-[17px] font-bold leading-[1.2]" style={{ color: TINTA }}>Si tienes tiempo libre</span>
          </span>
          <span className="text-[13.5px]" style={{ color: 'rgba(28,34,48,.65)' }}>Tres imprescindibles, por si te sobra un rato:</span>
          <div className="flex flex-col gap-2">
            {imprescindibles.slice(0, 4).map((i) => (
              <FilaDeIdea key={i.nombre} idea={i} />
            ))}
          </div>
        </div>
      )}
      {!guardado.terminada && (
        <button type="button" onClick={() => {
          poner({ terminada: true })
          // (V86 §4) Suma como una parada y se guarda la visita (fecha y sitios) en la cuenta.
          alTerminarLaExcursion({ route, dayId: day.id, fecha: dateIso, excursion: excursion ?? null, nombre })
        }} data-boton-visto data-hoy-he-terminado className="flex h-[50px] flex-none items-center justify-center gap-2 rounded-2xl text-[14.5px] font-bold" style={BOTON_VERDE}>
          <Icono nombre="hecho" size={17} grosor={2.4} />
          He terminado
        </button>
      )}
      {guardado.terminada && <IdeasYPendientesHoy route={route} day={day} dateIso={dateIso} desde={desde} enCoche={enCoche} ahoraMin={ahoraMin} />}
    </div>
  )
}

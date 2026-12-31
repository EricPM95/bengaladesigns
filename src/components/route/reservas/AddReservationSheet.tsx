import { cambioSi, preguntarSiCambiar } from '../../../lib/papelDiceOtra'
import { resaltarReserva } from '../../../lib/resaltarReserva'
import { avisarSiYaEstaba } from '../../../lib/actualizadoConPapel'
import { cosaDe, yaVasEn } from '../../../lib/yaVas'
import { avisarFallo } from '../../../lib/avisoDeFallo'
import { precioEnVista } from '../../../lib/moneda'
import { avisarDeOtro } from './VuelosDelGrupo'
import { miPermisoAhora } from '../../../hooks/useModoInvitado'
import { comoSeCompro, compradoJunto } from '../../../lib/mismaReserva'
import { marcarQueVuelven } from '../../../lib/quienSeFue'
import { revisarFechasDelPapel } from '../../../lib/papelDelViaje'
import { SubirEnHoja } from './SubirEnHoja'
import { apuntarActualizado } from '../../../lib/actualizadoConPapel'
import { fechaCorta as fechaCortaDeIso } from '../../../lib/nombreDeDia'
import { Component, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { esTourGratis } from '../../../lib/tourGratis'
import { createPortal } from 'react-dom'
import { conDe, sitioConArticulo } from '../../../../shared/avisos/textos.js'
import type { Excursion, Route, Stop } from '../../../lib/types'
import { repartirEnFilas } from '../../../lib/repartirEnFilas'
import type { DayPlan } from '../../../lib/types'
import { usePasePintable } from '../../../lib/pago'
import { dateOfDay, dayLineOf, dayOnDate, fechaDeLista, isDayPinned, shortDateEs, type Reservation } from '../../../lib/bookings'
import { alDia, ElDia, elDia } from '../../../lib/nombreDeDia'
import { reservasParaMotor } from '../../../lib/engineReservas'
import { excursionTargetDays } from '../../../lib/excursionOffer'
import { useRouteStore } from '../../../store/useRouteStore'
import { useAddFlowStore, withUndo } from '../../../store/useAddFlowStore'
import { fechaCorta, movimientoDeExcursion, type FilaDeCambio } from '../../../lib/excursionMove'
import { tituloSimpleDelDia } from '../../../lib/tituloDelDia'
import { useNoticesStore } from '../../../store/useNoticesStore'
import { DateField } from '../../ui/DateField'
import { TimeField } from '../../ui/TimeField'
import { CampoDeHora, RuedaDeHoraEnLinea } from '../../ui/HojaDeHora'
import { BORDE_DE_CAMPO_ABIERTO, PanelEnLinea } from '../../ui/PanelEnLinea'
import { Asterisco } from '../../ui/MarcaDeCampo'
import { AyudaDeGuardar } from '../../ui/Formulario'
import { CirculoMarmol } from '../../ui/marmol'
import { Icono } from '../../ui/Icono'
import { usePermisosDelViaje } from '../../../hooks/usePermisosDelViaje'
import { usePrecioEditable } from '../../../lib/useMoneda'
import { isManualRoute } from '../../../lib/manualPlan'
import { useDestinationPool } from '../../../lib/useDestinationPool'
import { useDestinationExcursions } from '../../../lib/destinationExcursions'
import { horasDeLaRueda, useHorarioDeEntrada } from '../../../lib/horarioDeEntrada'
import { FREE_TOUR_RUEDA } from '../../../lib/freeTourHoras'
import { precioTiendaEnVista } from '../../../lib/moneda'
import { avisoDeLaHora, civitatisActiva, recomendarHora, ruedaConHorasLibres, useHorasEnRangoConEstado, useHorasLibres } from '../../../lib/actividadesDeLaApi'
import { HojaMoverDias, tarjetasDeLosDias } from './HojaMoverDias'
import { HojaRevisaLasHoras } from './HojaRevisaLasHoras'
import { juntarRevisiones, revisarCierre, revisarLasHoras, type RevisionDeHoras } from '../../../lib/revisarLasHoras'
import { HorasDeInicio } from './HorasDeInicio'
import { horasDeInicio, sePuedeElegir } from '../../../lib/horasDeInicio'
import { useLlegadaUtil } from '../../../lib/horaUtilDeLlegada'
import { lugarCon } from '../../../lib/articulos'
import { cargaDatosDeHorario, useDatosDeHorario } from '../../../lib/horarioDeParada'
import { useReservasFocusStore } from '../../../store/useReservasFocusStore'
import { llegadaVueltaDe } from '../../../lib/llegadaVuelta'
import { useEntradasDelGrupo } from '../../../hooks/useEntradasDelGrupo'
import { useMisReservas } from '../../../store/useMisReservas'
import { openTicketShop } from './EntradaCard'
import { fechaDeReserva } from '../../../lib/enlaceDeReserva'
import { buildActivitySearchUrl } from '../../../lib/affiliateLinks'
import { enlaceDeCompraDeEntrada } from '../../../lib/entradaEnlace'
import { diaDeLaReservaEnPalabras, horaCorta } from '../../../lib/reservasGrupo'
import { nombreDe } from '../../../store/useViajeCompartido'
import { textoDeImporte } from '../../../lib/dinero'
import type { Importe } from '../../../lib/dinero'
import { normalizarNombre } from '../../../lib/entradasPorPersona'
import { precioDeLosQueVan, recordadosDelViaje, textoDelPrecioPartido } from '../../../lib/nombresDelBillete'
import { decisionesDeSalida, HojaNombresDelBillete, todosSeguros, type NombreDelBillete } from './HojaNombresDelBillete'
import { cuentaDelViaje } from '../../../lib/cuentaDelViaje'
import { BloqueDinero, textoDelBoton } from '../presupuesto/BloqueDinero'
import { anadirComoPrimeraParada, esReservaLibre, type SugerenciaDeEntrada } from '../../../lib/otraReserva'
import { llevarALaParada } from '../../../lib/cambiarParada'
import { FREE_TOUR_REF } from '../../../lib/freeTourManual'
import { leerEntrada, leerExcursion, type DatosEntradaLeida, type DatosExcursionLeida } from '../../../lib/billeteLeer'
import { PuertaSubirReserva } from './PuertaSubirReserva'
import { mandarAOtroBloque } from '../../../lib/mandarAOtroBloque'
import { mismaEntrada } from '../../../lib/subirReserva'
import { useBilleteStore, entradaConCodigo, type CodigoDelBillete } from '../../../store/useBilleteStore'
import { useDocumentosDeEntrada } from '../../../store/useDocumentosDeEntrada'
import { useBilletesDeEntradas } from '../../../hooks/useBilleteEntrada'
import { useBilletesDeExcursiones } from '../../../hooks/useBilleteExcursion'
import { CasillaDeDatos, MasDatosDeHoja, ROTULO_DE_CASILLA, TituloDeSeccionDeHoja } from './MasDatosDeHoja'
import { HojaValeParaTodos, LasEntradas, leerLasEntradas, type EntradaSubida } from './LasEntradas'
import { HojaNoSaleEnLaReserva } from './HojaNoSaleEnLaReserva'
import { useNoCuadra } from './HojaNoCuadra'
import { personasDelPapel } from '../../../lib/personasDelPapel'
import { desviarSiNoEsDeAqui } from '../../../lib/queEsElPapel'
import { useReservasSubidas } from './ReservasSubidas'
import { useCodigosSueltos, useSinEntrada } from './CodigosSueltos'
import { personaDelTrozo, repartirPorElPapel } from '../../../lib/duenosDeCodigos'
import { refDeArchivos } from '../../../lib/archivosDeReserva'
import { adultosQueNoSalen } from '../../../lib/entradaEnGrupo'
import { esNino } from '../../../lib/quienVa'
import { useDocsDelViaje } from './CompartidoAlojCoche'
import { nombreVisible } from '../../../lib/nombrePersona'
import { yaNoEstan } from '../../../lib/entradasDelGrupo'
import { mismoCodigo, repartirDesdeUna } from '../../../lib/entradasPorPersona'
import { CruzDeHoja } from '../../ui/CruzDeHoja'
import { BOTON_ORO } from '../../ui/botonesOro'
import { TiradorDeHoja } from '../../ui/TiradorDeHoja'
import { FONDO_DE_HOJA } from '../../ui/fondoDeHoja'

/** (10N8, N6) El nombre de la entrada con su artículo: «el Coliseo, Foro y Palatino» (la tabla de artículos solo conoce «Coliseo»: si el nombre entero no está, se usa el artículo del primer sitio que cubre). */
function sitioDeLaEntrada(target: { name: string; placeNames: string[] }): string {
  const con = sitioConArticulo(target.name)
  if (con !== target.name) return con
  for (const sitio of target.placeNames) {
    const s = sitioConArticulo(sitio)
    if (s !== sitio) return `${s.slice(0, s.length - sitio.length)}${target.name}`
  }
  return target.name
}

/** Lo que se está reservando: una entrada (con las paradas de la ruta que cubre) o una excursión. */
export interface ReservationTarget {
  kind: 'entrada' | 'excursion'
  refId: string
  name: string
  placeNames: string[]
  excursion?: Excursion | null
  /** El día en que está ahora en la ruta (para decir «la pasamos a tu Día 3» solo si cambia). */
  currentDayId?: string | null
  /** «Cambiar»: la reserva que ya hay (la hoja sale con su día y su hora, y con «Eliminar reserva»). */
  existing?: Reservation | null
  /** «Añadir una excursión · 2 de 2»: viene de elegir la excursión en la hoja de «¿Qué excursión tienes?». */
  paso2?: boolean
  /** (V133b) Directa a la hoja, sin la puerta «Subir reserva». */
  sinPuerta?: boolean
  /** (V133b §2) Un archivo ya elegido ([Subir entrada] con pase): la hoja lo lee sola al abrirse. */
  archivo?: File
  /**
   * Tanda 10N §8: la entrada que el dueño ya tiene para este sitio, vista por quien quiere ir con él. 'comprar' ([Reservar la mía a la misma hora]): el día y la hora ya vienen elegidos y el botón abre la compra;
   * 'tengo' ([Ya la tengo]): la hoja de siempre para apuntar la que ya le han comprado, partiendo del día y la hora del dueño.
   */
  igualQue?: { reserva: Reservation; quien: string; modo: 'comprar' | 'tengo' } | null
  /** Cómo se abre el selector de hora. 'tengo' (por defecto: «¿Ya la tienes? Añádela», «Cambiar»): cualquier hora, sin filtros ni avisos. 'reservar': solo las horas libres del calendario, con sus plazas (solo con la API de consulta encendida). */
  modo?: 'tengo' | 'reservar'
  /** (10S4) [Añadir otra reserva] con lo escrito tal cual (sin sitio nuestro): solo vive en RESERVAS (refId «otra:…»). */
  libre?: boolean
  /** (10S4) [Añadir otra reserva] con una sugerencia: al guardar, el sitio entra también en la ruta, en el día elegido, como primera parada. */
  sugerencia?: SugerenciaDeEntrada | null
  /** (10S7 §3) Lo que se ha leído de una entrada (PDF, foto o captura) con [Añadir tu entrada]: la hoja sale con el día, la hora, las personas, el localizador y el código ya puestos. */
  lectura?: DatosEntradaLeida | null
  /** (V115a, punto 0) Lo leído del documento de una excursión: se abre la MISMA hoja, con «Más datos» relleno y el código guardado. */
  lecturaExcursion?: DatosExcursionLeida | null
  /** (10S8 §4, E5) El lápiz del bloque de datos: la hoja «Datos de la entrada» (para quién, precio y, con documento, los datos leídos), sin el día ni la hora. */
  soloDatos?: boolean
  /** (V113q) UNA sola hoja: [Escribir los datos] abre ESTA misma hoja con «Más datos» abierto y bajada hasta ahí (sustituye a `soloDatos`). */
  masDatos?: boolean
}

/** Qué se mueve al meter una reserva grande (/api/reservation-plan). */
interface ReservationPlan {
  cambia: boolean
  mensaje: string | null
  motivos: string[]
  sinMover: { motivo: string } | null
  cambios: { dayNumber: number; de: string | null; a: string | null }[]
  /** (V49) El orden de los días antes y después, y el sitio que manda (el servidor ya los manda): con ellos se escribe el aviso de los días que cambian. */
  antes?: { dayNumber: number; curatedId?: string | null; name?: string | null }[]
  despues?: { dayNumber: number; curatedId?: string | null; name?: string | null }[]
  principal?: { sitio: string; dayNumber: number; dateIso: string | null } | null
}

type Tab = 'email' | 'file' | 'manual'

interface Fields {
  dateIso: string
  dayNumber: string
  time: string
  returnTime: string
  meetingPoint: string
  locator: string
}

const EMPTY: Fields = { dateIso: '', dayNumber: '', time: '', returnTime: '', meetingPoint: '', locator: '' }
const MAX_FILE_BYTES = 3_500_000

const inputClass = 'mt-1 h-11 w-full rounded-xl border border-text/15 bg-bg px-3 text-[15px] text-text placeholder:text-text-muted'


async function fileToBase64(file: File): Promise<{ media_type: string; data: string }> {
  const asDataUrl = (blob: Blob) =>
    new Promise<string>((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(String(reader.result))
      reader.onerror = () => reject(reader.error)
      reader.readAsDataURL(blob)
    })
  // Una captura grande se baja a 1600 px: la confirmación se lee igual y viaja ligera.
  if (file.type.startsWith('image/') && file.size > 1_200_000) {
    const bitmap = await createImageBitmap(file)
    const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(bitmap.width * scale)
    canvas.height = Math.round(bitmap.height * scale)
    canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    const url = canvas.toDataURL('image/jpeg', 0.85)
    return { media_type: 'image/jpeg', data: url.split(',')[1] }
  }
  const url = await asDataUrl(file)
  return { media_type: file.type, data: url.split(',')[1] }
}

/**
 * Red de seguridad de esta ventana (Tanda 6k, punto 1): si algo falla al dibujarla, la ventana se cierra, sale un aviso en la campana y la app sigue funcionando;
 * nunca la pantalla de «Algo ha ido mal» por una reserva.
 */
class SheetBoundary extends Component<{ children: ReactNode; onFail: () => void }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch(error: Error) {
    console.error('[AddReservationSheet]', error)
    useNoticesStore.getState().push({ id: `reserva-ventana-${Date.now()}`, kind: 'info', title: 'No se pudo abrir la reserva', text: 'No hemos podido mostrar la ventana de la reserva. Tu ruta no ha cambiado; prueba otra vez desde Reservas.' })
    this.props.onFail()
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}

/**
 * «Añade tu reserva» (PARA_CODE_RESERVAS, 4): una sola ventana, igual para todo. Pegar el email o subir la captura o el PDF se lee con IA y
 * enseña «Lo hemos leído así» para corregirlo; «A mano» pide solo lo necesario (día y hora; el resto es opcional). El día lo pone la fecha de la
 * reserva, nunca la app: si cae en otro día del viaje, la pasa a él y lo dice; si está fuera del viaje, no se guarda hasta que cuadre; sin fechas
 * en el viaje se elige el día. Lo que se lee del email se queda solo en el viaje, para el viajero.
 */
export function AddReservationSheet({ route, target, onClose }: { route: Route; target: ReservationTarget; onClose: () => void }) {
  // (V107b; Design «Subir reserva» S3) Añadir una entrada o excursión NUEVA («¿Ya la tienes? Añádela»): primero la puerta «Subir reserva» (el documento, y se rellena solo); [Añadir a mano] abre la hoja de siempre.
  // Cambia la regla de la V45 (antes se añadía y el documento se subía después). No pasan por la puerta: cambiar una guardada, «Datos de la entrada», «Reservar la mía a la misma hora», [Reservar] (con sus horas) ni lo que ya viene leído.
  const conPuerta = !target.existing && !target.lectura && !target.lecturaExcursion && !target.soloDatos && !target.igualQue && target.modo !== 'reservar' && !target.paso2 && !target.libre && !target.sugerencia && !target.sinPuerta
  const [paso, setPaso] = useState<'puerta' | 'hoja'>(conPuerta ? 'puerta' : 'hoja')
  const [leido, setLeido] = useState<DatosEntradaLeida | DatosExcursionLeida | null>(null)
  const [yaEsta, setYaEsta] = useState<Reservation | null>(null)
  const entregado = useRef(false) // la puerta ya entregó lo leído (o «a mano»): al cerrarse no cierra también la hoja
  // (V115a) Lo leído de una excursión rellena la misma hoja («Más datos» y el código); lo de una entrada, como siempre.
  const objetivo: ReservationTarget = leido ? { ...target, ...(target.kind === 'excursion' ? { lecturaExcursion: leido as DatosExcursionLeida } : { lectura: leido as DatosEntradaLeida }), ...(yaEsta ? { existing: yaEsta } : {}) } : target
  if (paso === 'puerta') {
    const esExcursion = target.kind === 'excursion'
    return (
      <PuertaSubirReserva
        bloque={esExcursion ? 'excursion' : 'entrada'}
        clave={esExcursion ? 'documento_excursion' : 'documento_entrada'}
        kicker={esExcursion ? 'Excursiones' : 'Entradas y Free Tour'}
        titulo={esExcursion ? 'Tu excursión' : 'Tu entrada'}
        onMano={() => { entregado.current = true; setPaso('hoja') }}
        leer={async (archivo) => {
          const año = route.answers.dateRange ? Number(route.answers.dateRange.start.slice(0, 4)) : undefined
          const lectura: DatosEntradaLeida | DatosExcursionLeida = esExcursion ? await leerExcursion(archivo, { anioPorDefecto: año }) : await leerEntrada(archivo, { anioPorDefecto: año })
          return {
            parece: lectura.parece,
            noVale: revisarFechasDelPapel([lectura.fecha], route.answers.dateRange?.start, route.answers.dateRange?.end, route.destination, 'Esta entrada'),
            aplicar: () => {
              // Sin repetir: si ese sitio ya está reservado ese día (a mano o con otro documento), se completa esa reserva y no se crea otra.
              const igual = useRouteStore.getState().reservations.find((x) => x.kind === target.kind && mismaEntrada({ refId: x.refId, fecha: x.dateIso ?? null, hora: x.time ?? null }, { refId: target.refId, fecha: lectura.fecha, hora: lectura.hora })) ?? null
              entregado.current = true
              setYaEsta(igual)
              setLeido(lectura)
              setPaso('hoja')
            },
          }
        }}
        alIrAOtroBloque={(bloque, archivo) => { onClose(); mandarAOtroBloque(bloque, archivo) }}
        onClose={() => { if (!entregado.current) onClose() }}
      />
    )
  }
  return (
    <SheetBoundary onFail={onClose}>
      <AddReservationSheetInner key={leido ? 'leida' : 'vacia'} route={route} target={objetivo} onClose={onClose} />
    </SheetBoundary>
  )
}

function AddReservationSheetInner({ route, target, onClose }: { route: Route; target: ReservationTarget; onClose: () => void }) {
  const addReservation = useRouteStore((state) => state.addReservation)
  const reservations = useRouteStore((state) => state.reservations)
  const [confirming, setConfirming] = useState(false)
  // (V69, apartado 3) «Revisa las horas»: lo que no cuadra al guardar (null = nada).
  const [revision, setRevision] = useState<RevisionDeHoras | null>(null)
  const [tab, setTab] = useState<Tab>('email')
  const [text, setText] = useState('')
  const [fileName, setFileName] = useState<string | null>(null)
  const [reading, setReading] = useState(false)
  const [readError, setReadError] = useState<string | null>(null)
  const [read, setRead] = useState(false)
  // Los datos del Free Tour del destino (Tanda 6y2): en una ruta a mano, la reserva del Free Tour crea su parada con ellos.
  const { sitiosGrandes: fichasSitiosGrandes, entradasPorSitio, nombresCortos } = useDestinationExcursions(route.destination)
  const datosDeHorario = useDatosDeHorario(route.destination)
  // (V89, §6b) Lo que incluye la actividad: su ficha de la API de consulta (o, en una excursión, el `incluye` de sus datos).
  const incluyeDeLaActividad: string[] | null = (() => {
    const lista = entradasPorSitio?.[target.placeNames[0] ?? target.refId]?.[0]?.civitatis?.incluye ?? null
    if (lista && lista.length > 0) return lista
    return target.excursion?.incluye ? [target.excursion.incluye] : null
  })()
  // Tanda 10N §8: quién mira (el dueño o quien está en su viaje) y si el viaje es de varias personas.
  const grupo = useEntradasDelGrupo()
  const esInvitado = grupo.esInvitado
  const igual = target.igualQue ?? null
  const [compraAbierta, setCompraAbierta] = useState(false)
  // (Tanda 10N8 §8) Al volver a la app tras abrir la compra: «¿Has comprado la entrada del Coliseo de las 14:00?» · [Sí, guardarla] · [Todavía no].
  const [preguntaCompra, setPreguntaCompra] = useState(false)
  useEffect(() => {
    if (!compraAbierta) return
    const alVolver = () => {
      if (document.visibilityState === 'visible') setPreguntaCompra(true)
    }
    document.addEventListener('visibilitychange', alVolver)
    window.addEventListener('focus', alVolver)
    return () => {
      document.removeEventListener('visibilitychange', alVolver)
      window.removeEventListener('focus', alVolver)
    }
  }, [compraAbierta])
  // («Reservar la mía a la misma hora»: la rueda parte de la hora del dueño; mientras la lista de horas se acomoda, los saltos de la rueda no la cambian. Los gestos de después, sí.)
  const sitiosGrandes = fichasSitiosGrandes.map((sitio) => sitio.nombre)
  const { freeTourEntry } = useDestinationPool(route.destination, target.refId === 'Free Tour')
  // (V100d, V100e) La reserva se coloca al guardar y su día se ordena alrededor de su hora: los datos del destino (horarios, grupos, accesos, tiempos en coche) ya cargados. Es el catálogo de siempre, una vez por destino.
  useEffect(() => {
    if (target.kind === 'entrada') void cargaDatosDeHorario(route.destination).catch(() => undefined)
  }, [route.destination, target.kind])
  const hasDates = Boolean(route.answers.dateRange)
  const days = useMemo(() => route.days.filter((day) => !day.isReturnLeg), [route.days])
  const isExcursion = target.kind === 'excursion'
  // El día donde está ahora ese sitio: sale ya elegido (Tanda 6k, punto 4), con «· aquí está ahora»; así se sabe que se pone en el día bueno y no se mueve nada.
  const currentDay = useMemo(() => days.find((day) => day.id === target.currentDayId) ?? null, [days, target.currentDayId])
  // Una excursión sin día en la ruta parte del primer día donde puede ir (nunca el de llegada ni el de vuelta).
  const startDay = currentDay ?? (isExcursion ? (excursionTargetDays(route)[0] ?? null) : null)
  const existing = target.existing ?? null
  const soloDatos = Boolean(target.soloDatos && existing)
  // El precio (Tanda 6z2): opcional, total de todas las personas; el Free Tour no lo lleva (es gratis).
  const precio = usePrecioEditable(existing?.precio)
  // (10S7 §3) El billete de esta entrada (privado de esta persona): cuántas personas, el localizador y el código.
  const billetes = useBilletesDeEntradas()
  const billeteDeAntes = target.kind === 'entrada' ? billetes.de(target.refId) : null
  // (V114d) «Más datos» de la excursión: personas y nº de reserva viven en su billete privado (el de siempre); punto de encuentro, hora de vuelta e «Incluye» van en la reserva.
  const billetesEx = useBilletesDeExcursiones()
  const billeteExAntes = target.kind === 'excursion' && existing ? billetesEx.de(existing.refId) : null
  const incluyeInicial = Array.isArray(existing?.incluye) ? (existing?.incluye as string[]).join(', ') : ((existing?.incluye as string | undefined) ?? '')
  const lecturaEx = target.lecturaExcursion ?? null
  const [personasEx, setPersonasEx] = useState<string>(() => String(lecturaEx?.personas ?? billeteExAntes?.personas ?? ''))
  const [localizadorEx, setLocalizadorEx] = useState<string>(() => lecturaEx?.localizador ?? billeteExAntes?.localizador ?? existing?.locator ?? '')
  // (V115a) El punto de encuentro viene relleno con el nuestro; en cuanto el viajero escribe, manda lo suyo.
  const [puntoTocado, setPuntoTocado] = useState(false)
  const [incluyeEscrito, setIncluyeEscrito] = useState<string>(incluyeInicial)
  const [masExAbierto, setMasExAbierto] = useState<boolean>(() => Boolean(target.masDatos || lecturaEx || existing?.meetingPoint || existing?.returnTime || billeteExAntes?.personas || billeteExAntes?.localizador || incluyeInicial))
  const lectura = target.lectura ?? null
  const [personas, setPersonas] = useState<string>(() => String(lectura?.personas ?? billeteDeAntes?.personas ?? ''))
  // (V124a §1) Los papeles de cada persona que se han puesto (o quitado, `null`) en esta hoja: nada se guarda hasta [Guardar].
  const [puestas, setPuestas] = useState<Record<string, EntradaSubida | null>>({})
  /** El papel de todos que había se quita (porque se ha borrado o porque ahora cada uno tiene el suyo). */
  const [comunQuitado, setComunQuitado] = useState(false)
  const docsDelViaje = useDocsDelViaje()
  // (V121b §3 y §4) Los nombres de las entradas, por confirmar, y la frase del precio partido.
  const [porNombres, setPorNombres] = useState<{ subidas: EntradaSubida[]; filas: NombreDelBillete[]; recordados: Record<string, string>; total: Importe | null } | null>(null)
  const [notaDePrecio, setNotaDePrecio] = useState<string | null>(null)
  const [preguntaQr, setPreguntaQr] = useState<'inicio' | 'mover' | 'solo' | null>(null)
  const respuestaQr = useRef<'todos' | 'mia' | null>(null)
  // (V124b §1) Un solo QR recién subido y varias personas: se pregunta en el momento de subirlo.
  const [qrAlSubir, setQrAlSubir] = useState<{ fila: string; subida: EntradaSubida } | null>(null)
  // (El localizador del billete es PRIVADO: va aparte del de la reserva, que viaja con la ruta compartida.)
  const [masAbierta, setMasAbierta] = useState(Boolean(target.masDatos))
  const masRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!target.masDatos) return
    const t = window.setTimeout(() => masRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' }), 350)
    return () => window.clearTimeout(t)
  }, [target.masDatos])
  const [localizadorDeEntrada, setLocalizadorDeEntrada] = useState<string>(() => lectura?.localizador ?? billeteDeAntes?.localizador ?? '')
  const [horaLeida, setHoraLeida] = useState<string | null>(lectura?.hora ?? null)
  const [billeteTocado, setBilleteTocado] = useState(Boolean(lectura))
  const [fields, setFields] = useState<Fields>(() => ({
    ...EMPTY,
    dateIso: existing?.dateIso ?? igual?.reserva.dateIso ?? (hasDates && startDay ? (dateOfDay(route, startDay) ?? '') : ''),
    dayNumber: existing?.dayNumber != null ? String(existing.dayNumber) : igual?.reserva.dayNumber != null ? String(igual.reserva.dayNumber) : !hasDates && startDay ? String(startDay.dayNumber) : '',
    time: target.lecturaExcursion?.hora ?? existing?.time ?? igual?.reserva.time ?? '',
    returnTime: existing?.returnTime ?? '',
    meetingPoint: target.lecturaExcursion?.puntoEncuentro ?? existing?.meetingPoint ?? '',
    locator: existing?.locator ?? '',
  }))
  /** (V131b §2) El papel dice otro día, otra hora u otro nº de reserva que lo guardado: se pregunta todo junto; con [No] vuelve lo guardado. */
  const preguntarPorElPapel = (l: { fecha?: string | null; hora?: string | null; localizador?: string | null }) => {
    if (!existing) return
    const guardado = isExcursion ? (existing.locator ?? '') : (billeteDeAntes?.localizador ?? existing.locator ?? '')
    const cambios = [
      ...cambioSi('dia', 'Día', hasDates ? existing.dateIso : null, l.fecha),
      ...cambioSi('hora', 'Hora', existing.time, l.hora),
      ...cambioSi('reserva', 'Nº de reserva', guardado, l.localizador),
    ]
    void preguntarSiCambiar(isExcursion ? 'reserva' : 'entrada', cambios).then((si) => {
      if (si) return
      setFields((previo) => ({ ...previo, dateIso: existing.dateIso ?? previo.dateIso, time: existing.time ?? previo.time }))
      setHoraLeida(null)
      if (guardado) (isExcursion ? setLocalizadorEx : setLocalizadorDeEntrada)(guardado)
    })
  }
  // (La lectura que llega ya hecha —desde la tarjeta de una entrada reservada— pone su día y su hora.)
  useEffect(() => {
    // (V115a) Una excursión NUEVA leída de su documento toma también su día; una ya reservada no cambia de día.
    if (lecturaEx && !existing && hasDates && lecturaEx.fecha) setFields((previous) => ({ ...previous, dateIso: lecturaEx.fecha! }))
    if (!lectura) {
      // (V131b §2) Una excursión ya guardada, con un papel que dice otra hora o nº.
      if (lecturaEx && existing) preguntarPorElPapel(lecturaEx)
      return
    }
    setFields((previous) => ({ ...previous, dateIso: hasDates && lectura.fecha ? lectura.fecha : previous.dateIso, time: lectura.hora ?? previous.time }))
    if (existing) preguntarPorElPapel(lectura)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  // La hoja de la hora (Tanda 6m) es lo primero para una entrada; el formulario de siempre (email, captura, a mano) sigue detrás de «Rellenar desde el email o el PDF» y para las excursiones.
  const [view] = useState<'hora' | 'form'>('hora')
  const fileRef = useRef<HTMLInputElement>(null)

  const set = (patch: Partial<Fields>) => setFields((previous) => ({ ...previous, ...patch }))

  // El día de la reserva: el de su fecha; sin fechas en el viaje, el que se elige.
  const resolvedDay = hasDates ? (fields.dateIso ? dayOnDate(route, fields.dateIso) : null) : (days.find((day) => String(day.dayNumber) === fields.dayNumber) ?? null)
  const outside = hasDates && Boolean(fields.dateIso) && !resolvedDay
  const validTime = /^\d{1,2}:\d{2}$/.test(fields.time)
  // (V49) La hora de recogida de una excursión es opcional: sin hora, la tarjeta no la enseña (nunca se guarda una que el viajero no escribió).
  const ready = Boolean(resolvedDay && (validTime || isExcursion))
  const bigPlace = target.placeNames.find((name) => sitiosGrandes.includes(name)) ?? null
  const isFreeTour = target.refId === 'Free Tour'
  // (V119a §5) El free tour y cualquier tour gratis no llevan precio.
  const sinPrecio = isFreeTour || esTourGratis({ refId: target.refId, name: target.name, excursion: target.excursion })
  // El sitio cuyas horas de entrada se piden al servidor: el grande, o el primero que cubre la entrada (el Free Tour no tiene: sus cinco horas son fijas).
  const esLibre = target.libre === true || esReservaLibre(existing)
  const hoursPlace = isExcursion || isFreeTour || esLibre ? null : (bigPlace ?? target.placeNames[0] ?? null)
  const tripDates = hasDates && days.length > 0 ? { min: dateOfDay(route, days[0]) ?? undefined, max: dateOfDay(route, days[days.length - 1]) ?? undefined } : null

  const dayLabel = (day: (typeof days)[number]) => `${dayLineOf(route, day)}${day.id === target.currentDayId ? ' · aquí está ahora' : ''}`
  /** La ficha de cada día (Tanda 6s): «Mar 10» con fechas, «Día 1» sin ellas. */
  const chipText = (day: (typeof days)[number]) => {
    const iso = hasDates ? dateOfDay(route, day) : null
    if (!iso) return `Día ${day.dayNumber}`
    const date = new Date(`${iso}T12:00:00`)
    const weekday = new Intl.DateTimeFormat('es-ES', { weekday: 'short' }).format(date).replace('.', '')
    return `${weekday.charAt(0).toUpperCase()}${weekday.slice(1)} ${date.getDate()}`
  }
  // Los días en que ese sitio está cerrado (con los horarios de los datos): la ficha sale apagada con «Cerrado». Sin fechas no se sabe qué día de la semana es: ninguno.
  const [closedIsos, setClosedIsos] = useState<Set<string>>(() => new Set())
  const tripIsos = useMemo(() => (hasDates ? days.map((day) => dateOfDay(route, day)).filter((iso): iso is string => Boolean(iso)) : []), [days, hasDates, route])
  // (V49) Excursión: TODOS los días completos del viaje (no el de llegada ni el de vuelta), con el de la ruta marcado «En tu ruta»; solo se quita uno que ya tiene OTRA excursión reservada.
  const chipDays = isExcursion ? excursionTargetDays(route).filter((day) => day.id === target.currentDayId || !isDayPinned(route, reservations.filter((item) => item.id !== existing?.id && item.refId !== target.refId), day)) : days
  const closedKey = hoursPlace && tripIsos.length > 0 ? `${hoursPlace}|${tripIsos.join(',')}` : null
  useEffect(() => {
    if (!closedKey || !hoursPlace) {
      setClosedIsos(new Set())
      return
    }
    let cancelled = false
    fetch('/api/reservation-hours', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ destination: route.destination, place: hoursPlace, month: route.answers.month ?? null, season: route.answers.season ?? null, dates: tripIsos }),
    })
      .then((response) => (response.ok ? (response.json() as Promise<{ cerrados?: string[] }>) : null))
      .then((body) => {
        if (!cancelled) setClosedIsos(new Set(body?.cerrados ?? []))
      })
      .catch(() => {
        if (!cancelled) setClosedIsos(new Set())
      })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [closedKey])
  const isClosedDay = (day: (typeof days)[number]) => {
    const iso = hasDates ? dateOfDay(route, day) : null
    return Boolean(iso) && closedIsos.has(iso as string)
  }
  const pickDay = (day: (typeof days)[number]) => {
    if (isClosedDay(day)) return
    if (hasDates) set({ dateIso: dateOfDay(route, day) ?? '' })
    else set({ dayNumber: String(day.dayNumber) })
  }
  // Si el día de partida está cerrado, se parte del primero que abre.
  useEffect(() => {
    if (closedIsos.size === 0 || !resolvedDay || !isClosedDay(resolvedDay)) return
    const open = days.find((day) => !isClosedDay(day))
    if (open) pickDay(open)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [closedIsos])

  // Las horas a las que se puede entrar ese día (Coliseo, Museos, Galería y el resto de entradas): la rueda solo enseña esas.
  const hoursKey = hoursPlace && resolvedDay ? `${hoursPlace}|${fields.dateIso}|${resolvedDay.id}` : null
  const entryHours = useHorarioDeEntrada({ destination: route.destination, place: hoursPlace, dateIso: hasDates ? fields.dateIso : null, month: route.answers.month ?? null, season: route.answers.season ?? null }, hoursKey)
  const window0 = entryHours && !entryHours.cerrado && entryHours.ventanas.length > 0 ? { min: entryHours.ventanas[0].desde, max: entryHours.ventanas[entryHours.ventanas.length - 1].hasta } : null
  // (V103l) La última hora que se puede elegir es una hora antes del cierre (o la última entrada, si es antes): lo trae el servidor en `ventanas`. La de una reserva ya guardada, o la leída de su documento, se respeta.
  const horaPropia = (() => {
    const h = horaLeida ?? existing?.time ?? null
    return h && /^\d{1,2}:\d{2}$/.test(h) ? h.padStart(5, '0') : null
  })()
  const ventanasDeEntrada = !isExcursion && !isFreeTour && entryHours && !entryHours.cerrado && entryHours.ventanas.length > 0 ? entryHours.ventanas : null
  const sePuedeGuardar = (hora: string) => !ventanasDeEntrada || hora === horaPropia || Boolean(entryHours?.turnos?.includes(hora)) || ventanasDeEntrada.some((v) => hora >= v.desde && hora <= v.hasta)
  useEffect(() => {
    if (fields.time && /^\d{1,2}:\d{2}$/.test(fields.time) && !sePuedeGuardar(fields.time.padStart(5, '0'))) setFields((previous) => ({ ...previous, time: '' }))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entryHours])
  // Las horas del campo «Hora de entrada» del formulario: de 5 en 5 dentro de esos tramos, más la que ya tiene.
  const horasDelCampo = useMemo(() => {
    if (!ventanasDeEntrada) return undefined
    const min = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5))
    const out = new Set<string>(horaPropia ? [horaPropia] : [])
    for (const v of ventanasDeEntrada) for (let m = Math.ceil(min(v.desde) / 5) * 5; m <= min(v.hasta); m += 5) out.add(`${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`)
    return [...out].sort()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ventanasDeEntrada, horaPropia])
  /** Las horas de la rueda (Tanda 6y9: de la apertura a la ÚLTIMA ENTRADA oficial de esa fecha, o los turnos reales del sitio). La hora de la reserva que ya hay siempre está. */
  // La API de consulta (parte 1, con el interruptor encendido): las horas LIBRES de ese día según el calendario, con las plazas si quedan pocas. Se pide de nuevo cada vez que se abre el selector
  // (sin la caché de una hora) para que las plazas estén al día. Sin datos o con el interruptor apagado, la rueda de siempre. Desde «Añádela»/«Cambiar» (modo por defecto): cualquier hora, sin filtros ni avisos.
  const [aperturas, setAperturas] = useState(0)
  useEffect(() => {
    if (view === 'hora') setAperturas((n) => n + 1)
  }, [view])
  const modoReservar = target.modo === 'reservar'
  const lugarDeLasHoras = isExcursion || esLibre ? null : isFreeTour ? 'Free Tour' : (bigPlace ?? target.placeNames[0] ?? null)
  const claveDeLasHoras = view === 'hora' && hasDates && fields.dateIso && resolvedDay && aperturas > 0 ? `${lugarDeLasHoras}|${fields.dateIso}|${aperturas}` : null
  const horasApi = useHorasLibres(lugarDeLasHoras, hasDates ? fields.dateIso : null, route.destination, claveDeLasHoras)
  const horasDelDia = horasApi.estado === 'ok' ? horasApi.datos : null
  // (V69, apartado 4; Design «Free Tour Hora» H1-H3) LAS HORAS EN BOTONES. Una consulta al abrir la hoja (`/api/civitatis/horas-rango`, una sola vez por apertura, solo con Civitatis encendida): las horas libres de TODOS los días del viaje de ese sitio,
  // unos 2-4 KB (≈10 días × ≈5 horas). Con ellas se marcan los días «Agotado» y se tachan las horas agotadas de cada día; sin datos, las seis horas de siempre del Free Tour. La rueda libre se queda para lo que no tiene horas fijas.
  const { datos: rangoDeHoras, cargando: cargandoHoras } = useHorasEnRangoConEstado(lugarDeLasHoras, tripIsos[0] ?? null, tripIsos[tripIsos.length - 1] ?? null, route.destination, view === 'hora' && hasDates && aperturas > 0 && lugarDeLasHoras && tripIsos.length > 0 ? `${lugarDeLasHoras}|${aperturas}` : null)
  const llegadaUtil = useLlegadaUtil(route)
  // (V114b, punto 7) «Otra hora»: la que el viajero pone con la rueda (la reservó a otra hora o con otra empresa). Mientras valga, la hora puesta no se borra aunque no sea una de los botones.
  const [otraHora, setOtraHora] = useState(false)
  const usaRango = Boolean(rangoDeHoras?.conHorasFijas)
  const diaDelRango = usaRango && hasDates && fields.dateIso ? (rangoDeHoras?.dias[fields.dateIso] ?? null) : null
  // Botones: siempre en el Free Tour; en una entrada, solo si Civitatis da horas fijas para ese día y se está reservando (con «Añádela»/«Cambiar» el viajero pone la hora que ya tiene).
  const conBotones = !isExcursion && !esLibre && hasDates && (isFreeTour || (modoReservar && diaDelRango != null))
  const diaSinHoras = (iso: string | null) => {
    const dia = usaRango && iso ? rangoDeHoras?.dias[iso] : null
    return Boolean(dia && (dia.sinPlazas || dia.horas.length === 0))
  }
  const diaAgotado = conBotones && diaSinHoras(fields.dateIso)
  const esDiaDeLaLlegada = Boolean(fields.dateIso) && llegadaUtil.fechaLlegada === fields.dateIso
  const horasBotones = useMemo(() => {
    if (!conBotones || diaAgotado) return []
    const dia = diaDelRango
    const delViaje = usaRango ? [...new Set(Object.values(rangoDeHoras?.dias ?? {}).flatMap((d) => d.horas.map((h) => h.hora)))] : []
    // La recomendada de la V60 (la primera libre que cabe después de cuando puede estar allí), solo si cae en ESTE día.
    // (En otro día que el de la ruta, la hora a la que la ruta lleva a ese sitio donde está ahora.)
    const laParada = (stop: Stop) => (isFreeTour ? stop.isFreeTour : !stop.isNightExperience && target.placeNames.includes(stop.name))
    const horaRuta = (resolvedDay?.stops.find(laParada) ?? route.days.flatMap((day) => day.stops).find(laParada))?.time ?? null
    const rec = usaRango && fields.dateIso ? recomendarHora(rangoDeHoras, fields.dateIso, horaRuta, tripIsos, { fechaLlegada: llegadaUtil.fechaLlegada, horaUtilMin: llegadaUtil.utilMin, aterrizaHHMM: llegadaUtil.aterriza }) : null
    return horasDeInicio({
      libres: dia ? dia.horas : null,
      delViaje,
      recomendada: rec && rec.tipo === 'hora' && rec.dia === fields.dateIso ? rec.hora : null,
      utilMin: esDiaDeLaLlegada ? llegadaUtil.utilMin : null,
      propia: existing?.time ?? horaLeida ?? null,
      moneda: rangoDeHoras?.moneda ?? null,
    }).filter((h) => sePuedeGuardar(h.hora))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conBotones, diaAgotado, diaDelRango, usaRango, rangoDeHoras, fields.dateIso, resolvedDay?.id, esDiaDeLaLlegada, llegadaUtil.utilMin, existing?.time, horaLeida])
  // Si la hora puesta ya no se puede elegir en este día (otro día, agotada, antes de llegar): se quita; la hora no se pone sola.
  useEffect(() => {
    if (!conBotones || !fields.time || otraHora) return
    const hora = fields.time.length === 4 ? `0${fields.time}` : fields.time
    if (diaAgotado || (horasBotones.length > 0 && !horasBotones.some((h) => h.hora === hora && sePuedeElegir(h)))) setFields((previous) => ({ ...previous, time: '' }))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conBotones, diaAgotado, horasBotones])
  const listo = ready && !diaAgotado
  /** (V116b) Lo que falta, para marcarlo al tocar [Guardar] apagado. */
  const loQueFaltaEnLaHoja = (): string[] => [!resolvedDay || diaAgotado ? '[data-dias-filas], [data-campo-dia]' : '', !validTime && !isExcursion ? '[data-hora-de-la-hoja], [data-campo-hora]' : ''].filter(Boolean)
  const filtrando = horasDelDia != null && horasDelDia.horas.length > 0 && modoReservar
  const wheelItems = useMemo(() => {
    const horaDePartida = horaLeida ?? existing?.time ?? igual?.reserva.time ?? null
    const propia = horaDePartida && /^\d{1,2}:\d{2}$/.test(horaDePartida) ? (horaDePartida.length === 4 ? `0${horaDePartida}` : horaDePartida) : null
    // (10S3 §5) El Free Tour: la misma rueda de las entradas, sin las seis horas fijas nuestras.
    const base = isFreeTour ? (propia && !FREE_TOUR_RUEDA.includes(propia) ? [...FREE_TOUR_RUEDA, propia].sort() : FREE_TOUR_RUEDA) : horasDeLaRueda(entryHours, propia)
    return filtrando ? ruedaConHorasLibres(base, horasDelDia, propia) : base
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entryHours, filtrando, horasDelDia, horaLeida])
  // (V108a) `hasHours` falso (entrada de todo el día): solo se elige el día; la hora de la ruta se guarda sola y no se pregunta.
  const soloElDia = civitatisActiva() && modoReservar && !isExcursion && !conBotones && horasDelDia?.conHoras === false
  const pickupItems = useMemo(() => {
    const out: string[] = []
    for (let m = 300; m <= 660; m += 5) out.push(`${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`)
    return out
  }, [])
  const rueda = isExcursion ? pickupItems : wheelItems
  // (10S9b §3) La hora NO se pone sola: la rueda sale con un ejemplo en gris (la de partida de abajo) que no cuenta hasta que el viajero la elige. Una excursión parte de su hora de salida
  // (la primera de su línea) o, si no la hay, de las 07:00. Una entrada parte de la de la reserva que ya hay (o la del dueño); si no, la hora a la que la ruta llega a ese sitio ese día, y si no está,
  // las 9:00 (10:00 en el Free Tour); siempre la más cercana de las horas del sitio.
  const horaDePartida = useMemo(() => {
    if (isExcursion) {
      const first = target.excursion?.page?.stops?.[0]?.time
      return first && pickupItems.includes(first) ? first : '07:00'
    }
    const asMin = (hhmm: string) => Number(hhmm.split(':')[0]) * 60 + Number(hhmm.split(':')[1])
    const enLaRuta = resolvedDay?.stops.find((stop) => (isFreeTour ? stop.isFreeTour : !stop.isNightExperience && target.placeNames.includes(stop.name)))
    const llegada = enLaRuta && /^\d{1,2}:\d{2}$/.test(enLaRuta.time ?? '') ? asMin(enLaRuta.time) : NaN
    const wanted = igual?.reserva.time ? asMin(igual.reserva.time) : validTime ? asMin(fields.time) : Number.isNaN(llegada) ? (isFreeTour ? 10 : 9) * 60 : llegada
    return wheelItems.reduce((best, item) => (Math.abs(asMin(item) - wanted) < Math.abs(asMin(best) - wanted) ? item : best), wheelItems[0])
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wheelItems, isExcursion, resolvedDay?.id, pickupItems])

  useEffect(() => {
    if (soloElDia && !validTime && horaDePartida) setFields((previous) => ({ ...previous, time: horaDePartida }))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [soloElDia, validTime, horaDePartida])

  const [plan, setPlan] = useState<ReservationPlan | null>(null)
  // La respuesta del servidor para esta hora y este día aún no ha llegado: no se guarda hasta entonces (la hoja de «mover el día» y la regla 17 salen con ella).
  const [planDoneKey, setPlanDoneKey] = useState<string | null>(null)
  // (En una ruta a mano no se pregunta qué día se mueve: ninguno se mueve, la reserva se queda en el día y a la hora del viajero. Tanda 6y.)
  // (Tanda 10S3, apartado 5) El Free Tour no mueve días, y una entrada cuyo sitio YA está en el día de la fecha elegida se queda donde está con su hora (10N10 §3d): en los dos casos no se pide el plan y no sale el mensaje de «mover el día».
  // (V103j) Sin pase la reserva solo va a su día y a su hueco: no hay días que mover, ni plan que pedir, ni hoja de cambiar días.
  const sinPase = usePasePintable() === 'sin'
  const yaEnSuDia = Boolean(resolvedDay?.stops.some((parada) => (isFreeTour ? parada.isFreeTour : target.placeNames.includes(parada.name))))
  const planKey = resolvedDay && bigPlace && !isFreeTour && !yaEnSuDia && !isExcursion && !target.sugerencia && !esLibre && validTime && !isManualRoute(route) && !esInvitado && !sinPase ? `${resolvedDay.id}|${fields.dateIso}|${bigPlace}|${fields.time}` : null
  // «¿Para quién es?» (Tanda 10N §8): solo el dueño y solo en un viaje compartido. El dueño va siempre marcado; una reserva de antes de compartir cuenta como «solo para mí».
  // (Tanda 10N5 §6c) También quien reserva en un viaje de otra persona dice para quién es: la pagó él y, si es para varios, entra en las cuentas del grupo. Siempre va marcado quien reserva.
  const paraQuienVisible = grupo.compartido
  const personasDelViaje = useMemo(() => [...grupo.gente].sort((a, b) => Number(b.esAdmin) - Number(a.esAdmin)), [grupo.gente])
  const adminId = personasDelViaje.find((p) => p.esAdmin)?.id ?? null
  const quienReservaId = esInvitado ? grupo.yoId : adminId
  // (V120b §3) «¿Quién va?» viene con TODOS marcados (una entrada ya guardada, con los suyos); «¿Quién la ha pagado?», quien la pone.
  const [marcados, setMarcados] = useState<string[]>(() => {
    const antes = (existing?.paraQuien ?? []).filter((id) => personasDelViaje.some((p) => p.id === id))
    if (existing) return [...new Set([...(quienReservaId ? [quienReservaId] : []), ...antes])]
    return personasDelViaje.map((p) => p.id)
  })
  const [pagadoPor, setPagadoPor] = useState<string[]>(() => {
    const antes = ((existing as { pagadoPor?: string[] | null } | null)?.pagadoPor ?? []).filter((id) => personasDelViaje.some((p) => p.id === id))
    // (V121b, cambia V120b §3) Siempre quien sube o añade la reserva, vaya o no.
    return antes.length > 0 ? antes : quienReservaId ? [quienReservaId] : []
  })
  const pagan = pagadoPor
  const permisos = usePermisosDelViaje()
  // (V46) Quien la añade sale marcado, pero se puede desmarcar (si la compra para otros). Siempre queda al menos una persona marcada.
  const alternarPersona = (id: string) => setMarcados((previous) => (previous.includes(id) ? (previous.length > 1 ? previous.filter((other) => other !== id) : previous) : [...previous, id]))
  // (V124a §1) UNA sola hoja: día y hora, quién va, las entradas, «Más datos», el precio y quién la ha pagado; [Guardar] fijo abajo. La cuenta sale sola de quién va.
  const verDias = !soloDatos
  const alternarPagado = (id: string) => {
    setPagadoPor(pagan.includes(id) ? pagan.filter((other) => other !== id) : [...pagan, id])
  }
  // (V115a, punto 4) «Punto de encuentro»: opcional, relleno con el nuestro (el de la excursión o el del Free Tour del destino).
  const puntoNuestro = (isExcursion ? target.excursion?.meetingPoint : isFreeTour ? freeTourEntry?.meeting_point : null) ?? null
  const campoPunto = (
    <CasillaDeDatos rotulo="Punto de encuentro" valor={puntoTocado || fields.meetingPoint ? fields.meetingPoint : (puntoNuestro ?? '')} onChange={(v) => { setPuntoTocado(true); set({ meetingPoint: v }) }} ejemplo={puntoNuestro ?? 'Plaza de la Catedral'} max={160} dato="punto-encuentro" ancha />
  )
  const draftReservation = (): Reservation | null => {
    if (!resolvedDay) return null
    return {
      id: `res-${Date.now()}`,
      kind: target.kind,
      refId: target.refId,
      name: target.name,
      placeNames: target.placeNames,
      dateIso: hasDates ? fields.dateIso : null,
      dayNumber: hasDates ? null : resolvedDay.dayNumber,
      time: fields.time.length === 4 ? `0${fields.time}` : fields.time,
      returnTime: fields.returnTime || null,
      // Si es igual al nuestro no se guarda: la tarjeta ya lo enseña y así sigue nuestros datos.
      meetingPoint: fields.meetingPoint.trim() && fields.meetingPoint.trim() !== puntoNuestro ? fields.meetingPoint.trim() : null,
      locator: fields.locator.trim() || null,
      excursionId: target.excursion?.id ?? null,
      excursionData: target.excursion ?? null,
      precio: sinPrecio ? null : precio.importe,
      ...(paraQuienVisible ? { paraQuien: marcados, pagadoPor: !sinPrecio && precio.importe && (marcados.length > 1 || pagan.some((id) => id !== quienReservaId)) ? pagan : null } : {}),
      // (El nombre corto con artículo —«el Coliseo»— viaja con la reserva: así el aviso que crea la base de datos lo dice bien.)
      shortName: nombresCortos?.[target.refId] ?? existing?.shortName ?? null,
      // (V89, §6b) Lo que INCLUYE la actividad (comida, cena…) viaja con la reserva, para que se quite la comida de la app sin adivinar por el nombre. Sin migración: es un campo más de la reserva.
      ...(isExcursion && incluyeEscrito.trim() && incluyeEscrito.trim() !== incluyeInicial ? { incluye: incluyeEscrito.trim() } : incluyeDeLaActividad ? { incluye: incluyeDeLaActividad } : existing?.incluye ? { incluye: existing.incluye } : {}),
      // (10S4) Lo escrito a mano en [Añadir otra reserva]: ni mueve ni rehace nada, solo vive en RESERVAS.
      ...(esLibre ? { noMueve: true } : {}),
    }
  }
  useEffect(() => {
    const draft = planKey ? draftReservation() : null
    if (!draft) {
      setPlan(null)
      return
    }
    let cancelled = false
    const others = reservations.filter((other) => !(other.kind === draft.kind && other.refId === draft.refId))
    // (Tanda 7, de pago: la hora de llegada y de vuelta del viajero viajan con la petición, o el plan de la reserva se calcularía sin ellas.)
    llegadaVueltaDe(route, [...others, draft])
      .then((vuelo) => fetch('/api/reservation-plan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        destination: route.destination,
        answers: route.answers,
        all_days: days.map((day) => ({ day_number: day.dayNumber, city: day.city })),
        must_include_places: route.mustIncludePlaces ?? [],
        inside_names: route.insideNames ?? [],
        reserva: { placeNames: draft.placeNames, dateIso: draft.dateIso, dayNumber: draft.dayNumber, time: draft.time },
        reservas: reservasParaMotor([...others, draft]),
        // (Cambiar una reserva que ya hay: el «antes» es el viaje como está ahora, con ella; así «mover el día» solo sale si la nueva hora o el nuevo día cambian algo.)
        reservas_antes: reservasParaMotor(existing && existing.refId === draft.refId ? [...others, existing] : others),
        ...vuelo,
      }),
    }))
      .then((response) => (response.ok ? (response.json() as Promise<ReservationPlan>) : null))
      .then((body) => {
        if (!cancelled) {
          setPlan(body)
          setPlanDoneKey(planKey)
        }
      })
      .catch(() => {
        if (!cancelled) {
          setPlan(null)
          setPlanDoneKey(planKey)
        }
      })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [planKey])
  const planPending = Boolean(planKey) && planDoneKey !== planKey

  const applyRead = (data: { fecha: string | null; hora: string | null; hora_vuelta: string | null; punto_encuentro: string | null; localizador: string | null }) => {
    setFields((previous) => ({
      ...previous,
      dateIso: data.fecha ?? previous.dateIso,
      time: data.hora ?? previous.time,
      returnTime: data.hora_vuelta ?? previous.returnTime,
      meetingPoint: data.punto_encuentro ?? previous.meetingPoint,
      locator: data.localizador ?? previous.locator,
    }))
    setRead(true)
  }

  const readBooking = async (body: Record<string, unknown>) => {
    setReading(true)
    setReadError(null)
    try {
      const response = await fetch('/api/read-booking', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kind: target.kind, name: target.name, year_hint: route.answers.dateRange ? Number(route.answers.dateRange.start.slice(0, 4)) : undefined, ...body }),
      })
      if (!response.ok) throw new Error('lectura')
      applyRead(await response.json())
    } catch {
      setReadError('No hemos podido leer la confirmación. Puedes añadirla a mano.')
    } finally {
      setReading(false)
    }
  }

  const onFile = async (file: File | undefined) => {
    if (!file) return
    if (file.size > MAX_FILE_BYTES && !file.type.startsWith('image/')) {
      setReadError('El archivo es demasiado grande. Prueba con una captura o añádela a mano.')
      return
    }
    setFileName(file.name)
    try {
      await readBooking({ file: await fileToBase64(file) })
    } catch {
      setReadError('No hemos podido abrir el archivo. Puedes añadirla a mano.')
    }
  }

  /** Los días que cambiarían de sitio y que no se pueden mover sin perder algo (un día que el viajero cambió, una excursión reservada, un día suyo): entonces no se mueve nada. */
  const blockedDay = (): number | null => {
    for (const change of plan?.cambios ?? []) {
      const day = route.days.find((candidate) => candidate.dayNumber === change.dayNumber)
      if (day && (day.originalSnapshot || day.userAdded || day.ownDay || day.dayType === 'excursion' || isDayPinned(route, reservations, day))) return change.dayNumber
    }
    return null
  }

  /** Guardar: la hora que elige el viajero se queda, siempre (Tanda 6v: la app nunca propone otra hora; el día usa la lista escrita de esa hora y, si no la hay, manda la reserva, sin preguntar). Antes, la hoja que explica qué día se mueve; si no se puede mover, la reserva se guarda en su día con un aviso (y en la campana). */
  // (V49) La excursión guardada en otro día MUEVE el día de excursión a ese día (aviso E1 con los días que cambian).
  const movExc = isExcursion && resolvedDay && !esInvitado ? movimientoDeExcursion(route, resolvedDay.id, (otro) => isDayPinned(route, reservations.filter((item) => item.id !== existing?.id && item.refId !== target.refId), otro)) : null
  // (V124a §1) «Las entradas»: un recuadro por persona marcada (la mía, la primera); sin gente en el viaje, solo la mía. Subir es gratis (V120e).
  const tipoDoc = isExcursion ? 'excursion' : 'entrada'
  const yoDeEntradas = (isExcursion ? billetesEx.yoId : billetes.yoId) ?? quienReservaId ?? 'yo'
  const docsDeEsta = docsDelViaje.filter((d) => d.tipo === tipoDoc && d.refId === target.refId)
  const comunAntes = comunQuitado ? null : (docsDeEsta.find((d) => d.clave === 'comun' && d.codigo) ?? null)
  const miCodigoDeAntes = ((isExcursion ? billeteExAntes?.codigo : billeteDeAntes?.codigo) ?? null) as CodigoDelBillete | null
  const codigoRecienLeido = ((isExcursion ? lecturaEx?.codigo : lectura?.codigo) ?? null) as CodigoDelBillete | null
  const conCodigo = (c: CodigoDelBillete | null) => (c && entradaConCodigo({ personas: null, localizador: null, dueno: null, actualizado: '', codigo: c }) ? c : null)
  const codigoDe = (id: string): CodigoDelBillete | null => {
    if (id in puestas) return puestas[id]?.codigo ?? null
    if (comunAntes) return conCodigo(comunAntes.codigo)
    const mio = id === yoDeEntradas ? (codigoRecienLeido ?? miCodigoDeAntes) : null
    return conCodigo(mio ?? docsDeEsta.find((d) => d.clave === id)?.codigo ?? null)
  }
  const ordenDeEntradas = (id: string) => (id === yoDeEntradas ? -1 : personasDelViaje.findIndex((p) => p.id === id))
  const idsDeEntradas = paraQuienVisible && marcados.length > 0 ? [...marcados].sort((a, b) => ordenDeEntradas(a) - ordenDeEntradas(b)) : [yoDeEntradas]
  const nombreEnEntradas = (id: string) => nombreVisible(nombreDe(personasDelViaje.find((p) => p.id === id)) ?? '') || 'Alguien'
  const soyAdmin = Boolean(personasDelViaje.find((p) => p.id === yoDeEntradas)?.esAdmin)
  const esNinoId = (id: string) => {
    const p = personasDelViaje.find((x) => x.id === id)
    return p ? esNino(p) : false
  }
  const puedeQuitarEntrada = (id: string) => {
    if (id in puestas) return true
    if (comunAntes) return id === yoDeEntradas || comunAntes.subidoPor === yoDeEntradas || soyAdmin
    return id === yoDeEntradas || soyAdmin || docsDeEsta.find((d) => d.clave === id)?.subidoPor === yoDeEntradas
  }
  /** (V124b §1) Al cambiar o quitar el de UNA persona cuando había uno para todos, los demás lo conservan (cada uno, su copia). */
  const copiasDelComun = (): Record<string, EntradaSubida> => {
    const codigo = comunAntes?.codigo
    return codigo ? Object.fromEntries(idsDeEntradas.map((id) => [id, { nombre: null, codigo }])) : {}
  }
  const ponerCodigos = (nuevas: Record<string, EntradaSubida | null>) => {
    respuestaQr.current = null
    const copias = copiasDelComun()
    if (comunAntes) setComunQuitado(true)
    setPuestas((antes) => ({ ...copias, ...antes, ...nuevas }))
    setBilleteTocado(true)
  }
  /** La papelera confirmada borra en el momento (si la reserva ya estaba guardada). */
  const borrarEntradaGuardada = (id: string) => {
    if (!existing) return
    const docs = useDocumentosDeEntrada.getState()
    const comun = comunAntes
    const doc = comun ?? docsDeEsta.find((d) => d.clave === id)
    if (comun) {
      docs.quitar(billetes.tripId, comun)
      // Los demás conservan la suya, cada uno con su copia.
      for (const x of idsDeEntradas) if (x !== id) docs.poner(billetes.tripId, { tipo: tipoDoc, refId: target.refId, clave: x, subidoPor: yoDeEntradas, para: idsDeEntradas, nombre: null, localizador: comun.localizador, personas: 1, codigo: comun.codigo })
    } else if (doc) docs.quitar(billetes.tripId, doc)
    if (id !== yoDeEntradas) return
    if (!isExcursion) return useBilleteStore.getState().quitarEntrada(billetes.tripId, target.refId)
    const mio = billetesEx.de(target.refId)
    if (mio) useBilleteStore.getState().ponerExcursion(billetesEx.tripId, target.refId, { personas: mio.personas, localizador: mio.localizador, codigo: null, dueno: mio.dueno })
  }
  // (V132c §1) Con confirmación y SIN [Deshacer] (la papelera ya pregunta).
  const quitarEntradaDe = (id: string) => {
    borrarEntradaGuardada(id)
    setBilleteTocado(true)
    const copias = copiasDelComun()
    if (comunAntes) setComunQuitado(true)
    setPuestas((antes) => ({ ...copias, ...antes, [id]: null }))
  }
  /** (V132c §1) La papelera de «La reserva»: con un solo QR para todos, se va de todos a la vez. */
  const quitarLaReservaDeTodos = () => {
    if (existing) {
      const docs = useDocumentosDeEntrada.getState()
      for (const d of docsDeEsta) docs.quitar(billetes.tripId, d)
      for (const d of docs.docs.filter((x) => x.tipo === tipoDoc && x.refId === refDeArchivos(target.refId))) docs.quitar(billetes.tripId, d)
      if (!isExcursion) useBilleteStore.getState().quitarEntrada(billetes.tripId, target.refId)
      else {
        const mio = billetesEx.de(target.refId)
        if (mio) useBilleteStore.getState().ponerExcursion(billetesEx.tripId, target.refId, { personas: mio.personas, localizador: mio.localizador, codigo: null, dueno: mio.dueno })
      }
    }
    respuestaQr.current = null
    setComunQuitado(true)
    setPuestas(Object.fromEntries(idsDeEntradas.map((id) => [id, null])))
    setBilleteTocado(true)
  }
  /** (V132c §1, E5) Los adultos que no salen en el papel: se pregunta por cada uno. */
  const [noSalen, setNoSalen] = useState<string[]>([])
  /** (V132g §1) Los archivos de «La reserva»: se guardan con la hoja. */
  const reservasSubidas = useReservasSubidas(tipoDoc, target.refId)
  /** (V133a) Los QR que no se sabe de quién son. */
  const sueltos = useCodigosSueltos(tipoDoc, target.refId)
  const sinEntrada = useSinEntrada(tipoDoc, target.refId)
  /** Lo subido desde la fila de una persona: un QR es el suyo; varios, uno por persona, sin preguntar (empezando por ella y siguiendo por quienes no tienen). */
  const repartirDesde = (fila: string, subidas: EntradaSubida[]) => {
    if (subidas.length === 0) return
    const van = idsDeEntradas.flatMap((id) => personasDelViaje.find((p) => p.id === id) ?? [])
    // (V133a) Uno solo: el de la fila, salvo que el papel diga que es de otra persona que va.
    if (subidas.length === 1) return ponerCodigos({ [personaDelTrozo(subidas[0].trozo ?? '', van)?.id ?? fila]: subidas[0] })
    if (van.length < 2) return ponerCodigos(repartirDesdeUna(subidas, idsDeEntradas.map((id) => ({ id, nombre: null })), fila, (id) => Boolean(codigoDe(id))))
    const r = repartirPorElPapel(subidas.map((x) => x.trozo ?? ''), van, { primero: fila, yaTiene: (id) => Boolean(codigoDe(id)), nombres: subidas.map((x) => x.nombre) })
    ponerCodigos(Object.fromEntries(Object.entries(r.puestos).map(([id, i]) => [id, subidas[i]])))
    sueltos.anadir(r.sueltos.map((x) => ({ codigo: subidas[x.indice].codigo, nombre: x.nombre })))
  }
  /** (V124b §1) «¿Es la misma para todos?»: un solo QR, varias personas y nadie más tiene ya el suyo. */
  const preguntarSiEsDeTodos = (fila: string, subida: EntradaSubida) => {
    if (paraQuienVisible && idsDeEntradas.length > 1 && subida.codigo.texto && idsDeEntradas.every((id) => id === fila || !codigoDe(id))) setQrAlSubir({ fila, subida })
  }
  const noCuadra = useNoCuadra()
  /** (V133c §2) UN solo QR y el papel dice para cuántas personas es: va a quien esté marcado; si no cuadra, se pregunta quién va. Sin decirlo el papel, no hace nada. */
  const unoParaTodosSegunElPapel = (fila: string, subidas: EntradaSubida[]): boolean => {
    const n = subidas.length === 1 && subidas[0].codigo.texto ? personasDelPapel(subidas[0].trozo) : null
    if (!n || n < 2 || !paraQuienVisible || idsDeEntradas.length < 2 || !idsDeEntradas.every((id) => id === fila || !codigoDe(id))) return false
    const aplicar = (ids: string[]) => {
      setMarcados(ids)
      ponerCodigos(Object.fromEntries([...new Set([...idsDeEntradas, ...ids])].map((id) => [id, ids.includes(id) ? subidas[0] : null])))
      respuestaQr.current = 'todos'
    }
    aplicar(idsDeEntradas)
    if (n !== idsDeEntradas.length) noCuadra.pedir({ personas: n, marcados: idsDeEntradas, cosa: isExcursion ? 'reserva' : 'entrada', aplicar })
    return true
  }
  /** (V121b §3) Las entradas con nombre: seguras, se apuntan solas; si no, se pregunta. */
  const ponerConNombres = (s: EntradaSubida[], ids: (string | null)[], total: Importe | null, cuenta: { delDocumento: number; van: number }) => {
    const van = s.flatMap((x, i) => (ids[i] ? [{ ...x, personaId: ids[i] }] : []))
    const quienes = van.map((x) => x.personaId!)
    ponerCodigos(Object.fromEntries(van.map((x) => [x.personaId!, x])))
    setNoSalen(van.length < cuenta.delDocumento ? [] : adultosQueNoSalen({ ids: idsDeEntradas, enElPapel: quienes, nombresEnElPapel: cuenta.delDocumento, yoId: yoDeEntradas, esNino: esNinoId, tiene: (id) => Boolean(codigoDe(id)) }))
    if (quienes.length) setMarcados((antes) => [...new Set([...(van.length < cuenta.delDocumento ? quienes : [...antes, ...quienes])])])
    if (total && cuenta.van > 0 && cuenta.van < cuenta.delDocumento) {
      precio.setMoneda(total.currency)
      precio.setTexto(textoDeImporte({ ...total, amount: precioDeLosQueVan(total.amount, cuenta.van, cuenta.delDocumento) }))
      setNotaDePrecio(textoDelPrecioPartido(cuenta.van, cuenta.delDocumento))
    } else setNotaDePrecio(null)
  }
  const alSubirEntradas = async (fila: string, archivo: File | File[]): Promise<string | null> => {
    // (V129a §3) Varios archivos de golpe: se juntan sus códigos.
    // (V133d §2) Desde la fila de una persona o desde «La reserva»: un billete o un hotel no se guardan aquí.
    const primero = Array.isArray(archivo) ? archivo[0] : archivo
    if (await desviarSiNoEsDeAqui(primero, tipoDoc)) return null
    let r: Awaited<ReturnType<typeof leerLasEntradas>> = null
    for (const a of Array.isArray(archivo) ? archivo : [archivo]) {
      const una = await leerLasEntradas(a)
      if (una) r = r ? { ...r, subidas: [...r.subidas, ...una.subidas], total: r.total ?? una.total, aviso: r.aviso ?? una.aviso } : una
    }
    if (!r) return 'No hemos podido abrir ese archivo. Prueba con una captura.'
    void reservasSubidas.anadir(Array.isArray(archivo) ? archivo : [archivo])
    const s = r.subidas
    const total = (r.total as Importe | null | undefined) ?? null
    if (unoParaTodosSegunElPapel(fila, s)) return r.aviso
    if (!paraQuienVisible || s.length === 0 || !s.every((x) => x.nombre)) {
      repartirDesde(fila, s)
      if (s.length === 1) preguntarSiEsDeTodos(fila, s[0])
      return r.aviso
    }
    const recordados = await recordadosDelViaje(billetes.tripId)
    const filas = s.map((x) => ({ nombre: x.nombre! }))
    const d = decisionesDeSalida(filas, personasDelViaje, recordados)
    if (todosSeguros(d)) {
      const ids = filas.map((x) => d[normalizarNombre(x.nombre)].personaId)
      const otra = s.length === 1 && ids[0] && ids[0] !== fila ? ids[0] : null
      const teniaYa = otra ? Boolean(codigoDe(otra)) : false
      ponerConNombres(s, ids, total, { delDocumento: s.length, van: s.length })
      // (V127a §1) La entrada de otra persona subida en esta fila: se dice, con [Deshacer].
      if (otra) {
        const nombre = nombreDe(personasDelViaje.find((p) => p.id === otra)) || 'otra persona'
        useAddFlowStore.setState({ toast: { message: `Esta entrada era de ${nombre}: la hemos puesto en la suya.`, previous: null, id: Date.now(), z: 200, conDeshacer: true, alDeshacer: () => { ponerCodigos({ [fila]: s[0] }); if (!teniaYa) setPuestas((antes) => ({ ...antes, [otra]: null })) } } })
      }
      // Un solo QR con MI nombre (entradas de grupo a nombre de quien compra): también se pregunta. Con el nombre de otra persona, es suyo.
      if (s.length === 1 && ids[0] === yoDeEntradas) preguntarSiEsDeTodos(yoDeEntradas, s[0])
    } else setPorNombres({ subidas: s, filas, recordados, total })
    return r.aviso
  }
  /** (V126b §2) El precio del papel y el aviso de que es un bono. */
  const [esBono, setEsBono] = useState(false)
  const ponerLoPagado = (l: DatosEntradaLeida | DatosExcursionLeida) => {
    if (l.bono) setEsBono(true)
    if (!l.total) return
    precio.setMoneda(l.total.currency)
    precio.setTexto(textoDeImporte(l.total))
  }
  /** (V126a §2) La compra subida desde el botón de junto a la X: día, hora, personas, localizador y los códigos, sin cerrar la hoja. */
  const leerEnLaHoja = async (archivo: File) => {
    const anio = route.answers.dateRange ? Number(route.answers.dateRange.start.slice(0, 4)) : undefined
    const l: DatosEntradaLeida | DatosExcursionLeida = isExcursion ? await leerExcursion(archivo, { anioPorDefecto: anio }) : await leerEntrada(archivo, { anioPorDefecto: anio })
    if (!l.fecha && !l.hora && !l.localizador && !l.personas && !l.codigo && !l.archivoConVarios) return l.aviso ?? 'No hemos podido leer ese archivo. Prueba con una captura.'
    const noVale = revisarFechasDelPapel([l.fecha], route.answers.dateRange?.start, route.answers.dateRange?.end, route.destination, 'Esta entrada')
    if (noVale) return noVale
    const punto = (l as Partial<DatosExcursionLeida>).puntoEncuentro ?? null
    if (existing) preguntarPorElPapel(l)
    setFields((previo) => ({ ...previo, dateIso: hasDates && l.fecha ? l.fecha : previo.dateIso, time: l.hora ?? previo.time, meetingPoint: punto ?? previo.meetingPoint }))
    if (l.hora) setHoraLeida(l.hora)
    if (punto) setPuntoTocado(true)
    if (l.personas) (isExcursion ? setPersonasEx : setPersonas)(String(l.personas))
    if (l.localizador) (isExcursion ? setLocalizadorEx : setLocalizadorDeEntrada)(l.localizador)
    setBilleteTocado(true)
    if (isExcursion) setMasExAbierto(true)
    else setMasAbierta(true)
    ponerLoPagado(l)
    if (l.archivoConVarios) return await alSubirEntradas(yoDeEntradas, l.archivoConVarios)
    void reservasSubidas.anadir([archivo])
    const codigo = conCodigo((l.codigo ?? null) as CodigoDelBillete | null)
    if (codigo) preguntarSiEsDeTodos(yoDeEntradas, { nombre: null, codigo })
    return null
  }
  // (V133b §2) [Subir entrada] con pase: el archivo ya viene elegido y se lee al abrir.
  // (V133d §2) Un papel que va a otro bloque cierra también esta hoja (como las demás).
  useEffect(() => {
    window.addEventListener('jutrip:cerrar-hoja', onClose)
    return () => window.removeEventListener('jutrip:cerrar-hoja', onClose)
  }, [onClose])
  const archivoMirado = useRef(false)
  useEffect(() => {
    if (!target.archivo || archivoMirado.current) return
    archivoMirado.current = true
    const elegido = target.archivo
    void desviarSiNoEsDeAqui(elegido, tipoDoc).then(async (va) => {
      if (va) return
      const mal = await leerEnLaHoja(elegido)
      if (mal) avisarFallo(typeof mal === 'string' ? mal : mal.titulo)
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const lasEntradas = (
    <>
    {esBono && <p data-es-un-bono className="m-0 text-[12.5px] leading-[1.35] text-text/55">Este bono se canjea por la entrada en taquilla.</p>}
    {notaDePrecio && <p data-nota-precio-partido className="m-0 text-[12.5px] leading-[1.35] text-text/55">{notaDePrecio}</p>}
    {porNombres && createPortal(
      <HojaNombresDelBillete
        filas={porNombres.filas}
        personas={personasDelViaje}
        yoId={quienReservaId ?? null}
        tripId={billetes.tripId}
        recordados={porNombres.recordados}
        kicker="Subir las entradas"
        titulo={`Esta entrada es de ${porNombres.filas.length} ${porNombres.filas.length === 1 ? 'persona' : 'personas'}`}
        onClose={() => setPorNombres(null)}
        onGuardar={(ids, cuenta) => {
          ponerConNombres(porNombres.subidas, ids, porNombres.total, cuenta)
          setPorNombres(null)
        }}
      />,
      document.body,
    )}
    {noCuadra.nodo && createPortal(noCuadra.nodo, document.body)}
    {noSalen.length > 0 && (
      <HojaNoSaleEnLaReserva
        persona={personasDelViaje.find((p) => p.id === noSalen[0]) ?? null}
        nombre={nombreEnEntradas(noSalen[0])}
        onNo={() => {
          const id = noSalen[0]
          setMarcados((antes) => antes.filter((x) => x !== id))
          setNoSalen((antes) => antes.slice(1))
        }}
        onSi={() => setNoSalen((antes) => antes.slice(1))}
      />
    )}
    <LasEntradas
      reservas={reservasSubidas}
      sueltos={sueltos}
      sinEntrada={sinEntrada}
      sonReservas={isExcursion}
      gente={personasDelViaje}
      onColocar={ponerCodigos}
      onEntraEnElViaje={(id) => setMarcados((antes) => [...new Set([...antes, id])])}
      freeTour={isFreeTour}
      personaDe={(id) => personasDelViaje.find((p) => p.id === id) ?? null}
      esNino={esNinoId}
      onQuitarLaReserva={quitarLaReservaDeTodos}
      titulo={target.name}
      ids={idsDeEntradas}
      yoId={yoDeEntradas}
      nombreDe={nombreEnEntradas}
      codigoDe={codigoDe}
      onArchivo={alSubirEntradas}
      onQuitar={quitarEntradaDe}
      puedeEditar={(id) => id === yoDeEntradas || permisos.rol !== 'recomendar'}
      puedeQuitar={puedeQuitarEntrada}
    />
    </>
  )
  // (V124b §1) Lo que llega ya leído de «Subir reserva»: el archivo se lee ENTERO; con varios QR se reparten, y con uno se pregunta si es para todos.
  const loLeidoMirado = useRef(false)
  useEffect(() => {
    if (loLeidoMirado.current) return
    loLeidoMirado.current = true
    const leida = isExcursion ? lecturaEx : lectura
    if (!leida) return
    ponerLoPagado(leida)
    // (V132g §1) El archivo con el que se abrió la hoja también queda en «La reserva».
    if (leida.original && !leida.archivoConVarios) void reservasSubidas.anadir([leida.original])
    if (leida.archivoConVarios) return void alSubirEntradas(yoDeEntradas, leida.archivoConVarios)
    const codigo = conCodigo((leida.codigo ?? null) as CodigoDelBillete | null)
    if (!codigo) return
    // Había uno para todos y ahora llega el mío: cambia solo el mío.
    if (comunAntes && !mismoCodigo(comunAntes.codigo, codigo)) return ponerCodigos({ [yoDeEntradas]: { nombre: null, codigo } })
    preguntarSiEsDeTodos(yoDeEntradas, { nombre: null, codigo })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const nombreDeLaExcursion = (target.excursion?.title ?? target.name).replace(/^Excursión (a la|a los|a las|al|a)\s+/i, 'excursión a ').replace(/^(?!excursión)/i, 'excursión: ')
  // (V69) `stage`: 'inicio' (el botón de guardar), 'mover' ([Cambiar los días]) o 'solo' ([Solo mover la entrada/la excursión]). `forzada`: «Guardarla igualmente» de «Revisa las horas»: se guarda sin meterla en el día.
  const save = (stage: 'inicio' | 'mover' | 'solo' = 'inicio', forzada: RevisionDeHoras | null = null) => {
    if (!resolvedDay || !listo) return
    // (V120e) Un solo QR subido como el mío y nadie más tiene el suyo: «¿Esta entrada vale para los N?».
    const nuevas = Object.entries(puestas).filter(([, x]) => x)
    if (nuevas.length === 1 && nuevas[0][0] === yoDeEntradas && nuevas[0][1]!.codigo.texto && paraQuienVisible && marcados.length > 1 && !respuestaQr.current && !comunAntes && marcados.every((id) => id === yoDeEntradas || !codigoDe(id))) {
      setPreguntaQr(stage)
      return
    }
    // Tanda 10N §8: la entrada de quien está en el viaje de otra persona es SUYA: va a su lista, no toca la ruta del dueño ni sus reservas.
    if (esInvitado) {
      const propia = draftReservation()
      if (!propia) return
      const previa = useMisReservas.getState().lista.find((r) => r.kind === propia.kind && r.refId === propia.refId) ?? null
      // (V129q §1) La misma entrada (sitio, día y hora) que ya está en el viaje: es la MISMA reserva, nunca dos. Si la compramos juntos, vuelvo a mi plaza y el precio se reparte; si aparte, va en mi cuenta.
      const yaEstaba = !previa && grupo.yoId ? (reservations.find((x) => x.kind === propia.kind && !esLibre && mismaEntrada({ refId: x.refId, fecha: x.dateIso ?? null, hora: x.time ?? null }, { refId: propia.refId, fecha: propia.dateIso ?? null, hora: propia.time ?? null })) ?? null) : null
      if (yaEstaba) {
        const yoId = grupo.yoId!
        const jefe = (nombreDe(personasDelViaje.find((p) => p.id === adminId)) || 'el grupo').toUpperCase()
        const hayPrecio = !sinPrecio && Boolean(precio.importe)
        // (V129w §8) Ya estaba y yo ya voy: se dice, sin tocar quién va ni el dinero.
        const miRespuesta = useDocumentosDeEntrada.getState().docs.find((d) => d.tipo === (isExcursion ? 'excursion' : 'entrada') && d.refId === propia.refId && d.clave === yoId)?.datos?.respuesta
        if (miRespuesta?.va !== false && (!yaEstaba.paraQuien?.length || yaEstaba.paraQuien.includes(yoId))) {
          guardarBilleteDeEntrada()
          avisarFallo('Esta reserva ya estaba en tu viaje.')
          onClose()
          return
        }
        void compradoJunto(comoSeCompro({ mio: fields.locator || localizadorDeEntrada || localizadorEx, suyo: yaEstaba.locator }), hayPrecio, jefe).then((juntos) => {
          if (!juntos) useMisReservas.getState().anadir({ ...propia, paraQuien: [yoId], pagadoPor: null })
          guardarBilleteDeEntrada()
          const tripId = isExcursion ? billetesEx.tripId : billetes.tripId
          const tipo = isExcursion ? ('excursion' as const) : ('entrada' as const)
          const docs = useDocumentosDeEntrada.getState()
          const fila = docs.docs.find((d) => d.tipo === tipo && d.refId === propia.refId && d.clave === yoId)
          docs.poner(tripId, { ...(fila ?? { tipo, refId: propia.refId, clave: yoId, subidoPor: yoId, para: personasDelViaje.filter((p) => !p.sinJutrip).map((p) => p.id), nombre: null, localizador: null, personas: null, codigo: null }), datos: { ...(fila?.datos ?? {}), respuesta: { va: true, en: new Date().toISOString() } } })
          if (juntos && miPermisoAhora() !== 'recomendar') {
            const antes = yaEstaba.paraQuien && yaEstaba.paraQuien.length > 0 ? yaEstaba.paraQuien : personasDelViaje.map((p) => p.id)
            useRouteStore.setState((s) => ({ reservations: s.reservations.map((r) => (r.id === yaEstaba.id ? { ...r, paraQuien: [...new Set([...antes, yoId])] } : r)) }))
          }
          avisarDeOtro(`${yaVasEn(cosaDe(isExcursion ? 'excursión' : 'entrada', true), adminId === yoId, jefe)}${!juntos && precio.importe ? ` · La tuya, comprada aparte: ${precioEnVista(precio.importe)}` : ''}`)
        })
        onClose()
        return
      }
      // (V120e) Si ya estaba en la de otro a otra hora (mismo sitio y día), sale de aquella: se dice, con [Deshacer].
      const antes = propia.kind === 'entrada' && grupo.yoId ? grupo.deOtros.find((x) => yaNoEstan(x, [...grupo.deOtros, { reserva: propia, compradorId: grupo.yoId! }]).includes(grupo.yoId!)) : undefined
      useMisReservas.getState().anadir(propia)
      guardarBilleteDeEntrada()
      if (antes) {
        const yo = nombreDe(personasDelViaje.find((p) => p.id === grupo.yoId)).trim().split(/\s+/)[0]?.toUpperCase() ?? ''
        useAddFlowStore.setState({
          toast: {
            message: `${yo} ya no está en la de las ${antes.reserva.time}`,
            previous: useRouteStore.getState().route,
            id: Date.now(),
            alDeshacer: () => {
              useMisReservas.getState().quitar(propia.id)
              if (previa) useMisReservas.getState().anadir(previa)
            },
          },
        })
      }
      onClose()
      return
    }
    // (V69, apartado 3) «Revisa las horas»: una reserva imposible (antes de aterrizar, después de salir el vuelo de vuelta, a la vez que otra) avisa ANTES de meterla en la ruta.
    if (stage === 'inicio' && !forzada) {
      const borrador = draftReservation()
      // (V103k) Y la entrada a una hora en la que el sitio está cerrado ese día (con el horario de su fecha).
      const revision = borrador ? juntarRevisiones([revisarLasHoras(route, borrador, reservations), revisarCierre(borrador, datosDeHorario)]) : null
      if (revision) {
        setRevision(revision)
        return
      }
    }
    // (V69, apartado 2) Antes de mover días por una entrada o una excursión, la hoja con lo que cambia (E1/E2): se aplica al elegir [Cambiar los días] o [Solo mover …].
    if (!forzada && movExc && stage === 'inicio') {
      setConfirming(true)
      return
    }
    const blocked = plan?.cambia && stage !== 'solo' ? blockedDay() : null
    if (!forzada && plan?.cambia && blocked == null && stage === 'inicio') {
      setConfirming(true)
      return
    }
    const reservation = draftReservation()
    if (!reservation) return
    if (forzada) {
      // Guardada igualmente: queda en RESERVAS con su línea naranja (la misma frase) y NO entra en el día como si cupiera.
      reservation.revisarHoras = true
    }
    let aviso: string | null = null
    const sitio = fichasSitiosGrandes.find((s) => s.nombre === bigPlace)?.el ?? 'el sitio'
    if (plan?.sinMover?.motivo === 'excursion' || (sinPase && !isExcursion && !esLibre && !isManualRoute(route) && resolvedDay.dayType === 'excursion')) {
      const excursion = resolvedDay.excursions?.find((option) => option.id === resolvedDay.selectedExcursionId)?.title ?? 'la excursión'
      aviso = `${ElDia(route, resolvedDay.dayNumber)} tienes la excursión a ${excursion.replace(/^Excursión (a la|a los|a las|al|a)\s+/i, '')}: no da tiempo a visitar también ${sitio}.`
    } else if (blocked != null) {
      aviso = `Tienes cambios tuyos en ${elDia(route, blocked)}: no se puede mover el día ${fichasSitiosGrandes.find((s) => s.nombre === bigPlace)?.del ?? ''} ${alDia(route, resolvedDay.dayNumber)} sin perderlos. La reserva queda guardada en Reservas y tu ruta no cambia.`
    }
    if (aviso) {
      reservation.noMueve = true
      reservation.aviso = aviso
      // El aviso se queda en la campana.
      useNoticesStore.getState().push({ id: `reserva-aviso-${reservation.id}`, kind: 'info', title: 'Tu reserva está guardada', text: aviso })
    }
    // (10S4) [Añadir otra reserva] con una sugerencia: el sitio entra en la ruta, en el día elegido, de primera, ANTES de guardar la reserva (así la reserva lo encuentra ya en su día y no pide nada al motor: el día no cambia).
    let llevarA: { dayId: string; stopId: string } | null = null
    // (V103j) Sin pase no entra «de primera»: la pone en su hueco por hora la propia reserva (colocarEnSuHora).
    if (target.sugerencia && !esLibre && !forzada && !sinPase) {
      try {
        llevarA = anadirComoPrimeraParada(resolvedDay.id, target.sugerencia, reservation)
      } catch (error) {
        console.error('[AddReservationSheet] no se pudo poner en la ruta', error)
      }
    }
    // (10S7b §7) Dónde estaba la parada antes: si la reserva la trae de otro día (o crea la del Free Tour), después se ilumina. Se lee aquí, en la pantalla, y no en el almacén de la ruta (que no puede mirar al del añadir: dependencia circular).
    const sitioDeLaParada = (stop: { name: string; isFreeTour?: boolean }) => (reservation.refId === FREE_TOUR_REF ? Boolean(stop.isFreeTour) : reservation.placeNames.includes(stop.name))
    const diaAntes = !llevarA && reservation.kind === 'entrada' && !esLibre ? (useRouteStore.getState().route?.days.find((day) => day.stops.some(sitioDeLaParada))?.id ?? null) : null
    const opciones = stage === 'solo' ? { solo: true } : {}
    // (V129e §5) Desde RESERVAS no se salta a DÍAS al guardar.
    const desdeReservas = useRouteStore.getState().mode === 'bookings'
    try {
      // (V49) Con el día de excursión movido, el aviso de abajo con [Deshacer].
      if (movExc && !forzada) withUndo(`Tu ${nombreDeLaExcursion}, el ${fechaCorta(dateOfDay(route, resolvedDay), resolvedDay.dayNumber)}`, () => addReservation(reservation, target.excursion ?? null, freeTourEntry, opciones))
      else addReservation(reservation, target.excursion ?? null, freeTourEntry, opciones)
      // (V129b §1) Quien se había quitado y vuelve a estar marcado: manda lo último.
      if (paraQuienVisible) marcarQueVuelven(isExcursion ? 'excursion' : 'entrada', target.refId, marcados)
    } catch (error) {
      // Si algo falla al moverla, la reserva se guarda en su día, sale un aviso y la app sigue.
      console.error('[AddReservationSheet] no se pudo mover', error)
      useNoticesStore.getState().push({ id: `reserva-error-${reservation.id}`, kind: 'info', title: 'Tu reserva está guardada', text: 'No hemos podido mover el día a la fecha de tu reserva. La reserva está guardada en Reservas y tu ruta se queda como estaba.' })
      try {
        useRouteStore.setState((state) => ({ reservations: state.reservations.some((other) => other.id === reservation.id) ? state.reservations : [...state.reservations, { ...reservation, noMueve: true }] }))
      } catch {
        // (Sin más que hacer: la reserva ya está en la lista o no se pudo guardar; la pantalla no se rompe.)
      }
    }
    guardarBilleteDeEntrada()
    onClose()
    // (V131a §8) Desde RESERVAS, lo que estaba en «Por reservar» se enseña donde ha ido.
    if (desdeReservas && !target.existing && (reservation.kind === 'entrada' || reservation.kind === 'excursion')) resaltarReserva(reservation.kind === 'excursion' ? 'excursiones' : 'entradas', reservation.refId)
    // (10S4) La app lleva a la parada nueva y la marca un momento.
    if (llevarA && !desdeReservas) llevarALaParada(llevarA.dayId, llevarA.stopId)
    else if (reservation.kind === 'entrada' && !esLibre) {
      // (10S7b §7) La reserva trae el Free Tour o una entrada de otro día: la parada se ilumina igual. Si no estaba (el Free Tour nuevo) o su día ha cambiado.
      const despues = useRouteStore.getState().route?.days.flatMap((day) => day.stops.filter((stop) => stop.reservedId === reservation.id).map((stop) => ({ dayId: day.id, stopId: stop.id })))[0]
      if (despues && despues.dayId !== diaAntes && !desdeReservas) llevarALaParada(despues.dayId, despues.stopId)
    }
  }

  /** (10S7 §3) Guarda el billete de la entrada (personas, localizador y código) en el móvil de esta persona. Sin nada que guardar, se quita el que hubiera. */
  /** (V124a §1) Pone en los documentos del viaje el QR de todos o el de cada uno. Devuelve true si ha quedado uno para todos. El mío va además a mi billete (lo de siempre). */
  const ponerLosPapeles = (refId: string, yoId: string | null, localizador: string | null) => {
    if (!yoId || !paraQuienVisible) return false
    const docs = useDocumentosDeEntrada.getState()
    const base = { tipo: tipoDoc, refId, subidoPor: yoId, para: marcados, nombre: null, localizador, personas: null } as const
    const mio = puestas[yoId]
    // El mismo papel en los recuadros de todos (o «Sí, para todos»): se guarda UNA vez, para todos.
    if (mio && marcados.length > 1 && (respuestaQr.current === 'todos' || marcados.every((id) => mismoCodigo(puestas[id]?.codigo, mio.codigo)))) {
      for (const d of docs.docs.filter((x) => x.tipo === tipoDoc && x.refId === refId && x.clave !== 'comun')) docs.quitar(billetes.tripId, d)
      docs.poner(billetes.tripId, { ...base, clave: 'comun', codigo: mio.codigo })
      return true
    }
    if (comunQuitado) docs.quitar(billetes.tripId, { tipo: tipoDoc, refId, clave: 'comun' })
    for (const [id, s] of Object.entries(puestas)) {
      if (!s) docs.quitar(billetes.tripId, { tipo: tipoDoc, refId, clave: id })
      else if (id !== yoId) docs.poner(billetes.tripId, { ...base, clave: id, codigo: s.codigo })
    }
    return false
  }
  /** (V123e §5) Sobre una reserva que ya estaba: qué ha cambiado el papel. */
  const apuntarLoCambiado = () => {
    const leida = isExcursion ? lecturaEx : lectura
    if (!existing || !leida) return
    const dia = (iso: string | null | undefined) => (iso ? fechaCortaDeIso(iso).toLowerCase() : null)
    avisarSiYaEstaba(Boolean(miCodigoDeAntes), [[leida.fecha, existing.dateIso], [leida.hora, existing.time]])
    apuntarActualizado(`entrada:${existing.refId}`, [
      { rotulo: 'día', antes: dia(existing.dateIso), despues: leida.fecha ? dia(fields.dateIso) : null },
      { rotulo: 'hora', antes: existing.time, despues: leida.hora ? fields.time : null },
    ])
  }
  const guardarBilleteDeEntrada = () => {
    apuntarLoCambiado()
    reservasSubidas.guardar({ yoId: yoDeEntradas, para: paraQuienVisible && marcados.length > 0 ? marcados : [yoDeEntradas] })
    sueltos.guardar({ yoId: yoDeEntradas, para: paraQuienVisible && marcados.length > 0 ? marcados : [yoDeEntradas] })
    sinEntrada.guardar({ yoId: yoDeEntradas, para: paraQuienVisible && marcados.length > 0 ? marcados : [yoDeEntradas] })
    /** Mi papel puesto o quitado en esta hoja (`undefined`: no se ha tocado). */
    const miNuevo = yoDeEntradas in puestas ? (puestas[yoDeEntradas]?.codigo ?? null) : undefined
    if (isExcursion) {
      // (V114d) Personas y nº de reserva de la excursión: en su billete privado (el código ya subido se conserva).
      const n = Number.parseInt(personasEx, 10)
      const p = Number.isFinite(n) && n > 0 ? n : null
      const l = localizadorEx.trim() ? localizadorEx.trim().toUpperCase() : null
      const codigo = miNuevo !== undefined ? miNuevo : (codigoRecienLeido ?? miCodigoDeAntes)
      const codigoNuevo = miNuevo !== undefined ? miNuevo : codigoRecienLeido
      if ((p || l || codigo || billeteExAntes) && (miNuevo !== undefined || codigoRecienLeido || p !== (billeteExAntes?.personas ?? null) || l !== (billeteExAntes?.localizador ?? null))) {
        useBilleteStore.getState().ponerExcursion(billetesEx.tripId, target.refId, { personas: p, localizador: l, codigo, dueno: billeteExAntes?.dueno ?? billetesEx.yoId })
      }
      // (V65) Excursión de más de una persona: mi documento recién leído lo ven también las demás.
      const enComun = ponerLosPapeles(target.refId, billetesEx.yoId, l)
      if (!enComun && codigoNuevo && billetesEx.yoId && paraQuienVisible && marcados.length > 1) useDocumentosDeEntrada.getState().poner(billetesEx.tripId, { tipo: 'excursion', refId: target.refId, clave: billetesEx.yoId, subidoPor: billetesEx.yoId, para: marcados, nombre: null, localizador: l, personas: p, codigo: codigoNuevo })
      return
    }
    if (target.kind !== 'entrada') return
    const n = Number.parseInt(personas, 10)
    const codigo = miNuevo !== undefined ? miNuevo : (codigoRecienLeido ?? miCodigoDeAntes)
    const datosBillete = { personas: Number.isFinite(n) && n > 0 ? n : null, localizador: localizadorDeEntrada.trim() || null, codigo }
    // (V65) Quién la ve: si «¿Para quién es?» cambió, los documentos ya subidos de esta entrada pasan a verla las personas nuevas (y dejan de verla las que se quitaron).
    if (paraQuienVisible && marcados.length > 0) useDocumentosDeEntrada.getState().cambiarPara(billetes.tripId, 'entrada', target.refId, marcados)
    if (!billeteTocado && billeteDeAntes) return
    // (V120e) Varios QR o uno para todos: cada uno en su sitio.
    const enComun = ponerLosPapeles(target.refId, billetes.yoId, datosBillete.localizador)
    if (datosBillete.personas || datosBillete.localizador || datosBillete.codigo) {
      useBilleteStore.getState().ponerEntrada(billetes.tripId, target.refId, { ...datosBillete, dueno: billeteDeAntes?.dueno ?? billetes.yoId })
      // (V65) Entrada de más de una persona: mi documento lo ven también las demás (el de cada una, con su nombre, lo sube cada una o se reparte desde «Las entradas de cada uno»).
      if (!enComun && paraQuienVisible && marcados.length > 1 && billetes.yoId && datosBillete.codigo && !comunAntes) useDocumentosDeEntrada.getState().poner(billetes.tripId, { tipo: 'entrada', refId: target.refId, clave: billetes.yoId, subidoPor: billetes.yoId, para: marcados, nombre: null, localizador: datosBillete.localizador, personas: datosBillete.personas, codigo: datosBillete.codigo })
    } else if (billeteDeAntes) useBilleteStore.getState().quitarEntrada(billetes.tripId, target.refId)
  }
  /** Lo leído de la entrada rellena el día, la hora, las personas y el localizador (se puede cambiar todo a mano) y guarda el código. */
  const aplicarLecturaDeEntrada = (leida: DatosEntradaLeida) => {
    setBilleteTocado(true)
    setFields((previous) => ({ ...previous, dateIso: hasDates && leida.fecha ? leida.fecha : previous.dateIso, time: leida.hora ?? previous.time }))
    if (leida.localizador) setLocalizadorDeEntrada(leida.localizador)
    if (leida.hora) setHoraLeida(leida.hora)
    if (leida.personas) setPersonas(String(leida.personas))
    if (leida.codigo) setPuestas((antes) => ({ ...antes, [yoDeEntradas]: { nombre: null, codigo: leida.codigo as CodigoDelBillete } }))
  }

  // (V45 §4) La hoja ya no pide el documento (se guarda primero y se sube después, desde la tarjeta): `aplicarLecturaDeEntrada` se conserva por si vuelve.
  void aplicarLecturaDeEntrada
  const showForm = tab === 'manual' || read
  const dateLabel = (iso: string) => {
    const day = dayOnDate(route, iso)
    return day ? dayLabel(day) : fechaDeLista(iso)
  }


  /** (V124a §3) «¿Quién va?» y el dinero, cada parte en su sitio de la hoja (la cuenta sale sola de quién va). */
  const dineroDeLaHoja = (parte: 'quien' | 'dinero') => (
    <BloqueDinero
      parte={parte}
      sinPrecio={sinPrecio}
      quienSinPrecio={paraQuienVisible && !soloDatos && igual?.modo !== 'comprar'}
      tipo={isFreeTour ? 'freetour' : isExcursion ? 'excursion' : 'entradas'}
      solo={!paraQuienVisible}
      personas={personasDelViaje.map((p) => ({ id: p.id, nombre: nombreDe(p), nino: esNino(p) }))}
      yoId={quienReservaId}
      paraQuien={marcados}
      onParaQuien={alternarPersona}
      precio={precio}
      pagadoPor={pagan}
      onPagadoPor={alternarPagado}
      cuenta={cuentaDelViaje(personasDelViaje.length, route.answers?.companion) === 'grupo' ? 'grupo' : 'conjunta'}
      permiso={permisos.rol}
      nombreAdmin={grupo.nombreAdmin}
    />
  )

  return createPortal(
    <div className="fixed inset-0 z-[90] flex items-end justify-center md:items-center" role="dialog" aria-modal="true" aria-labelledby="add-reservation-heading">
      <div className="trazo-notice-backdrop absolute inset-0" style={{ background: FONDO_DE_HOJA }} onClick={onClose} />
      {/* (Noche 24-25 nov, Design «Excursion Nueva» X1 / «Entradas Billete») La hoja es crema (#FBF3E2), con el tirador de siempre. */}
      <div className="hoja-marmol trazo-notice-panel relative flex max-h-[92dvh] w-full flex-col rounded-t-[32px] shadow-[0_-8px_40px_-12px_rgba(28,34,48,.35)] md:w-[440px] md:rounded-[28px]" style={{ background: '#FBF3E2' }}>
        <div className="flex shrink-0 justify-center pt-3" aria-hidden="true">
          <TiradorDeHoja />
        </div>
        {!isFreeTour && <div className="absolute z-10 empty:hidden" style={{ right: 60, top: 16 }} data-junto-a-la-x><SubirEnHoja bloque={tipoDoc} clave={isExcursion ? 'documento_excursion' : 'documento_entrada'} leer={leerEnLaHoja} /></div>}
        <CruzDeHoja onCerrar={onClose} estilo={{ right: 12, top: 12 }} />

        <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4">
          <div data-linea-del-papel />
          {view === 'hora' ? (
            <div>
              <div data-cabecera-de-formulario className="flex items-center gap-3 pr-12"><CirculoMarmol lado={48} datos="formulario"><Icono nombre={isExcursion ? "excursion" : isFreeTour ? "ruta" : "reservas"} size={22} /></CirculoMarmol><div className="min-w-0">
              {!soloDatos && <p className="max-w-[calc(100%-2.5rem)]" style={{ color: "#B58A2E", font: "600 10px 'Geist Mono',monospace", letterSpacing: '.14em', textTransform: 'uppercase' }}>
                {lectura ? target.name : isExcursion ? 'Excursión' : esLibre ? 'Reserva' : isFreeTour ? 'Free Tour' : 'Entrada'}
              </p>}
              <h2 data-titulo-de-hoja="1" id="add-reservation-heading" className={soloDatos ? "mt-1.5 titulo-de-hoja text-[26px] leading-none text-text" : "mt-1.5 titulo-de-hoja text-[25px] leading-[1.05] text-text"} data-hoja-titulo={soloDatos ? "datos-entrada" : undefined}>
                {lectura && !soloDatos ? "Revisa los datos" : soloDatos ? "Datos de la entrada" : target.name}
              </h2>
              </div></div>
              {/* (V64 §1) Tras subir el documento, siempre «Revisa los datos»: los campos ya rellenos con lo leído y [Guardar]. */}
              {lecturaEx && <p className="mt-2 text-[14px] font-medium leading-[1.4] text-text/75" data-reserva-leida="si">Hemos leído tu reserva. Revisa los datos y cámbialos si hace falta</p>}
              {lectura && !soloDatos && <p className="mt-2 text-[14px] font-medium leading-[1.4] text-text/75" data-reserva-leida={lectura.fuentes.length > 0 || lectura.codigo ? 'si' : 'no'}>{lectura.fuentes.length > 0 || lectura.codigo ? `Hemos leído tu ${isExcursion ? 'reserva' : 'entrada'}. Revisa los datos y cámbialos si hace falta` : (lectura.aviso ?? `No hemos podido leer tu ${isExcursion ? 'reserva' : 'entrada'}. Ponlo a mano.`)}</p>}
              {/* (V49) Las de día entero: solo caben en un día completo del viaje. */}
              {isExcursion && !soloDatos && target.excursion && !/medio/i.test(target.excursion.durationLabel ?? "") && (target.excursion.durationHours ?? 8) > 5 && (
                <p data-excursion-dia-entero className="mt-1.5 text-[13.5px] leading-[1.35] text-text/65">Es una excursión de día entero: solo se puede hacer un día completo del viaje.</p>
              )}
              {igual && (
                <p className="mt-2 text-[13.5px] leading-snug text-text/70" data-igual-que>
                  {igual.quien || 'El dueño'} {/ y |,/.test(igual.quien) ? 'van' : 'va'} el {diaDeLaReservaEnPalabras(route, igual.reserva)} a las {horaCorta(igual.reserva.time)}.{' '}
                  {igual.modo === 'comprar' ? 'Ya tienes elegidos ese día y esa hora.' : 'Apunta aquí la que ya tienes.'}
                </p>
              )}

              {verDias && (<>
              {/* Los días del viaje, en fichas que se deslizan de lado: el día que tiene en la ruta ya va marcado («En tu ruta»); un sitio cerrado ese día sale apagado. */}
              {/* (10S5) Los días ocupan todo el ancho, a partes iguales; si no caben en una fila (más de 4), en dos o más filas igual de llenas. */}
              <div className="mt-5" data-etiqueta-dia>
                <TituloDeSeccionDeHoja datos="dia-y-hora">Día y hora</TituloDeSeccionDeHoja>
              </div>
              <div className="mt-3 flex flex-col gap-1.5" role="group" aria-label="Día de tu reserva" data-dias-filas>
                {repartirEnFilas(chipDays).map((fila, indiceFila) => (
                  <div key={indiceFila} className="flex gap-1.5" data-dias-fila={indiceFila}>
                {fila.map((day) => {
                  const selected = resolvedDay?.id === day.id
                  const closed = isClosedDay(day)
                  const agotado = !closed && conBotones && diaSinHoras(hasDates ? dateOfDay(route, day) : null)
                  const inRoute = day.id === target.currentDayId
                  return (
                    <button
                      key={day.id}
                      type="button"
                      disabled={closed}
                      aria-pressed={selected}
                      onClick={() => pickDay(day)}
                      data-dia-cuadrado={day.id}
                      data-elegida={selected ? '1' : '0'}
                      // (10S3 §7) Todo lo que se elige va en cuadrados: el día, como las personas; el elegido, azul oscuro con ✓ dorado.
                      className="relative flex h-[62px] min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl px-1.5 transition-colors"
                      style={{
                        border: `1px solid ${selected ? '#1C2230' : 'rgba(181,138,46,.14)'}`,
                        boxShadow: selected ? '0 12px 20px -14px rgba(14,21,48,.7)' : closed ? 'none' : '0 1px 2px rgba(28,34,48,.05), 0 10px 18px -14px rgba(28,34,48,.3)',
                        background: selected ? 'var(--azul-noche-degradado)' : closed ? '#F1EADC' : agotado ? '#EFEAE0' : '#FFFDF9',
                        color: selected ? '#FBF3E2' : agotado ? 'rgba(28,34,48,.4)' : '#1C2230',
                        opacity: closed ? 0.5 : 1,
                        cursor: closed ? 'not-allowed' : 'pointer',
                      }}
                    >
                      {selected && (
                        <svg aria-hidden="true" data-dia-marca width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#F3D88F" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" style={{ position: 'absolute', top: 7, right: 8 }}>
                          <path d="M5 12.5l4.5 4.5L19 7.5" />
                        </svg>
                      )}
                      <span className="text-[14px] font-semibold" style={{ textDecoration: closed ? 'line-through' : 'none' }}>
                        {chipText(day)}
                      </span>
                      {agotado ? <span data-dia-agotado-marca className="text-[10.5px] font-semibold" style={{ color: selected ? '#F0B48A' : '#A04A2A' }}>Agotado</span> : (closed || inRoute) && <span className="text-[10.5px] font-medium opacity-70">{closed ? 'Cerrado' : 'En tu ruta'}</span>}
                    </button>
                  )
                })}
                  </div>
                ))}
              </div>
              {conBotones && (
                <p className="mt-4" data-etiqueta-hora style={ROTULO_DE_CASILLA}>
                  {isFreeTour ? 'Hora de inicio' : 'Hora de entrada'}
                  <Asterisco />
                </p>
              )}

              {conBotones && (
                diaAgotado ? (
                  <div data-dia-agotado className="mt-3.5 flex items-center gap-2.5 rounded-2xl p-3.5" style={{ background: '#FDF1DC', border: '1px solid rgba(200,100,30,.4)' }}>
                    <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="#C8641E" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="flex-none" aria-hidden="true">
                      <path d="M12 9v4M12 17h.01M10.3 3.9L2.4 18a2 2 0 0 0 1.7 3h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" />
                    </svg>
                    <span className="text-[14px] font-semibold leading-[1.35]" style={{ color: '#7A3E0E' }}>Este día no quedan plazas. Elige otro día.</span>
                  </div>
                ) : (
                  <div className="mt-2" data-hora-de-la-hoja="botones">
                    <HorasDeInicio horas={horasBotones} cargando={isFreeTour && cargandoHoras} sinPrecio={isFreeTour} elegida={validTime && !otraHora ? (fields.time.length === 4 ? `0${fields.time}` : fields.time) : null} onElegir={(hhmm) => { setOtraHora(false); set({ time: hhmm }) }} />
                    {/* (V114b, punto 7) Es «Ya la tengo»: puede haberla reservado a otra hora o con otra empresa. La rueda se abre dentro de la misma hoja. */}
                    {!(isFreeTour && cargandoHoras) && <BotonOtraHora hora={validTime ? fields.time : null} activa={otraHora} titulo={isFreeTour ? 'Hora del Free Tour' : 'Hora de la entrada'} ejemplo={horaDePartida} onElegir={(hhmm) => { setOtraHora(true); set({ time: hhmm }) }} />}
                  </div>
                )
              )}
              {!conBotones && !soloElDia && (
              <div className="mt-3.5" data-hora-de-la-hoja>
                <CampoDeHora
                  valor={validTime ? fields.time : null}
                  onChange={(hhmm) => set({ time: hhmm ?? '' })}
                  titulo={isExcursion ? 'Hora de recogida' : isFreeTour ? 'Hora del Free Tour' : 'Hora de la entrada'}
                  etiqueta={<>{isExcursion ? 'Hora de recogida' : isFreeTour ? 'Hora de inicio' : 'Hora de entrada'}{!isExcursion && <Asterisco />}</>}
                  ejemplo={horaDePartida}
                  items={rueda}
                  quitable={isExcursion}
                  datos="anadir"
                />
              </div>
              )}

              {!conBotones && civitatisActiva() && modoReservar && !isExcursion && horasApi.estado !== 'apagado' && (
                <div className="mt-3 space-y-1.5" data-civitatis-horas>
                  {horasApi.estado === 'cargando' && <p className="text-center text-[12.5px] text-text-soft">Mirando las horas libres…</p>}
                  {horasDelDia?.sinPlazas && (
                    <p className="text-center text-[12.5px] leading-snug text-accent-red" data-aviso="sin-plazas">
                      Ese día no quedan horas libres. Prueba otro día.
                    </p>
                  )}
                  {soloElDia && (
                    <p className="text-center text-[12.5px] leading-snug text-text/75" data-aviso="solo-dia">
                      Esta entrada es para todo el día: solo eliges el día.
                    </p>
                  )}
                  {horasDelDia && horasDelDia.precioDia != null && (
                    <p className="text-center text-[13px] font-semibold text-text" data-precio-del-dia>
                      {horasDelDia.originalDia != null && horasDelDia.originalDia > horasDelDia.precioDia && (
                        <s data-precio-original className="mr-1 font-medium opacity-50">
                          {precioTiendaEnVista(horasDelDia.originalDia, horasDelDia.moneda ?? undefined)}
                        </s>
                      )}
                      {horasDelDia.horas.length > 1 ? 'Desde ' : ''}
                      {precioTiendaEnVista(horasDelDia.precioDia, horasDelDia.moneda ?? undefined)} ese día
                    </p>
                  )}
                  {horasDelDia && horasDelDia.horas.some((h) => h.aviso) && (
                    <ul className="m-0 flex list-none flex-wrap justify-center gap-x-3 gap-y-0.5 p-0 text-[12.5px] text-text/75" data-aviso="plazas">
                      {horasDelDia.horas.filter((h) => h.aviso).map((h) => (
                        <li key={h.hora}>
                          {h.hora} · {h.aviso}
                        </li>
                      ))}
                    </ul>
                  )}
                  {avisoDeLaHora(horasDelDia, validTime ? fields.time : null) && (
                    <p className="text-center text-[12.5px] font-medium leading-snug text-text" data-aviso="plazas-de-esta-hora">
                      {avisoDeLaHora(horasDelDia, validTime ? fields.time : null)}
                    </p>
                  )}
                </div>
              )}

              {/* (V114b, puntos 6 y 7) Fuera el aviso de revisar la disponibilidad: si ya la tienes no importa, y si la vas a reservar la disponibilidad ya la da el proveedor. Además aparecía y se iba al llegar lo de la API. */}
              </>)}

              {/* (V124a §3) El orden de todas las hojas: los datos, quién va, los papeles, «Más datos» y el precio con quién lo ha pagado. */}
              {paraQuienVisible && (
                <div className="mt-5 flex flex-col gap-3" data-para-quien>
                  <TituloDeSeccionDeHoja datos="quien-va">Quién va</TituloDeSeccionDeHoja>
                  {dineroDeLaHoja('quien')}
                </div>
              )}

              {/* (V129t §3) «Las entradas» va DESPUÉS de «Quién va»: sus filas dependen de quién va. */}
              {igual?.modo !== 'comprar' && (
                <div className="mt-5 flex flex-col gap-3">
                  {lasEntradas}
                </div>
              )}


              {isExcursion && !soloDatos && (
                <div className="mt-5" data-excursion-mas-datos>
                  <MasDatosDeHoja abierto={masExAbierto} onToggle={() => setMasExAbierto((a) => !a)} resumen="Punto de encuentro, vuelta, nº de reserva…" datos="excursion" bajarAqui={Boolean(target.masDatos)}>
                    <div className="flex gap-2.5">
                      <div className="min-w-0 flex-1" data-mas-datos-campo="hora-vuelta">
                        <CampoDeHora valor={fields.returnTime || null} onChange={(h) => set({ returnTime: h ?? '' })} titulo="Hora de vuelta" etiqueta="Hora de vuelta" ejemplo="18:30" datos="excursion-hora-vuelta" className="flex h-[60px] w-full min-w-0 items-center justify-between rounded-[18px] campo-marmol px-3.5 text-left" />
                      </div>
                      <CasillaDeDatos rotulo="Personas" valor={personasEx} onChange={(v) => setPersonasEx(v.replace(/\D/g, ''))} ejemplo="2" max={2} dato="personas" numerica />
                    </div>
                    <CasillaDeDatos rotulo="Nº de reserva" valor={localizadorEx} onChange={setLocalizadorEx} ejemplo="ABC123" max={30} dato="localizador" mayusculas ancha />
                    <CasillaDeDatos rotulo="Qué incluye" valor={incluyeEscrito} onChange={setIncluyeEscrito} ejemplo="Guía, entradas y transporte" max={300} dato="incluye" grande ancha />
                    {campoPunto}
                  </MasDatosDeHoja>
                </div>
              )}

              {/* (V113q) «Más datos», plegado (cerrado si está vacío; sin candados: escribir es gratis). */}
              {!isExcursion && !igual && (
                <div ref={masRef} className="mt-5" data-entrada-billete-hoja>
                  <MasDatosDeHoja abierto={masAbierta || soloDatos || Boolean(localizadorDeEntrada)} onToggle={() => setMasAbierta((a) => !a)} resumen="Nº de reserva, punto de encuentro" datos="entrada">
                    <div className="flex flex-col gap-2.5" data-entrada-billete-datos>
                      <label className="flex h-[60px] w-full min-w-0 flex-col justify-center gap-0.5 rounded-[18px] campo-marmol px-3.5">
                        <span style={ROTULO_DE_CASILLA}>Nº de reserva</span>
                        <input value={localizadorDeEntrada} onChange={(e) => { setBilleteTocado(true); setLocalizadorDeEntrada(e.target.value) }} maxLength={30} placeholder="ABC123" autoComplete="off" autoCapitalize="characters" data-entrada-dato="localizador" className="w-full min-w-0 bg-transparent text-[15.5px] font-medium uppercase text-text outline-none placeholder:font-normal placeholder:normal-case placeholder:text-text/35" />
                      </label>
                      {campoPunto}
                    </div>
                  </MasDatosDeHoja>
                </div>
              )}

              {!sinPrecio && (
                <div className="mt-5 flex flex-col gap-3" data-precio-de-la-hoja>
                  <TituloDeSeccionDeHoja datos="precio">Precio</TituloDeSeccionDeHoja>
                  {dineroDeLaHoja('dinero')}
                </div>
              )}

              {outside && (
                <p className="mt-2 text-[13px] leading-snug text-accent-red">
                  Tu reserva es del {shortDateEs(fields.dateIso)}, fuera de las fechas de tu viaje. Revisa la fecha.
                </p>
              )}
              {plan?.sinMover?.motivo === 'excursion' && !outside && resolvedDay && (
                <p className="mt-2 text-[13px] leading-snug text-text">
                  {ElDia(route, resolvedDay.dayNumber)} tienes la excursión: la reserva se guarda en Reservas con el aviso y tu ruta no cambia.
                </p>
              )}


              {igual?.modo === 'comprar' && (
                <p data-linea-comprar className="mt-7 text-center text-[13.5px] leading-snug text-text/70">
                  {igual.quien || 'El dueño'} {/ y |,/.test(igual.quien) ? 'la tienen' : 'la tiene'} {diaDeLaReservaEnPalabras(route, igual.reserva)} a las {horaCorta(igual.reserva.time)}. Recuerda elegir esa hora al reservar.
                </p>
              )}
              {qrAlSubir && (
                <HojaValeParaTodos
                  soloDe={qrAlSubir.fila === yoDeEntradas ? null : nombreEnEntradas(qrAlSubir.fila)}
                  onClose={() => setQrAlSubir(null)}
                  onSi={() => {
                    ponerCodigos(Object.fromEntries(idsDeEntradas.map((id) => [id, qrAlSubir.subida])))
                    respuestaQr.current = 'todos'
                    setQrAlSubir(null)
                  }}
                  onNo={() => {
                    respuestaQr.current = 'mia'
                    setQrAlSubir(null)
                  }}
                />
              )}
              {preguntaQr && (
                <HojaValeParaTodos
                  onClose={() => setPreguntaQr(null)}
                  onSi={() => {
                    respuestaQr.current = 'todos'
                    const s = preguntaQr
                    setPreguntaQr(null)
                    save(s)
                  }}
                  onNo={() => {
                    respuestaQr.current = 'mia'
                    const s = preguntaQr
                    setPreguntaQr(null)
                    save(s)
                  }}
                />
              )}
              {igual?.modo === 'comprar' && compraAbierta && preguntaCompra && (
                <div data-pregunta-compra className="mt-3 rounded-[18px] bg-[#F3E6C6]/70 p-3.5 text-center">
                  <p className="text-[14.5px] font-semibold leading-snug text-text">¿Has comprado la entrada {conDe(sitioDeLaEntrada(target))}?</p>
                  <p className="mt-1 text-[13px] leading-snug text-text/70">Guárdala aquí y la tendrás siempre a mano.</p>
                  <div className="mt-3 flex gap-2">
                    <button type="button" data-compra-si onClick={() => save()} className="h-11 flex-1 rounded-full btn-champan text-[14.5px] font-semibold">
                      Guardar
                    </button>
                    <button type="button" data-compra-no onClick={() => setPreguntaCompra(false)} className="h-11 flex-1 rounded-full border border-text/15 text-[14.5px] font-medium text-text">
                      Todavía no
                    </button>
                  </div>
                </div>
              )}


            </div>
          ) : (
          <>
          <p className="max-w-[calc(100%-2.5rem)] font-mono text-[10.5px] font-medium uppercase tracking-[.12em] text-accent">{target.name}</p>
          <h2 data-titulo-de-hoja="1" id="add-reservation-heading" className="mt-1.5 titulo-de-hoja text-[23px] leading-[1.15] text-text">
            Añade tu reserva
          </h2>

          <div className="mt-4 flex gap-1.5 rounded-full bg-bg-hover p-1" role="tablist">
            {(
              [
                ['email', 'Pegar email'],
                ['file', 'Captura o PDF'],
                ['manual', 'A mano'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={tab === id}
                onClick={() => setTab(id)}
                className={`h-9 flex-1 rounded-full text-[13px] font-medium transition-colors ${tab === id ? 'bg-bg-card text-text shadow-sm' : 'text-text-soft'}`}
              >
                {label}
              </button>
            ))}
          </div>

          {tab === 'email' && (
            <div className="mt-4">
              <textarea
                value={text}
                onChange={(event) => setText(event.target.value)}
                rows={5}
                placeholder="Pega aquí el email de confirmación"
                className="w-full rounded-xl border border-text/15 bg-bg px-3 py-2.5 text-[14.5px] text-text placeholder:text-text-muted"
              />
              <button
                type="button"
                disabled={reading || text.trim().length < 10}
                onClick={() => void readBooking({ text })}
                className="mt-2 h-11 w-full rounded-full border border-text/15 text-[14.5px] font-medium text-text transition-colors hover:bg-bg-hover disabled:opacity-40"
              >
                {reading ? 'Leyendo…' : 'Leer mi reserva'}
              </button>
            </div>
          )}

          {tab === 'file' && (
            <div className="mt-4">
              <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp,application/pdf" className="hidden" onChange={(event) => void onFile(event.target.files?.[0])} />
              <button
                type="button"
                disabled={reading}
                onClick={() => fileRef.current?.click()}
                className="flex h-24 w-full flex-col items-center justify-center rounded-2xl border-[1.5px] border-dashed border-text/25 text-[14.5px] text-text-soft transition-colors hover:bg-bg-hover disabled:opacity-60"
              >
                {reading ? 'Leyendo…' : fileName ? fileName : 'Sube una captura o un PDF'}
              </button>
            </div>
          )}

          {readError && <p className="mt-3 text-[13px] leading-snug text-accent-red">{readError}</p>}

          {showForm && (
            <div className="mt-5">
              {read && tab !== 'manual' && <p className="font-mono text-[10.5px] font-medium uppercase tracking-[.14em] text-text-muted">Lo hemos leído así</p>}
              {hasDates ? (
                <div className="mt-2 block" data-campo-dia>
                  <span className="text-[12px] font-medium text-text-soft">Día<Asterisco /></span>
                  <DateField value={fields.dateIso} onChange={(iso) => set({ dateIso: iso })} title="Día de tu reserva" min={tripDates?.min} max={tripDates?.max} format={dateLabel} />
                </div>
              ) : (
                <label className="mt-2 block" data-campo-dia>
                  <span className="text-[12px] font-medium text-text-soft">Día del viaje<Asterisco /></span>
                  <select value={fields.dayNumber} onChange={(event) => set({ dayNumber: event.target.value })} className={inputClass}>
                    {!currentDay && <option value="">Elige el día</option>}
                    {days.map((day) => (
                      <option key={day.id} value={day.dayNumber}>
                        {dayLabel(day)}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              {outside && (
                <p className="mt-1.5 text-[13px] leading-snug text-accent-red">
                  Tu reserva es del {shortDateEs(fields.dateIso)}, fuera de las fechas de tu viaje. Revisa la fecha.
                </p>
              )}
              {plan?.sinMover?.motivo === 'excursion' && !outside && resolvedDay && (
                <p className="mt-1.5 text-[13px] leading-snug text-text">
                  {ElDia(route, resolvedDay.dayNumber)} tienes la excursión: la reserva se guarda en Reservas con el aviso y tu ruta no cambia.
                </p>
              )}
              <div className="mt-3 flex gap-2">
                <div className="flex-1" data-campo-hora>
                  <span className="text-[12px] font-medium text-text-soft">{isExcursion ? 'Hora de recogida' : 'Hora de entrada'}{!isExcursion && <Asterisco />}</span>
                  <TimeField
                    value={fields.time}
                    onChange={(hhmm) => set({ time: hhmm })}
                    title={isExcursion ? 'Hora de recogida' : 'Hora de entrada'}
                    min={window0?.min}
                    max={window0?.max}
                    options={horasDelCampo}
                    quitable={isExcursion}
                  />
                </div>
                {isExcursion && (
                  <div className="flex-1">
                    <span className="text-[12px] font-medium text-text-soft">Hora de vuelta</span>
                    <TimeField value={fields.returnTime} onChange={(hhmm) => set({ returnTime: hhmm })} title="Hora de vuelta" placeholder="Sin hora" quitable />
                  </div>
                )}
              </div>
              {isExcursion && (
                <label className="mt-3 block">
                  <span className="text-[12px] font-medium text-text-soft">Punto de encuentro</span>
                  <input value={fields.meetingPoint} onChange={(event) => set({ meetingPoint: event.target.value })} className={inputClass} />
                </label>
              )}
              <label className="mt-3 block">
                <span className="text-[12px] font-medium text-text-soft">N.º de reserva</span>
                <input value={fields.locator} onChange={(event) => set({ locator: event.target.value })} className={inputClass} />
              </label>
            </div>
          )}
          </>
          )}
        </div>

        {/* (V124a §1) [Guardar], fijo abajo. */}
        {view === 'hora' && (() => {
          // [Reservar la mía a la misma hora] (Tanda 10N8 §8): «Comprar a las 14:00» abre la web; «Ya la tengo · Guardarla» la guarda en RESERVAS con ese día y esa hora, sin abrir la web.
          const comprando = igual?.modo === 'comprar'
          const entradaDeCompra = entradasPorSitio?.[isFreeTour ? 'Free Tour' : (target.placeNames[0] ?? '')]?.[0]
          const urlDeCompra = entradaDeCompra ? enlaceDeCompraDeEntrada(entradaDeCompra, route.destination, target.name).url : buildActivitySearchUrl(`${target.name} ${route.destination}`)
          return (
            <div className="shrink-0 px-6 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-2" data-pie-de-hoja>
              <button
                type="button"
                disabled={!listo || planPending}
                data-guardar-reserva={comprando ? 'comprar' : 'guardar'}
                data-fecha-reserva={fechaDeReserva(resolvedDay?.dayNumber)}
                onClick={() => {
                  if (comprando) {
                    openTicketShop(urlDeCompra)
                    setCompraAbierta(true)
                  } else save()
                }}
                className="h-[54px] w-full rounded-2xl text-[16px] font-bold transition-transform active:scale-[.98] disabled:opacity-40"
                style={{ ...BOTON_ORO, border: 'none' }}
              >
                {comprando ? 'Ir a comprar' : soloDatos ? 'Guardar los datos' : textoDelBoton({ normal: isExcursion ? 'Guardar la excursión' : isFreeTour ? 'Guardar el Free Tour' : 'Guardar la entrada', solo: !paraQuienVisible, marcados, yoId: quienReservaId, permiso: permisos.rol, nombreAdmin: grupo.nombreAdmin })}
              </button>
              {/* (V111c, Design R) Mientras falte algo marcado con *, la frase de ayuda debajo del botón. */}
              {!comprando && <AyudaDeGuardar falta={!listo} faltan={loQueFaltaEnLaHoja} />}
              {comprando && (
                <button type="button" disabled={!listo || planPending} data-ya-la-tengo-guardarla onClick={() => save()} className="mt-3 w-full py-2 text-center text-[14px] font-semibold text-text underline underline-offset-2 disabled:opacity-40">
                  Ya la tengo · Guardarla
                </button>
              )}
            </div>
          )
        })()}
        {view === 'form' && (
          <div className="px-6 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4">
            <button type="button" disabled={!listo || planPending} onClick={() => save()} className="h-[54px] w-full rounded-2xl text-[16px] font-bold transition-transform active:scale-[.98] disabled:opacity-40" style={{ ...BOTON_ORO, border: 'none' }}>
              {resolvedDay ? `Guardar y ponerla en ${elDia(route, resolvedDay.dayNumber)}` : 'Guardar y ponerla en su día'}
            </button>
            <AyudaDeGuardar falta={!listo} faltan={loQueFaltaEnLaHoja} />
          </div>
        )}
      </div>
      {confirming && (movExc || plan?.cambia) && (() => {
        // (V69, apartado 2; Design «Entrada Mueve Dias» E1/E2) La hoja de mover días por una entrada o una excursión: sale ANTES de aplicar; una tarjeta por cada día que cambia, [Cambiar los días] (recomendado) y [Solo mover la entrada/la excursión].
        // La entrada: el servidor da los cambios por día (`cambios`: en el puesto `dayNumber` entra ahora el día `a`, que estaba en otro puesto); de ahí, una fila por cada día que cambia, con su día de la ruta (su foto y su sitio principal).
        const fechaDe = (n: number) => dateOfDay(route, { dayNumber: n } as DayPlan)
        const delPlan = (plan?.cambios ?? [])
          .filter((cambio) => cambio.a)
          .map((cambio) => {
            const dia = route.days.find((d) => d.curatedId === cambio.a) ?? null
            const principal = cambio.dayNumber === plan?.principal?.dayNumber
            const antesNumero = dia?.dayNumber ?? null
            return { dia, fila: { dayNumber: cambio.dayNumber, fechaIso: fechaDe(cambio.dayNumber), nombre: dia ? tituloSimpleDelDia(route, dia) : String(cambio.a), antesIso: principal || antesNumero == null ? null : fechaDe(antesNumero), antesNumero: principal ? null : antesNumero, principal } as FilaDeCambio }
          })
          .sort((x, y) => Number(y.fila.principal) - Number(x.fila.principal) || x.fila.dayNumber - y.fila.dayNumber)
        const filas: FilaDeCambio[] = movExc ? movExc.filas : delPlan.map((x) => x.fila)
        const principal = filas.find((fila) => fila.principal)
        const dondeCae = principal ? fechaCorta(principal.fechaIso, principal.dayNumber) : fechaCorta(dateOfDay(route, resolvedDay ?? ({ dayNumber: 1 } as DayPlan)), resolvedDay?.dayNumber ?? 1)
        const titulo = movExc ? `Tu ${nombreDeLaExcursion}, el ${dondeCae}` : `Tu entrada ${lugarCon('de', plan?.principal?.sitio ?? target.placeNames[0] ?? target.name)}, el ${dondeCae}`
        // El día de la ruta de AHORA al que corresponde cada fila (su foto y su sitio principal): el de la excursión, o el que lleva ese sitio escrito (`curatedId`), o el que está en el puesto de antes.
        const diaDe = (fila: FilaDeCambio): DayPlan | null => {
          if (movExc) return fila.principal ? (route.days.find((d) => d.id === movExc.diaDeExcursionId) ?? null) : (route.days.find((d) => !d.isReturnLeg && d.dayNumber === fila.antesNumero) ?? null)
          return delPlan.find((x) => x.fila === fila)?.dia ?? null
        }
        const ciudad = (resolvedDay?.city ?? route.destination).split(',')[0]
        return (
          <HojaMoverDias
            titulo={titulo}
            ciudad={ciudad}
            // (El día de la excursión no tiene paradas: su foto es la de la excursión.)
            tarjetas={tarjetasDeLosDias(route, filas, diaDe).map((t, i) => (movExc && filas[i]?.principal && target.excursion?.photoUrl ? { ...t, fotoUrl: target.excursion.photoUrl } : t))}
            solo={isExcursion ? 'la excursión' : 'la entrada'}
            onCambiar={() => {
              setConfirming(false)
              save('mover')
            }}
            onSolo={() => {
              setConfirming(false)
              save('solo')
            }}
            onCerrar={() => setConfirming(false)}
          />
        )
      })()}
      {revision && (
        <HojaRevisaLasHoras
          revision={revision}
          onCerrar={() => setRevision(null)}
          // El botón de «lo otro»: el vuelo (RESERVAS › Llegada y vuelta, en su mitad) o la otra reserva (RESERVAS › Entradas); esta hoja se cierra.
          onOtro={() => {
            const otro = revision.otro
            setRevision(null)
            onClose()
            useRouteStore.getState().setMode('bookings')
            if (otro.tipo === 'vuelo') useReservasFocusStore.getState().pedir('llegada', otro.mitad)
            else if (otro.tipo === 'reserva') {
              useReservasFocusStore.getState().pedir(otro.reserva.kind === 'excursion' ? 'excursiones' : 'entradas')
              // (V111c) «Revisar la otra entrada» abre ESA entrada (no solo baja hasta ella).
              useReservasFocusStore.getState().pedirReserva(otro.reserva.id)
            }
          }}
          // El botón de «esta»: se vuelve a esta hoja para cambiar el día o la hora.
          onEsta={() => setRevision(null)}
          onGuardarIgualmente={() => {
            const guardar = revision
            setRevision(null)
            save('inicio', guardar)
          }}
        />
      )}
    </div>,
    document.body,
  )
}

/** (V114b, punto 7) El botón «Otra hora» de debajo de las horas: abre la rueda de la hora DENTRO de la misma hoja (como la del vuelo). Elegida, se pinta en azul noche con ✓ y la hora. */
function BotonOtraHora({ hora, activa, titulo, ejemplo, onElegir }: { hora: string | null; activa: boolean; titulo: string; ejemplo: string; onElegir: (hhmm: string) => void }) {
  const [abierta, setAbierta] = useState(false)
  const ancla = useRef<HTMLButtonElement>(null)
  return (
    <>
      <button
        ref={ancla}
        type="button"
        data-otra-hora
        aria-expanded={abierta}
        onClick={() => setAbierta((a) => !a)}
        className="zona-toque mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-2xl text-[14.5px] font-semibold"
        style={activa ? { background: '#1C2230', border: '1px solid #1C2230', color: '#F3D88F', ...(abierta ? BORDE_DE_CAMPO_ABIERTO : {}) } : { background: '#FFFDF8', border: '1px solid rgba(28,34,48,.14)', color: '#1C2230', ...(abierta ? BORDE_DE_CAMPO_ABIERTO : {}) }}
      >
        {activa && hora ? `Otra hora · ${hora.padStart(5, '0')}` : 'Otra hora'}
      </button>
      {abierta && (
        <PanelEnLinea ancla={ancla}>
          <RuedaDeHoraEnLinea titulo={titulo} valor={activa ? hora : null} inicial={ejemplo} quitable={false} onElegir={(h) => h && onElegir(h)} onCerrar={() => setAbierta(false)} />
        </PanelEnLinea>
      )}
    </>
  )
}

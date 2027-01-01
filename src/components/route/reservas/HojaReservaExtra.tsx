import { revisarFechasDelPapel } from '../../../lib/papelDelViaje'
import { SubirEnHoja } from './SubirEnHoja'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { HojaDelVuelo, type GrupoDeHoja, type LoLeidoEnHoja, type SueltoDeHoja } from './HojaDelVuelo'
import { useSubirReservaStore } from '../../../store/useSubirReservaStore'
import { avisarFallo } from '../../../lib/avisoDeFallo'
import { esTourGratis } from '../../../lib/tourGratis'
import { acomodarElDiaALaActividad } from '../../../lib/acomodarActividad'
import { useRouteStore } from '../../../store/useRouteStore'
import { useMisReservas } from '../../../store/useMisReservas'
import { useAnadirReservaStore } from '../../../store/useAnadirReservaStore'
import { CampoDeHora } from '../../ui/HojaDeHora'
import { BOTON_ORO } from '../../ui/botonesOro'
import { esDestinoDeCoche } from '../../../lib/experienceCategoryBank'
import { BloqueDinero, textoDelBoton } from '../presupuesto/BloqueDinero'
import { useDineroDeReserva } from './DineroDeReserva'
import { useEntradasDelGrupo } from '../../../hooks/useEntradasDelGrupo'
import { HojaAbajo } from './HojaAbajo'
import { cuentaDelViaje } from '../../../lib/cuentaDelViaje'
import { dateOfDay } from '../../../lib/bookings'
import { borradorDeLoLeido, type LeidoExtra } from '../../../lib/borradorDeLoLeido'
import { useBilleteStore } from '../../../store/useBilleteStore'
import { useSyncStore } from '../../../store/useSyncStore'
import { useViajeCompartido } from '../../../store/useViajeCompartido'
import { excursionAlQueSeUne, revisionDeUnaExtra, type ExcursionDeLaReserva } from '../../../lib/reservasUnidas'
import { juntarRevisiones, revisionDeHoraRara, type RevisionDeHoras } from '../../../lib/revisarLasHoras'
import { HojaUnirReserva } from './HojaUnirReserva'
import { mitadDeLaReserva, preguntaDeUnion, revisionDeUnaUnion, type MitadDelViaje, type SitioDeLlegada } from '../../../lib/escalasYUnion'
import { tripModes } from '../../../lib/arrivalReturn'
import type { Route } from '../../../lib/types'
import { segunGrupo } from '../../../lib/viajaEnGrupo'
import { HojaRevisaLasHoras } from './HojaRevisaLasHoras'
import { queEliminarReservaExtra, trayectoDeLaReservaExtra } from '../../../lib/reservasExtra'
import { Asterisco } from '../../ui/MarcaDeCampo'
import { CasillaDeDatos, MasDatosDeHoja, TituloDeSeccionDeHoja } from './MasDatosDeHoja'
import { PapelDeLaReserva } from './PapelDeLaReserva'
import type { DatosDeTarjeta } from './TarjetasDeEmbarque'
import { guardarLoDePersona } from './ComprobarTarjeta'
import { useDocumentosDeEntrada } from '../../../store/useDocumentosDeEntrada'
import { vaEnBrazos } from '../../../lib/billetesDelGrupo'
import { desviarSiNoEsDeAqui } from '../../../lib/queEsElPapel'
import { ReservaDeOtra, type ApiDeOtra } from './ReservaDeOtra'
import { ReservasSubidas, useReservasSubidas } from './ReservasSubidas'
import { nombreVisible } from '../../../lib/nombrePersona'
import { nombreDePila } from '../../../lib/billetesDelGrupo'
import { useBilletesDeExcursiones } from '../../../hooks/useBilleteExcursion'
import type { CodigoDelBillete } from '../../../store/useBilleteStore'
import { AyudaDeGuardar, CabeceraDeFormulario } from '../../ui/Formulario'
import { diaDeLaColocada, guardarYLlevarAlDia } from '../../../lib/colocadaEnDias'
import { fechaCorta } from '../../../lib/nombreDeDia'
import { iconoDeMedio } from './BloqueReservas'
import { useReservasFocusStore } from '../../../store/useReservasFocusStore'
import {
  borradorDeLaReserva,
  borradorVacio,
  construirReservaExtra,
  diasParaElegir,
  fichaDeDia,
  loQueFalta,
  textoDeGuardarExtra,
  tituloDeLaHojaExtra,
  type BorradorExtra,
  type ReservaExtra,
  type TipoExtra,
} from '../../../lib/reservasExtra'

/**
 * (V75; Design «Añadir una reserva» R3, R3b, R3c, R4, R3g y R3h) LA HOJA DE UN FERRY, UN TREN, UN AUTOBÚS O «OTRA» (carga perezosa: solo cuando se abre).
 *   · Ferry: naviera y de qué puerto a qué puerto. Tren y autobús: compañía y estación de salida y de llegada; en el tren, coche y asiento (opcionales). Otra: nombre, lugar (opcional).
 *   · En todas: el día (todos los del viaje, deslizando, con los botones de día de siempre), la hora (con la rueda de siempre, `CampoDeHora`), localizador y precio opcionales.
 *   · (V124a) UNA sola hoja, en el mismo orden que todas: los datos, «¿Quién va?», el papel (gratis; también se puede subir luego desde la tarjeta), «Más datos», el precio y quién lo ha pagado. La cuenta sale sola de quién va.
 * Se guarda con `addReservation` (o, quien mira el viaje de otra persona, en sus reservas: `useMisReservas`), igual que las entradas; no toca la ruta.
 */

const ETIQUETA = { font: "700 14.5px 'Geist'", color: '#1C2230' } as const


function Etiqueta({ children, obligatorio = false }: { children: string; obligatorio?: boolean }) {
  return (
    <span style={ETIQUETA}>
      {children}
      {obligatorio && <Asterisco />}
    </span>
  )
}

/** Una casilla de texto de la hoja (el mismo blanco con borde de las demás casillas de RESERVAS). */
function CampoTexto({ etiqueta, obligatorio, valor, onChange, ejemplo, datos, mayusculas = false }: { etiqueta: string; obligatorio?: boolean; valor: string; onChange: (v: string) => void; ejemplo: string; datos: string; mayusculas?: boolean }) {
  return (
    <label className="flex min-w-0 flex-1 flex-col gap-1.5">
      <Etiqueta obligatorio={obligatorio}>{etiqueta}</Etiqueta>
      <input
        value={valor}
        onChange={(e) => onChange(e.target.value)}
        placeholder={ejemplo}
        maxLength={60}
        autoComplete="off"
        autoCapitalize={mayusculas ? 'characters' : 'sentences'}
        data-extra-campo={datos}
        aria-label={etiqueta}
        className={`h-[52px] w-full min-w-0 rounded-[16px] campo-marmol px-3.5 text-[16px] font-medium text-text outline-none placeholder:font-normal placeholder:text-text/35 focus:border-text/50 ${mayusculas ? 'uppercase placeholder:normal-case' : ''}`}
      />
    </label>
  )
}

/** (V89, EX14e) Lo que la hoja trae puesto cuando se abre desde «¿Cómo vas a…?» de HOY: el billete ya va unido a la excursión (sin la pregunta R5), con su día y, si se sabe, su estación o puerto. */
export interface UnirAExcursion { excursionId: string; dateIso: string; dayNumber?: number; origen?: string; destino?: string; titulo?: string }

export default function HojaReservaExtra({ tipo, editar, unirA, onClose, onGuardada, leido, archivoInicial = null }: { /** (V132h §1) El papel elegido fuera de la hoja. */ archivoInicial?: File | null; /** (V107b) Lo leído del documento subido en la puerta «Subir reserva»: la hoja sale como «Revisa los datos», con los campos rellenos; el código del billete se guarda con la reserva al pulsar [Guardar]. */ leido?: LeidoExtra | null; tipo: TipoExtra; /** (V89) El billete se une a esta excursión sin preguntar. */ unirA?: UnirAExcursion; /** El id de la reserva guardada que se cambia (el lápiz). */ editar?: string; onClose: () => void; onGuardada?: (reserva: ReservaExtra) => void }) {
  const route = useRouteStore((state) => state.route)
  // (V100) Los ejemplos grises con sitios de Lanzarote, solo en Lanzarote.
  const esLanzarote = esDestinoDeCoche(route?.destination ?? '')
  const reservations = useRouteStore((state) => state.reservations)
  const misReservas = useMisReservas((state) => state.lista)
  const addReservation = useRouteStore((state) => state.addReservation)
  const existente = useMemo(() => [...reservations, ...misReservas].find((r) => r.id === editar && r.kind === tipo) as ReservaExtra | undefined, [reservations, misReservas, editar, tipo])
  const [b, setB] = useState<BorradorExtra>(() => (existente ? borradorDeLaReserva(existente) : { ...borradorVacio(tipo), ...(leido && route ? borradorDeLoLeido(tipo, leido, route) : {}), ...(unirA ? { dateIso: unirA.dateIso, dayNumber: String(unirA.dayNumber ?? ''), origen: unirA.origen ?? '', destino: unirA.destino ?? '' } : {}) }))
  // (V124a §3) El billete o la reserva puesto en la hoja (`undefined`: no se ha tocado; `null`: quitado).
  const billetesEx = useBilletesDeExcursiones()
  const [papel, setPapel] = useState<CodigoDelBillete | null | undefined>(undefined)
  // (V114d) «Más datos · opcional»: plegado salvo que ya haya algo escrito (coche, asiento, nº de reserva o notas).
  const [masAbierto, setMasAbierto] = useState(() => Boolean(existente && (existente.numero || existente.coche || existente.asiento || existente.locator || existente.notas || existente.matricula)))
  // (V76) Antes de guardar: «¿Es para tu excursión a La Graciosa?» (R5) y, si no se une y choca con una parada, «Revisa las horas» (R10, hoja A1 de la V69).
  const [unir, setUnir] = useState<{ reserva: ReservaExtra; ex: ExcursionDeLaReserva } | null>(null)
  const [revision, setRevision] = useState<{ reserva: ReservaExtra; revision: RevisionDeHoras } | null>(null)
  // (V76, R11) Un tren o autobús el día de llegada o el de vuelta: «¿Es para ir del aeropuerto a tu alojamiento?» / «¿Es para ir al aeropuerto?».
  const [unirLlegada, setUnirLlegada] = useState<{ reserva: ReservaExtra; kind: MitadDelViaje } | null>(null)
  const grupo = useEntradasDelGrupo()
  /** (V132g §2) «La reserva» de «Otra»: lo que hay que guardar con la hoja. */
  const otra = useRef<ApiDeOtra | null>(null)
  const dinero = useDineroDeReserva({ para: existente?.paraQuien ?? null, precio: existente?.precio ?? null, pagado: existente?.pagadoPor ?? null, marcarTodos: !existente })
  const dias = useMemo(() => (route ? diasParaElegir(route) : []), [route])
  // (V132e §1) LAS FILAS POR PERSONA de un tren, autobús o ferry suelto: la misma pieza que en «Llegada y vuelta». Se guardan en su fila de `documentos_de_entrada` con el id de ESTA reserva. CONSULTAS: ninguna propia.
  const [idNuevo] = useState(() => existente?.id ?? `res-${Date.now()}`)
  const docs = useDocumentosDeEntrada((s) => s.docs)
  const [filas, setFilas] = useState<Record<string, Partial<DatosDeTarjeta>>>({})
  const repartirRef = useRef<((f: File) => void) | null>(null)
  const sueltosRef = useRef<((refId: string) => void) | null>(null)
  const sueltaEn = tipo === 'otra' ? null : { tipo, refId: idNuevo }
  // (V132f §2) Varias reservas: cada archivo con su ojo y su papelera; cada uno reparte sus billetes.
  const archivos = useReservasSubidas(tipo === 'otra' ? 'excursion' : tipo, existente?.id ?? '')
  // (V129j §3) El papel subido en otro sitio y mandado aquí se lee solo, sin volver a pedirlo. (V129t §4) El efecto va ANTES del `return`: los hooks no pueden depender de que haya ruta.
  const leerPendiente = useRef<((f: File) => Promise<unknown>) | null>(null)
  useEffect(() => {
    const leer = leerPendiente.current
    if (!leer) return
    const llegado = useSubirReservaStore.getState().recoger(tipo as never)
    if (llegado) void leer(llegado).then((r) => r && avisarFallo(typeof r === 'string' ? r : (r as { titulo: string }).titulo))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  if (!route) return null
  const conFechas = Boolean(route.answers.dateRange)
  const set = (parche: Partial<BorradorExtra>) => setB((antes) => ({ ...antes, ...parche }))
  const titular = dinero.yoId ?? ''
  const conFilas = Boolean(sueltaEn && titular)
  const datosDe = (id: string): DatosDeTarjeta => {
    const fila = docs.find((d) => d.tipo === sueltaEn?.tipo && d.refId === idNuevo && d.clave === id)
    const mio = id === titular
    return {
      asiento: fila?.datos?.asiento ?? (mio ? b.asiento : ''),
      coche: fila?.datos?.coche ?? (mio ? b.coche : ''),
      equipaje: fila?.datos?.equipaje ?? '',
      codigo: fila?.codigo ?? null,
      enBrazos: vaEnBrazos(fila, dinero.gente.find((p) => p.id === id)?.edad),
      pisoArriba: fila?.datos?.pisoArriba,
      deArchivo: fila?.datos?.deArchivo,
      ...filas[id],
    }
  }
  const ponerDe = (id: string, cambios: Partial<DatosDeTarjeta>) => setFilas((f) => ({ ...f, [id]: { ...f[id], ...cambios } }))
  const falta = loQueFalta(b)
  const listo = falta.length === 0
  const enGrupo = !dinero.solo

  const marcados = dinero.paraIds
  const cuenta = cuentaDelViaje(dinero.gente.length, route?.answers?.companion) === 'grupo' ? 'grupo' : 'conjunta'
  const codigoLeido = ((leido && 'billete' in leido ? leido.billete.codigo : leido && 'excursion' in leido ? leido.excursion.codigo : null) ?? null) as CodigoDelBillete | null
  const codigoDeAntes = existente ? (billetesEx.de(existente.id)?.codigo ?? null) : codigoLeido
  const codigoEnLaHoja = papel !== undefined ? papel : codigoDeAntes

  // (V119a §5) Una «Otra reserva» que es un free tour: sin precio.
  const sinPrecio = tipo === 'otra' && esTourGratis({ name: b.nombre })

  const guardar = (borrador: BorradorExtra = b) => {
    const dia = dias.find((day) => (conFechas ? dateOfDay(route, day) === borrador.dateIso : String(day.dayNumber) === borrador.dayNumber)) ?? null
    if (loQueFalta(borrador).length > 0 || !dia) return
    const id = idNuevo
    const mio = conFilas ? datosDe(titular) : null
    const reserva = construirReservaExtra(
      // El coche y el asiento de la tarjeta de fuera son los de MI fila.
      mio ? { ...borrador, asiento: mio.asiento, coche: mio.coche } : borrador,
      { id, precio: sinPrecio ? null : dinero.precio.importe, ...(enGrupo ? { paraQuien: dinero.paraIds, pagadoPor: !sinPrecio && dinero.paraIds.length > 1 && dinero.precio.importe ? dinero.pagadoIds : null } : {}) },
      conFechas,
      dia.dayNumber,
    )
    // (V76, R5) Un ferry, tren o autobús que cae el día de una excursión de la ruta: antes de guardar, «¿Es para tu excursión a …?». Al CAMBIAR uno ya guardado no se vuelve a preguntar (se queda como estaba).
    const otras = [...reservations, ...misReservas]
    const ex = unirA ? null : excursionAlQueSeUne(route, otras, reserva)
    // (V76, R11) La mitad (llegada o vuelta) a la que cae un tren o autobús, si ese viaje tiene esa mitad en avión, tren o barco.
    const mitad = unirA ? null : mitadUnible(route, reserva)
    if (unirA && !existente) {
      persistir({ ...reserva, unidaA: unirA.excursionId })
      return
    }
    if (existente) {
      const unida = existente.unidaA && ex?.excursion.id === existente.unidaA ? existente.unidaA : null
      const unidaALlegada = existente.unidaALlegada && existente.unidaALlegada === mitad ? existente.unidaALlegada : null
      revisarYGuardar({ ...reserva, ...(unida ? { unidaA: unida } : {}), ...(unidaALlegada ? { unidaALlegada } : {}) })
    } else if (ex) setUnir({ reserva, ex })
    else if (mitad) setUnirLlegada({ reserva, kind: mitad })
    else revisarYGuardar(reserva)
  }

  /** Lo de siempre: a la lista de la persona (la suya si mira el viaje de otra) o a las reservas del viaje; no toca la ruta. */
  const persistir = (reserva: ReservaExtra) => {
    // (Quien mira el viaje de otra persona: la reserva es SUYA, va a su lista y no toca el viaje del dueño. Igual que las entradas.)
    if (grupo.esInvitado) useMisReservas.getState().anadir(reserva)
    else {
      // (V106c, punto 3) Una reserva NUEVA suelta (no unida a una excursión ni a la llegada o la vuelta) puesta desde DÍAS baja hasta su bloque y lo marca; desde RESERVAS se queda en RESERVAS (V129e §5). Sin aviso.
      const dia = !existente && !unirA && !reserva.unidaA && !reserva.unidaALlegada && route ? diaDeLaColocada(route, reserva) : null
      if (dia) guardarYLlevarAlDia({ dayId: dia.id, focoId: reserva.id, guardar: () => addReservation(reserva, null, null) })
      else addReservation(reserva, null, null)
      // (V87, 4) Una actividad con la cena o la comida incluida acomoda el día: lo que ya no cabe pasa al mejor día donde quepa, con [Deshacer].
      if (reserva.kind === 'otra') void acomodarElDiaALaActividad(reserva.id)
    }
    // (V107b) El billete que ya trae el código (tren, autobús, barco): queda listo de una vez, con su QR y su localizador, como si se hubiera subido desde la tarjeta.
    if (leido && 'billete' in leido && (leido.billete.codigo || leido.billete.localizador)) {
      const tid = useSyncStore.getState().activeTripId ?? null
      useBilleteStore.getState().ponerExcursion(tid, reserva.id, { personas: null, localizador: leido.billete.localizador, codigo: leido.billete.codigo ? { texto: leido.billete.codigo.texto, formato: leido.billete.codigo.formato, imagen: leido.billete.codigo.imagen, dibujo: leido.billete.codigo.dibujo ?? null } : null, dueno: useViajeCompartido.getState().gente.find((x) => x.esYo)?.id ?? null })
    } else if (leido && 'excursion' in leido && (leido.excursion.codigo || leido.excursion.localizador)) {
      const tid = useSyncStore.getState().activeTripId ?? null
      useBilleteStore.getState().ponerExcursion(tid, reserva.id, { personas: leido.excursion.personas, localizador: leido.excursion.localizador, codigo: leido.excursion.codigo ? { texto: leido.excursion.codigo.texto, formato: leido.excursion.codigo.formato, imagen: leido.excursion.codigo.imagen, dibujo: leido.excursion.codigo.dibujo ?? null } : null, dueno: useViajeCompartido.getState().gente.find((x) => x.esYo)?.id ?? null })
    }
    if (tipo === 'otra') otra.current?.guardar(reserva.id, reserva.locator ?? null)
    // (V124a §3) El papel puesto o quitado en la hoja: en mi billete de esta reserva.
    if (papel !== undefined) {
      const tid = useSyncStore.getState().activeTripId ?? null
      const antes = useBilleteStore.getState().datos.excursiones?.[reserva.id] ?? null
      useBilleteStore.getState().ponerExcursion(tid, reserva.id, { personas: antes?.personas ?? null, localizador: antes?.localizador ?? (reserva.locator ?? null), codigo: papel, dueno: antes?.dueno ?? useViajeCompartido.getState().gente.find((x) => x.esYo)?.id ?? null })
    }
    // (V132e) Lo de cada persona, a su fila de esta reserva.
    if (sueltaEn && dinero.yoId) archivos.guardar({ yoId: dinero.yoId, para: marcados, refDeLaReserva: reserva.id })
    if (!existente) sueltosRef.current?.(reserva.id)
    if (sueltaEn) for (const [persona, cambios] of Object.entries(filas)) if (marcados.includes(persona)) guardarLoDePersona('arrival', persona, cambios as never, { tipo: sueltaEn.tipo, refId: reserva.id })
    onGuardada?.(reserva)
    useAnadirReservaStore.getState().guardada(reserva.id)
    useAnadirReservaStore.getState().cerrar()
    onClose()
  }
  /** (R10) Si no se une a nada y choca con una parada de su día, sale «Revisa las horas» antes de guardar; la app avisa, no prohíbe ni mueve el día. */
  const revisarYGuardar = (reserva: ReservaExtra) => {
    const rev = route ? revisionDeUnaExtra(route, reserva) : null
    if (rev) setRevision({ reserva, revision: rev })
    else persistir(reserva)
  }

  const botonTexto = textoDelBoton({ normal: textoDeGuardarExtra(tipo), solo: dinero.solo, marcados, yoId: dinero.yoId, permiso: dinero.permiso, nombreAdmin: dinero.nombreAdmin })
  // (V111c, Design R) Debajo del botón dorado, mientras falte algo: «Rellena lo marcado con * para guardar».
  const pieConAyuda = (
    <>
      <button type="button" disabled={!listo} data-guardar-extra={tipo} onClick={() => guardar()} className="h-[54px] w-full rounded-2xl text-[16px] font-bold transition-transform active:scale-[.98] disabled:opacity-40" style={{ ...BOTON_ORO, border: 'none' }}>
        {botonTexto}
      </button>
      <AyudaDeGuardar falta={!listo} faltan={() => falta.map((f) => (f === 'dia' ? '[data-extra-dias]' : f === 'hora' ? '[data-extra-hora]' : `[data-extra-campo="${f}"]`))} />
    </>
  )

  const leerDelPapel = async (f: File) => {
      const anio = route.answers.dateRange ? Number(route.answers.dateRange.start.slice(0, 4)) : undefined
      const { leerExcursion } = await import('../../../lib/billeteLeer')
      const leidoAhora: LeidoExtra = { excursion: await leerExcursion(f, { anioPorDefecto: anio }) }
      const noVale = revisarFechasDelPapel([leidoAhora.excursion.fecha], route.answers.dateRange?.start, route.answers.dateRange?.end, route.destination)
      if (noVale) return noVale
      const parche = Object.fromEntries(Object.entries(borradorDeLoLeido(tipo, leidoAhora, route)).filter((x) => x[1] !== '' && x[1] != null)) as Partial<BorradorExtra>
      const codigo = leidoAhora.excursion.codigo as CodigoDelBillete | null
      otra.current?.recibir(f, codigo, Boolean(leidoAhora.excursion.archivoConVarios))
      if (Object.keys(parche).length === 0 && !codigo) return 'No hemos podido leer ese archivo. Prueba con una captura.'
      set(parche)
      setMasAbierto(true)
      return null
  }

  /** (V133d §1) Lo mismo para un tren, autobús o ferry: lo leído, con los nombres de casilla de la hoja común. */
  const leerTransporte = async (f: File): Promise<LoLeidoEnHoja> => {
    if (tipo === 'otra') return {}
    const { leerBillete } = await import('../../../lib/billeteLeer')
    const billete = await leerBillete(f, { modo: tipo === 'ferry' ? 'ferry' : tipo })
    const noVale = revisarFechasDelPapel([billete.fecha, billete.fechaLlegada], route.answers.dateRange?.start, route.answers.dateRange?.end, route.destination)
    if (noVale) return { hoja: noVale }
    const x = borradorDeLoLeido(tipo, { billete }, route)
    const codigo = billete.codigo as CodigoDelBillete | null
    if (codigo) setPapel(codigo)
    const ida = Object.fromEntries(
      Object.entries({ fecha: x.dateIso, otroPunto: x.origen, punto: x.destino, otraHora: x.hora, hora: x.llegada, compania: x.compania, codigo: x.numero, localizador: x.localizador, coche: x.coche, asiento: x.asiento, altura: x.altura }).filter((v) => v[1]),
    ) as Record<string, string>
    if (Object.keys(ida).length === 0 && !codigo) return { aviso: 'No hemos podido leer ese archivo. Prueba con una captura.' }
    return { ida }
  }
  leerPendiente.current = async (f: File) => {
    if (tipo === 'otra') return leerDelPapel(f)
    const r = await leerTransporte(f)
    if (r.hoja) return r.hoja
    if (r.aviso) return r.aviso
    const v = r.ida ?? {}
    set(Object.fromEntries(Object.entries({ dateIso: v.fecha, origen: v.otroPunto, destino: v.punto, hora: v.otraHora, llegada: v.hora, compania: v.compania, numero: v.codigo, localizador: v.localizador }).filter((x) => x[1])) as Partial<BorradorExtra>)
    return null
  }

  /** (V76, R5, R11 y R10) Las preguntas de después de [Guardar], iguales para todas. */
  let preguntas: ReactNode = null

  preguntas = (
    <>
    {/* (V76, R5) «¿Es para tu excursión a La Graciosa?»: el billete debajo, [Sí, unirlo a la excursión] y [No, guardarlo aparte] lado a lado. Si se une, la reserva lleva `unidaA` y cuenta como la de esa excursión. */}
    {unir && (
      <HojaUnirReserva
        titulo={`¿Es para ${unir.ex.frase}?`}
        billete={{
          icono: iconoDeMedio(tipo === 'tren' ? 'tren' : tipo === 'bus' ? 'bus' : 'ferry'),
          titulo: [tipo === 'tren' ? 'Tren' : tipo === 'bus' ? 'Autobús' : 'Ferry', unir.reserva.dateIso ? fechaCorta(unir.reserva.dateIso) : `Día ${unir.reserva.dayNumber ?? ''}`.trim(), unir.reserva.time].join(' · '),
          sub: trayectoDeLaReservaExtra(unir.reserva),
        }}
        onSi={() => {
          const hecha = { ...unir.reserva, unidaA: unir.ex.excursion.id }
          setUnir(null)
          persistir(hecha)
        }}
        onNo={() => {
          const hecha = unir.reserva
          setUnir(null)
          revisarYGuardar(hecha)
        }}
        onCerrar={() => setUnir(null)}
      />
    )}
    {/* (V76, R11) «¿Es para ir del aeropuerto a tu alojamiento?» (llegada) / «¿Es para ir al aeropuerto?» (vuelta): la MISMA hoja que la de la excursión, con [Sí, unirlo a mi llegada] y [No, guardarlo aparte] lado a lado. Si se une, la reserva lleva `unidaALlegada` y se ve dentro de «Llegada y vuelta». */}
    {unirLlegada && (
      <HojaUnirReserva
        titulo={preguntaDeUnion(unirLlegada.kind, sitioDeLaMitad(route, unirLlegada.kind))}
        datos="unir-llegada"
        billete={{
          icono: iconoDeMedio(tipo === 'bus' ? 'bus' : 'tren'),
          titulo: [tipo === 'bus' ? 'Autobús' : 'Tren', unirLlegada.reserva.dateIso ? fechaCorta(unirLlegada.reserva.dateIso) : `Día ${unirLlegada.reserva.dayNumber ?? ''}`.trim(), unirLlegada.reserva.time].join(' · '),
          sub: trayectoDeLaReservaExtra(unirLlegada.reserva),
        }}
        textoSi={unirLlegada.kind === 'arrival' ? segunGrupo('Sí, unirlo a nuestra llegada', 'Sí, unirlo a mi llegada') : segunGrupo('Sí, unirlo a nuestra vuelta', 'Sí, unirlo a mi vuelta')}
        onSi={() => {
          const hecha = { ...unirLlegada.reserva, unidaALlegada: unirLlegada.kind }
          // (V106d) Todo lo que no cuadra, en una sola hoja: que salga antes de aterrizar y/o que llegue antes de salir.
          const rev = route ? juntarRevisiones([revisionDeUnaUnion(route, hecha, unirLlegada.kind), revisionDeHoraRara(hecha, queEliminarReservaExtra(hecha), `Revisar ${tipo === 'bus' ? 'el autobús' : 'el tren'}`)]) : null
          setUnirLlegada(null)
          // (V76, cierre) Un tren que sale antes de que aterrice el vuelo (o después de que salga el de vuelta) también avisa con [Sí].
          if (rev) setRevision({ reserva: hecha, revision: rev })
          else persistir(hecha)
        }}
        onNo={() => {
          const hecha = unirLlegada.reserva
          setUnirLlegada(null)
          revisarYGuardar(hecha)
        }}
        onCerrar={() => setUnirLlegada(null)}
      />
    )}
    {/* (V76, R10) El mismo «Revisa las horas» de la V69 (A1): la reserva choca con una parada de su día. «Guardarla igualmente» la guarda; el día no se mueve. */}
    {revision && (
      <HojaRevisaLasHoras
        z={130}
        revision={revision.revision}
        onCerrar={() => setRevision(null)}
        onOtro={() => {
          const otro = revision.revision.otro
          setRevision(null)
          onClose()
          useAnadirReservaStore.getState().cerrar()
          if (otro.tipo === 'dia') {
            useRouteStore.getState().setMode('days')
            useRouteStore.getState().setActiveDayId(otro.dayId)
          } else useReservasFocusStore.getState().pedir('llegada', otro.tipo === 'vuelo' ? otro.mitad : undefined)
        }}
        onEsta={() => setRevision(null)}
        onGuardarIgualmente={() => {
          const r = revision.reserva
          setRevision(null)
          persistir(r)
        }}
      />
    )}
    </>
  )

  // (V133d §1) UN TREN, AUTOBÚS O FERRY SUELTO ES LA MISMA HOJA QUE «LLEGADA Y VUELTA» (`HojaDelVuelo`), sin «Ida | Vuelta» y con su día. Su hoja aparte se ha borrado.
  if (tipo !== 'otra') {
    const medio = tipo === 'bus' ? 'autobús' : tipo
    const icono = tipo === 'ferry' ? 'barco' : tipo
    const sinLado = { activo: false, hora: null, punto: null, fecha: null, hecho: false, dias: [], puntos: [], etiquetaPunto: '', llega: false }
    const suelto: SueltoDeHoja = {
      tipo,
      dias: dias.map((day) => {
        const ficha = fichaDeDia(route, day)
        return { id: day.id, valor: conFechas ? (dateOfDay(route, day) ?? '') : `n${day.dayNumber}`, semana: ficha.semana, numero: ficha.numero }
      }),
      ejemplos: {
        salida: tipo === 'ferry' ? (esLanzarote ? 'Órzola' : 'Puerto de salida') : tipo === 'tren' ? 'Sants' : 'Sur',
        llegada: tipo === 'ferry' ? (esLanzarote ? 'La Graciosa' : 'Puerto de llegada') : tipo === 'tren' ? 'Atocha' : 'Aeropuerto',
      },
      matricula: b.matricula,
      masAbierto,
      filas: conFilas && sueltaEn
        ? {
            titularId: titular,
            datosDe,
            poner: ponerDe,
            quitarYa: (id) => {
              if (docs.some((d) => d.tipo === sueltaEn.tipo && d.refId === idNuevo && d.clave === id)) guardarLoDePersona('arrival', id, { codigo: null }, sueltaEn)
              ponerDe(id, { codigo: null })
            },
            guardadoEn: sueltaEn,
            desmarcar: (id) => dinero.setPara(marcados.filter((x) => x !== id)),
            repartirRef,
            sueltosRef,
          }
        : null,
      reserva: (
        <div className="flex flex-col gap-3">
          {archivos.lista.length === 0 ? (
            <PapelDeLaReserva titulo="La reserva" inicial={archivoInicial} codigo={codigoEnLaHoja} onPoner={setPapel} datos={`extra-${tipo}`} onArchivo={(f) => { void archivos.anadir([f]); repartirRef.current?.(f) }} />
          ) : (
            <ReservasSubidas
              uso={archivos}
              onElegir={(files) => {
                void (async () => {
                  if (await desviarSiNoEsDeAqui(files[0], tipo)) return
                  await archivos.anadir(files)
                  for (const f of files) repartirRef.current?.(f)
                })()
              }}
              pregunta={(a) => {
                const de = marcados.filter((id) => datosDe(id).deArchivo === a.nombre).map((id) => (id === titular ? 'TÚ' : nombreVisible(nombreDePila(dinero.gente.find((p) => p.id === id) ?? null))))
                return `¿Quitar ${a.nombre}?${de.length ? ` Se quitarán los billetes de ${de.join(' y ')}.` : ''}`
              }}
              alQuitar={(id) => {
                const a = archivos.lista.find((x) => x.id === id)
                archivos.quitar(id)
                if (!a) return
                for (const persona of marcados) if (datosDe(persona).deArchivo === a.nombre) {
                  if (sueltaEn && docs.some((d) => d.tipo === sueltaEn.tipo && d.refId === idNuevo && d.clave === persona)) guardarLoDePersona('arrival', persona, { codigo: null, deArchivo: '' }, sueltaEn)
                  ponerDe(persona, { codigo: null, deArchivo: '' })
                }
                if (codigoEnLaHoja?.archivo === a.nombre) setPapel(null)
              }}
            />
          )}
        </div>
      ),
      hayReserva: Boolean(codigoEnLaHoja),
      guardarPapel: (f) => {
        void archivos.anadir([f])
        repartirRef.current?.(f)
      },
    }
    const grupoDeHoja: GrupoDeHoja = {
      solo: !enGrupo,
      quien: () => <div data-para-quien>{dinero.bloque('excursion', tipo, undefined, undefined, 'quien')}</div>,
      marcados: () => marcados,
      ocupadas: () => [],
      marcar: (id) => { if (!dinero.paraIds.includes(id)) dinero.setPara([...dinero.paraIds, id]) },
      fijar: (ids) => dinero.setPara(ids),
    }
    return (
      <>
        <HojaDelVuelo
          titulo={leido && !existente ? 'Revisa los datos' : (unirA?.titulo ?? tituloDeLaHojaExtra(tipo))}
          textoGuardar={botonTexto}
          datos={`suelto-${tipo}`}
          conVuelo
          suelto={suelto}
          grupo={grupoDeHoja}
          leerReserva={leerTransporte}
          onClose={onClose}
          lados={{
            ida: {
              ...sinLado,
              activo: true,
              suelto: true,
              llega: false,
              fecha: b.dateIso || (b.dayNumber ? `n${b.dayNumber}` : null),
              hora: b.llegada || null,
              punto: b.destino || null,
              hecho: Boolean(existente),
              cabecera: { titulo: leido && !existente ? 'Revisa los datos' : (unirA?.titulo ?? tituloDeLaHojaExtra(tipo)), boton: botonTexto, kicker: existente ? 'Cambiar la reserva' : 'Añadir una reserva', icono },
              extras: {
                codigo: b.numero,
                compania: b.compania,
                otroPunto: b.origen,
                otraHora: b.hora || null,
                privados: { localizador: b.localizador, terminal: '', asiento: b.asiento, coche: b.coche, puerta: b.anden ?? '', altura: b.altura ?? '' },
                nombre: medio,
                etiquetaCompania: tipo === 'ferry' ? 'Naviera' : 'Compañía',
                conCoche: tipo === 'tren',
                icono,
              },
            },
            vuelta: sinLado,
          }}
          onGuardar={(lado) => {
            const conFecha = (lado.fecha ?? '').length > 0 && !(lado.fecha ?? '').startsWith('n')
            const borrador: BorradorExtra = {
              ...b,
              compania: lado.compania,
              numero: lado.codigo,
              origen: lado.otroPunto,
              destino: lado.punto ?? '',
              hora: lado.otraHora ?? '',
              llegada: lado.hora,
              localizador: lado.localizador,
              anden: lado.puerta,
              altura: lado.altura,
              coche: lado.coche || b.coche,
              asiento: lado.asiento || b.asiento,
              matricula: lado.matricula,
              dateIso: conFecha ? (lado.fecha ?? '') : '',
              dayNumber: conFecha ? '' : (lado.fecha ?? '').slice(1),
            }
            setB(borrador)
            guardar(borrador)
          }}
          extra={
            !sinPrecio && (
              <div className="flex flex-col gap-3" data-extra-dinero>
                <BloqueDinero
                  parte="dinero"
                  quienSinPrecio={enGrupo}
                  tipo="excursion"
                  cosa={tipo}
                  solo={dinero.solo}
                  personas={dinero.personas}
                  yoId={dinero.yoId}
                  paraQuien={marcados}
                  onParaQuien={() => undefined}
                  precio={dinero.precio}
                  pagadoPor={dinero.pagadoIds}
                  onPagadoPor={(id) => dinero.setPagado(dinero.pagadoIds.includes(id) ? dinero.pagadoIds.filter((x) => x !== id) : [...dinero.pagadoIds, id])}
                  cuenta={cuenta}
                  permiso={dinero.permiso}
                  nombreAdmin={dinero.nombreAdmin}
                />
              </div>
            )
          }
        />
        {preguntas}
      </>
    )
  }

  return (
    <>
    <HojaAbajo titleId="hoja-reserva-extra" onClose={onClose} capa={110} pie={pieConAyuda} junto={<SubirEnHoja bloque="otra" clave="documento_excursion" leer={leerDelPapel} />}>
      <div data-hoja-reserva-extra={tipo} className="flex flex-col gap-5">
        {/* (V111c, Design R) La cabecera de todo formulario: círculo de mármol con el icono del tipo, la etiqueta en dorado y el título. */}
        <CabeceraDeFormulario
          icono="reservas"
          kicker={existente ? 'Cambiar la reserva' : 'Añadir una reserva'}
          titulo={leido && !existente ? 'Revisa los datos' : (unirA?.titulo ?? tituloDeLaHojaExtra(tipo))}
          id="hoja-reserva-extra"
          datos={{ 'data-extra-titulo': '' }}
        />

            <TituloDeSeccionDeHoja datos="la-reserva">La reserva</TituloDeSeccionDeHoja>
            <CampoTexto etiqueta="Nombre" obligatorio valor={b.nombre} onChange={(v) => set({ nombre: v })} ejemplo="Tour en kayak" datos="nombre" />

            <TituloDeSeccionDeHoja datos="dia-y-hora">Día y hora</TituloDeSeccionDeHoja>
            <div className="flex flex-col gap-2" data-extra-dias>
              <Etiqueta obligatorio>Día</Etiqueta>
              <div className="-mx-6 flex gap-2 overflow-x-auto px-6 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" role="group" aria-label="Día de tu reserva" style={{ scrollSnapType: 'x proximity' }}>
                {dias.map((day) => {
                  const iso = conFechas ? (dateOfDay(route, day) ?? '') : ''
                  const elegido = conFechas ? b.dateIso === iso : b.dayNumber === String(day.dayNumber)
                  const ficha = fichaDeDia(route, day)
                  return (
                    <button
                      key={day.id}
                      type="button"
                      aria-pressed={elegido}
                      data-dia-cuadrado={day.id}
                      data-elegida={elegido ? '1' : '0'}
                      onClick={() => set(conFechas ? { dateIso: iso, dayNumber: '' } : { dayNumber: String(day.dayNumber), dateIso: '' })}
                      className="relative flex h-[72px] w-[72px] flex-none flex-col items-center justify-center gap-0.5 rounded-2xl"
                      style={{ scrollSnapAlign: 'start', border: `1px solid ${elegido ? '#1C2230' : 'rgba(181,138,46,.14)'}`, background: elegido ? 'var(--azul-noche-degradado)' : '#FFFDF9', boxShadow: elegido ? '0 12px 20px -14px rgba(14,21,48,.7)' : '0 1px 2px rgba(28,34,48,.05), 0 10px 18px -14px rgba(28,34,48,.3)', color: elegido ? '#F3D88F' : '#1C2230' }}
                    >
                      <span style={{ font: "600 10px 'Geist Mono',monospace", letterSpacing: '.12em', opacity: 0.7 }}>{ficha.semana}</span>
                      <span style={{ font: "400 26px/1 'Instrument Serif',serif" }}>{ficha.numero}</span>
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="flex gap-3">
              <div className="flex min-w-0 flex-1 flex-col gap-1.5" data-extra-hora>
                <Etiqueta obligatorio>Hora</Etiqueta>
                <CampoDeHora valor={b.hora || null} onChange={(h) => set({ hora: h ?? '' })} titulo="Hora de la reserva" ejemplo="14:30" quitable={false} datos={`extra-${tipo}-hora`} />
              </div>
              {/* (V81) «Otra»: «Hasta las…» (opcional), con la misma rueda de hora; alimenta la caja HASTA y el fin del rato en el choque con una parada. */}
              <div className="flex min-w-0 flex-1 flex-col gap-1.5" data-extra-hasta>
                <Etiqueta>Hasta las…</Etiqueta>
                <CampoDeHora valor={b.llegada || null} onChange={(h) => set({ llegada: h ?? '' })} titulo="Hasta las…" ejemplo="20:30" quitable datos="extra-otra-hasta" />
              </div>
            </div>

            <CampoTexto etiqueta="Lugar" valor={b.lugar} onChange={(v) => set({ lugar: v })} ejemplo={esLanzarote ? 'Playa de Famara' : 'Nombre del sitio'} datos="lugar" />
            {enGrupo && (
              <div className="flex flex-col gap-3" data-para-quien>
                <TituloDeSeccionDeHoja datos="quien-va">Quién va</TituloDeSeccionDeHoja>
                {dinero.bloque('excursion', tipo, undefined, undefined, 'quien')}
              </div>
            )}
            {/* (V132c §2) «La reserva» va después de «¿Quién va?», como en las entradas. */}
            <ReservaDeOtra api={otra} refId={existente?.id ?? ''} ids={marcados} yoId={dinero.yoId ?? null} gente={dinero.gente} titulo={b.nombre || 'Tu reserva'} puedeEditar={dinero.permiso !== 'recomendar'} codigoLeido={existente ? null : codigoLeido} original={!existente && leido && 'excursion' in leido ? (leido.excursion.archivoConVarios ?? leido.excursion.original) : undefined} conVarios={Boolean(!existente && leido && 'excursion' in leido && leido.excursion.archivoConVarios)} freeTour={sinPrecio} onQuitarDeQuienVa={(id) => dinero.setPara(marcados.filter((x) => x !== id))} onQuienVa={dinero.setPara} />
            {/* (V114d) «Más datos»: coche y asiento (tren), notas (otra) y nº de reserva; el precio va después. */}
            <MasDatosDeHoja abierto={masAbierto} onToggle={() => setMasAbierto((x) => !x)} resumen="Notas, nº de reserva…" datos={tipo}>
              <CasillaDeDatos rotulo="Nº de reserva" valor={b.localizador} onChange={(v) => set({ localizador: v })} ejemplo="K7M2QX" max={30} dato="localizador" atributos={{ 'data-extra-campo': 'localizador' }} mayusculas ancha />
              <CasillaDeDatos rotulo="Notas" valor={b.notas} onChange={(v) => set({ notas: v })} ejemplo="Lleva calzado cómodo; punto de encuentro en la puerta" max={300} dato="notas" atributos={{ 'data-extra-campo': 'notas' }} grande ancha />
            </MasDatosDeHoja>
        {!sinPrecio && (
          <div className="flex flex-col gap-3" data-extra-dinero>
            <TituloDeSeccionDeHoja datos="precio">Precio</TituloDeSeccionDeHoja>
            <BloqueDinero
              parte="dinero"
              quienSinPrecio={enGrupo}
              tipo="excursion"
              cosa={tipo}
              solo={dinero.solo}
              personas={dinero.personas}
              yoId={dinero.yoId}
              paraQuien={marcados}
              onParaQuien={() => undefined}
              precio={dinero.precio}
              pagadoPor={dinero.pagadoIds}
              onPagadoPor={(id) => dinero.setPagado(dinero.pagadoIds.includes(id) ? dinero.pagadoIds.filter((x) => x !== id) : [...dinero.pagadoIds, id])}
              cuenta={cuenta}
              permiso={dinero.permiso}
              nombreAdmin={dinero.nombreAdmin}
            />
          </div>
        )}
      </div>
    </HojaAbajo>
    {preguntas}
    </>
  )
}

/** (V76, R11) El sitio del medio de esa mitad: avión → aeropuerto, barco → puerto, tren y autobús → estación. */
function sitioDeLaMitad(route: Route, kind: MitadDelViaje): SitioDeLlegada {
  const modo = kind === 'arrival' ? tripModes(route).arrival : tripModes(route).departure
  return modo === 'avion' ? 'aeropuerto' : modo === 'ferry' ? 'puerto' : 'estación'
}

/** (V76, R11) ¿Se pregunta «¿Es para…?» a esta reserva? Solo un tren o autobús que cae el día de llegada o el de vuelta, si ese lado del viaje tiene su hora puesta y no va en coche. */
function mitadUnible(route: Route, reserva: ReservaExtra): MitadDelViaje | null {
  const m = mitadDeLaReserva(route, reserva)
  if (!m) return null
  const modos = tripModes(route)
  if (m === 'arrival') return modos.arrival !== 'coche' && route.arrivalFlightTime ? m : null
  return modos.departure !== 'coche' && route.departureFlightTime ? m : null
}

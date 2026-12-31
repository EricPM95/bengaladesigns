import { cambioSi, preguntarSiCambiar } from '../../../lib/papelDiceOtra'
import { useDocumentosDeEntrada } from '../../../store/useDocumentosDeEntrada'
import { avisarSiYaEstaba } from '../../../lib/actualizadoConPapel'
import { revisarFechasDelPapel } from '../../../lib/papelDelViaje'
import { SubirEnHoja } from '../reservas/SubirEnHoja'
import { LineaConPase } from '../../pase/Candado'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useRouteStore } from '../../../store/useRouteStore'
import { referenciasDelViaje, type LugarPhoton } from '../../../lib/buscarLugarPhoton'
import { HojaAbajo } from '../reservas/HojaAbajo'
import { precioDeAlojamiento, nochesTexto, type TuAlojamiento } from '../../../lib/tuAlojamiento'
import { TEXTO_TARJETA_PASE_ALOJAMIENTO } from '../../../lib/avisoPaseTextos'
import { DateField } from '../../ui/DateField'
import { CampoPrecio } from '../../ui/CampoPrecio'
import { textoDeImporte } from '../../../lib/dinero'
import { addDaysToIso } from '../../../lib/dateRange'
import { direccionesDistintas, nochesEntre, reservaConDatos, reservaVacia } from '../../../lib/reservaAlojamiento'
import { leerReservaAlojamiento, type DatosReservaLeida } from '../../../lib/billeteLeer'
import { LaReservaEnHoja } from '../reservas/LaReservaEnHoja'
import { guardarArchivoDeReserva } from '../reservas/CompartidoAlojCoche'
import { apuntarActualizado } from '../../../lib/actualizadoConPapel'
import { fechaCorta } from '../../../lib/nombreDeDia'
import { CampoDeHora } from '../../ui/HojaDeHora'
import { CasillaDeDatos, MasDatosDeHoja, TituloDeSeccionDeHoja } from '../reservas/MasDatosDeHoja'
import { Icono } from '../../ui/Icono'
import { useDineroDeReserva } from '../reservas/DineroDeReserva'
import type { Importe } from '../../../lib/dinero'
import { usePaseParaLaZona } from '../../../lib/pago'
import { Asterisco } from '../../ui/MarcaDeCampo'
import { AyudaDeGuardar, CabeceraDeFormulario } from '../../ui/Formulario'
import { nochesSinHotelConEste, primerTramoSeguido, textoNochesSinHotel, type RangoDelViaje } from '../../../lib/alojamientosDelViaje'
import { abrirAvisoPase } from '../../../lib/avisoPase'
import { CandadoRedondo } from '../../pase/Candado'
import { BotonComoLlegarAlojamiento } from './BotonComoLlegarAlojamiento'
import { LineaDelMapa, useChinchetaSola } from '../reservas/ChinchetaSola'
import { MapaDelAlojamiento, MapaPequenoDelAlojamiento, MapaSinPunto, ListaDeSugerencias, useBusquedaDeLugares, type PuntoAlojamiento } from '../reservas/MapaDelAlojamiento'

export interface ZonaParaElegir {
  id: string
  nombre: string
  sub?: string
}

/** Lo que devuelve [Guardar el alojamiento] además del hotel: la zona elegida, la dirección (con pase) y el dinero (para quién, quién pagó). */
export interface DatosDelAlojamiento {
  zona: string | null
  /** La dirección del hotel (solo con pase; null = sin tocar / vacía). */
  direccion: string | null
  para: string[]
  pagado: string[] | null
  solo: boolean
  todos: string[]
  precio: Importe | null
  /** (V45) El punto puesto en el mapa. undefined = no se ha tocado (se conserva el que hubiera). */
  punto?: PuntoAlojamiento | null
  /** (V114d) «Más datos»: el número de reserva (privado de quien lo escribe). undefined = no se ha tocado. */
  localizador?: string | null
}

const ETIQUETA = { font: "600 10px 'Geist Mono',monospace", letterSpacing: '.14em', textTransform: 'uppercase' as const, color: 'rgba(28,34,48,.55)' }
/** (V105a) La casilla de siempre de esta hoja: blanca, con su rótulo pequeño dentro. */
const CASILLA = 'flex w-full items-center gap-2.5 rounded-[16px] campo-marmol px-3.5 py-2.5 text-left'

/** (V105a; Design «Hoja alojamiento» A) Sin pase, «¿Dónde te alojas?» y «Dirección del hotel» son dos casillas como la del nombre, con su candado pequeño a la derecha: al tocarlas, la página del pase. */
function CasillaConCandado({ rotulo, ejemplo, dato }: { rotulo: string; ejemplo: string; dato: string }) {
  return (
    <button type="button" onClick={() => abrirAvisoPase('alojamiento')} data-alojamiento-candado={dato} className={CASILLA}>
      <span className="flex min-w-0 flex-1 flex-col gap-1.5">
        <span style={ETIQUETA}>
          {rotulo}
        </span>
        <span className="text-[15px] text-text/35">{ejemplo}</span>
      </span>
      <CandadoRedondo diametro={24} datos={`alojamiento-${dato}`} />
    </button>
  )
}

/**
 * LA HOJA «TU ALOJAMIENTO» (Tanda 10N11 §2; `Piezas/Vuelo Reservas` 08, 08o, 08p, 08q), en este orden:
 *   1. «Nombre del hotel» y [Buscar alojamiento].
 *   2. La zona y la dirección. SIN PASE: un bloque pequeño en gris con el candado (¿Dónde te alojas? / Dirección del hotel; al tocarlo, el aviso del pase) y la línea del pase.
 *      CON PASE, la primera vez: la lista de zonas a la vista. Con la zona ya elegida: desplegable cerrado («TU ZONA · Prati» con ✓); al tocarlo se abren las demás. Debajo, «Dirección» y [Cómo llegar a tu alojamiento].
 *   3. «¿Para quién es el alojamiento?», «¿Cuánto ha costado en total?», «¿Quién lo ha pagado?» (todos marcados), la línea de a dónde va el dinero y [Guardar el alojamiento].
 */
/** El trocito de mapa con la chincheta dorada (Design «dirección en un bloque»): un dibujo, sin peticiones. */
function MapaEnPequeno() {
  return (
    <svg width="54" height="54" viewBox="0 0 54 54" aria-hidden="true" className="flex-none rounded-[12px]">
      <rect width="54" height="54" fill="#F3EBDA" />
      <path d="M0 34C12 30 20 40 32 34S48 28 54 30" fill="none" stroke="#BFD4DE" strokeWidth="5" />
      <path d="M14 0v54M38 0v54M0 16h54M0 45h54M24 0l18 54" fill="none" stroke="#FFFFFF" strokeWidth="2.5" />
      <path d="M27 45s-10-10-10-17a10 10 0 0 1 20 0c0 7-10 17-10 17z" fill="#B58A2E" />
      <circle cx="27" cy="28" r="3.6" fill="#FFFDF8" />
    </svg>
  )
}

export function HojaTuAlojamiento({
  actual,
  zonas = [],
  zonaActual = null,
  direccionActual = null,
  puntoActual = null,
  para = null,
  pagado = null,
  onGuardar,
  rangoDelViaje = null,
  otrasNoches = [],
  onClose,
  textoGuardar = 'Guardar el alojamiento',
  estanciaInicial = null,
  conNoches = false,
  esExtra = false,
  soloMio = false,
  sinDireccion = false,
  localizadorActual = null,
  abrirMasDatos = false,
  leida = null,
  refReserva = null,
}: {
  ciudad?: string
  noches?: number
  actual: TuAlojamiento | null
  zonas?: ZonaParaElegir[]
  zonaActual?: string | null
  direccionActual?: string | null
  /** (V45) El punto del alojamiento ya puesto en el mapa. */
  puntoActual?: PuntoAlojamiento | null
  /** (V45; desde la V109b no hace falta: el mapa sale siempre, con o sin pase) */
  conMapa?: boolean
  para?: readonly string[] | null
  pagado?: readonly string[] | null
  /** `siguiente`: las noches con las que se abre la ficha del hotel que sigue (lo pide [+ Otro hotel]). */
  onGuardar: (hotel: TuAlojamiento | null, datos: DatosDelAlojamiento, siguiente?: { entrada: string; salida: string } | null) => void
  onClose: () => void
  textoGuardar?: string
  /** (V109b) Las noches con las que se abre la ficha (las del hotel, o las que faltan si es nuevo). */
  estanciaInicial?: { entrada: string | null; salida: string | null } | null
  /** (V109b) Sale el campo «Noches» (solo si el viaje tiene fechas). */
  conNoches?: boolean
  /** (V109b) Un alojamiento que no es el primero: la zona es del viaje y no se elige aquí. */
  esExtra?: boolean
  /** (V120d) Mi propio alojamiento: sin «¿Quién se aloja?» ni «¿Quién lo ha pagado?». */
  soloMio?: boolean
  /** (V109b) La hoja del invitado (lo suyo): no guarda dirección ni punto, así que no los pide. */
  sinDireccion?: boolean
  /** (V110b) Las fechas del viaje y las noches que ya cubren los OTROS hoteles: de ahí salen «+ Otro hotel» y la línea de noches sin hotel. */
  rangoDelViaje?: RangoDelViaje | null
  otrasNoches?: string[]
  /** (V114d) El número de reserva privado ya guardado. */
  localizadorActual?: string | null
  /** (V114d) Se abre «Más datos» ya desplegado y la hoja baja hasta ahí. */
  abrirMasDatos?: boolean
  /** (V115a, punto 0) Lo leído del documento de la reserva: rellena esta misma hoja y abre «Más datos». */
  leida?: DatosReservaLeida | null
  /** (V123e §1) La clave del hotel: con ella sale el bloque «La reserva». */
  refReserva?: string | null
}) {
  // (V123e §1 y §5) Lo leído: el del documento con el que se abrió la hoja o el subido desde el bloque «La reserva». Manda sobre lo escrito.
  const [leidaAqui, setLeidaAqui] = useState<DatosReservaLeida | null>(null)
  const archivoNuevo = useRef<File | null>(null)
  const leidos = leidaAqui ?? (leida?.leida ? leida : null)
  // (V110b) La zona es del pase: mientras no se sabe si lo hay, ni candado ni abierta (V114a); en cuanto se sabe, sale como debe.
  const estadoPase = usePaseParaLaZona()
  const conPase = estadoPase === 'con'
  const sinPase = estadoPase === 'sin'
  const conZonas = zonas.length > 0
  const [nombre, setNombre] = useState(leidos?.nombre || actual?.name || '')
  const [zona, setZona] = useState<string | null>(zonaActual)
  const [direccion, setDireccion] = useState(leidos?.direccion ?? direccionActual ?? '')
  const [punto, setPunto] = useState<PuntoAlojamiento | null>(leidos?.direccion && direccionesDistintas(leidos.direccion, direccionActual) ? null : puntoActual)
  const [puntoTocado, setPuntoTocado] = useState(Boolean(leidos?.direccion && direccionActual && direccionesDistintas(leidos.direccion, direccionActual)))
  // (V64) Si la dirección del documento no es la que había, se pregunta cuál dejamos.
  const hayPregunta = Boolean(leidos?.direccion && direccionActual && direccionesDistintas(leidos.direccion, direccionActual))
  const [eleccion, setEleccion] = useState<'reserva' | 'antes' | null>(null)
  const elegirDireccion = (cual: 'reserva' | 'antes') => {
    setEleccion(cual)
    setDireccion(cual === 'reserva' ? (leidos?.direccion ?? '') : (direccionActual ?? ''))
    setPunto(cual === 'reserva' ? null : puntoActual)
    setPuntoTocado(cual === 'reserva')
    setPuestoSolo(false)
    setAsentada(cual === 'reserva' ? (leidos?.direccion ?? '') : (direccionActual ?? ''))
  }
  const [mapaAbierto, setMapaAbierto] = useState(false)
  // (V126b §4) La dirección ya terminada (leída, guardada o al salir de la casilla) se pone sola en el mapa. `puestoSolo`: la casilla sigue a la vista para poder corregirla.
  const [asentada, setAsentada] = useState(direccion)
  const [puestoSolo, setPuestoSolo] = useState(false)
  const conChincheta = !sinDireccion && !soloMio // (V120d) «lo mío» no guarda punto
  const chincheta = useChinchetaSola({
    asentada,
    hayPunto: Boolean(punto),
    activa: conChincheta,
    onPuesto: (p, texto) => {
      setPunto({ ...p, direccion: texto.slice(0, 160) })
      setPuntoTocado(true)
      setPuestoSolo(true)
    },
  })
  // (V50) Lo que el viajero ESCRIBE en «O escribe la dirección» (no la dirección guardada de antes): solo eso busca. Photon, al dejar de escribir (≥ 700 ms, ≥ 3 letras), ~1-3 KB por búsqueda; ninguna llamada a Supabase.
  const [consultaDir, setConsultaDir] = useState('')
  const route = useRouteStore((st) => st.route)
  const referencias = useMemo(() => referenciasDelViaje(route), [route])
  const busquedaDir = useBusquedaDeLugares(consultaDir, referencias)
  const elegirSugerencia = (l: LugarPhoton) => {
    setPunto({ lat: l.lat, lng: l.lng, direccion: l.direccion })
    setPuntoTocado(true)
    setPuestoSolo(false)
    setDireccion(l.direccion)
    setConsultaDir('')
    busquedaDir.limpiar()
  }
  const [desplegada, setDesplegada] = useState(false)
  const [entrada, setEntrada] = useState(leidos?.entrada ?? estanciaInicial?.entrada ?? '')
  const [salida, setSalida] = useState(leidos?.salida ?? estanciaInicial?.salida ?? '')
  const [nochesTocadas, setNochesTocadas] = useState(Boolean(leidos?.entrada && leidos.salida))
  const nochesElegidas = nochesEntre(entrada || null, salida || null)
  const dinero = useDineroDeReserva({ para, pagado, precio: precioDeAlojamiento(actual), marcarTodos: true })
  // (V129w §5) Quien sube la reserva de un hotel que ya está entra en ella: sale marcado al leer el papel.
  const hayPapelLeido = Boolean(leidos && actual)
  useEffect(() => {
    if (hayPapelLeido && dinero.yoId) dinero.setPara((p) => (p.includes(dinero.yoId as string) ? p : [...p, dinero.yoId as string]))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hayPapelLeido])
  // (V129c) El precio leído de la reserva, también cuando la hoja se abre ya con lo leído.
  const ponerElPrecioLeido = (total: DatosReservaLeida['total']) => {
    if (!total) return
    dinero.precio.setMoneda(total.currency)
    dinero.precio.setTexto(textoDeImporte(total))
  }
  useEffect(() => {
    ponerElPrecioLeido(leida?.total)
    // Solo al abrir.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const nombreLimpio = nombre.trim()
  const direccionLimpia = direccion.trim()
  // (V125f §2) La zona a mano es para quien aún no tiene hotel: en cuanto hay dirección, desaparece (la zona sale de ella).
  const conZonaAqui = !esExtra && !direccionLimpia && !punto
  const puede = (!hayPregunta || eleccion !== null) && (Boolean(nombreLimpio) || (conPase && !esExtra && conZonas && Boolean(zona)))
  const todos = zonas.some((z) => z.id === 'nose') ? zonas : [...zonas, { id: 'nose', nombre: 'Aún no lo sé', sub: 'Lo elegiré más tarde' }]
  const elegida = todos.find((z) => z.id === zona) ?? null
  const nombreRef = useRef<HTMLInputElement>(null)
  // (V114d) «Más datos · opcional»: check-in, check-out, teléfono, nº de reserva y habitación (dentro de `hotel.reserva`; el nº de reserva, privado). Plegado si no hay nada escrito.
  const rAntes = actual?.reserva ?? null
  const [horaEntrada, setHoraEntrada] = useState(leidos?.horaEntrada ?? rAntes?.horaEntrada ?? '')
  const [horaSalida, setHoraSalida] = useState(leidos?.horaSalida ?? rAntes?.horaSalida ?? '')
  const [telefono, setTelefono] = useState(leidos?.telefono ?? rAntes?.telefono ?? '')
  const [numeroDeReserva, setNumeroDeReserva] = useState(leidos?.localizador ?? localizadorActual ?? '')
  const [habitacion] = useState(rAntes?.habitacion ?? '')
  const [masAbierto, setMasAbierto] = useState(abrirMasDatos || Boolean(leida) || Boolean(rAntes?.horaEntrada || rAntes?.horaSalida || rAntes?.telefono || rAntes?.habitacion || localizadorActual))
  const [cubreTodo, setCubreTodo] = useState(false)
  /** (V131b §2) Las fechas o el nº de reserva del papel contradicen lo guardado: se pregunta; con [No] vuelve lo guardado. */
  const preguntarPorElHotel = (d: DatosReservaLeida) => {
    const antes = actual?.estancia ?? null
    const cambios = [
      ...cambioSi('dia', 'Entrada', antes?.entrada, d.entrada),
      ...cambioSi('dia', 'Salida', antes?.salida, d.salida),
      ...cambioSi('reserva', 'Nº de reserva', localizadorActual, d.localizador),
    ]
    void preguntarSiCambiar('reserva', cambios).then((si) => {
      if (si) return
      if (antes) {
        setEntrada(antes.entrada)
        setSalida(antes.salida)
        setNochesTocadas(true)
      }
      if (localizadorActual) setNumeroDeReserva(localizadorActual)
    })
  }
  const yaPreguntado = useRef(false)
  useEffect(() => {
    if (yaPreguntado.current || !leidos) return
    yaPreguntado.current = true
    preguntarPorElHotel(leidos)
    // Solo al abrir.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const alLeer = (d: DatosReservaLeida, archivo: File) => {
    archivoNuevo.current = archivo
    if (!d.leida) return
    setLeidaAqui(d)
    preguntarPorElHotel(d)
    if (d.nombre) setNombre(d.nombre)
    if (d.direccion) {
      setDireccion(d.direccion)
      setAsentada(d.direccion)
      // Una chincheta puesta sola para otra dirección ya no vale.
      if (puestoSolo && direccionesDistintas(d.direccion, direccion)) {
        setPunto(null)
        setPuestoSolo(false)
      }
      if (direccionesDistintas(d.direccion, direccionActual)) {
        setPunto(null)
        setPuntoTocado(Boolean(direccionActual))
        setEleccion(null)
      }
    }
    if (d.entrada) setEntrada(d.entrada)
    if (d.salida) setSalida(d.salida)
    if (d.entrada && d.salida) setNochesTocadas(true)
    if (d.horaEntrada) setHoraEntrada(d.horaEntrada)
    if (d.horaSalida) setHoraSalida(d.horaSalida)
    if (d.telefono) setTelefono(d.telefono)
    if (d.localizador) setNumeroDeReserva(d.localizador)
    ponerElPrecioLeido(d.total)
    setMasAbierto(true)
  }
  /** (V123e §5) Sobre un hotel que ya estaba: «Actualizado con el papel: …». */
  const apuntarLoCambiado = () => {
    if (!refReserva || !actual || !leidos) return
    const dia = (iso: string | null | undefined) => (iso ? fechaCorta(iso).toLowerCase() : null)
    const antes = actual.estancia ?? null
    apuntarActualizado(`alojamiento:${refReserva}`, [
      { rotulo: 'nombre', antes: actual.name, despues: leidos.nombre ? nombreLimpio : null },
      { rotulo: 'dirección', antes: direccionActual, despues: leidos.direccion ? direccionLimpia : null },
      { rotulo: 'entrada', antes: dia(antes?.entrada), despues: leidos.entrada ? dia(entrada) : null },
      { rotulo: 'salida', antes: dia(antes?.salida), despues: leidos.salida ? dia(salida) : null },
      { rotulo: 'hora de entrada', antes: rAntes?.horaEntrada, despues: leidos.horaEntrada ? horaEntrada : null },
      { rotulo: 'hora de salida', antes: rAntes?.horaSalida, despues: leidos.horaSalida ? horaSalida : null },
      { rotulo: 'nº de reserva', antes: localizadorActual, despues: leidos.localizador ? numeroDeReserva : null },
    ])
  }
  const faltan = conNoches && entrada && salida ? nochesSinHotelConEste(rangoDelViaje, otrasNoches, entrada, salida) : []
  const siguiente = primerTramoSeguido(faltan)
  const guardar = (seguir?: { entrada: string; salida: string } | null) => {
    if (!puede) return
    if (refReserva && archivoNuevo.current) void guardarArchivoDeReserva('alojamiento', refReserva, archivoNuevo.current)
    apuntarLoCambiado()
    if (leidos && actual && refReserva)
      avisarSiYaEstaba(useDocumentosDeEntrada.getState().docs.some((d) => d.tipo === 'alojamiento' && d.refId === refReserva && d.datos?.archivo), [
        [leidos.nombre, actual.name], [leidos.direccion, direccionActual], [leidos.entrada, actual.estancia?.entrada ?? estanciaInicial?.entrada], [leidos.salida, actual.estancia?.salida ?? estanciaInicial?.salida],
        [leidos.horaEntrada, rAntes?.horaEntrada], [leidos.horaSalida, rAntes?.horaSalida], [leidos.localizador, localizadorActual], [leidos.total?.amount, precioDeAlojamiento(actual)?.amount],
      ])
    // (10S7 §5) La reserva del hotel (A2) se conserva al guardar «Tu alojamiento»: solo cambian el nombre y el precio.
    // (V109b) Se conserva todo lo del hotel (reserva, punto propio…); «Noches» solo se guarda si el viajero lo ha tocado (o ya había): por defecto, todo el viaje.
    const estancia = conNoches && entrada && salida && (nochesTocadas || actual?.estancia || (esExtra && !actual)) ? { entrada, salida } : (actual?.estancia ?? null)
    // (V114d) Lo de «Más datos» va en la reserva del hotel (sin el nº de reserva, que es privado); si no queda ningún dato, la reserva se queda como estaba.
    const reservaNueva = { ...(rAntes ?? reservaVacia()), ...(leidos ? { direccion: direccionLimpia || null, entrada: entrada || null, salida: salida || null, noches: nochesElegidas } : {}), horaEntrada: horaEntrada.trim() || null, horaSalida: horaSalida.trim() || null, telefono: telefono.trim() || null, habitacion: habitacion.trim() || null, localizador: null }
    const hotel = nombreLimpio ? { ...(actual ?? {}), name: nombreLimpio, precio: dinero.precio.importe, ...(estancia ? { estancia } : {}), reserva: reservaConDatos(reservaNueva) ? reservaNueva : null } : null
    const total = dinero.precio.importe
    onGuardar(hotel, {
      // Sin pase no se toca la zona (la dirección sí: es gratis desde la V109b).
      zona: conPase && !esExtra ? zona : zonaActual,
      direccion: direccionLimpia || null,
      para: dinero.paraIds,
      pagado: dinero.paraIds.length > 1 && total ? dinero.pagadoIds : null,
      solo: dinero.solo,
      todos: dinero.gente.map((p) => p.id),
      precio: total,
      punto: puntoTocado ? punto : undefined,
      localizador: numeroDeReserva.trim() ? numeroDeReserva.trim().toUpperCase() : null,
    }, seguir ?? null)
  }
  /** (V110b, Design A2/A3) «+ Otro hotel»: con noches sin hotel, guarda este y abre el siguiente con ellas; si este ya cubre todo el viaje, no abre nada: marca la salida y dice cómo hacerlo. */
  const otroHotel = () => {
    if (!siguiente) {
      setCubreTodo(true)
      return
    }
    if (!puede) {
      nombreRef.current?.focus()
      return
    }
    guardar(siguiente)
  }

  const tarjetaZona = (z: ZonaParaElegir, onElegir: () => void) => {
    const activa = zona === z.id
    return (
      <button
        key={z.id}
        type="button"
        aria-pressed={activa}
        data-zona-opcion={z.id}
        onClick={onElegir}
        className="flex min-h-[56px] w-full items-center gap-3 rounded-[16px] px-3 py-2 text-left transition-colors"
        style={activa ? { background: '#1C2230', color: '#FBF3E2', border: '1px solid #1C2230' } : { background: '#FFFDF8', color: '#1C2230', border: '1px solid rgba(28,34,48,.12)' }}
      >
        <span className="flex h-9 w-9 flex-none items-center justify-center rounded-[11px]" style={{ background: activa ? 'rgba(243,216,143,.16)' : '#F5E3AE', color: activa ? '#F3D88F' : '#6F4E37' }}>
          <Icono nombre={z.id === 'nose' ? 'info' : 'ubicacion'} size={16} />
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-[14.5px] font-bold leading-tight">{z.nombre}</span>
          {z.sub && (
            <span className="text-[12px] leading-tight" style={{ color: activa ? 'rgba(251,243,226,.75)' : 'rgba(28,34,48,.55)' }}>
              {z.sub}
            </span>
          )}
        </span>
        <span className="flex h-6 w-6 flex-none items-center justify-center rounded-full" style={activa ? { background: '#E9C77A', color: '#1C2230' } : { border: '1.5px solid rgba(28,34,48,.25)' }}>
          {activa && <Icono nombre="hecho" size={13} grosor={3} />}
        </span>
      </button>
    )
  }

  return (
    <HojaAbajo
      titleId="hoja-tu-alojamiento"
      onClose={onClose}
      capa={110}
      junto={<SubirEnHoja bloque="alojamiento" clave="documento_alojamiento" leer={async (f) => {
        const d = await leerReservaAlojamiento(f, { anioPorDefecto: rangoDelViaje?.start ? Number(rangoDelViaje.start.slice(0, 4)) : undefined })
        if (!d.leida) return d.aviso ?? 'No hemos podido leer ese archivo. Prueba con una captura.'
        const noVale = revisarFechasDelPapel([d.entrada, d.salida], rangoDelViaje?.start, rangoDelViaje?.end, useRouteStore.getState().route?.destination ?? '')
        if (noVale) return noVale
        alLeer(d, f)
        return null
      }} />}
      pie={
        <>
          <button type="button" onClick={() => guardar()} disabled={!puede} data-guardar-alojamiento className="h-[54px] w-full rounded-full btn-champan text-[16px] font-bold transition-transform active:scale-[.98] disabled:opacity-40">
            {textoGuardar}
          </button>
          <AyudaDeGuardar falta={!puede} faltan={() => (hayPregunta && eleccion === null ? ['[data-pregunta-direccion]'] : ['label:has([data-alojamiento-nombre])'])} />
        </>
      }
    >
      <CabeceraDeFormulario icono="cama" kicker="Alojamiento" titulo="Tu alojamiento" id="hoja-tu-alojamiento" tamano={26} />
      {leida && (
        <p className="mt-2 text-[13px] leading-[1.35] text-text/60" data-reserva-aloj-aviso>
          {leida.leida ? 'Hemos leído tu reserva. Revisa los datos y cámbialos si hace falta' : (leida.aviso ?? 'No hemos podido leer la reserva. Puedes escribir los datos a mano.')}
        </p>
      )}
      <div className="mt-4">
        <TituloDeSeccionDeHoja datos="el-alojamiento">El alojamiento</TituloDeSeccionDeHoja>
      </div>
      <label className="mt-3 flex flex-col gap-1.5 rounded-[16px] campo-marmol px-3.5 py-2.5">
        <span style={ETIQUETA}>
          Nombre del hotel
          <Asterisco />
        </span>
        <input ref={nombreRef} value={nombre} onChange={(event) => setNombre(event.target.value)} maxLength={80} placeholder="Escribe el nombre" autoComplete="off" data-alojamiento-nombre className="w-full bg-transparent text-[15px] text-text outline-none placeholder:text-text/35" />
      </label>
      {conNoches && (
        <div className="mt-3 flex flex-col gap-[7px]" data-alojamiento-noches>
          {/* (V109b, Design «Varios alojamientos» A) «Noches»: Entrada → Salida, dos cajas como las fechas del coche, y la pastilla «2 NOCHES». Por defecto, todo el viaje. La salida no se duerme. */}
          <span className="flex items-center justify-between gap-2">
            <span style={{ font: "700 14.5px 'Geist'" }}>
              Noches
              <Asterisco />
            </span>
            {nochesElegidas ? (
              <span data-alojamiento-noches-pastilla className="rounded-full px-2.5 py-1" style={{ font: "600 10px 'Geist Mono',monospace", letterSpacing: '.12em', background: '#1C2230', color: '#F3D88F' }}>
                {nochesTexto(nochesElegidas).toUpperCase()}
              </span>
            ) : null}
          </span>
          <div className="flex items-center gap-2">
            <div className="min-w-0 flex-1" data-alojamiento-noches-campo="entrada">
              <DateField
                value={entrada}
                onChange={(v) => {
                  setEntrada(v)
                  setNochesTocadas(true)
                  // La salida siempre es posterior a la entrada: si no lo es, pasa al día siguiente.
                  if (!salida || salida <= v) setSalida(addDaysToIso(v, 1))
                }}
                title="Día de entrada"
                placeholder="Entrada"
                rotulo="ENTRADA"
                className="flex h-[54px] w-full min-w-0 items-center justify-between rounded-[16px] border border-[rgba(181,138,46,.5)] bg-white px-3 text-left text-[15px] font-semibold"
              />
            </div>
            <span aria-hidden="true" style={{ color: '#B58A2E', font: "600 16px 'Geist'" }}>→</span>
            <div className="min-w-0 flex-1 rounded-[18px]" data-alojamiento-noches-campo="salida" data-salida-marcada={cubreTodo ? '' : undefined} style={cubreTodo ? { boxShadow: '0 0 0 3px rgba(181,138,46,.45)' } : undefined}>
              <DateField
                value={salida}
                onChange={(v) => {
                  setSalida(v)
                  setNochesTocadas(true)
                  setCubreTodo(false)
                }}
                title="Día de salida"
                placeholder="Salida"
                rotulo="SALIDA"
                min={entrada ? addDaysToIso(entrada, 1) : undefined}
                className="flex h-[54px] w-full min-w-0 items-center justify-between rounded-[16px] border border-[rgba(181,138,46,.5)] bg-white px-3 text-left text-[15px] font-semibold"
              />
            </div>
          </div>
        </div>
      )}
      {conNoches && (
        <>
          {faltan.length > 0 && entrada && salida && (
            <p data-alojamiento-sin-hotel className="mt-3 flex items-start gap-2 rounded-[14px] px-3 py-2.5 text-[13.5px] leading-snug" style={{ background: '#FDEBD8', color: '#7A3E0E' }}>
              <Icono nombre="alerta" size={16} style={{ color: '#B4570F', flex: 'none', marginTop: 2 }} />
              <span>{textoNochesSinHotel(faltan)}</span>
            </p>
          )}
          <button type="button" onClick={otroHotel} data-alojamiento-otro-hotel className="mt-3 inline-flex h-[40px] items-center gap-1.5 rounded-full bg-transparent px-4 text-[14.5px] font-semibold" style={{ border: '1.5px dashed rgba(181,138,46,.7)', color: '#6F4E37' }}>
            <span aria-hidden="true" className="text-[17px] leading-none">+</span>
            Otro hotel
          </button>
          {cubreTodo && (
            <p data-alojamiento-cubre-todo className="mt-3 flex items-start gap-2 rounded-[14px] px-3 py-2.5 text-[13.5px] leading-snug" style={{ background: '#FBF1DC', color: '#4A3510', border: '1px solid rgba(181,138,46,.35)' }}>
              <Icono nombre="info" size={16} style={{ color: '#B58A2E', flex: 'none', marginTop: 2 }} />
              <span>Este hotel ya cubre todo tu viaje. Cambia la salida al día que te mudas y el siguiente empezará ese día.</span>
            </p>
          )}
        </>
      )}

      <div className="mt-5 flex flex-col gap-3" data-alojamiento-con-pase={conPase ? '' : undefined} data-alojamiento-sin-pase={sinPase ? '' : undefined}>
        {!sinDireccion && hayPregunta && (
          <div className="flex flex-col gap-2 rounded-[16px] px-3.5 py-3" style={{ background: 'rgba(181,138,46,.1)', border: '1px solid rgba(181,138,46,.4)' }} data-reserva-aloj-pregunta data-pregunta-direccion>
            <span className="text-[13.5px] font-semibold leading-snug text-text">La dirección de la reserva no es la que tenías. ¿Cuál dejamos?</span>
            <span className="text-[12.5px] leading-snug text-text/65">Antes: {direccionActual}</span>
            <span className="text-[12.5px] leading-snug text-text/65">Reserva: {leidos?.direccion}</span>
            <div className="flex gap-2">
              {([['reserva', 'La de la reserva'], ['antes', 'La de antes']] as const).map(([id, texto]) => (
                <button key={id} type="button" aria-pressed={eleccion === id} data-reserva-aloj-direccion={id} onClick={() => elegirDireccion(id)} className="zona-toque h-10 flex-1 rounded-full text-[13.5px] font-semibold" style={eleccion === id ? { background: '#1C2230', color: '#FBF3E2' } : { background: '#FFFDF8', color: '#1C2230', border: '1px solid rgba(28,34,48,.2)' }}>
                  {texto}
                </button>
              ))}
            </div>
          </div>
        )}
        {/* (V125f §2, Design «dirección en un bloque», mapa en pequeño) UN bloque: el mapa, la dirección escrita, «¿Aún no tienes hotel? Elige tu zona» y, sin pase, el aviso como pie. La dirección es gratis. */}
        {(!sinDireccion || conZonaAqui) && (
          <div className="overflow-hidden rounded-[20px]" data-bloque-direccion style={{ background: '#FFFDF8', border: '1px solid rgba(181,138,46,.45)', boxShadow: '0 12px 26px -20px rgba(110,80,24,.55)' }}>
            <div className="flex flex-col gap-3 p-3">
              <span className="flex items-center gap-2 px-1" style={{ font: "700 14.5px 'Geist'", color: '#1C2230' }}>
                <span style={{ color: '#8E6820', display: 'inline-flex' }}><Icono nombre="ubicacion" size={15} /></span>
                Dirección
              </span>
              {!sinDireccion && (
                <div data-alojamiento-punto-bloque>
                  {punto ? (
                    <MapaPequenoDelAlojamiento punto={punto} puedeCambiar={!puestoSolo} onCambiar={() => setMapaAbierto(true)} />
                  ) : conChincheta && !chincheta.buscando && direccionLimpia && chincheta.noEncontrada === direccionLimpia ? (
                    <MapaSinPunto texto={direccionLimpia} />
                  ) : (
                    <button type="button" onClick={() => setMapaAbierto(true)} data-alojamiento-poner-en-mapa className="flex w-full items-center gap-3 rounded-[18px] bg-white p-2.5 text-left transition-transform active:scale-[.98]" style={{ border: '1px solid rgba(181,138,46,.5)' }}>
                      <MapaEnPequeno />
                      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <span style={{ font: "700 14.5px/1.25 'Geist'", color: '#6E4E14' }}>Pon tu alojamiento en el mapa</span>
                        <span style={{ font: "500 12px/1.3 'Geist'", color: 'rgba(28,34,48,.55)' }}>Toca el mapa y mueve la chincheta</span>
                      </span>
                      <span aria-hidden="true" className="flex-none text-[18px]" style={{ color: '#B58A2E' }}>›</span>
                    </button>
                  )}
                </div>
              )}
              {conChincheta && <LineaDelMapa estado={puestoSolo && punto ? 'puesto' : punto ? null : chincheta.buscando ? 'buscando' : chincheta.noEncontrada !== null && chincheta.noEncontrada === direccionLimpia ? 'no' : null} onMapa={() => setMapaAbierto(true)} />}
              {!sinDireccion && (!punto || puestoSolo) && (
                <>
                  <span className="flex items-center gap-2.5" aria-hidden="true">
                    <span className="h-px flex-1" style={{ background: 'rgba(181,138,46,.3)' }} />
                    <span style={{ font: "600 10px 'Geist Mono',monospace", letterSpacing: '.14em', color: 'rgba(28,34,48,.5)' }}>O ESCRIBE LA DIRECCIÓN</span>
                    <span className="h-px flex-1" style={{ background: 'rgba(181,138,46,.3)' }} />
                  </span>
                  <label className="flex rounded-[16px] campo-marmol px-3.5 py-3.5">
                    <input value={direccion} aria-label="O escribe la dirección" onChange={(event) => {
                        setDireccion(event.target.value)
                        setConsultaDir(event.target.value)
                        if (puestoSolo) {
                          setPunto(null)
                          setPuestoSolo(false)
                        }
                      }} onBlur={() => setAsentada(direccionLimpia)} onKeyDown={(event) => {
                        if (event.key === 'Enter') event.currentTarget.blur()
                      }} maxLength={160} placeholder="Calle, número, ciudad" autoComplete="street-address" data-alojamiento-direccion className="w-full bg-transparent text-[15px] text-text outline-none placeholder:text-text/35" />
                  </label>
                  <ListaDeSugerencias resultados={busquedaDir.resultados} buscando={busquedaDir.buscando} sinResultados={busquedaDir.sinResultados} ciudad={route?.destination ?? ''} onElegir={elegirSugerencia} />
                </>
              )}
              {!sinDireccion && direccionLimpia && <BotonComoLlegarAlojamiento direccion={direccionLimpia} punto={esExtra ? punto : undefined} />}
              {conZonaAqui && sinPase && <CasillaConCandado rotulo="¿Aún no tienes hotel?" ejemplo="Elige tu zona" dato="zona" />}
        {conZonaAqui && conPase && conZonas && (
          <div className="flex flex-col gap-2.5" data-zonas-alojamiento>
            <button type="button" aria-expanded={desplegada} data-zona-desplegable onClick={() => setDesplegada((d) => !d)} className={CASILLA}>
              <span className="flex min-w-0 flex-1 flex-col gap-1.5">
                <span style={ETIQUETA}>
                  ¿Aún no tienes hotel?
                </span>
                <span className={`text-[15px] ${elegida ? 'font-semibold text-text' : 'text-text/35'}`} data-zona-elegida>
                  {elegida ? elegida.nombre : 'Elige tu zona'}
                </span>
              </span>
              <Icono nombre="abajo" size={16} style={{ color: '#8A8F98', transform: desplegada ? 'rotate(180deg)' : undefined }} />
            </button>
            {desplegada && (
              <div className="flex flex-col gap-2.5" data-zonas-abiertas data-zonas-lista>
                {todos.map((z) =>
                  tarjetaZona(z, () => {
                    setZona(z.id)
                    setDesplegada(false)
                  }),
                )}
              </div>
            )}
          </div>
        )}
            </div>
            {sinPase && (
              <button type="button" onClick={() => abrirAvisoPase('alojamiento')} data-tarjeta-pase="alojamiento-hoja" data-linea-pase="alojamiento-hoja" className="flex w-full items-center gap-3 px-4 py-3.5 text-left" style={{ background: 'linear-gradient(135deg,#2B3350,#1C2230)' }}>
                <CandadoRedondo diametro={30} datos="tarjeta-alojamiento-hoja" />
                <span className="min-w-0 flex-1" style={{ font: "400 13.5px/1.45 'Geist'", color: 'rgba(251,243,226,.9)' }}>
                  <LineaConPase texto={TEXTO_TARJETA_PASE_ALOJAMIENTO} destino={route?.destination ?? ''} />
                </span>
              </button>
            )}
          </div>
        )}
        {!sinDireccion && mapaAbierto && (
          <MapaDelAlojamiento
            inicial={punto}
            onVolver={() => setMapaAbierto(false)}
            onElegido={(p) => {
              // (V126b) Si el mapa no sabe la calle («Cerca de …»), se queda la dirección que ya había escrita.
              const texto = direccionLimpia && /^Cerca de /.test(p.direccion) ? direccionLimpia : p.direccion
              setPunto({ ...p, direccion: texto })
              setPuntoTocado(true)
              setPuestoSolo(false)
              setDireccion(texto)
              setMapaAbierto(false)
            }}
          />
        )}
      </div>

      {/* (V124a §3) El orden de todas las hojas: los datos, quién se aloja, el papel, «Más datos» y el precio. */}
      {refReserva && <LaReservaEnHoja onQuitar={() => {
                const antes = archivoNuevo.current
                archivoNuevo.current = null
                return () => {
                  archivoNuevo.current = antes
                }
              }} tipo="alojamiento" refId={refReserva} leer={(f) => leerReservaAlojamiento(f, { anioPorDefecto: rangoDelViaje?.start ? Number(rangoDelViaje.start.slice(0, 4)) : undefined })} onLeida={alLeer} />}
      {!soloMio && !dinero.solo && (
        <div className="mt-6 flex flex-col gap-3" data-alojamiento-quien>
          <TituloDeSeccionDeHoja datos="quien-va">Quién se aloja</TituloDeSeccionDeHoja>
          {dinero.bloque('alojamiento', undefined, undefined, undefined, 'quien')}
        </div>
      )}

      <div className="mt-4">
      <MasDatosDeHoja abierto={masAbierto} onToggle={() => setMasAbierto((a) => !a)} resumen="Entrada, salida, teléfono, nº de reserva…" datos="alojamiento" bajarAqui={abrirMasDatos}>
        <div className="flex gap-2.5">
          <div className="min-w-0 flex-1" data-mas-datos-campo="hora-entrada">
            <CampoDeHora valor={horaEntrada || null} onChange={(h) => setHoraEntrada(h ?? '')} titulo="Hora de entrada (check-in)" etiqueta="Entrada desde" ejemplo="15:00" datos="aloj-mas-entrada" className="flex h-[60px] w-full min-w-0 items-center justify-between rounded-[18px] campo-marmol px-3.5 text-left" />
          </div>
          <div className="min-w-0 flex-1" data-mas-datos-campo="hora-salida">
            <CampoDeHora valor={horaSalida || null} onChange={(h) => setHoraSalida(h ?? '')} titulo="Hora de salida (check-out)" etiqueta="Salida hasta" ejemplo="11:00" datos="aloj-mas-salida" className="flex h-[60px] w-full min-w-0 items-center justify-between rounded-[18px] campo-marmol px-3.5 text-left" />
          </div>
        </div>
        <CasillaDeDatos rotulo="Teléfono" valor={telefono} onChange={setTelefono} ejemplo="+39 06 1234 5678" max={30} dato="telefono" ancha />
        <div className="flex gap-2.5">
          <CasillaDeDatos rotulo="Nº de reserva" valor={numeroDeReserva} onChange={setNumeroDeReserva} ejemplo="HX48K2" max={30} dato="localizador" mayusculas />
        </div>
      </MasDatosDeHoja>
      </div>

      <div className="mt-6 flex flex-col gap-5" data-alojamiento-dinero>
        <TituloDeSeccionDeHoja datos="precio">Precio</TituloDeSeccionDeHoja>
        {soloMio ? <CampoPrecio estado={dinero.precio} /> : dinero.bloque('alojamiento', undefined, undefined, undefined, 'dinero')}
      </div>
    </HojaAbajo>
  )
}

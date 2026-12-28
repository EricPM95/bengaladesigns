import { avisarFallo } from '../../../lib/avisoDeFallo'
import { avisarSiYaEstaba } from '../../../lib/actualizadoConPapel'
import { useDocumentosDeEntrada } from '../../../store/useDocumentosDeEntrada'
import { quienesVan } from '../../../lib/reservaCompartida'
import { precioEnVista } from '../../../lib/moneda'
import { avisarDeOtro } from './VuelosDelGrupo'
import { filaDeReserva, ponerFilaDeReserva } from './CompartidoAlojCoche'
import { esOtroNombre } from '../../../lib/reservaEnGrupo'
import { comoSeCompro, compradoJunto } from '../../../lib/mismaReserva'
import { estadoDelPaseParaDocumentos } from '../../../lib/pago'
import { revisarFechasDelPapel } from '../../../lib/papelDelViaje'
import { SubirEnHoja } from './SubirEnHoja'
import { useRef, useState, type ReactNode } from 'react'
import { usePuedoBorrarLaReserva } from '../../../hooks/usePuedoBorrarLaReserva'
import { useRouteStore } from '../../../store/useRouteStore'
import { esDestinoDeCoche } from '../../../lib/experienceCategoryBank'
import { ConHojaDeEliminar } from './BotonesDeReserva'
import { queEliminarCoche } from '../../../lib/queEliminar'
import { leerReservaCoche, type DatosReservaCocheLeida } from '../../../lib/billeteLeer'
import type { GeneralBooking } from '../../../lib/readiness'
import { precioGuardado, type Importe } from '../../../lib/dinero'
import { HojaAbajo } from './HojaAbajo'
import { BotonAnadirDocumento } from './BotonesDeReserva'
import { LaReservaEnHoja } from './LaReservaEnHoja'
import { apuntarActualizado } from '../../../lib/actualizadoConPapel'
import { CampoDeHora } from '../../ui/HojaDeHora'
import { DateField } from '../../ui/DateField'
import { CampoPrecio } from '../../ui/CampoPrecio'
import { useDineroDeReserva } from './DineroDeReserva'
import { claveDeCoche } from '../../../lib/reservaEnGrupo'
import { laQueSeAcorta, marcadasDeUnaNueva } from '../../../lib/reservaCompartida'
import { guardarArchivoDeReserva, useAcortar } from './CompartidoAlojCoche'
import { Asterisco } from '../../ui/MarcaDeCampo'
import { AyudaDeGuardar, CabeceraDeFormulario } from '../../ui/Formulario'
import { CasillaDeDatos, MasDatosDeHoja, TituloDeSeccionDeHoja } from './MasDatosDeHoja'
import { HojaRevisaLasHoras } from './HojaRevisaLasHoras'
import { LineaDelMapa, useChinchetaSola } from './ChinchetaSola'
import { MapaDelAlojamiento, MapaPequenoDelAlojamiento, MapaSinPunto, type PuntoAlojamiento } from './MapaDelAlojamiento'
import { fechaCorta } from '../../../lib/nombreDeDia'
import { dateOfDay } from '../../../lib/bookings'
import { fichaDeDia } from '../../../lib/reservasExtra'
import { useViajeCompartido } from '../../../store/useViajeCompartido'
import type { RevisionDeHoras } from '../../../lib/revisarLasHoras'

/**
 * LA RESERVA DEL COCHE DE ALQUILER (6-nov; Design `Coche Lanza` 06a), igual que la del alojamiento (A1): [Añadir tu reserva] con «Desde el PDF, una foto o una captura.». Abre el selector, la app lee la confirmación
 * (compañía, coche, recogida con su sitio, día y hora, devolución con su sitio, día y hora, precio y código) y lo pone en una hoja para verlo y cambiarlo a mano antes de guardarlo. Todo se puede corregir.
 * Sin pase lleva el candado y abre el aviso del pase (`documento_coche`), como el alojamiento; los datos a mano van aparte (`aMano`, solo con pase).
 * Se guarda en `rentalVehicleBooking` (el mismo dato que el modal de siempre y que DÍAS): `GeneralBooking` con sus campos de más.
 */
const CAJA = 'flex h-[54px] min-w-0 flex-col justify-center gap-px rounded-[15px] campo-marmol px-3.5'

/** Lo leído → lo que ya hay: lo leído manda si se ha leído algo; si no, lo que ya estaba guardado. */
export function BotonAnadirReservaCoche({ onLeida, año, onAMano, soloGuardar }: { /** (V129o ampliación §3) Sin pase el archivo solo se guarda: no se abre ningún formulario. */ soloGuardar?: (archivo: File) => void; onLeida: (datos: DatosReservaCocheLeida) => void; año?: number; /** «o escribe los datos a mano» (solo con pase): abre la hoja vacía. */ onAMano?: () => void }) {
  const ref = useRef<HTMLInputElement>(null)
  const [leyendo, setLeyendo] = useState(false)
  const [aviso, setAviso] = useState<string | null>(null)
  const alElegir = async (archivo: File | undefined) => {
    if (!archivo) return
    if (soloGuardar && estadoDelPaseParaDocumentos() === 'sin') {
      soloGuardar(archivo)
      if (ref.current) ref.current.value = ''
      return
    }
    setLeyendo(true)
    try {
      setAviso(null)
      const leidos = await leerReservaCoche(archivo, { anioPorDefecto: año })
      // Límite del día, archivo grande o sin sesión: se enseña el texto del servidor y no se abre la hoja vacía.
      if (leidos.aviso && !leidos.leida) setAviso(leidos.aviso)
      else onLeida({ ...leidos, archivo })
    } finally {
      setLeyendo(false)
      if (ref.current) ref.current.value = ''
    }
  }
  return (
    <div className="flex flex-col gap-2.5" data-reserva-coche-anadir-envoltorio>
      <input ref={ref} type="file" accept="application/pdf,image/*" className="hidden" data-reserva-coche-archivo onChange={(e) => void alElegir(e.target.files?.[0])} />
      <BotonAnadirDocumento
        texto={leyendo ? 'Leyendo tu reserva…' : 'Sube tu reserva'}
        clave="documento_coche"
        datos="reserva-coche-anadir"
        estilo="fila"
        icono={
          <svg className="flex-none" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M12 15V4M7.5 8.5L12 4l4.5 4.5M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4" />
          </svg>
        }
        onAnadir={() => !leyendo && ref.current?.click()}
        aMano={onAMano}
      />
      {aviso && (
        <span role="status" data-reserva-coche-error className="text-center text-[12.5px] leading-snug text-accent-red">
          {aviso}
        </span>
      )}
    </div>
  )
}

interface Campos {
  compania: string
  coche: string
  lugarRecogida: string
  fechaRecogida: string
  horaRecogida: string
  lugarDevolucion: string
  fechaDevolucion: string
  horaDevolucion: string
  codigo: string
  /** (V114d) «Más datos»: el seguro. */
  seguro: string
}

/** La reserva que sale de la hoja: la `GeneralBooking` de siempre con los campos de más (lo vacío se guarda como `null`). */
export function reservaDeCocheDeCampos(c: Campos, precio: Importe | null): GeneralBooking {
  const limpio = (v: string) => v.trim() || null
  return {
    provider: c.compania.trim(),
    startDate: c.fechaRecogida,
    endDate: c.fechaDevolucion,
    precio,
    coche: limpio(c.coche),
    lugarRecogida: limpio(c.lugarRecogida),
    horaRecogida: limpio(c.horaRecogida),
    lugarDevolucion: limpio(c.lugarDevolucion),
    horaDevolucion: limpio(c.horaDevolucion),
    codigo: limpio(c.codigo),
    seguro: limpio(c.seguro),
  }
}

const seSolapan = (x: GeneralBooking, desde: string, hasta: string) => Boolean(x.startDate && x.endDate) && x.startDate <= hasta && desde <= x.endDate

/** (V120d §4) «¿Lo devolviste antes?»: la misma persona queda en dos coches que se pisan y este acaba el mismo día o después. */
function preguntarSiLoDevolvio(nuevo: GeneralBooking, claveNueva: string, quienes: readonly string[], anterior: GeneralBooking | null) {
  if (anterior && anterior.startDate === nuevo.startDate && anterior.endDate === nuevo.endDate) return
  const st = useRouteStore.getState()
  const gente = useViajeCompartido.getState().gente
  const ids = gente.map((p) => p.id)
  const viejos = [st.rentalVehicleBooking, ...st.otrosCoches].flatMap((x, i) =>
    x && claveDeCoche(x, i) !== claveNueva ? [{ clave: String(i), nombre: x.provider, ids: st.route?.cuentasEntre?.[claveDeCoche(x, i)] ?? ids, inicio: x.startDate, fin: x.endDate }] : [],
  )
  const viejo = laQueSeAcorta({ clave: 'nuevo', nombre: nuevo.provider, ids: [...quienes], inicio: nuevo.startDate, fin: nuevo.endDate }, viejos, gente.find((p) => p.esYo)?.id ?? null, gente.length >= 2)
  if (!viejo) return
  const dia = Number(nuevo.startDate.slice(8, 10))
  const nombre = viejo.nombre || 'alquiler'
  useAcortar.getState().pedir({
    titulo: '¿Lo devolviste antes?',
    cosa: viejo.nombre ? `el coche de ${viejo.nombre}` : 'un coche',
    noches: 'esos días',
    si: `Sí, el ${dia}`,
    aviso: `${nombre} acortado al ${dia}`,
    icono: 'M5 16l1.5-5.5A2 2 0 0 1 8.4 9h7.2a2 2 0 0 1 1.9 1.5L19 16M4 16h16v3H4zM7 19v1.5M17 19v1.5',
    hacer: () => {
      const i = Number(viejo.clave)
      const ahora = useRouteStore.getState()
      const coche = i === 0 ? ahora.rentalVehicleBooking : ahora.otrosCoches[i - 1]
      if (coche) ahora.cambiarCocheEn(i, { ...coche, endDate: nuevo.startDate })
    },
  })
}

/** (V113f) El lugar de ejemplo sale del destino del viaje, nunca escrito a mano. */
function ejemploDeLugarDe(destino: string): string {
  return esDestinoDeCoche(destino) && destino ? `Aeropuerto de ${destino.split(',')[0].trim()}` : 'El aeropuerto'
}

const ETIQUETA_DE_CAMPO = { font: "600 13px 'Geist'", color: 'rgba(28,34,48,.75)' } as const

function Pin() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="rgba(28,34,48,.45)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ flex: 'none' }} aria-hidden="true">
      <path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z" />
      <circle cx="12" cy="10" r="2.3" />
    </svg>
  )
}

/** (V113f, Design «Reservas-Coche» 3) Los días del viaje en cuadritos (el elegido, azul noche con la fecha en dorado); sin fechas en el viaje, la fecha de siempre. */
function DiasParaElegir({ clave, valor, onElegir, titulo }: { clave: 'fechaRecogida' | 'fechaDevolucion'; valor: string; onElegir: (iso: string) => void; titulo: string }) {
  const route = useRouteStore((state) => state.route)
  const dias = route && route.answers.dateRange ? route.days.map((d) => ({ d, iso: dateOfDay(route, d) ?? '' })).filter((x) => x.iso) : []
  if (!route || dias.length === 0) {
    return (
      <div className="min-w-0" data-reserva-coche-fecha={clave}>
        <DateField value={valor} onChange={onElegir} title={titulo} className={`${CAJA} w-full border text-left`} />
      </div>
    )
  }
  return (
    <div className="-mx-6 flex gap-2 overflow-x-auto px-6 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" role="group" aria-label={titulo} data-reserva-coche-fecha={clave} style={{ scrollSnapType: 'x proximity' }}>
      {dias.map(({ d, iso }) => {
        const elegido = valor === iso
        const ficha = fichaDeDia(route, d)
        return (
          <button
            key={d.id}
            type="button"
            aria-pressed={elegido}
            data-dia-cuadrado={iso}
            data-elegida={elegido ? '1' : '0'}
            onClick={() => onElegir(iso)}
            className="relative flex h-[66px] w-[60px] flex-none flex-col items-center justify-center gap-0.5 rounded-2xl"
            style={{ scrollSnapAlign: 'start', border: `1px solid ${elegido ? '#1C2230' : 'rgba(181,138,46,.14)'}`, background: elegido ? 'var(--azul-noche-degradado)' : '#FFFDF9', boxShadow: elegido ? '0 12px 20px -14px rgba(14,21,48,.7)' : '0 1px 2px rgba(28,34,48,.05), 0 10px 18px -14px rgba(28,34,48,.3)', color: elegido ? '#F3D88F' : '#1C2230' }}
          >
            <span style={{ font: "600 10px 'Geist Mono',monospace", letterSpacing: '.12em', opacity: 0.7 }}>{ficha.semana}</span>
            <span style={{ font: "400 25px/1 'Instrument Serif',serif" }}>{ficha.numero}</span>
          </button>
        )
      })}
    </div>
  )
}

/**
 * Los datos del coche, en una hoja (V113f, Design «Reservas-Coche» 3): Coche de alquiler / Mi coche (esto último solo en un destino de coche), recogida (día, hora y lugar), devolución (día, hora y lugar),
 * «¿Para quién es?» (solo si viajan varios) y precio; [Guardar coche]. Con un documento leído sale como «Revisa los datos». Lo que ya tenía el formulario de antes (compañía, coche y código) se queda como «Más datos · opcional».
 * Escribir los datos a mano es gratis. Consultas a Supabase: ninguna.
 */
export function HojaReservaCoche({
  reserva,
  leidos,
  fechasDelViaje,
  onGuardar,
  onQuitar,
  onClose,
  permitirMiCoche = false,
  miCocheInicial = false,
  conParaQuien = false,
  claveDePara = 'coche',
  onMiCoche,
  mio = false,
}: {
  /** (V124b §2) Coche propio de quien solo «recomienda»: se quita siempre y no toca los coches del viaje. */
  mio?: boolean
  /** Lo que ya había guardado. */
  reserva: GeneralBooking | null
  /** Lo que acaba de leer la app (si viene de un archivo). */
  leidos: DatosReservaCocheLeida | null
  /** Las fechas del viaje: sirven de fecha por defecto de la recogida y la devolución. */
  fechasDelViaje: { start: string; end: string }
  onGuardar: (reserva: GeneralBooking) => void
  /** Solo si ya había reserva. */
  onQuitar?: () => void
  onClose: () => void
  /** Destino de coche: sale el interruptor «Coche de alquiler | Mi coche». */
  permitirMiCoche?: boolean
  /** Se abre ya en «Mi coche» (cambiar el coche propio con el lápiz). */
  miCocheInicial?: boolean
  /** Sale «¿Para quién es?» (solo con varias personas; es el del primer coche). */
  conParaQuien?: boolean
  /** (V113v) La clave de «¿Para quién es?» de ESTE coche en `cuentasEntre` (`coche` el primero; `coche:<id>` los demás; ver `claveDeCoche`). */
  claveDePara?: string
  /** [Guardar coche] con «Mi coche»: sin reserva, sin precio y con las fechas del viaje. */
  onMiCoche?: () => void
}) {
  // (V123e §1 y §5) Lo leído: el del documento con el que se abrió la hoja o el subido desde el bloque «La reserva». Manda sobre lo escrito.
  const [leidaAqui, setLeidaAqui] = useState<DatosReservaCocheLeida | null>(null)
  const archivoNuevo = useRef<File | null>(null)
  const base = leidaAqui ?? (leidos?.leida ? leidos : null)
  const [idNuevo] = useState(() => `coche-${Date.now()}`)
  const destino = useRouteStore((state) => state.route?.destination ?? '')
  const ejemploDeLugar = ejemploDeLugarDe(destino)
  const gente = useViajeCompartido((s) => s.gente)
  const cuentasEntre = useRouteStore((state) => state.route?.cuentasEntre?.[claveDePara] ?? null)
  const pagadoAntes = useRouteStore((state) => state.route?.pagadoPorDe?.[claveDePara] ?? null)
  const setCuentasEntre = useRouteStore((state) => state.setCuentasEntre)
  const setPagadoPorDe = useRouteStore((state) => state.setPagadoPorDe)
  const yoId = useViajeCompartido((s) => s.gente.find((p) => p.esYo)?.id ?? null)
  // (V122) Quien no administra ni puso este coche no lo quita para todos (ni lo cambia por «Mi coche»).
  const puedoBorrar = usePuedoBorrarLaReserva()
  const esDeTodos = !mio && Boolean(reserva) && !puedoBorrar(reserva?.puestoPor)
  const [propio, setPropio] = useState(permitirMiCoche && miCocheInicial)
  const [c, setC] = useState<Campos>(() => ({
    compania: base?.compania ?? reserva?.provider ?? '',
    coche: base?.coche ?? reserva?.coche ?? '',
    lugarRecogida: base?.lugarRecogida ?? reserva?.lugarRecogida ?? '',
    fechaRecogida: base?.fechaRecogida ?? reserva?.startDate ?? fechasDelViaje.start,
    horaRecogida: base?.horaRecogida ?? reserva?.horaRecogida ?? '',
    lugarDevolucion: base?.lugarDevolucion ?? reserva?.lugarDevolucion ?? '',
    fechaDevolucion: base?.fechaDevolucion ?? reserva?.endDate ?? fechasDelViaje.end,
    horaDevolucion: base?.horaDevolucion ?? reserva?.horaDevolucion ?? '',
    codigo: base?.codigo ?? reserva?.codigo ?? '',
    seguro: reserva?.seguro ?? '',
  }))
  const pon = (cambio: Partial<Campos>) => setC((previo) => ({ ...previo, ...cambio }))
  // (V126b §4, V129e §1) La recogida y la devolución se ponen solas en el mapa. El punto solo vale mientras el texto sea el mismo.
  const [puntoPuesto, setPuntoPuesto] = useState<PuntoAlojamiento | null>(reserva?.puntoRecogida ?? null)
  const [asentada, setAsentada] = useState(c.lugarRecogida)
  const [mapaAbierto, setMapaAbierto] = useState<'lugarRecogida' | 'lugarDevolucion' | null>(null)
  const puntoRecogida = puntoPuesto && puntoPuesto.direccion === c.lugarRecogida.trim() ? puntoPuesto : null
  const chincheta = useChinchetaSola({ asentada, hayPunto: Boolean(puntoRecogida), activa: !propio, onPuesto: (p, direccion) => setPuntoPuesto({ ...p, direccion }) })
  const [puntoPuestoDev, setPuntoPuestoDev] = useState<PuntoAlojamiento | null>(reserva?.puntoDevolucion ?? null)
  const [asentadaDev, setAsentadaDev] = useState(c.lugarDevolucion)
  const puntoDevolucion = puntoPuestoDev && puntoPuestoDev.direccion === c.lugarDevolucion.trim() ? puntoPuestoDev : null
  const chinchetaDev = useChinchetaSola({ asentada: asentadaDev, hayPunto: Boolean(puntoDevolucion), activa: !propio, onPuesto: (p, direccion) => setPuntoPuestoDev({ ...p, direccion }) })
  /** El mapita de debajo de cada «Lugar»: puesto (con pin), no encontrado (en gris) o buscando. */
  const mapita = (clave: 'lugarRecogida' | 'lugarDevolucion') => {
    const punto = clave === 'lugarRecogida' ? puntoRecogida : puntoDevolucion
    const busca = clave === 'lugarRecogida' ? chincheta : chinchetaDev
    const escrito = c[clave].trim()
    const no = !punto && !busca.buscando && busca.noEncontrada !== null && busca.noEncontrada === escrito && escrito !== ''
    return (
      <div className="flex flex-col gap-2" data-reserva-coche-mapa={clave}>
        {punto && <MapaPequenoDelAlojamiento punto={punto} puedeCambiar={false} />}
        {no && <MapaSinPunto texto={escrito} />}
        <LineaDelMapa estado={punto ? 'puesto' : busca.buscando ? 'buscando' : no ? 'no' : null} onMapa={() => setMapaAbierto(clave)} />
      </div>
    )
  }
  const refReserva = reserva?.id ?? (reserva ? 'coche' : claveDePara.startsWith('coche:') ? claveDePara.slice(6) : idNuevo)
  // (V120d §4) «¿Quién va en este coche?»: todos marcados; en un coche NUEVO, solo quien aún no va en ninguno esas fechas.
  const [marcadasDePartida] = useState<string[] | null>(() => {
    // (V129w §1) Lo marcado es lo que se ve fuera: la lista del viaje y lo que ha contestado cada persona.
    const todas = useViajeCompartido.getState().gente.map((p) => p.id)
    if (reserva && todas.length > 1) {
      const filas = useDocumentosDeEntrada.getState().docs
      const van = quienesVan(useRouteStore.getState().route, claveDePara, todas, (id) => filas.find((d) => d.tipo === 'coche' && d.refId === refReserva && d.clave === id)?.datos)
      if (van.length > 0) return van
    }
    if (cuentasEntre && cuentasEntre.length > 0) return cuentasEntre
    if (reserva) return null
    const st = useRouteStore.getState()
    const ids = useViajeCompartido.getState().gente.map((p) => p.id)
    const otros = [st.rentalVehicleBooking, ...st.otrosCoches].flatMap((x, i) => (x && seSolapan(x, fechasDelViaje.start, fechasDelViaje.end) ? [{ ids: st.route?.cuentasEntre?.[claveDeCoche(x, i)] ?? ids }] : []))
    return marcadasDeUnaNueva(ids, otros)
  })
  const [importeDePartida] = useState<Importe | null>(() => (base?.precio != null ? { amount: base.precio, currency: base.moneda ?? precioGuardado(reserva)?.currency ?? 'EUR' } : precioGuardado(reserva)))
  const dinero = useDineroDeReserva({ para: marcadasDePartida, pagado: pagadoAntes, precio: importeDePartida, marcarTodos: true })
  const precio = dinero.precio
  const alLeer = (d: DatosReservaCocheLeida, archivo: File) => {
    archivoNuevo.current = archivo
    if (!d.leida) return
    setLeidaAqui(d)
    setPropio(false)
    const leido: Partial<Campos> = {}
    for (const [campo, valor] of Object.entries({ compania: d.compania, coche: d.coche, lugarRecogida: d.lugarRecogida, fechaRecogida: d.fechaRecogida, horaRecogida: d.horaRecogida, lugarDevolucion: d.lugarDevolucion, fechaDevolucion: d.fechaDevolucion, horaDevolucion: d.horaDevolucion, codigo: d.codigo })) if (valor) leido[campo as keyof Campos] = valor
    pon(leido)
    if (d.lugarRecogida) setAsentada(d.lugarRecogida)
    if (d.lugarDevolucion) setAsentadaDev(d.lugarDevolucion)
    if (d.precio != null) {
      precio.setMoneda(d.moneda ?? precio.moneda)
      precio.setTexto(String(d.precio))
    }
  }
  const hayParaQuien = conParaQuien && !propio && gente.length >= 2
  const [masDatos, setMasDatos] = useState(Boolean(c.compania || c.coche || c.codigo || c.seguro))
  const horaValida = (h: string) => /^\d{1,2}:\d{2}$/.test(h)
  const faltan = !propio && (!c.fechaRecogida || !horaValida(c.horaRecogida) || !c.lugarRecogida.trim() || !c.fechaDevolucion || !horaValida(c.horaDevolucion) || !c.lugarDevolucion.trim())
  const puede = !faltan
  // (V106d) Si el mismo día se devuelve antes de recogerlo, sale el aviso de siempre de «Revisa las horas» (el mismo aspecto para todo lo que no cuadra); «Guardarla igualmente» la guarda. La app avisa, no prohíbe.
  const [revision, setRevision] = useState<RevisionDeHoras | null>(null)
  const guardarDeVerdad = () => {
    const id = reserva?.id ?? (reserva ? undefined : refReserva)
    // (V129q §1) Misma compañía y mismas fechas que un coche que ya está: es la MISMA reserva, nunca dos.
    if (!reserva && !propio && yoId && c.compania.trim()) {
      const st = useRouteStore.getState()
      const todos = [st.rentalVehicleBooking, ...st.otrosCoches]
      const i = todos.findIndex((x) => x && x.provider && !esOtroNombre(c.compania, x.provider) && x.startDate === c.fechaRecogida && x.endDate === c.fechaDevolucion)
      const otro = i >= 0 ? todos[i] : null
      if (otro) {
        const clave = claveDeCoche(otro, i)
        const ref = otro.id ?? 'coche'
        const estan = st.route?.cuentasEntre?.[clave] ?? useViajeCompartido.getState().gente.map((p) => p.id)
        const marcados = hayParaQuien ? dinero.paraIds : [yoId]
        const nuevos = marcados.filter((x) => !estan.includes(x) || filaDeReserva('coche', ref, x)?.datos?.respuesta?.va === false)
        const importe = precio.importe
        const codigo = c.codigo
        void compradoJunto(comoSeCompro({ mio: codigo, suyo: otro.codigo }), Boolean(importe) && nuevos.length > 0, 'quien lo reservó').then((juntos) => {
          const en = new Date().toISOString()
          if (nuevos.length > 0) {
            // Lo mío va en MI fila: una marca en la ruta se leería como «ERIC te ha añadido».
            useRouteStore.getState().setQuienVaEn(clave, Object.fromEntries(nuevos.filter((x) => x !== yoId).map((x) => [x, en])))
            useRouteStore.getState().setCuentasEntre(clave, [...new Set([...estan, ...nuevos])])
            for (const x of nuevos) ponerFilaDeReserva('coche', ref, x, { respuesta: { va: true, en }, ...(!juntos && importe && x === yoId ? { precio: importe, pagadoPor: [x], para: [x] } : {}) })
          }
          if (nuevos.length === 0) return avisarFallo('Esta reserva ya estaba en tu viaje.')
          avisarDeOtro(`Ya vas en ese coche${!juntos && importe ? ` · Tu reserva, comprada aparte: ${precioEnVista(importe)}` : ''}`)
        })
        onClose()
        return
      }
    }
    if (hayParaQuien) {
      // (V129b §1) Quien se había quitado y vuelve a estar marcado: manda lo último.
      // (V129w §1) Manda la última acción: se apunta a quien se marca y también a quien se desmarca.
      const antes = marcadasDePartida ?? dinero.gente.map((p) => p.id)
      const tocadas = dinero.gente.map((p) => p.id).filter((id) => dinero.paraIds.includes(id) || antes.includes(id) !== dinero.paraIds.includes(id))
      useRouteStore.getState().setQuienVaEn(claveDePara, Object.fromEntries(tocadas.map((id) => [id, new Date().toISOString()])))
      setCuentasEntre(claveDePara, dinero.paraIds)
      setPagadoPorDe(claveDePara, dinero.paraIds.length > 1 && precio.importe ? dinero.pagadoIds : null)
    }
    const nuevo: GeneralBooking = { ...reservaDeCocheDeCampos(c, precio.importe), puntoRecogida, puntoDevolucion, ...(id ? { id } : {}), puestoPor: reserva ? reserva.puestoPor : yoId }
    const archivo = archivoNuevo.current ?? base?.archivo
    if (archivo) void guardarArchivoDeReserva('coche', id ?? 'coche', archivo)
    if (reserva && base)
      avisarSiYaEstaba(useDocumentosDeEntrada.getState().docs.some((d) => d.tipo === 'coche' && d.refId === (id ?? 'coche') && d.datos?.archivo), [
        [base.compania, reserva.provider], [base.coche, reserva.coche], [base.codigo, reserva.codigo], [base.fechaRecogida, reserva.startDate], [base.horaRecogida, reserva.horaRecogida],
        [base.fechaDevolucion, reserva.endDate], [base.horaDevolucion, reserva.horaDevolucion], [base.precio, precioGuardado(reserva)?.amount],
      ])
    // (V123e §5) Sobre un coche que ya estaba: «Actualizado con el papel: …».
    if (reserva && base) {
      const dia = (iso: string | null | undefined) => (iso ? fechaCorta(iso).toLowerCase() : null)
      apuntarActualizado(`coche:${id ?? 'coche'}`, [
        { rotulo: 'compañía', antes: reserva.provider, despues: base.compania ? c.compania : null },
        { rotulo: 'coche', antes: reserva.coche, despues: base.coche ? c.coche : null },
        { rotulo: 'recogida', antes: dia(reserva.startDate), despues: base.fechaRecogida ? dia(c.fechaRecogida) : null },
        { rotulo: 'hora de recogida', antes: reserva.horaRecogida, despues: base.horaRecogida ? c.horaRecogida : null },
        { rotulo: 'devolución', antes: dia(reserva.endDate), despues: base.fechaDevolucion ? dia(c.fechaDevolucion) : null },
        { rotulo: 'hora de devolución', antes: reserva.horaDevolucion, despues: base.horaDevolucion ? c.horaDevolucion : null },
        { rotulo: 'localizador', antes: reserva.codigo, despues: base.codigo ? c.codigo : null },
      ])
    }
    if (!mio) preguntarSiLoDevolvio(nuevo, claveDePara, hayParaQuien ? dinero.paraIds : (cuentasEntre ?? dinero.gente.map((p) => p.id)), reserva)
    onGuardar(nuevo)
  }
  const guardar = () => {
    if (!puede) return
    if (propio) {
      onMiCoche?.()
      return
    }
    const rec = /^(\d{1,2}):(\d{2})$/.exec(c.horaRecogida)
    const dev = /^(\d{1,2}):(\d{2})$/.exec(c.horaDevolucion)
    if (rec && dev && c.fechaRecogida && c.fechaRecogida === c.fechaDevolucion && Number(dev[1]) * 60 + Number(dev[2]) < Number(rec[1]) * 60 + Number(rec[2])) {
      const hh = (m: RegExpExecArray) => `${m[1].padStart(2, '0')}:${m[2]}`
      const cosa = { titulo: 'Lo devuelves antes de recogerlo', detalle: `Lo recoges a las ${hh(rec)} y lo devuelves a las ${hh(dev)}` }
      setRevision({
        caso: 'hora',
        texto: `Tu coche de alquiler: ${cosa.detalle.charAt(0).toLowerCase()}${cosa.detalle.slice(1)}.`,
        otro: { tipo: 'hora', etiqueta: 'Revisar la hora' },
        esta: 'Revisar la hora',
        resumen: { titulo: c.compania.trim() ? `Tu coche de ${c.compania.trim()}` : 'Tu coche de alquiler', cuando: `${fechaCorta(c.fechaRecogida)} · ${hh(rec)} → ${hh(dev)}` },
        cosas: [cosa],
      })
      return
    }
    guardarDeVerdad()
  }
  const lugar = (clave: 'lugarRecogida' | 'lugarDevolucion') => (
    <label className="flex min-w-0 flex-1 flex-col gap-1.5">
      <span style={ETIQUETA_DE_CAMPO}>
        Lugar
        <Asterisco />
      </span>
      <span className={`${CAJA} !flex-row !items-center !gap-2`} style={{ borderColor: 'rgba(28,34,48,.12)' }}>
        <Pin />
        <input
          type="text"
          value={c[clave]}
          onChange={(e) => pon({ [clave]: e.target.value } as Partial<Campos>)}
          onBlur={() => (clave === 'lugarRecogida' ? setAsentada(c.lugarRecogida) : setAsentadaDev(c.lugarDevolucion))}
          maxLength={120}
          placeholder={ejemploDeLugar}
          autoComplete="off"
          data-reserva-coche-campo={clave}
          className="w-full min-w-0 bg-transparent text-[15px] font-semibold text-text outline-none placeholder:font-normal placeholder:text-text/30"
        />
      </span>
    </label>
  )
  const hora = (clave: 'horaRecogida' | 'horaDevolucion', ejemplo: string, titulo: string) => (
    <div className="flex min-w-0 flex-1 flex-col gap-1.5" data-reserva-coche-hora={clave}>
      <span style={ETIQUETA_DE_CAMPO}>
        Hora
        <Asterisco />
      </span>
      <CampoDeHora valor={c[clave]} onChange={(h) => pon({ [clave]: h ?? '' } as Partial<Campos>)} titulo={titulo} ejemplo={ejemplo} quitable={false} datos={`coche-${clave}`} className="flex h-[54px] w-full min-w-0 items-center justify-between rounded-[15px] campo-marmol px-3.5 text-left" />
    </div>
  )
  const tramo = (clave: 'fechaRecogida' | 'fechaDevolucion', rotulo: string, titulo: string, h: ReactNode, l: ReactNode) => (
    <div className="flex flex-col gap-2.5" data-reserva-coche-tramo={clave}>
      <TituloDeSeccionDeHoja datos={clave}>{rotulo}</TituloDeSeccionDeHoja>
      <DiasParaElegir
        clave={clave}
        valor={c[clave]}
        titulo={titulo}
        onElegir={(iso) => pon(clave === 'fechaRecogida' ? { fechaRecogida: iso, fechaDevolucion: c.fechaDevolucion && c.fechaDevolucion < iso ? iso : c.fechaDevolucion } : { fechaDevolucion: iso })}
      />
      <div className="flex gap-3">
        {h}
        {l}
      </div>
    </div>
  )
  const opcion = (esPropio: boolean, etiqueta: string) => {
    const on = propio === esPropio
    return (
      <button
        key={etiqueta}
        type="button"
        role="radio"
        aria-checked={on}
        data-coche-opcion={esPropio ? 'propio' : 'alquiler'}
        onClick={() => setPropio(esPropio)}
        className="flex h-[54px] min-w-0 flex-1 items-center justify-center gap-1.5 rounded-[16px] px-2 text-[15px] font-semibold"
        style={on ? { background: 'var(--azul-noche-degradado)', color: '#FBF3E2', border: '1px solid #1C2230' } : { background: '#FFFDF8', color: '#1C2230', border: '1px solid rgba(28,34,48,.14)' }}
      >
        {on && (
          <span aria-hidden="true" style={{ color: '#F3D88F' }}>
            ✓
          </span>
        )}
        {etiqueta}
      </button>
    )
  }
  return (
    <>
      <HojaAbajo
        titleId="hoja-reserva-coche"
        onClose={onClose}
        capa={115}
        junto={<SubirEnHoja clave="documento_coche" leer={async (f) => {
          const d = await leerReservaCoche(f, { anioPorDefecto: fechasDelViaje.start ? Number(fechasDelViaje.start.slice(0, 4)) : undefined })
          if (!d.leida) return d.aviso ?? 'No hemos podido leer ese archivo. Prueba con una captura.'
          const noVale = revisarFechasDelPapel([d.fechaRecogida, d.fechaDevolucion], fechasDelViaje.start, fechasDelViaje.end, useRouteStore.getState().route?.destination ?? '')
          if (noVale) return noVale
          alLeer(d, f)
          return null
        }} />}
        pie={
          <>
            <button type="button" onClick={guardar} disabled={!puede} data-reserva-coche-guardar className="h-[54px] w-full rounded-full btn-champan text-[16px] font-bold transition-transform active:scale-[.98] disabled:opacity-40">
              Guardar coche
            </button>
            <AyudaDeGuardar
              falta={!puede}
              faltan={() =>
                [
                  !c.fechaRecogida && '[data-reserva-coche-fecha="fechaRecogida"]',
                  !horaValida(c.horaRecogida) && '[data-reserva-coche-hora="horaRecogida"]',
                  !c.lugarRecogida.trim() && '[data-reserva-coche-campo="lugarRecogida"]',
                  !c.fechaDevolucion && '[data-reserva-coche-fecha="fechaDevolucion"]',
                  !horaValida(c.horaDevolucion) && '[data-reserva-coche-hora="horaDevolucion"]',
                  !c.lugarDevolucion.trim() && '[data-reserva-coche-campo="lugarDevolucion"]',
                ].filter((x): x is string => Boolean(x))
              }
            />
          </>
        }
      >
        <CabeceraDeFormulario icono="coche" kicker={reserva || miCocheInicial ? 'Tu coche' : 'Añadir una reserva'} titulo={leidos?.leida ? 'Revisa los datos' : 'Coche'} id="hoja-reserva-coche" datos={{ 'data-hoja-titulo': 'reserva-coche' }} />
        {leidos != null && (
          <p className="mt-2 text-[13px] leading-[1.35] text-text/60" data-reserva-coche-aviso>
            {leidos.leida ? 'Hemos leído tu reserva. Revisa los datos y cámbialos si hace falta' : 'No hemos podido leer la reserva. Escribe los datos tú: no hemos podido comprobar nada del documento.'}
          </p>
        )}
        <div className="mt-5 flex flex-col gap-5" data-reserva-coche-campos>
          {permitirMiCoche && !esDeTodos && (
            <div role="radiogroup" aria-label="Tu coche" className="flex gap-2">
              {opcion(false, 'Coche de alquiler')}
              {opcion(true, 'Mi coche')}
            </div>
          )}
          {propio ? (
            <p className="m-0 text-[14px] leading-[1.45] text-text/65" data-coche-propio-nota>
              Vas con tu coche. Usaremos las fechas de tu viaje.
            </p>
          ) : (
            <>
              {tramo('fechaRecogida', 'Recogida', 'Día de recogida', hora('horaRecogida', '10:00', 'Hora de recogida'), lugar('lugarRecogida'))}
              {mapita('lugarRecogida')}
              {tramo('fechaDevolucion', 'Devolución', 'Día de devolución', hora('horaDevolucion', '18:00', 'Hora de devolución'), lugar('lugarDevolucion'))}
              {mapita('lugarDevolucion')}
              {/* (V124a §3) El orden de todas las hojas: los datos, quién va, el papel, «Más datos» y el precio. */}
              <LaReservaEnHoja onQuitar={() => {
                const antes = archivoNuevo.current
                archivoNuevo.current = null
                return () => {
                  archivoNuevo.current = antes
                }
              }} tipo="coche" refId={refReserva} leer={(f) => leerReservaCoche(f, { anioPorDefecto: fechasDelViaje.start ? Number(fechasDelViaje.start.slice(0, 4)) : undefined })} onLeida={alLeer} />
              {hayParaQuien && (
                <div className="flex flex-col gap-3" data-coche-fila="para-quien">
                  <TituloDeSeccionDeHoja datos="quien-va">Quién va</TituloDeSeccionDeHoja>
                  {dinero.bloque('coche', undefined, undefined, undefined, 'quien')}
                </div>
              )}
              <MasDatosDeHoja abierto={masDatos} onToggle={() => setMasDatos((a) => !a)} resumen="Compañía, coche, nº de reserva, seguro…" datos="coche">
                <div className="flex gap-2.5">
                  <CasillaDeDatos rotulo="Compañía" valor={c.compania} onChange={(v) => pon({ compania: v })} ejemplo="Hertz, Cicar…" max={60} dato="compania" />
                  <CasillaDeDatos rotulo="Coche" valor={c.coche} onChange={(v) => pon({ coche: v })} ejemplo="Fiat 500 o similar" max={80} dato="coche" />
                </div>
                <CasillaDeDatos rotulo="Nº de reserva" valor={c.codigo} onChange={(v) => pon({ codigo: v })} ejemplo="HX48K2" max={30} dato="codigo" mayusculas ancha />
                <CasillaDeDatos rotulo="Seguro" valor={c.seguro} onChange={(v) => pon({ seguro: v })} ejemplo="Todo riesgo, sin franquicia" max={80} dato="seguro" ancha />
              </MasDatosDeHoja>
              <div className="flex flex-col gap-3" data-reserva-coche-precio>
                <TituloDeSeccionDeHoja datos="precio">Precio</TituloDeSeccionDeHoja>
                {hayParaQuien ? (
                  <div>{dinero.bloque('coche', undefined, undefined, undefined, 'dinero')}</div>
                ) : (
                  <CampoPrecio estado={precio} />
                )}
              </div>
            </>
          )}
          {onQuitar && !esDeTodos && (
            // (V86 §1) Borrar siempre pregunta: la hoja de confirmar de siempre.
            <ConHojaDeEliminar que={queEliminarCoche()} datos="coche-hoja" onEliminar={onQuitar}>
              {(abrir) => (
                <button type="button" onClick={abrir} data-reserva-coche-quitar className="zona-toque mx-auto mt-1 border-none bg-transparent p-0 text-[13.5px] font-semibold text-accent-red underline underline-offset-2">
                  Quitar la reserva
                </button>
              )}
            </ConHojaDeEliminar>
          )}
        </div>
      </HojaAbajo>
      {mapaAbierto && (
        <MapaDelAlojamiento
          inicial={mapaAbierto === 'lugarRecogida' ? puntoRecogida : puntoDevolucion}
          titulo={mapaAbierto === 'lugarRecogida' ? '¿Dónde lo recoges?' : '¿Dónde lo devuelves?'}
          boton={mapaAbierto === 'lugarRecogida' ? 'Lo recojo aquí' : 'Lo devuelvo aquí'}
          onVolver={() => setMapaAbierto(null)}
          onElegido={(p) => {
            // Se queda el lugar escrito (el nombre de la oficina); sin nada escrito, la dirección del mapa.
            const lugarEscrito = c[mapaAbierto].trim() || p.direccion.slice(0, 120)
            pon({ [mapaAbierto]: lugarEscrito } as Partial<Campos>)
            ;(mapaAbierto === 'lugarRecogida' ? setPuntoPuesto : setPuntoPuestoDev)({ lat: p.lat, lng: p.lng, direccion: lugarEscrito })
            setMapaAbierto(null)
          }}
        />
      )}
      {revision && (
        <HojaRevisaLasHoras
          z={130}
          revision={revision}
          onCerrar={() => setRevision(null)}
          onOtro={() => setRevision(null)}
          onEsta={() => setRevision(null)}
          onGuardarIgualmente={() => {
            setRevision(null)
            guardarDeVerdad()
          }}
        />
      )}
    </>
  )
}

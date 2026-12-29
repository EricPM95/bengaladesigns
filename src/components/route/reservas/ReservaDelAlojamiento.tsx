import { estadoDelPaseParaDocumentos } from '../../../lib/pago'
import { revisarFechasDelPapel } from '../../../lib/papelDelViaje'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ICONOS as ICONOS_FAMILIA } from '../../../lib/iconos'
import { useRouteStore } from '../../../store/useRouteStore'
import { useBilleteStore } from '../../../store/useBilleteStore'
import { useSyncStore } from '../../../store/useSyncStore'
import { useViajeCompartido } from '../../../store/useViajeCompartido'
import { leerReservaAlojamiento, type DatosReservaLeida } from '../../../lib/billeteLeer'
import { usePermisosDelViaje } from '../../../hooks/usePermisosDelViaje'
import type { TuAlojamiento } from '../../../lib/tuAlojamiento'
import {
  reservaConDatos,
  reservaVacia,
  textoFechasReserva,
  textoHorasReserva,
  type ReservaAlojamiento,
} from '../../../lib/reservaAlojamiento'
import { BotonAnadirDocumento } from './BotonesDeReserva'
import { fechaEnProsa } from '../../../lib/nombreDeDia'
import { ponerAvisoDeDocumento, quitarAvisoDeDocumento } from '../../../lib/avisoDeDocumento'
import { Trazo as TrazoDesign } from './PiezasDesignReservas'
import { PuertaSubirReserva } from './PuertaSubirReserva'
import { mandarAOtroBloque } from '../../../lib/mandarAOtroBloque'
import { mismoHotel } from '../../../lib/subirReserva'
import { esOtroNombre } from '../../../lib/reservaEnGrupo'
import { nuevaClaveExtra } from '../../../lib/alojamientosDelViaje'
import { REF_HOTEL_PROPIO } from '../../../lib/reservaCompartida'
import { guardarArchivoDeReserva } from './CompartidoAlojCoche'
import { useAlojamientoUi } from '../../../store/useAlojamientoUi'
import { HojaEsOtroSitio } from './ReservaEnGrupo'

/**
 * LA RESERVA DEL ALOJAMIENTO (10S7 §5; `Piezas/Entradas Billete` A1 y A2). Va dentro de la caja del alojamiento de RESERVAS (AlojamientoReservas):
 *   · A1, con alojamiento y sin reserva: [Añadir tu reserva] con «Desde el PDF, una foto o una captura.». Abre el selector, la app lee la confirmación (nombre del hotel, dirección, fechas y noches, hora de
 *     entrada y de salida, teléfono y localizador) y los pone en una hoja para que el viajero los vea y los cambie a mano antes de guardarlos. Si no se puede leer nada, lo dice y la hoja sale vacía.
 *   · A2, con reserva: las filas con su icono (dirección, fechas y noches, horas, teléfono, localizador) y «Cambiar los datos». SIN código (los hoteles no lo usan).
 * Se guarda dentro del alojamiento (`accommodationSelections[...].reserva`): viaja con el viaje y «Eliminar alojamiento» se la lleva. Solo quien puede cambiar el alojamiento (el administrador) la añade.
 * Si la dirección leída es distinta de la que ya había en «Cómo llegar a tu alojamiento» (solo con pase), la hoja PREGUNTA cuál se queda antes de cambiarla.
 */
const ORO = '#6E5018'

const ICONOS = {
  cama: 'M3 18V8M3 14h18v4M21 14v-2a3 3 0 0 0-3-3h-8v5',
  direccion: 'M12 21s-6-5.5-6-10a6 6 0 0 1 12 0c0 4.5-6 10-6 10zM12 8.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z',
  fechas: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',
  horas: 'M14 10a4 4 0 1 0-3.5 4L14 17.5h2.5V20H19v-2.5M10 10h.01',
  telefono: 'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A15 15 0 0 1 3 6a2 2 0 0 1 2-2',
  localizador: ICONOS_FAMILIA.pase,
} as const

function Trazo({ d, size, color }: { d: string; size: number; color: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: 'none' }}>
      <path d={d} />
    </svg>
  )
}

function Fila({ icono, datos, children }: { icono: keyof typeof ICONOS; datos: string; children: ReactNode }) {
  return (
    <span className="flex items-center gap-2.5" style={{ font: "600 14px 'Geist'" }} data-reserva-aloj-fila={datos}>
      <span className="flex h-8 w-8 flex-none items-center justify-center rounded-full" style={{ background: '#F3E3B2' }}>
        <Trazo d={ICONOS[icono]} size={16} color={ORO} />
      </span>
      <span className="min-w-0 flex-1 break-words">{children}</span>
    </span>
  )
}

/** Las filas de A2. `direccion`: la de la reserva o, si no la trae, la que ya tenía el viaje. */
/** (10S7b) `localizador`: el PRIVADO de esta persona (no el de la reserva compartida, que ya no lo lleva): el otro viajero ve todo menos esta fila. */
export function FilasDeLaReserva({ reserva, direccion, localizador }: { reserva: ReservaAlojamiento; direccion?: string | null; localizador?: string | null }) {
  const fechas = textoFechasReserva(reserva)
  const horas = textoHorasReserva(reserva)
  const dir = reserva.direccion ?? direccion ?? null
  return (
    <div className="mt-1 flex flex-col gap-2.5" data-reserva-aloj-filas>
      {dir && (
        <Fila icono="direccion" datos="direccion">
          <span data-direccion-tarjeta>{dir}</span>
        </Fila>
      )}
      {fechas && (
        <Fila icono="fechas" datos="fechas">
          {fechas}
        </Fila>
      )}
      {horas && (
        <Fila icono="horas" datos="horas">
          {horas}
        </Fila>
      )}
      {reserva.telefono && (
        <Fila icono="telefono" datos="telefono">
          {reserva.telefono}
        </Fila>
      )}
      {localizador && (
        <Fila icono="localizador" datos="localizador">
          Localizador {localizador}
        </Fila>
      )}
    </div>
  )
}

/** A1: [Añadir tu reserva]. Lee el archivo y devuelve lo leído (`onLeida`; con `leida: false` si no se pudo leer nada). (10S8 §2) Sin pase lleva el candado y abre el aviso del pase; sin la línea «Desde el PDF, una foto o una captura.». */
export function BotonAnadirReserva({ onLeida, año, onAMano, soloGuardar }: { /** (V129o ampliación §3) Sin pase el archivo solo se guarda: no se abre ningún formulario. */ soloGuardar?: (archivo: File) => void; onLeida: (datos: DatosReservaLeida) => void; año?: number; /** (10S9b §1) «o escribe los datos a mano» (solo con pase): abre «Datos de la reserva» vacía. */ onAMano?: () => void }) {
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
      const leidos = await leerReservaAlojamiento(archivo, { anioPorDefecto: año })
      // (10S8 §1) Límite del día, archivo grande o sin sesión: se enseña el texto del servidor y no se abre la hoja vacía.
      if (leidos.aviso && !leidos.leida) setAviso(leidos.aviso)
      else onLeida({ ...leidos, archivo })
    } finally {
      setLeyendo(false)
      if (ref.current) ref.current.value = ''
    }
  }
  return (
    <div className="flex flex-col gap-2.5">
      <input ref={ref} type="file" accept="application/pdf,image/*" className="hidden" data-reserva-aloj-archivo onChange={(e) => void alElegir(e.target.files?.[0])} />
      <BotonAnadirDocumento estilo="fila" texto={leyendo ? 'Leyendo tu reserva…' : 'Sube tu reserva'} clave="documento_alojamiento" datos="reserva-aloj-anadir" icono={<TrazoDesign d="cama" size={18} color="#4A3510" grosor={1.9} />} onAnadir={() => !leyendo && ref.current?.click()} aMano={onAMano} />
      {aviso && (
        <span role="status" data-reserva-aloj-error className="text-center text-[12.5px] leading-snug text-accent-red">
          {aviso}
        </span>
      )}
    </div>
  )
}

/**
 * Lo que va dentro de la caja del alojamiento: A1 (sin reserva) o A2 (con ella) y la hoja. `hotel` es el alojamiento puesto en esa estancia; `segmentDayId`, su clave en el store.
 */
/** (10S8 §5) Lo que la caja del alojamiento necesita de la reserva para pintarla como Design: la reserva, el localizador privado, quién puede cambiarla y los dos gestos (el lápiz del bloque y [Añadir tu reserva]). */
export interface ApiReservaAloj {
  reserva: ReservaAlojamiento | null
  localizador: string | null
  puedeCambiar: boolean
  abrirDatos: () => void
  botonAnadir: ReactNode
  /** (V64 §2) [Cambiar] de la línea naranja: el selector de archivos (sin pase, el aviso del pase). */
  subirOtra: () => void
}

export function ReservaDelAlojamiento({ hotel, segmentDayId, nombreMostrado, año, children, puerta }: { /** (V107b) La puerta «Subir reserva» de la hoja de añadir: se abre sola y, al acabar (leída y revisada, o a mano), avisa con `onTerminado`. [Añadir a mano] llama a `onMano`. */ puerta?: { onTerminado: () => void; onMano: () => void }; hotel: TuAlojamiento; segmentDayId: string; nombreMostrado: string | null; conPase: boolean; direccionDelViaje: string | null; año?: number; children: (api: ApiReservaAloj) => ReactNode }) {
  // (V120b) Cambian la reserva el administrador y quien tiene «Puede editar».
  const { puedeEditar } = usePermisosDelViaje()
  // (V115a) Lo leído de un documento abre la MISMA hoja «Tu alojamiento» del lápiz (la vieja «Revisa los datos» ya no existe).
  const abrirHoja = (leidos: DatosReservaLeida) => useAlojamientoUi.getState().abrirTuAlojamiento(segmentDayId, null, true, leidos)
  const [puertaVisible, setPuertaVisible] = useState(false)
  // (V113v §1c) Alguien sube la reserva de OTRO hotel que el del grupo: «¿Te alojas en otro sitio?» [Sí] [No, cambiar].
  const [otroSitio, setOtroSitio] = useState<DatosReservaLeida | null>(null)
  const hayGrupo = useViajeCompartido((s) => s.gente.length >= 2)
  const puertaVista = useRef(false)
  const hayPuerta = Boolean(puerta)
  useEffect(() => {
    if (hayPuerta) {
      setPuertaVisible(true)
    }
  }, [hayPuerta])
  useEffect(() => {
    if (puertaVisible) puertaVista.current = true
    else if (hayPuerta && puertaVista.current && !otroSitio) {
      puertaVista.current = false
      puerta?.onTerminado()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [puertaVisible, otroSitio])
  const tripId = useSyncStore((s) => s.activeTripId)
  const yoId = useViajeCompartido((s) => s.gente.find((p) => p.esYo)?.id ?? null)
  const aloj = useBilleteStore((s) => s.datos.alojamientos)
  const cargado = useBilleteStore((s) => s.tripId)
  const reserva = reservaConDatos(hotel.reserva) ? hotel.reserva : null
  useEffect(() => {
    if (cargado !== tripId) useBilleteStore.getState().cargar(tripId)
  }, [tripId, cargado])
  // (V120d) El localizador lo ven todos los que se alojan: va en la reserva compartida. El privado de antes (10S7b) sigue valiendo para quien lo escribió, hasta que se vuelva a guardar.
  const propio = cargado === tripId ? (aloj?.[segmentDayId] ?? null) : null
  const localizador = reserva?.localizador ?? (propio && (!propio.dueno || !yoId || propio.dueno === yoId) ? propio.localizador : null)
  // (V129w §3) Un hotel de antes, con el nº de reserva solo en el móvil de quien lo puso: se pasa a la reserva común, para que lo vean todos.
  const mioSinCompartir = puedeEditar && hayGrupo && !reserva?.localizador && propio?.localizador && (!propio.dueno || propio.dueno === yoId) ? propio.localizador : null
  useEffect(() => {
    if (!mioSinCompartir) return
    useRouteStore.getState().setAccommodationHotel(segmentDayId, { ...hotel, reserva: { ...(hotel.reserva ?? reservaVacia()), localizador: mioSinCompartir } })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mioSinCompartir, segmentDayId])
  // (V52 §5b) Una reserva cuyas fechas caen fuera del viaje: línea naranja «Esta reserva es del… Revisa que sea la buena» + [Es correcta] dentro de la tarjeta del alojamiento.
  const avisarSiNoCuadra = (leidos: DatosReservaLeida) => {
    const rango = useRouteStore.getState().route?.answers.dateRange
    const clave = `aloj:${segmentDayId}`
    if (leidos.leida && leidos.entrada && rango && (leidos.entrada > rango.end || (leidos.salida ?? leidos.entrada) < rango.start)) {
      ponerAvisoDeDocumento(tripId, clave, `Esta reserva es del ${fechaEnProsa(leidos.entrada)}${leidos.salida ? ` al ${fechaEnProsa(leidos.salida)}` : ''} y tu viaje es del ${fechaEnProsa(rango.start)} al ${fechaEnProsa(rango.end)}. Revisa que sea la buena`)
    } else quitarAvisoDeDocumento(tripId, clave)
  }
  /** (V107b) La lectura de la puerta «Subir reserva»: lo mismo que [Añade tu reserva], pero devolviendo qué parece el documento. Si ya hay un hotel con esas fechas, «Revisa los datos» la completa (no crea otro: hay un solo alojamiento por estancia). */
  const leerReserva = async (archivo: File) => {
    const leidos = await leerReservaAlojamiento(archivo, { anioPorDefecto: año })
    void mismoHotel
    return { parece: leidos.parece, noVale: revisarFechasDelPapel([leidos.entrada, leidos.salida], useRouteStore.getState().route?.answers.dateRange?.start, useRouteStore.getState().route?.answers.dateRange?.end, useRouteStore.getState().route?.destination ?? ''), aplicar: () => abrirLeida({ ...leidos, archivo }) }
  }
  /** Abre «Revisa los datos» con lo leído; antes, si es de otro hotel que el del grupo (y viajan varios), pregunta. */
  const abrirLeida = (leidos: DatosReservaLeida) => {
    if (hayGrupo && leidos.leida && esOtroNombre(leidos.nombre, nombreMostrado ?? hotel.name)) {
      setOtroSitio(leidos)
      return
    }
    avisarSiNoCuadra(leidos)
    if (leidos.archivo) void guardarArchivoDeReserva('alojamiento', segmentDayId, leidos.archivo)
    abrirHoja(leidos)
  }
  // (V64 §2) [Cambiar] de la línea naranja: subir otra vez; tras leer, «Revisa los datos».
  const otroArchivo = useRef<HTMLInputElement>(null)
  const subirOtro = async (archivo: File | undefined) => {
    if (!archivo) return
    // (V129z §8) Es también el selector del icono gris: sin pase, el papel solo se guarda, como con el botón.
    if (estadoDelPaseParaDocumentos() === 'sin') {
      void guardarArchivoDeReserva('alojamiento', segmentDayId, archivo)
      if (otroArchivo.current) otroArchivo.current.value = ''
      return
    }
    try {
      const leidos = await leerReservaAlojamiento(archivo, { anioPorDefecto: año })
      if (leidos.leida || !leidos.aviso) abrirLeida({ ...leidos, archivo })
    } finally {
      if (otroArchivo.current) otroArchivo.current.value = ''
    }
  }
  return (
    <>
      <input ref={otroArchivo} type="file" accept="application/pdf,image/*" className="hidden" data-reserva-aloj-archivo="cambiar" onChange={(e) => void subirOtro(e.target.files?.[0])} />
      {puerta && puertaVisible && <PuertaSubirReserva bloque="alojamiento" clave="documento_alojamiento" kicker="Alojamiento" titulo="Tu alojamiento" onMano={puerta.onMano} leer={leerReserva} alIrAOtroBloque={mandarAOtroBloque} onClose={() => setPuertaVisible(false)} />}
      {children({ reserva, localizador, puedeCambiar: puedeEditar, abrirDatos: () => useAlojamientoUi.getState().abrirTuAlojamiento(segmentDayId, null, true) /* (V114d) UNA sola hoja por reserva: «Datos» abre la del lápiz con «Más datos» abierto */, subirOtra: () => otroArchivo.current?.click(), botonAnadir: puedeEditar && !reserva ? <BotonAnadirReserva año={año} soloGuardar={(f) => void guardarArchivoDeReserva('alojamiento', segmentDayId, f)} onLeida={(leidos) => abrirLeida(leidos)} onAMano={() => useAlojamientoUi.getState().abrirTuAlojamiento(segmentDayId, null, true)} /> : null })}
      {otroSitio && (
        <HojaEsOtroSitio
          tipo="alojamiento"
          delDocumento={otroSitio.nombre ?? 'otro hotel'}
          delGrupo={nombreMostrado ?? hotel.name}
          onClose={() => setOtroSitio(null)}
          onSi={() => {
            // (V120d) «Me alojo en otro sitio»: su propia reserva, con lo leído, para revisarla y guardarla (no cambia el hotel del grupo).
            const yo = useViajeCompartido.getState().gente.find((p) => p.esYo)?.id ?? null
            const clave = puedeEditar ? nuevaClaveExtra() : REF_HOTEL_PROPIO
            if (otroSitio.archivo) void guardarArchivoDeReserva('alojamiento', clave, otroSitio.archivo)
            useAlojamientoUi.getState().abrirTuAlojamiento(clave, null, true, otroSitio, yo ? [yo] : undefined)
            setOtroSitio(null)
          }}
          onNo={() => {
            const l = otroSitio
            setOtroSitio(null)
            avisarSiNoCuadra(l)
            abrirHoja(l)
          }}
        />
      )}
    </>
  )
}

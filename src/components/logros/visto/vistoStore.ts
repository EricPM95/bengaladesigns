import { create } from 'zustand'
import type { Momento, RespuestaDeHecho } from '../../../lib/logros'
import { useLogrosStore } from '../../../store/useLogrosStore'

/**
 * EL ESTADO DE LAS PANTALLAS DEL VISTO Y LAS FOTOS (Tanda 8b): el aviso de 5 segundos, las hojas (V2-V5, «Guarda un recuerdo»), la cámara de la app, la galería, «Lo de ayer también cuenta»
 * y la pantalla de los permisos. También recuerda, en el móvil, qué paradas se marcaron como vistas y aún esperan su foto (para V6).
 * Mientras haya CUALQUIERA de estas cosas abierta, las sorpresas esperan (`useLogrosStore.hojaAbierta`).
 */
export interface ParadaVista {
  tripId: string
  dayId: string
  dayNumber: number
  stopId: string
  /** El nombre tal como lo escribe la ruta. */
  nombre: string
}

export type TipoDeHoja = 'ganado' | 'sin_ubicacion' | 'lejos' | 'oculto' | 'recuerdo'
export interface Hoja {
  tipo: TipoDeHoja
  parada: ParadaVista
  nombreSitio: string
  /** El pedazo ganado (V2), tal como lo da el servidor. */
  pedazo?: Momento | null
  mensaje?: string | null
  /** (V113r) «Activa tu ubicación para ganar tus recompensas» (no hay gema que ganar, sí exclusivos). */
  soloRecompensas?: boolean
  /** (V113r) La hoja sale tras una foto de la cámara de HOY sin ubicación: solo [Activar ubicación], sin «Desmarcar visto». */
  deLaCamara?: boolean
  fotoDentro?: string | null
  /** (V71 §1) El id del sitio del emblema (el del servidor): la hoja del Emblema Oculto lo usa para la foto y para la marca de «ya salió al llegar». */
  sitioId?: string | null
}

export type QueFalta = 'sorpresa' | 'pedazo' | 'recuerdo'
export interface PendienteLocal {
  tripId: string
  falta: QueFalta
  nombre: string
  fotoDentro?: string | null
}

/** A dónde va la foto: la parada y cómo está (para la etiqueta «Emblema Oculto» de la cámara y la línea de «foto dentro»). */
export interface DestinoDeFoto {
  parada: ParadaVista
  nombreSitio: string
  oculto: boolean
  fotoDentro?: string | null
  /** Para qué hoja volver / de dónde viene (informativo). */
  alTerminar?: () => void
}

const CLAVE_PENDIENTES = 'trazo:logros:pendientes-de-foto'
function leer(): Record<string, PendienteLocal> {
  try {
    return JSON.parse(window.localStorage.getItem(CLAVE_PENDIENTES) ?? '{}') ?? {}
  } catch {
    return {}
  }
}
const CLAVE_CON_FOTO = 'trazo:logros:con-foto'
function leerConFoto(): Record<string, true> {
  try {
    return JSON.parse(window.localStorage.getItem(CLAVE_CON_FOTO) ?? '{}') ?? {}
  } catch {
    return {}
  }
}

function guardar(p: Record<string, PendienteLocal>) {
  try {
    window.localStorage.setItem(CLAVE_PENDIENTES, JSON.stringify(p))
  } catch {
    /* sin almacenamiento */
  }
}

interface VistoState {
  aviso: { id: number; parada: ParadaVista; nombre: string; /** (V112c §2) Las gemas que llegaron mientras el aviso estaba a la vista: el aviso pasa a ser la tarjeta pequeña de la gema, con su «Has visto X · Deshacer» dentro. */ gema?: { momentos: Momento[] } } | null
  hoja: Hoja | null
  cola: Hoja[]
  permisos: boolean
  camara: DestinoDeFoto | null
  /** La línea de «dentro no se pueden hacer fotos» antes de abrir la cámara. */
  avisoDentro: DestinoDeFoto | null
  galeria: (DestinoDeFoto & { error: string | null; subiendo: boolean }) | null
  ayer: boolean
  /** Las paradas de «Lo de ayer también cuenta» (V8). */
  paradasAyer: { stopId: string; nombre: string; fotoDentro?: string | null; fecha?: string | null }[]
  /** (V113s) Por qué sale «Lo de ayer también cuenta»: al empezar el día de prueba o al comprar el pase a mitad de viaje. */
  ayerMotivo: 'prueba' | 'pase'
  /** Lo que el servidor dice que falta por parada (días anteriores y después del viaje): alimenta V6. */
  servidor: Record<string, PendienteLocal>
  /** Un mensaje corto de una foto guardada («Foto guardada»). */
  nota: string | null
  pendientes: Record<string, PendienteLocal>
  /** Paradas con foto ya subida para los logros: con la foto, lo ganado ya no se deshace (apartado 25). */
  conFoto: Record<string, true>
  marcarConFoto: (stopId: string) => void
  /** (V71 §2) Cuántas cosas del Visto están EN CURSO (un [He terminado] esperando al servidor y a su hoja, una foto subiéndose): mientras haya alguna, no sale nada de la fila de momentos, así no hay huecos entre una hoja y la siguiente. */
  ocupado: number
  /** (V71 §2) Otra cosa de la app que ocupa la pantalla del Visto (la cámara de viaje de HOY). */
  ocupadoFuera: boolean
  /** (V93c §6b) El día que HOY enseña como acabado (su id), o null: mientras lo esté, no sale ningún «Guarda un recuerdo». */
  diaAcabado: string | null
  poner: (parcial: Partial<VistoState>) => void
  anotarPendiente: (stopId: string, p: PendienteLocal) => void
  quitarPendiente: (stopId: string) => void
}

export const useVistoStore = create<VistoState>((set) => ({
  aviso: null,
  hoja: null,
  cola: [],
  permisos: false,
  camara: null,
  avisoDentro: null,
  galeria: null,
  ayer: false,
  paradasAyer: [],
  ayerMotivo: 'prueba',
  servidor: {},
  nota: null,
  pendientes: typeof window === 'undefined' ? {} : leer(),
  conFoto: typeof window === 'undefined' ? {} : leerConFoto(),
  ocupado: 0,
  ocupadoFuera: false,
  diaAcabado: null,
  marcarConFoto: (stopId) =>
    set((s) => {
      const siguientes = { ...s.conFoto, [stopId]: true as const }
      try {
        window.localStorage.setItem(CLAVE_CON_FOTO, JSON.stringify(siguientes))
      } catch {
        /* sin almacenamiento */
      }
      return { conFoto: siguientes }
    }),
  poner: (parcial) => {
    set(parcial)
    sincronizarBloqueo()
  },
  anotarPendiente: (stopId, p) =>
    set((s) => {
      const siguientes = { ...s.pendientes, [stopId]: p }
      guardar(siguientes)
      return { pendientes: siguientes }
    }),
  quitarPendiente: (stopId) =>
    set((s) => {
      if (!(stopId in s.pendientes)) return {}
      const { [stopId]: _fuera, ...resto } = s.pendientes
      guardar(resto)
      return { pendientes: resto }
    }),
}))

/** Hay algo abierto del Visto o las fotos: las sorpresas esperan. Se llama sola cada vez que cambia el estado. */
function sincronizarBloqueo() {
  const s = useVistoStore.getState()
  const abierta = Boolean(s.ocupado > 0 || s.ocupadoFuera || s.aviso || s.hoja || s.cola.length || s.permisos || s.camara || s.avisoDentro || s.galeria || s.ayer)
  if (useLogrosStore.getState().hojaAbierta !== abierta) useLogrosStore.getState().ponerHojaAbierta(abierta)
}

/** (V71 §2) Empieza algo del Visto en curso (devuelve la función que lo termina): hasta que se termina, la fila de momentos espera. */
export function ocuparElVisto(): () => void {
  useVistoStore.getState().poner({ ocupado: useVistoStore.getState().ocupado + 1 })
  let hecho = false
  // Tope de seguridad: si algo se queda esperando (sin red, un servidor que no contesta), la fila de momentos no se queda bloqueada para siempre.
  const tope = window.setTimeout(() => liberar(), 30_000)
  const liberar = () => {
    if (hecho) return
    hecho = true
    window.clearTimeout(tope)
    useVistoStore.getState().poner({ ocupado: Math.max(0, useVistoStore.getState().ocupado - 1) })
  }
  return liberar
}

/** Cierra la hoja de ahora y saca la siguiente de la cola, si la hay. */
export function cerrarHoja() {
  const { cola, poner } = useVistoStore.getState()
  const [siguiente, ...resto] = cola
  poner({ hoja: siguiente ?? null, cola: resto })
}

export function abrirHoja(h: Hoja) {
  const { hoja, cola, poner } = useVistoStore.getState()
  if (hoja) poner({ cola: [...cola, h] })
  else poner({ hoja: h })
}

/** (V93c §6b) HOY dice qué día está acabado: se cierra cualquier «Guarda un recuerdo» que estuviera abierto o esperando (nunca encima de la tarjeta del fin del día). */
export function decirDiaAcabado(dayId: string | null) {
  const { hoja, cola, diaAcabado, poner } = useVistoStore.getState()
  const sin = cola.filter((h) => h.tipo !== 'recuerdo')
  const fuera = Boolean(dayId) && hoja?.tipo === 'recuerdo' && hoja.parada.dayId === dayId
  if (diaAcabado === dayId && !fuera && sin.length === cola.length) return
  if (!dayId) return poner({ diaAcabado: null })
  poner({ diaAcabado: dayId, cola: fuera ? sin.slice(1) : sin, hoja: fuera ? (sin[0] ?? null) : hoja })
}

/** Lo que gana la foto: se suma a lo que espera en el almacén de los momentos. */
export function recibirRespuesta(r: RespuestaDeHecho | null) {
  useLogrosStore.getState().recibir(r)
}

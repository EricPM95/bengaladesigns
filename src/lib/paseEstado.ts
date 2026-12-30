import { useSinPasePrueba } from '../store/useSinPasePrueba'
import { useEffect, useState } from 'react'
import { llamar, logrosActivos } from './logros'
import { fijarEsperaDelSinPase, fijarPaseDeLaCache, fijarPaseDesconocido, fijarServidorDiceSinPase } from './pago'
import { useSyncStore } from '../store/useSyncStore'
import { useLogrosStore } from '../store/useLogrosStore'
import type { PruebaDelPase } from './diaDePrueba'

/**
 * EL ESTADO DEL PASE PARA HOY (Tanda 8B). Con el cobro apagado (o sin servidor, sin cuenta, sin logros) todo está abierto.
 * Con el cobro encendido manda `GET /api/pase/estado` (server/logros/servicio.js › estadoDelPase).
 * En desarrollo (`import.meta.env.DEV`) `?pase=sin|prueba|con|pregunta` fuerza un estado sin servidor:
 *   sin = cobro, sin pase, prueba por usar · prueba = cobro, sin pase, prueba ya gastada · con = cobro y con pase · pregunta = como «sin» y además la pregunta de las 12:00 (P10).
 */
export interface EstadoPase {
  cobro: boolean
  conPase: boolean
  /** HOY se puede usar (con pase, en el día de prueba o con el cobro apagado). */
  puede: boolean
  pruebaGastada: boolean
  /** (Tanda 10H) Lo que dice el servidor de la prueba: si está sin usar o gastada, de qué viaje y qué día. Sin él (cobro apagado), no hay prueba que contar. */
  prueba?: PruebaDelPase
  /** (Tanda 10N4 §1) ¿Se sabe ya lo del pase? Falso solo mientras llega `/api/pase/estado`: entonces el resto de campos son de relleno y NADA debe pintarse como «comprado» ni como «bloqueado». */
  sabido?: boolean
}

const ABIERTO: EstadoPase = { cobro: false, conPase: false, puede: true, pruebaGastada: false, sabido: true }
const DESCONOCIDO: EstadoPase = { cobro: false, conPase: false, puede: true, pruebaGastada: false, sabido: false }
const CLAVE = 'trazo:pase'

/** (Tanda 10N10 §3a) Lo último que dijo el servidor del pase de cada viaje, guardado en el móvil, para pintar la pastilla al momento y confirmarla después. */
const claveCache = (tripId: string) => `trazo:pase:ultimo:${tripId}`
function leerCache(tripId: string | null): EstadoPase | null {
  if (!tripId) return null
  try {
    const t = window.localStorage.getItem(claveCache(tripId))
    if (!t) return null
    const e = JSON.parse(t) as EstadoPase
    return e && typeof e.cobro === 'boolean' && typeof e.conPase === 'boolean' ? { ...e, sabido: true } : null
  } catch {
    return null
  }
}
function guardarCache(tripId: string, e: EstadoPase): void {
  try {
    window.localStorage.setItem(claveCache(tripId), JSON.stringify(e))
    window.localStorage.setItem(CLAVE_COBRO, e.cobro ? '1' : '0')
    // (V113j) Lo que depende de lo último que dijo el servidor (la ventana y la campana del regalo) vuelve a mirar.
    window.dispatchEvent(new Event(EVENTO_PASE_GUARDADO))
  } catch {
    /* sin almacenamiento: se pinta al llegar la respuesta, como siempre */
  }
}
/** (V103c) Lo último que dijo el servidor del COBRO (no depende del viaje). */
const CLAVE_COBRO = 'trazo:pase:cobro'
/** (V103c, Eric) Con el cobro apagado (Edición Cero) nadie ha comprado nada: donde salía «Pase {Destino}» como comprado, se dice «Acceso completo». */
export const accesoLibre = (p: EstadoPase): boolean => p.sabido !== false && !p.cobro
/** Lo mismo para las piezas que no tienen el estado a mano: sale de lo ya guardado en el móvil, SIN preguntar nada al servidor. */
export function accesoLibreSabido(): boolean {
  if (paseForzado()) return false
  if (!logrosActivos()) return true
  try {
    return window.localStorage.getItem(CLAVE_COBRO) === '0'
  } catch {
    return false
  }
}

/** Pone el estado del pase pendiente de este viaje: si hay uno guardado, lo pinta al momento; si no, sin pintar. */
function pendienteOCache(tripId: string): void {
  const c = leerCache(tripId)
  if (c) {
    fijarPaseDeLaCache(c.cobro && !c.conPase)
  } else fijarPaseDesconocido(tripId)
}

/** (V103h) El día de prueba de este viaje, de lo que el servidor ya dijo (guardado en el móvil): SIN preguntar nada. null = no hay o no se sabe. */
export function fechaDeLaPrueba(tripId: string | null): string | null {
  const aMano = import.meta.env.DEV ? (window as unknown as { __pruebaDelPase?: EstadoPase }).__pruebaDelPase : undefined
  const p = (aMano ?? leerCache(tripId))?.prueba
  return p?.fecha && (!p.tripId || p.tripId === tripId) ? p.fecha.slice(0, 10) : null
}

/**
 * (V113b) Lo que se sabe del pase de este viaje AHORA, sin pintar nada ni preguntar al servidor (lo último que contestó, guardado en el móvil): null = aún no se sabe.
 * Lo usa «Tu primer día» para saber si ese día HOY está abierto (con pase, cobro apagado o su día de prueba).
 */
export function estadoDelPaseAhora(tripId: string | null): EstadoPase | null {
  const aMano = import.meta.env.DEV ? (window as unknown as { __pruebaDelPase?: EstadoPase }).__pruebaDelPase : undefined
  if (aMano) return aMano
  const f = paseForzado()
  if (f === 'sin' || f === 'pregunta') return { cobro: true, conPase: false, puede: true, pruebaGastada: false, sabido: true }
  if (f === 'prueba') return { cobro: true, conPase: false, puede: false, pruebaGastada: true, sabido: true }
  if (f === 'con') return { cobro: true, conPase: true, puede: true, pruebaGastada: false, sabido: true }
  return leerCache(tripId)
}

export function paseForzado(): 'sin' | 'prueba' | 'con' | 'pregunta' | null {
  if (!import.meta.env.DEV) return null
  try {
    const p = new URLSearchParams(window.location.search).get('pase')
    if (p === 'sin' || p === 'prueba' || p === 'con' || p === 'pregunta') window.sessionStorage.setItem(CLAVE, p)
    else if (p === 'off') window.sessionStorage.removeItem(CLAVE)
    const g = window.sessionStorage.getItem(CLAVE)
    return g === 'sin' || g === 'prueba' || g === 'con' || g === 'pregunta' ? g : null
  } catch {
    return null
  }
}

interface RespuestaEstado {
  ok: boolean
  cobro: boolean
  pases: unknown[]
  prueba: { ya_usada: boolean; estado?: PruebaDelPase['estado']; trip_id?: string | null; fecha?: string | null; motivo?: string | null }
  hoy: { puede: boolean }
}

/**
 * (Tanda 10N5 §0.2) En cuanto la app abre un viaje y hay que preguntar al servidor si tiene pase, `pagoActivo()` pasa a «pendiente» (candados sin pintar, ni cerrados ni abiertos) SIN esperar a que
 * se pinte ninguna pantalla; al llegar la respuesta (`fijarServidorDiceSinPase`) todo se repinta solo.
 */
{
  let visto: string | null = null
  const mirar = (tripId: string | null) => {
    if (tripId === visto) return
    visto = tripId
    // (V110e) Con cuenta de verdad, hasta que `/api/pase/sin-pase` conteste no se sabe si es «Sin pase (prueba)»: lo del pase, cerrado.
    fijarEsperaDelSinPase(Boolean(tripId) && !paseForzado() && logrosActivos())
    if (tripId && !paseForzado() && logrosActivos()) pendienteOCache(tripId)
  }
  mirar(useSyncStore.getState().activeTripId)
  useSyncStore.subscribe((st) => mirar(st.activeTripId))
}

/** (V113j) Se lanza cuando se guarda en el móvil lo último que dijo el servidor del pase. */
export const EVENTO_PASE_GUARDADO = 'trazo:pase-guardado'

/** (V113j) Lo último que se sabe del pase de este viaje (estado guardado en el móvil), que se vuelve a leer cuando el servidor contesta: SIN preguntar nada. */
export function useEstadoDelPaseGuardado(tripId: string | null): EstadoPase | null {
  const [, repintar] = useState(0)
  useEffect(() => {
    const otra = () => repintar((n) => n + 1)
    window.addEventListener(EVENTO_PASE_GUARDADO, otra)
    return () => window.removeEventListener(EVENTO_PASE_GUARDADO, otra)
  }, [])
  return estadoDelPaseAhora(tripId)
}

/** (V27) El viaje avisa de que algo cambió (Realtime, `trip_cambios`): quien no tiene pase vuelve a preguntar si ya se lo han dado. */
export const EVENTO_PASE_POSIBLE_CAMBIO = 'trazo:pase-posible-cambio'

export function usePaseEstado(tripId: string | null): EstadoPase {
  const forzado = paseForzado()
  // (V131a §12) Al encender o apagar «Sin pase (prueba)» se vuelve a preguntar: la pastilla de RUTA cambia al momento.
  const sinPasePrueba = useSinPasePrueba((s) => s.activo)
  // (Tanda 10N4 §1) Antes arrancaba en ABIERTO («cobro apagado, todo abierto») y la pastilla salía «comprada» hasta que llegaba la respuesta. Ahora, si hay que preguntar al servidor, arranca en DESCONOCIDO.
  const [real, setReal] = useState<EstadoPase>(() => (!forzado && tripId && logrosActivos() ? (leerCache(tripId) ?? DESCONOCIDO) : ABIERTO))
  // (V27) Sin pase en un viaje con cobro: si alguien del viaje te da la plaza (o canjeas su código) se vuelve a preguntar solo, al volver a la app y cuando el viaje avisa de un cambio (migración 0088), sin cerrar la app.
  const [vuelta, setVuelta] = useState(0)
  const sinPaseConCobro = real.sabido === true && real.cobro && !real.conPase
  useEffect(() => {
    if (forzado || !tripId || !sinPaseConCobro) return undefined
    let ultimo = 0
    const otraVez = () => {
      // (V36) En segundo plano no se pregunta: al volver a la app lo hace `alVolver`.
      if (document.visibilityState !== 'visible' || Date.now() - ultimo < 15000) return
      ultimo = Date.now()
      setVuelta((v) => v + 1)
    }
    const alVolver = () => {
      if (document.visibilityState === 'visible') otraVez()
    }
    document.addEventListener('visibilitychange', alVolver)
    window.addEventListener(EVENTO_PASE_POSIBLE_CAMBIO, otraVez)
    return () => {
      document.removeEventListener('visibilitychange', alVolver)
      window.removeEventListener(EVENTO_PASE_POSIBLE_CAMBIO, otraVez)
    }
  }, [forzado, tripId, sinPaseConCobro])
  useEffect(() => {
    if (forzado || !tripId || !logrosActivos()) return undefined
    // (V36) En segundo plano no se pregunta, tampoco al aparecer una pieza nueva: se pregunta al volver.
    if (document.visibilityState === 'hidden') {
      const alMirar = () => {
        if (document.visibilityState === 'visible') setVuelta((v) => v + 1)
      }
      document.addEventListener('visibilitychange', alMirar)
      return () => document.removeEventListener('visibilitychange', alMirar)
    }
    let vivo = true
    let reintento = 0
    void llamar<RespuestaEstado>(`/api/pase/estado?trip_id=${encodeURIComponent(tripId)}`).then((r) => {
      if (!vivo) return
      if (!r?.ok) {
        // (V131a §9) Sin respuesta NO se da por hecho que hay pase (salían sus botones a quien no lo tiene): se queda lo último sabido de este viaje y, sin nada, sin saber, y se vuelve a preguntar (3 veces, ~100 bytes).
        if (!leerCache(tripId) && vuelta < 3 && document.visibilityState === 'visible') reintento = window.setTimeout(() => vivo && setVuelta((v) => v + 1), 4000)
        return
      }
      fijarServidorDiceSinPase(r.cobro && r.pases.length === 0, tripId)
      // (V103k) Con el cobro apagado el acceso es completo: también subir documentos.
      const nuevo: EstadoPase = { cobro: r.cobro, conPase: r.pases.length > 0, puede: !r.cobro || r.hoy.puede, pruebaGastada: r.prueba.ya_usada, sabido: true, prueba: { estado: r.prueba.estado ?? null, tripId: r.prueba.trip_id ?? null, fecha: r.prueba.fecha ?? null, motivo: r.prueba.motivo ?? null } }
      guardarCache(tripId, nuevo)
      setReal(nuevo)
    })
    return () => {
      vivo = false
      window.clearTimeout(reintento)
    }
  }, [forzado, tripId, vuelta, sinPasePrueba])
  // Si el viaje abierto cambia, hasta que conteste el servidor por el nuevo no se sabe.
  useEffect(() => {
    if (!forzado && tripId && logrosActivos()) {
      const c = leerCache(tripId)
      if (c) {
        // Con lo último que se sabía de este viaje se pinta al momento; el servidor lo confirma en cuanto contesta.
        fijarPaseDeLaCache(c.cobro && !c.conPase)
        setReal((r) => (r.sabido === true && r.conPase === c.conPase && r.cobro === c.cobro ? r : c))
      } else {
        fijarPaseDesconocido(tripId)
        setReal((r) => (r.sabido === false ? r : { ...r, sabido: false }))
      }
    }
  }, [forzado, tripId])
  // (Tanda 10N5) Con un estado forzado (`?pase=sin|con…`, solo en desarrollo) los candados dicen lo mismo que RUTA y HOY.
  useEffect(() => {
    if (forzado) {
      fijarServidorDiceSinPase(forzado !== 'con', tripId)
    }
  }, [forzado, tripId])
  // La pregunta de las 12:00 de prueba, una sola vez por carga.
  useEffect(() => {
    if (forzado !== 'pregunta') return
    const s = useLogrosStore.getState()
    if (!s.pregunta) useLogrosStore.setState({ pregunta: { texto: 'Te queda medio día. ¿Usas hoy tu día de prueba o lo guardas para mañana?', opciones: [{ id: 'hoy', texto: 'Hoy' }, { id: 'manana', texto: 'Mañana' }] } })
  }, [forzado])
  // Solo en desarrollo (capturas y pruebas): `window.__pruebaDelPase = { cobro, conPase, puede, pruebaGastada, prueba: { estado, tripId, fecha } }` pone el estado entero a mano.
  const aMano = import.meta.env.DEV ? (window as unknown as { __pruebaDelPase?: EstadoPase }).__pruebaDelPase : undefined
  if (aMano) return aMano
  if (forzado === 'sin' || forzado === 'pregunta') return { cobro: true, conPase: false, puede: true, pruebaGastada: false }
  if (forzado === 'prueba') return { cobro: true, conPase: false, puede: false, pruebaGastada: true }
  if (forzado === 'con') return { cobro: true, conPase: true, puede: true, pruebaGastada: false }
  return real
}

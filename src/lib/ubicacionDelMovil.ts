/**
 * (V101) LA UBICACIÓN DEL MÓVIL, UNA SOLA PUERTA. Todo lo que quiera saber dónde está el viajero pasa por aquí (`geo`), no por `navigator.geolocation`: así la «Ubicación simulada» del administrador
 * (lib/ubicacionSimulada.ts, solo con el «Modo viajes de prueba») vale para HOY, los Dorados, los avisos de cerca, la cámara y [He terminado] sin parches sueltos. Sin simulación, `geo` hace lo mismo
 * que el navegador. 0 consultas a Supabase. (La única excepción es el mapa de «Cuéntanos»: un reporte lleva la ubicación de verdad.)
 */
export interface PosicionSimulada {
  lat: number
  lng: number
  precision: number
}
export interface PosicionDelMovil {
  coords: { latitude: number; longitude: number; accuracy: number }
}
type Fuente = (paraParada?: string) => PosicionSimulada | null

let fuente: Fuente = () => null
const oyentes = new Set<() => void>()
/** Las coordenadas simuladas que se han entregado: así lo que se mande al servidor con ellas se marca, lo mande quien lo mande. */
const entregadas = new Set<string>()
const claveDe = (p: { lat: number; lng: number }) => `${p.lat},${p.lng}`

/** La pone lib/ubicacionSimulada.ts (aquí no se importa ningún store). */
export function ponerFuenteSimulada(f: Fuente): void {
  fuente = f
}

/** Dónde dice la simulación que está el viajero, o null si no hay simulación. `paraParada`: el id de la parada del Visto o de la foto (ver ubicacionSimulada.ts). */
export function posicionSimulada(paraParada?: string | null): PosicionSimulada | null {
  const p = fuente(paraParada ?? undefined)
  if (p) entregadas.add(claveDe(p))
  return p
}

/** Al apagar el modo de pruebas ya no hay nada simulado que marcar. */
export const olvidarSimuladas = (): void => entregadas.clear()

export const esSimulada = (u: { lat: number; lng: number } | null | undefined): boolean => Boolean(u) && entregadas.has(claveDe(u!))

/** Lo que va al servidor: si lleva una ubicación simulada, lo dice (`ubicacion_simulada: true`). El servidor solo la admite de un administrador con el modo de pruebas. */
export function marcarSiEsSimulada<T>(cuerpo: T): T {
  const u = (cuerpo as { ubicacion?: { lat: number; lng: number } | null } | null | undefined)?.ubicacion
  return u && esSimulada(u) ? ({ ...(cuerpo as object), ubicacion_simulada: true } as T) : cuerpo
}

export function alCambiarLaUbicacion(fn: () => void): () => void {
  oyentes.add(fn)
  return () => {
    oyentes.delete(fn)
  }
}
export function avisarCambioDeUbicacion(): void {
  for (const fn of [...oyentes]) fn()
}

/** (V118b) La persona ha concedido la ubicación DE VERDAD alguna vez (la cámara, HOY o donde sea): se apunta en el móvil y, por detrás, en la cuenta (`ubicacionEnLaCuenta.ts`). Una simulada no cuenta. */
export const CLAVE_UBICACION_CONCEDIDA = 'jutrip:ubicacion:concedida'
let alConceder: (() => void) | null = null
export function escucharConcesion(f: () => void): void {
  alConceder = f
}
let concedidaEnEstaSesion = false
export function anotarUbicacionConcedida(): void {
  if (concedidaEnEstaSesion) return
  concedidaEnEstaSesion = true
  try {
    window.localStorage.setItem(CLAVE_UBICACION_CONCEDIDA, '1')
  } catch {
    /* sin almacenamiento */
  }
  alConceder?.()
}

const comoDelMovil = (p: PosicionSimulada): PosicionDelMovil => ({ coords: { latitude: p.lat, longitude: p.lng, accuracy: p.precision } })
const hayNavegador = () => typeof navigator !== 'undefined' && 'geolocation' in navigator

export const geo = {
  hay: (): boolean => posicionSimulada() !== null || hayNavegador(),

  getCurrentPosition(ok: (p: PosicionDelMovil) => void, error?: (e?: unknown) => void, opciones?: PositionOptions): void {
    const simulada = posicionSimulada()
    if (simulada) {
      setTimeout(() => ok(comoDelMovil(posicionSimulada() ?? simulada)), 0)
      return
    }
    if (!hayNavegador()) {
      error?.()
      return
    }
    // Si la simulación se enciende mientras el móvil contesta, manda la simulada.
    navigator.geolocation.getCurrentPosition(
      (p) => {
        const s = posicionSimulada()
        if (!s) anotarUbicacionConcedida()
        ok(s ? comoDelMovil(s) : p)
      },
      (e) => {
        const s = posicionSimulada()
        if (s) ok(comoDelMovil(s))
        else error?.(e)
      },
      opciones,
    )
  },

  /** Como `watchPosition`, pero devuelve cómo pararlo. Con simulación entrega una vez: quien vigila vuelve a empezar con `alCambiarLaUbicacion`. */
  watchPosition(ok: (p: PosicionDelMovil) => void, error?: () => void, opciones?: PositionOptions): () => void {
    const simulada = posicionSimulada()
    if (simulada) {
      const t = setTimeout(() => ok(comoDelMovil(posicionSimulada() ?? simulada)), 0)
      return () => clearTimeout(t)
    }
    if (!hayNavegador()) return () => undefined
    const id = navigator.geolocation.watchPosition((p) => {
      if (posicionSimulada()) return
      anotarUbicacionConcedida()
      ok(p)
    }, error, opciones)
    return () => navigator.geolocation.clearWatch(id)
  },

  /** El permiso del móvil; con simulación, «concedido» (no se pide nada al navegador). null si el navegador no sabe decirlo. */
  async permiso(): Promise<{ state: PermissionState; onchange: PermissionStatus['onchange'] } | null> {
    if (posicionSimulada()) return { state: 'granted', onchange: null }
    return (await navigator.permissions?.query({ name: 'geolocation' as PermissionName })) ?? null
  },
}

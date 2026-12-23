import { create } from 'zustand'
import { cambiarSitioDeFoto, subirFoto, type FotoViaje } from './fotosViaje'
import { pedirUnirFotos } from './logros'
import { getTodayTripStatus } from './todayMode'
import type { DayPlan, Route } from './types'

/**
 * LA CÁMARA DE VIAJE DE HOY (Tanda HOY1, K1 a K4). Piezas sin pantalla: qué enseña el botón según el momento, el almacén del «pedido de foto» (para que el botón de la cabecera, la tarjeta
 * «Estás en La Graciosa» y la pantalla del juego abran la MISMA cámara) y la cola de fotos sin conexión (la foto se guarda en el móvil y se sube al volver la señal).
 */

export type FaseDelViaje = 'before' | 'during' | 'after' | null

/**
 * Qué hace el botón de la cámara al tocarlo. Se ve antes, durante y, después del viaje, mientras dure el plazo para reclamar (V103i; pasado el plazo, no sale), con y sin pase:
 *   - `sin_pase`: candado y «Solo disponible con el Pase {destino}» + [Ver el pase];
 *   - `antes`: «Se activa el {día}, cuando empiece tu viaje» + [Entendido];
 *   - `despues`: «¿Te falta algo?», los días que quedan y [Subir de la galería] = «Reclamar con tus fotos» (la cámara de la app solo vale durante el viaje: «desde casa» no cuenta);
 *   - `primera_vez`: la hoja «Tu cámara de viaje» con [Abrir cámara] (solo la primera vez);
 *   - `abrir`: directa a la cámara.
 */
export type ModoDeCamara = 'sin_pase' | 'antes' | 'despues' | 'primera_vez' | 'abrir'

const CLAVE_EXPLICADA = 'trazo:hoy:camara-explicada'

export function camaraExplicada(): boolean {
  try {
    return window.localStorage.getItem(CLAVE_EXPLICADA) === '1'
  } catch {
    return true
  }
}
export function marcarCamaraExplicada(): void {
  try {
    window.localStorage.setItem(CLAVE_EXPLICADA, '1')
  } catch {
    /* sin almacenamiento: la hoja saldrá otra vez */
  }
}

/**
 * (V5, 4b) La cámara de viaje ya NO va con candado sin pase: sin pase solo hace fotos (una por parada, al álbum, sin logros); con pase, sin límite y con recompensas. El modo es el mismo con y sin pase;
 * lo que cambia es el texto de la hoja (`conAcceso`).
 */
export function modoDeCamara(p: { conAcceso: boolean; fase: FaseDelViaje; explicada: boolean }): ModoDeCamara {
  if (p.fase === 'during') return p.explicada ? 'abrir' : 'primera_vez'
  return p.fase === 'after' ? 'despues' : 'antes'
}

/* ------------------------------------------------------------------ */
/* El pedido de foto                                                   */
/* ------------------------------------------------------------------ */

/** Lo que pide quien abre la cámara: sin sitio (el botón de la cabecera: el servidor mira la ubicación) o con el sitio del que se trata. */
export interface PedidoDeFoto {
  sitio: string | null
  nombre: string | null
  /** La cámara enseña la etiqueta «Emblema Oculto». */
  oculto: boolean
  /** (V66) Una foto ya elegida de la galería: no se abre la cámara, la foto se manda como si se hubiera hecho allí. */
  archivo?: File
  /** (V71 §1) La parada de la ruta de la que se trata (la hoja de llegada del emblema): su foto cuenta como «la foto de esa parada» y no se vuelve a pedir al pulsar [He terminado]. */
  stopId?: string
}

interface CamaraViajeState {
  pedido: PedidoDeFoto | null
  /** Abre directamente la cámara (la tarjeta de fuera de ruta y la del juego). */
  abrir: (p?: Partial<PedidoDeFoto>) => void
  limpiar: () => void
  /** (V115a) Otra puerta a la cámara de la app (el [Visto], el botón de una parada…) que antes tiene que enseñar la hoja «Tu cámara de viaje»: lo que hay que hacer si la persona pulsa [Entendido]. */
  antesDeAbrir: (() => void) | null
  explicar: (seguir: (() => void) | null) => void
}

export const useCamaraViajeStore = create<CamaraViajeState>((set) => ({
  pedido: null,
  abrir: (p = {}) => set({ pedido: { sitio: p.sitio ?? null, nombre: p.nombre ?? null, oculto: p.oculto ?? false, archivo: p.archivo, stopId: p.stopId } }),
  limpiar: () => set({ pedido: null }),
  antesDeAbrir: null,
  explicar: (seguir) => set({ antesDeAbrir: seguir }),
}))

/* ------------------------------------------------------------------ */
/* Las fotos sin conexión                                              */
/* ------------------------------------------------------------------ */

const BASE = 'trazo-camara-viaje'
const TABLA = 'pendientes'

export interface FotoSinSubir {
  id: string
  tripId: string
  dayId: string
  dayNumber: number
  stopName: string | null
  blob: Blob
  /** (V90 §4) Dónde estaba el móvil al hacer la foto con la cámara de la app (con permiso) y a qué hora: va en el mismo guardado de siempre (`trip_photo_meta`). Una foto sin esto vale por su fecha. */
  ubicacion?: { lat: number; lng: number } | null
  tomadaEn?: string | null
}

function abrirBase(): Promise<IDBDatabase | null> {
  return new Promise((resolver) => {
    if (typeof indexedDB === 'undefined') return resolver(null)
    try {
      const pet = indexedDB.open(BASE, 1)
      pet.onupgradeneeded = () => pet.result.createObjectStore(TABLA, { keyPath: 'id' })
      pet.onsuccess = () => resolver(pet.result)
      pet.onerror = () => resolver(null)
    } catch {
      resolver(null)
    }
  })
}

const envolver = <T,>(pet: IDBRequest<T>): Promise<T | null> =>
  new Promise((resolver) => {
    pet.onsuccess = () => resolver(pet.result)
    pet.onerror = () => resolver(null)
  })

/** Guarda la foto en el móvil hasta que se pueda subir al álbum. Devuelve false si el móvil no deja guardarla. */
export async function guardarFotoSinSubir(foto: FotoSinSubir): Promise<boolean> {
  const bd = await abrirBase()
  if (!bd) return false
  try {
    const ok = await new Promise<boolean>((resolver) => {
      const tx = bd.transaction(TABLA, 'readwrite')
      tx.objectStore(TABLA).put(foto)
      tx.oncomplete = () => resolver(true)
      tx.onerror = () => resolver(false)
      tx.onabort = () => resolver(false)
    })
    return ok
  } finally {
    bd.close()
  }
}

export async function fotosSinSubir(): Promise<FotoSinSubir[]> {
  const bd = await abrirBase()
  if (!bd) return []
  try {
    return (await envolver(bd.transaction(TABLA, 'readonly').objectStore(TABLA).getAll())) ?? []
  } finally {
    bd.close()
  }
}

async function quitarFotoSinSubir(id: string): Promise<void> {
  const bd = await abrirBase()
  if (!bd) return
  try {
    await envolver(bd.transaction(TABLA, 'readwrite').objectStore(TABLA).delete(id))
  } finally {
    bd.close()
  }
}

/* (V103i) «Cambiar» / «Elegir parada»: la foto puede estar todavía en la cola del móvil, subiéndose, o ya arriba. */
const subidasDeLaCamara = new Map<string, FotoViaje>()
const sitiosCambiados = new Map<string, string | null>()

/** El id que tiene en el álbum una foto de la cámara ya subida (para no contarla como «la que ya había»). */
export const idDeFotoSubida = (idLocal: string): string | null => subidasDeLaCamara.get(idLocal)?.id ?? null

function cambiarEnLaCola(id: string, stopName: string | null): Promise<void> {
  return abrirBase().then(
    (bd) =>
      new Promise<void>((resolver) => {
        if (!bd) return resolver()
        // Leer y escribir en la MISMA transacción: si ya se subió y se quitó de la cola, no vuelve.
        const tx = bd.transaction(TABLA, 'readwrite')
        const tabla = tx.objectStore(TABLA)
        const pet = tabla.get(id)
        pet.onsuccess = () => {
          const foto = pet.result as FotoSinSubir | undefined
          if (foto) tabla.put({ ...foto, stopName })
        }
        const fin = () => {
          bd.close()
          resolver()
        }
        tx.oncomplete = fin
        tx.onerror = fin
        tx.onabort = fin
      }),
  )
}

/** La foto de la cámara `idLocal` pasa a otra parada (`null`: sin parada, solo en el álbum). Devuelve el error en palabras sencillas, o null. */
export async function moverFotoDeCamara(idLocal: string, stopName: string | null): Promise<string | null> {
  sitiosCambiados.set(idLocal, stopName)
  const ya = subidasDeLaCamara.get(idLocal)
  if (!ya) {
    await cambiarEnLaCola(idLocal, stopName)
    return null
  }
  const r = await cambiarSitioDeFoto(ya, stopName)
  if (r.foto) subidasDeLaCamara.set(idLocal, r.foto)
  return r.error
}

let subiendo = false
let otraVuelta = false
/** (V113e) Por qué no se ha subido todavía la foto de la cámara `idLocal` (la última vez que se intentó); sin entrada = no ha fallado (o ya está arriba). */
const fallosDeSubida = new Map<string, string>()
const FALLO_POR_DEFECTO = 'No se ha podido guardar la foto.'
const esperarComo = <T,>(p: Promise<T>, ms: number): Promise<T | 'tarde'> => Promise.race([p, new Promise<'tarde'>((r) => setTimeout(() => r('tarde'), ms))])

/**
 * Sube al álbum las fotos que esperaban (la foto se guarda SIEMPRE primero en el móvil y se quita cuando ya está arriba: si se cierra la app a medias, no se pierde).
 * Las que no salgan (sin conexión, sin cuenta, tarda más de un minuto) se quedan para la próxima. Si alguien pide subir mientras ya se está subiendo, se da otra vuelta al acabar.
 * Devuelve cuántas se subieron.
 */
export async function subirFotosPendientes(): Promise<number> {
  if (subiendo) {
    otraVuelta = true
    return 0
  }
  // Solo desarrollo: `window.__hoy1SinAlbum = true` deja las fotos en el móvil sin subirlas (las pruebas no ensucian el álbum de verdad).
  if (import.meta.env.DEV && (window as unknown as { __hoy1SinAlbum?: boolean }).__hoy1SinAlbum) return 0
  subiendo = true
  let subidas = 0
  try {
    do {
      otraVuelta = false
      for (const f of await fotosSinSubir()) {
        const sitio = sitiosCambiados.has(f.id) ? (sitiosCambiados.get(f.id) ?? null) : f.stopName
        fallosDeSubida.delete(f.id)
        const r = await esperarComo(subirFoto({ tripId: f.tripId, dayId: f.dayId, dayNumber: f.dayNumber, stopName: sitio, file: f.blob, ubicacion: f.ubicacion ?? null, tomadaEn: f.tomadaEn ?? null, deLaCamaraDeLaApp: true }).catch(() => ({ foto: null, error: 'sin red' })), 60000)
        if (r === 'tarde') fallosDeSubida.set(f.id, FALLO_POR_DEFECTO)
        else if (!r.foto) fallosDeSubida.set(f.id, r.error ?? FALLO_POR_DEFECTO)
        if (r !== 'tarde' && r.foto) {
          subidasDeLaCamara.set(f.id, r.foto)
          // (V103i) Cambiada de parada mientras subía: se mueve ya.
          if (sitiosCambiados.has(f.id) && (sitiosCambiados.get(f.id) ?? null) !== r.foto.stopName) await moverFotoDeCamara(f.id, sitiosCambiados.get(f.id) ?? null)
          await quitarFotoSinSubir(f.id)
          subidas++
        }
      }
    } while (otraVuelta)
  } catch {
    /* sin red otra vez: se queda */
  } finally {
    subiendo = false
  }
  // (V16) Las fotos de la cámara llegan al álbum DESPUÉS de mandar el hecho: ahora que están, se unen a su hecho (su `foto_id`).
  if (subidas > 0) void pedirUnirFotos(true)
  return subidas
}

/** El resultado de subir UNA foto de la cámara: `ok` (ya está en el álbum), `sin_red` (se queda en el móvil y se sube al volver la señal) o `fallo` (con la razón, para decir «No se ha podido guardar la foto · Reintentar»). */
export type ResultadoDeLaSubida = { tipo: 'ok' } | { tipo: 'sin_red' } | { tipo: 'fallo'; motivo: string }

/**
 * (V113e) Sube las fotos que esperan y dice qué pasó con la foto `idLocal`. Si ya hay otra subida en marcha espera a que acabe (la foto entra en su vuelta o en la siguiente). Sin conexión no es un fallo: se queda en el móvil.
 * 0 consultas nuevas: es la misma subida de siempre.
 */
export async function subirYComprobar(idLocal: string): Promise<ResultadoDeLaSubida> {
  // Solo desarrollo: con `__hoy1SinAlbum` las fotos se quedan en el móvil a propósito (no es un fallo).
  if (import.meta.env.DEV && (window as unknown as { __hoy1SinAlbum?: boolean }).__hoy1SinAlbum) return { tipo: 'ok' }
  for (let vuelta = 0; vuelta < 4; vuelta++) {
    await subirFotosPendientes()
    for (let i = 0; i < 700 && subiendo; i++) await new Promise((r) => setTimeout(r, 100))
    if (subidasDeLaCamara.has(idLocal)) return { tipo: 'ok' }
    const motivo = fallosDeSubida.get(idLocal)
    if (motivo) return typeof navigator !== 'undefined' && navigator.onLine === false ? { tipo: 'sin_red' } : { tipo: 'fallo', motivo }
    if (!(await fotosSinSubir()).some((f) => f.id === idLocal)) return { tipo: 'ok' } // ya no está en la cola: subida por otra vuelta
  }
  return { tipo: 'fallo', motivo: FALLO_POR_DEFECTO }
}

/* ------------------------------------------------------------------ */
/* El camino a Maps                                                    */
/* ------------------------------------------------------------------ */

const esDeApple = () => typeof navigator !== 'undefined' && /iPad|iPhone|iPod/.test(navigator.userAgent)

/** El camino desde donde esté el viajero (sin origen: ambas apps usan su ubicación) hasta un sitio: a pie en Roma, en coche en Lanzarote. Apple Maps en iPhone, Google Maps en el resto. */
export function urlDeCamino(p: { lat: number; lng: number; consulta?: string | null; modo: 'walking' | 'driving' }): string {
  const destino = p.consulta?.trim() ? p.consulta.trim() : `${p.lat},${p.lng}`
  if (esDeApple()) return `https://maps.apple.com/?${new URLSearchParams({ daddr: destino, dirflg: p.modo === 'walking' ? 'w' : 'd' }).toString()}`
  return `https://www.google.com/maps/dir/?${new URLSearchParams({ api: '1', destination: destino, travelmode: p.modo }).toString()}`
}

/* ------------------------------------------------------------------ */
/* La parada de una foto                                               */
/* ------------------------------------------------------------------ */

/** Hasta dónde se cree que alguien «está en» una parada (metros). */
export const METROS_EN_LA_PARADA = 400

export interface ParadaDeFoto {
  stopId: string
  nombre: string
  foto: string | null
  /** Metros desde donde se hizo la foto; null si no se sabe. */
  metros: number | null
}

interface ParadaDeDia {
  id: string
  name: string
  coordinates?: { lat: number; lng: number }
  photoUrl?: string | null
  isBreak?: boolean
  isFreeTime?: boolean
  isFreeWalk?: boolean
  isZoneWalk?: boolean
  passThrough?: boolean
}

/**
 * (V103i, «¿De qué sitio es esta foto?») Las paradas de ese día, de la más cercana a la más lejana de donde se hizo la foto; sin ubicación (o sin coordenadas), en el orden del día.
 */
export function paradasParaLaFoto(dia: { stops: ParadaDeDia[] } | null, donde: { lat: number; lng: number } | null, distancia: (a: { lat: number; lng: number }, b: { lat: number; lng: number }) => number): ParadaDeFoto[] {
  if (!dia) return []
  const lista = dia.stops
    .filter((s) => !s.isBreak && !s.isFreeTime && !s.isFreeWalk && !s.isZoneWalk && !s.passThrough)
    .map((s) => ({ stopId: s.id, nombre: s.name, foto: s.photoUrl || null, metros: donde && s.coordinates && !(s.coordinates.lat === 0 && s.coordinates.lng === 0) ? distancia(donde, s.coordinates) : null }))
  const ordenadas = donde ? [...lista].sort((a, b) => (a.metros ?? Infinity) - (b.metros ?? Infinity)) : lista
  // La foto se guarda por el NOMBRE de la parada: una repetida el mismo día sale una sola vez.
  return ordenadas.filter((p, i) => ordenadas.findIndex((x) => x.nombre === p.nombre) === i)
}

/**
 * (V103i; antes V5, 4b) A qué parada va sola una foto de la cámara de viaje: la del día más cercana a menos de 400 m de donde se hizo. Sin ninguna (o sin ubicación), null: la foto va al álbum del día
 * («Guardada en tu álbum · Día 2») y ahí se puede [Elegir parada]. Ya no se adivina «la del momento del día».
 */
export function paradaDeLaFoto(dia: { stops: ParadaDeDia[] } | null, donde: { lat: number; lng: number } | null, distancia: (a: { lat: number; lng: number }, b: { lat: number; lng: number }) => number): ParadaDeFoto | null {
  const primera = donde ? paradasParaLaFoto(dia, donde, distancia)[0] : undefined
  return primera && primera.metros !== null && primera.metros <= METROS_EN_LA_PARADA ? primera : null
}

/** «Aquí mismo» / «a 250 m» / «a 1,1 km». */
export function textoDeDistancia(metros: number | null): string | null {
  if (metros === null) return null
  if (metros < 60) return 'Aquí mismo'
  return metros < 995 ? `a ${Math.round(metros / 10) * 10} m` : `a ${(metros / 1000).toFixed(1).replace('.', ',')} km`
}

/**
 * (V78) LA PARADA QUE LE TOCA AHORA al viajero en HOY: la primera del día de hoy que aún no está hecha ni saltada (sin pausas, ratos libres, paseos ni «de camino»). La app la manda al servidor con la foto
 * (`parada_hoy`) y el servidor decide, con el sitio donde se hizo la foto, qué sitios cuenta (server/logros/cerca.js › sitiosQueCuentaUnaFoto: si entre los sitios posibles está esa parada, cuenta solo ella).
 * Sin día de hoy (antes o después del viaje, o sin ruta): null.
 */
export function paradaDeAhora(dia: Pick<DayPlan, 'stops'> | null): { stop_id: string; nombre: string } | null {
  if (!dia) return null
  const reales = dia.stops.filter((s) => !s.isBreak && !s.isFreeTime && !s.isFreeWalk && !s.isZoneWalk && !s.passThrough)
  const siguiente = reales.find((s) => !s.checkedInAt && !s.saltada) ?? null
  return siguiente ? { stop_id: siguiente.id, nombre: siguiente.name } : null
}

/** (V78) Lo mismo desde la ruta entera (para quien no tiene el día a mano, como «Reclamar con tus fotos»): la parada de ahora del día de hoy del viaje, o null si hoy no es un día del viaje. */
export function paradaDeAhoraDeLaRuta(route: Route | null, hoyIsoSimulado?: string | null): { stop_id: string; nombre: string } | null {
  if (!route) return null
  const estado = getTodayTripStatus(route, hoyIsoSimulado ?? undefined)
  return estado?.phase === 'during' ? paradaDeAhora(estado.context.day) : null
}

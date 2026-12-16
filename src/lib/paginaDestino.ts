/**
 * (V21) La página del destino: pide al servidor las actividades de el operador y los hoteles (POST /api/destino-pagina, server/paginaDestino.js) y las guarda en memoria por destino.
 */
import { MONEDA_BASE, precioEnVista } from './moneda'
import { pedirConReintentos } from './pedirConReintentos'
import { esFresco, guardar, leerGuardado } from './guardadoEnElMovil'
export interface ActividadDeDestino {
  id: string
  nombre: string
  foto: string | null
  /** Sobre 10. (V104b) `null` en las entradas que no traen nota ni opiniones: no se inventan. */
  nota: number | null
  opiniones: number | null
  duracion: string | null
  desde: number | null
  gratis: boolean
  url: string
  /** (V45 §5) Solo en `todas`: de qué tipo es (para los filtros de la página de todas). */
  categoria?: CategoriaDeActividad
}
export type CategoriaDeActividad = 'excursion' | 'free_tour' | 'actividad' | 'entrada'
export interface HotelDeDestino {
  id: string
  nombre: string
  zona: string
  nota: number
  opiniones: number
  nota_de: string | null
  foto: string | null
  foto_pequena?: string | null
  /** El enlace de afiliado de Stay22, tal cual. */
  enlace: string
}
export interface PaginaDeDestino {
  actividades: ActividadDeDestino[]
  /** (V105c) «Excursiones y actividades» de RESERVAS: su carrusel, sin entradas ni Free Tour. */
  excursiones: ActividadDeDestino[]
  /** (V45 §5; V105c) Lo que abre [Ver todas] de RESERVAS: el carrusel primero y en su orden, y luego el resto (sin entradas ni Free Tour). */
  todas: ActividadDeDestino[]
  hoteles: HotelDeDestino[]
}

/**
 * (V104f) La página del destino (actividades y alojamientos) al momento y siempre. Son datos del servidor que casi no cambian (se leen de archivos, sin base de datos), así que:
 *   · se guardan en el móvil: al abrir la página del destino salen en el primer cuadro, aunque no haya red;
 *   · se piden por adelantado (`precargarPaginaDeDestino`, al abrir el viaje), no al abrir la página;
 *   · si falla, reintenta con espera creciente (2, 6, 20 y 60 s; solo con la app a la vista) y para: la próxima vez que se abra la página vuelve a probar.
 * CADA CUÁNTO: una vez por destino cada 12 horas por móvil (más los reintentos si falla). CUÁNTO BAJA: unos 10-25 KB por destino (`/api/destino-pagina`, estática, sin consultas a Supabase).
 */
const memoria = new Map<string, PaginaDeDestino>()
const enVuelo = new Map<string, Promise<PaginaDeDestino | null>>()
const TTL_MS = 12 * 60 * 60 * 1000
// (V105c) `pagina2`: lo guardado antes no traía las excursiones de RESERVAS.
const claveDeGuardado = (clave: string) => `pagina2:${clave}`

export const paginaEnMemoria = (destino: string): PaginaDeDestino | null => {
  const clave = destino.trim().toLowerCase()
  const ya = memoria.get(clave)
  if (ya) return ya
  // Lo guardado en el móvil (de cualquier edad: mejor eso que nada mientras llega lo nuevo).
  const g = leerGuardado<PaginaDeDestino>(claveDeGuardado(clave))
  if (g?.d && Array.isArray(g.d.actividades)) {
    memoria.set(clave, g.d)
    return g.d
  }
  return null
}

/** Pide la página del destino (con reintentos); `null` si no se ha podido tras todos los intentos. Lo fresco guardado en el móvil no se vuelve a pedir. */
export function pedirPaginaConReintentos(destino: string): Promise<PaginaDeDestino | null> {
  const clave = destino.trim().toLowerCase()
  const ya = enVuelo.get(clave)
  if (ya) return ya
  const g = leerGuardado<PaginaDeDestino>(claveDeGuardado(clave))
  if (g?.d && esFresco(g, TTL_MS)) {
    memoria.set(clave, g.d)
    return Promise.resolve(g.d)
  }
  const p = pedirConReintentos<PaginaDeDestino>(async () => {
    const r = await fetch('/api/destino-pagina', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ destination: destino }) })
    if (!r.ok) return { ok: false, reintentar: true }
    const j = (await r.json()) as { ok?: boolean; actividades?: ActividadDeDestino[]; excursiones?: ActividadDeDestino[]; todas?: ActividadDeDestino[]; hoteles?: HotelDeDestino[] }
    if (!j.ok) return { ok: false, reintentar: true }
    return { ok: true, valor: { actividades: j.actividades ?? [], excursiones: j.excursiones ?? [], todas: j.todas ?? [], hoteles: j.hoteles ?? [] } }
  })
    .then((pagina) => {
      if (pagina) {
        memoria.set(clave, pagina)
        guardar(claveDeGuardado(clave), pagina)
      }
      return pagina ?? paginaEnMemoria(destino)
    })
    .finally(() => enVuelo.delete(clave))
  enVuelo.set(clave, p)
  return p
}

/** Como siempre para quien la usa: nunca falla; sin datos devuelve la página vacía. */
export async function pedirPaginaDeDestino(destino: string): Promise<PaginaDeDestino> {
  return (await pedirPaginaConReintentos(destino)) ?? { actividades: [], excursiones: [], todas: [], hoteles: [] }
}

/** Pide ya la página de estos destinos (al abrir el viaje), sin esperar a que se abra ninguna. */
export function precargarPaginaDeDestino(destinos: string[]): void {
  for (const d of destinos) if (d) void pedirPaginaConReintentos(d)
}

/** Pura: «9,1», «4.812 opiniones», «Gratis» / «≈ 2.150 MXN · 100 €» (V56: el precio «desde» pasa por `precioEnVista`, como el resto de precios de la app; Civitatis lo da en euros). */
export const notaTexto = (n: number): string => n.toLocaleString('es-ES', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
export const opinionesTexto = (n: number): string => `${String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.')} opiniones`
export const desdeTexto = (a: Pick<ActividadDeDestino, 'gratis' | 'desde'>): string | null => (a.gratis ? 'Gratis' : a.desde != null ? precioEnVista({ amount: Math.round(a.desde), currency: MONEDA_BASE }) : null)

/**
 * Pura: el enlace de Stay22 del hotel con las fechas y las personas del viaje (Stay22 las pasa a Booking: `checkin`, `checkout` y `adults` llegan como `checkin`, `checkout` y `group_adults`), para que Booking abra ya con ellas.
 * Sin fechas, el enlace tal cual. `personas` solo si se sabe (solo = 1, pareja = 2).
 */
export function enlaceDeHotel(enlace: string, viaje: { entrada?: string | null; salida?: string | null; personas?: number | null }): string {
  const q = new URLSearchParams()
  if (viaje.entrada && viaje.salida && viaje.salida > viaje.entrada) {
    q.set('checkin', viaje.entrada)
    q.set('checkout', viaje.salida)
  }
  if (viaje.personas && viaje.personas > 0 && q.has('checkin')) q.set('adults', String(viaje.personas))
  const resto = q.toString()
  return resto ? `${enlace}${enlace.includes('?') ? '&' : '?'}${resto}` : enlace
}

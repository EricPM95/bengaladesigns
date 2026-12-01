import { kmTotales, METAS_VUELTA, textoDeKm, viajesDeLaVuelta, VUELTA_COMPLETA_KM } from '../../shared/logros/kilometros.js'

/**
 * (V86i; Design «Logro Vuelta Mundo», LV1 y LV2) «LA VUELTA AL MUNDO» AL CERRAR EL VIAJE: sale SIEMPRE que el viaje suma km (aunque sean 500), justo antes del Resumen del viaje.
 * Aquí está la cuenta, pura (sin pantalla, sin reloj, sin Supabase): dado el total de ANTES y lo que suma el viaje, qué se ve en cada instante de la animación (la medalla de la meta, «+2.450 km», el total, el % y la barra).
 *   · La barra sube DESDE el total de antes HASTA el nuevo: primer viaje de 0 a 500; segundo, de 1.500 a 2.000.
 *   · Si cruza una meta, la medalla nueva sustituye a la vieja con un destello y la barra vuelve a empezar hacia la siguiente meta.
 *   · Pasada la primera vuelta completa el % pasa a «vueltas al mundo» y las metas siguientes van de media en media vuelta (60.113 km «Vuelta y media», 80.150 km «Dos vueltas al mundo»): solo se ENSEÑAN; el logro de verdad tiene las 5 metas de siempre.
 */
export interface MetaDeLaVuelta {
  km: number
  nombre: string
}
const MEDIA_VUELTA = VUELTA_COMPLETA_KM / 2
const PALABRAS = ['', 'Una', 'Dos', 'Tres', 'Cuatro', 'Cinco', 'Seis', 'Siete', 'Ocho', 'Nueve', 'Diez']
/** Las metas de la barra: las 5 del logro y, pasadas, una cada media vuelta. */
export function metaDe(km: number): MetaDeLaVuelta {
  const h = Math.round(km / MEDIA_VUELTA)
  const v = Math.floor(h / 2)
  const palabra = (n: number) => PALABRAS[n] ?? String(n)
  return { km: Math.round(h * MEDIA_VUELTA), nombre: h % 2 === 0 ? `${palabra(v)} vueltas al mundo` : `${v === 1 ? 'Vuelta' : `${palabra(v)} vueltas`} y media` }
}
/** Las metas ya pasadas con `km` (las 5 del logro y después, cada media vuelta), de la primera a la última. */
export function metasPasadas(km: number): MetaDeLaVuelta[] {
  const base = (METAS_VUELTA as MetaDeLaVuelta[]).filter((m) => km >= m.km)
  const extra: MetaDeLaVuelta[] = []
  for (let h = 3; h * MEDIA_VUELTA <= km + 1e-6; h++) extra.push(metaDe(h * MEDIA_VUELTA))
  return [...base, ...extra]
}
/** La siguiente meta por llegar con `km` (siempre hay una: pasada la quinta, la media vuelta siguiente). */
export function metaSiguiente(km: number): MetaDeLaVuelta {
  const m = (METAS_VUELTA as MetaDeLaVuelta[]).find((x) => km < x.km)
  if (m) return m
  const h = Math.floor(km / MEDIA_VUELTA + 1e-9) + 1
  return metaDe(h * MEDIA_VUELTA)
}
/** El km de la meta pasada justo antes (0 si ninguna): donde empieza la barra. */
export const metaAnterior = (km: number): number => {
  const p = metasPasadas(km)
  return p.length ? p[p.length - 1]!.km : 0
}
/** «Has dado el 25 % de la vuelta» o, pasada la primera vuelta, «1,5 vueltas al mundo». */
export function textoDeLaVuelta(km: number): string {
  if (km >= VUELTA_COMPLETA_KM) return `${(km / VUELTA_COMPLETA_KM).toFixed(1).replace('.', ',')} vueltas al mundo`
  return `Has dado el ${Math.round((km / VUELTA_COMPLETA_KM) * 100)} % de la vuelta`
}

export interface CierreDeLaVuelta {
  antes: number
  suma: number
  despues: number
  /** La meta en la que estaba antes y en la que está después (null = ninguna aún). */
  metaAntes: MetaDeLaVuelta | null
  metaDespues: MetaDeLaVuelta | null
  /** ¿Con este viaje se llega a una meta nueva? Si sí, la más alta que cruza. */
  cruza: MetaDeLaVuelta | null
}
export function cierreDeLaVuelta(antes: number, suma: number): CierreDeLaVuelta {
  const a = Math.max(0, antes)
  const despues = a + Math.max(0, suma)
  const pa = metasPasadas(a)
  const pd = metasPasadas(despues)
  return { antes: a, suma: Math.max(0, suma), despues, metaAntes: pa[pa.length - 1] ?? null, metaDespues: pd[pd.length - 1] ?? null, cruza: pd.length > pa.length ? pd[pd.length - 1]! : null }
}

/** Los tiempos de la animación (segundos), los de Design: los km suben de 1,4 a 6 s (con suavizado), [Seguir] sale a los 6,3 s. */
export const TIEMPOS_DE_LA_VUELTA = { empiezaKm: 1.4, duraKm: 4.6, seguir: 6.3, fin: 7 } as const
const ease = (x: number) => 1 - Math.pow(1 - x, 3)
const tope = (x: number) => Math.min(1, Math.max(0, x))

export interface VistaDeLaVuelta {
  /** Los km sumados que se enseñan (de 0 a la suma) y el total que se enseña (de antes a después). */
  sumaN: number
  totalN: number
  /** El texto del %, la barra (0 a 100) y los km de sus dos extremos. */
  pct: string
  barra: number
  desde: number
  hasta: number
  /** La línea de debajo («Siguiente meta: 10.000 km · Un cuarto de vuelta al mundo»). */
  linea: string
  /** La medalla que se ve: la vieja se apaga y la nueva entra (0 a 1 cada una); `nueva` solo existe si se cruza una meta. */
  vieja: MetaDeLaVuelta | null
  nueva: MetaDeLaVuelta | null
  opacidadVieja: number
  opacidadNueva: number
  destello: number
  /** Cuánto del cruce ha pasado (0 a 1). */
  post: number
}
/** Lo que se ve en el instante `t` (segundos). Pura. */
export function vistaEnElInstante(c: CierreDeLaVuelta, t: number): VistaDeLaVuelta {
  const T = TIEMPOS_DE_LA_VUELTA
  const e = ease(tope((t - T.empiezaKm) / T.duraKm))
  const total = c.antes + c.suma * e
  const cruzado = c.cruza !== null && total >= c.cruza.km
  const fracCruce = c.cruza && c.suma > 0 ? (c.cruza.km - c.antes) / c.suma : 1
  const eCruce = 1 - Math.pow(1 - tope(fracCruce), 1 / 3)
  const tCruce = T.empiezaKm + eCruce * T.duraKm
  const post = cruzado ? tope((t - tCruce) / 0.9) : 0
  const destello = cruzado ? (t - tCruce < 0.2 ? tope((t - tCruce) / 0.2) : tope(1 - (t - tCruce - 0.2) / 1.1)) : 0
  // La barra: antes de cruzar, de la meta anterior a la siguiente; al cruzar se queda llena un momento y vuelve a empezar hacia la siguiente.
  const previaAlCruce = metaAnterior(c.antes)
  const objetivo = metaSiguiente(c.antes)
  let desde = previaAlCruce
  let hasta = objetivo.km
  let barra = ((total - desde) / (hasta - desde)) * 100
  let objetivoDeLinea = objetivo
  if (cruzado) {
    const nuevoDesde = c.cruza!.km
    const sig = metaSiguiente(c.cruza!.km)
    if (post < 0.55) {
      barra = 100
    } else {
      desde = nuevoDesde
      hasta = sig.km
      barra = ((total - desde) / (hasta - desde)) * 100
      objetivoDeLinea = sig
    }
  }
  const vieja = c.metaAntes
  const nueva = c.cruza
  const mostrandoNueva = cruzado && post > 0
  return {
    sumaN: c.suma * e,
    totalN: total,
    pct: textoDeLaVuelta(total),
    barra: tope(barra / 100) * 100,
    desde,
    hasta,
    linea: `Siguiente meta: ${textoDeKm(objetivoDeLinea.km)} km · ${objetivoDeLinea.nombre}`,
    vieja,
    nueva,
    opacidadVieja: mostrandoNueva ? 1 - post : 1,
    opacidadNueva: mostrandoNueva ? post : 0,
    destello,
    post,
  }
}

/**
 * Los km de ANTES y lo que SUMA el viaje `tripId` al cerrarlo (con la misma cuenta que `useLaVuelta` y el servidor: viajes acabados, en línea recta). `viajes`: los viajes del dispositivo { id, route, cerrado }.
 * `antes` = los km SIN este viaje; el viaje se cuenta como cerrado (la persona lo acaba de cerrar o salió su resumen). Si el viaje no suma nada (0 km, sin origen o sin fechas), null: va directo al Resumen del viaje. Pura.
 */
export function kmAlCerrar(viajes: { id: string; route: unknown; cerrado?: boolean }[], tripId: string, hoyIso: string): { antes: number; suma: number } | null {
  const sin = kmTotales(viajesDeLaVuelta(viajes.filter((v) => v.id !== tripId), hoyIso)) as number
  const con = kmTotales(viajesDeLaVuelta(viajes.map((v) => (v.id === tripId ? { ...v, cerrado: true } : v)), hoyIso)) as number
  const suma = con - sin
  return suma > 0 ? { antes: sin, suma } : null
}

/** La «etapa» de la medalla de una meta (1 a 10): la primera meta es la 1, la quinta la 5, y pasada la primera vuelta una más cada media vuelta (la «Vuelta y media» es la 6). Es el `stage` de la pieza de Design «Medalla Destino». */
export const etapaDeLaMeta = (km: number): number => Math.min(10, Math.max(1, metasPasadas(km).length))

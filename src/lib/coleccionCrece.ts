/**
 * (V110d, Eric, 20-dic; Design «Resumenes» D1 y D2) «¡TU COLECCIÓN CRECE!»: las filas de la pantalla de logros de viajero del final del viaje. Funciones puras (sin pantalla, sin reloj, sin Supabase).
 *  · Una fila por cada logro de viajero «de contar» que avanza en este viaje (la manda el servidor, `/api/logros/coleccion-crece`, con los escalones REALES de `data/logros/viajero.json`).
 *  · La vuelta al mundo va siempre (si el viaje suma km) y sus números salen de la MISMA cuenta de km de siempre (`shared/logros/kilometros.js`, vía `kmAlCerrar`): solo las idas.
 */
import { METAS_VUELTA, VUELTA_COMPLETA_KM } from '../../shared/logros/kilometros.js'

/** Lo que manda el servidor por cada logro que avanza. */
export interface FilaDelServidor {
  id: string
  antes: number
  despues: number
  nombre_nuevo: string | null
  medalla: { n: number; nombre: string } | null
  primera: { n: number; nombre: string } | null
  nueva: boolean
  siguiente: { n: number; nombre: string } | null
}

/** Una fila ya lista para pintar. */
export interface FilaDeColeccion {
  clave: string
  /** La medalla: el id del logro y su escalón (la actual; si aún no hay, la primera, apagada). */
  logro: string
  escalon: number | null
  bloqueado: boolean
  titulo: string
  linea: string
  /** La barra, de 0 a 100: de dónde sube y hasta dónde. */
  desde: number
  hasta: number
  /** ¿Gana medalla nueva con este viaje? (sale el sello «NUEVO»). */
  nueva: boolean
  vuelta?: boolean
}

const tope = (x: number) => Math.max(0, Math.min(100, x))

/** El título: «Tu país nº 1: Italia» si entra uno solo y se sabe cuál; si no, «Capitales: ya son 5». */
export function tituloDeFila(f: Pick<FilaDelServidor, 'id' | 'despues' | 'nombre_nuevo' | 'antes'>, nueva?: boolean): string {
  // (V111f §5) Sin medalla nueva (RES_D2) o sin que suba nada: solo tu marca de ahora, «Países: 3».
  const SIN_MEDALLA: Record<string, string> = { paises: 'Países', destinos: 'Destinos', capitales: 'Capitales' }
  const solo = f.despues - f.antes === 1
  // (V112b, Eric) Entra UN país o destino nuevo y se sabe cuál, aunque no gane medalla: «Tu país nº 2: Francia» (con el nombre), nunca «Países: 2».
  if (nueva === false && SIN_MEDALLA[f.id] && !(solo && f.nombre_nuevo && (f.id === 'paises' || f.id === 'destinos'))) return `${SIN_MEDALLA[f.id]}: ${f.despues}`
  if (f.id === 'paises') return solo && f.nombre_nuevo ? `Tu país nº ${f.despues}: ${f.nombre_nuevo}` : `Países: ya son ${f.despues}`
  if (f.id === 'destinos') return solo && f.nombre_nuevo ? `Tu destino nº ${f.despues}: ${f.nombre_nuevo}` : `Destinos: ya son ${f.despues}`
  if (f.id === 'viajes') return solo ? `Tu viaje nº ${f.despues}` : `Viajes: ya son ${f.despues}`
  if (f.id === 'capitales') return `Capitales: ya son ${f.despues}`
  if (f.id === 'patrimonios') return `Patrimonios: ya son ${f.despues}`
  if (f.id === 'maravillas') return `Maravillas: ya son ${f.despues}`
  return `${f.id}: ya son ${f.despues}`
}

export function filasDeColeccion(filas: FilaDelServidor[] | null | undefined): FilaDeColeccion[] {
  return (filas ?? []).map((f) => {
    const sig = f.siguiente
    const m = f.medalla ?? f.primera
    return {
      clave: f.id,
      logro: f.id,
      escalon: m ? m.n : null,
      bloqueado: !f.medalla,
      titulo: tituloDeFila(f, f.nueva),
      linea: !sig ? 'Todas las medallas conseguidas' : f.despues <= f.antes ? `${sig.n - f.despues} más para ${sig.nombre}` : `${f.despues} de ${sig.n} para ${sig.nombre}`,
      desde: sig ? tope((f.antes / sig.n) * 100) : 100,
      hasta: sig ? tope((f.despues / sig.n) * 100) : 100,
      nueva: f.nueva,
    }
  })
}

/** «3 %», o «0,4 %» si es menos de uno. */
export function textoDePorcentaje(pct: number): string {
  if (pct >= 1) return `${Math.round(pct)} %`
  return `${(Math.round(pct * 10) / 10).toFixed(1).replace('.', ',')} %`
}

/** Las metas ya pasadas y la siguiente con `km` (la misma cuenta que `cierreDeLaVuelta` de `vueltaDelViaje.ts`, sin traerla: aquí todo es puro). Pasada la última, la propia última. */
const metaDe = (km: number) => {
  const metas = METAS_VUELTA as { km: number; nombre: string }[]
  const pasadas = metas.filter((m) => km >= m.km)
  return { actual: pasadas[pasadas.length - 1] ?? null, siguiente: metas.find((m) => km < m.km) ?? metas[metas.length - 1]! }
}

/** La fila de la vuelta al mundo: su emblema actual, la barra subiendo y «+3 % en este viaje · 7 % del total». Sin km este viaje, null. */
export function filaDeLaVuelta(km: { antes: number; suma: number } | null): FilaDeColeccion | null {
  if (!km || !(km.suma > 0)) return null
  const antes = Math.max(0, km.antes)
  const despues = antes + km.suma
  const a = metaDe(antes)
  const d = metaDe(despues)
  const cruza = d.actual !== null && d.actual.km !== a.actual?.km
  const meta = d.actual ?? (METAS_VUELTA as { km: number }[])[0]!
  const sig = d.siguiente
  const desde = cruza ? 0 : (antes / sig.km) * 100
  return {
    clave: 'vuelta_al_mundo',
    logro: 'vuelta_al_mundo',
    escalon: meta.km,
    bloqueado: false, // el emblema de la vuelta al mundo siempre se ve (Design); sin meta aún, el de la primera
    titulo: 'La vuelta al mundo',
    linea: `+${textoDePorcentaje((km.suma / VUELTA_COMPLETA_KM) * 100)} en este viaje · ${textoDePorcentaje((despues / VUELTA_COMPLETA_KM) * 100)} del total`,
    desde: tope(desde),
    hasta: tope((despues / sig.km) * 100),
    nueva: cruza,
    vuelta: true,
  }
}

/** La marca de «esta pantalla ya salió» de un viaje (en el móvil). */
export const claveColeccionVista = (viaje: string) => `trazo:coleccion-crece:${viaje}`

/**
 * (V111j) «Tu primer día»: los textos de la medalla de un logro de este viaje (país, destino, capital) son EXACTAMENTE los de «¡Tu colección crece!» (`tituloDeFila` + `linea` de `filasDeColeccion`),
 * para que la app diga siempre lo mismo. Título («Tu país nº 1», «Capitales: ya son 2»), el nombre debajo («Italia», «Roma») y la línea («2 de 5 para Ruta de capitales»; ya conseguida: el nombre de la medalla).
 */
export interface FilaDePrimerDia {
  id: string
  antes: number
  despues: number
  sub: string
  medalla: { n: number; nombre: string } | null
  primera: { n: number; nombre: string } | null
  siguiente: { n: number; nombre: string } | null
  propio?: boolean
}
export function textosDeFilaDePrimerDia(f: FilaDePrimerDia): { titulo: string; sub: string; linea: string; escalon: number | null; bloqueado: boolean } {
  if (f.id === 'viajero_nacional') return { titulo: 'Turista en tu país', sub: f.sub, linea: 'Tu primer destino en tu país', escalon: 1, bloqueado: false }
  const titulo = f.id === 'capitales'
    ? tituloDeFila({ id: f.id, antes: f.antes, despues: f.despues, nombre_nuevo: null })
    : tituloDeFila({ id: f.id, antes: f.antes, despues: f.despues, nombre_nuevo: f.sub }).split(': ')[0]!
  const m = f.medalla ?? f.primera
  const [fila] = filasDeColeccion([{ id: f.id, antes: f.antes, despues: f.despues, nombre_nuevo: f.sub, medalla: f.medalla, primera: f.primera, nueva: Boolean(f.medalla), siguiente: f.siguiente }])
  // Con medalla ya ganada con este viaje: su nombre; sin ella: «2 de 5» (lo que llevarás de lo que hace falta para la primera).
  const linea = f.medalla ? f.medalla.nombre : f.primera ? `${f.despues} de ${f.primera.n}` : fila?.linea ?? ''
  return { titulo, sub: f.sub, linea, escalon: m ? m.n : null, bloqueado: !f.medalla }
}

/**
 * (V113m) «HASTA N RECOMPENSAS TE ESPERAN»: las cuentas puras de la pantalla (sin React ni red, para probarlas). Los números los da el servidor (`estado.esperan`, `recompensasQueEsperan` en `server/logros/vistas.js`:
 * de la ruta del viaje y de lo ganado; nada inventado). Aquí solo se eligen las fichas que se enseñan: como mucho 3 y una cuarta oscura «+N más» con el resto; con pocas, solo las que hay.
 */
/** Una vez por viaje (en el móvil): la marca de que la pantalla ya salió. */
export const claveRecompensasVista = (viaje: string): string => `trazo:recompensas:visto:${viaje}`

export interface Esperan {
  gemas: number
  emblemas: number
  colecciones: number
  dorados: number
  maravillas: number
  patrimonios: number
  total: number
}

export type TipoDeFicha = 'gemas' | 'emblemas' | 'colecciones' | 'dorados' | 'maravillas' | 'patrimonios'
/** Orden de importancia: lo primero que se enseña. */
export const ORDEN_DE_FICHAS: readonly TipoDeFicha[] = ['gemas', 'emblemas', 'colecciones', 'dorados', 'maravillas', 'patrimonios']

const TEXTOS: Record<TipoDeFicha, [string, string]> = {
  gemas: ['gema', 'gemas'],
  emblemas: ['emblema oculto', 'emblemas ocultos'],
  colecciones: ['colección', 'colecciones'],
  dorados: ['Dorado', 'Dorados'],
  maravillas: ['maravilla', 'maravillas'],
  patrimonios: ['Patrimonio', 'Patrimonios'],
}
export const textoDeFicha = (t: TipoDeFicha, n: number): string => TEXTOS[t][n === 1 ? 0 : 1]

export interface FichasDe {
  fichas: { tipo: TipoDeFicha; n: number; texto: string }[]
  /** Lo que queda fuera de las 3 fichas (0 = sin cuarta ficha oscura). */
  mas: number
}

/** Las fichas de la pantalla: las 3 primeras con algo y, si hay más tipos, la cuarta oscura con la suma del resto. */
export function fichasDeRecompensas(e: Esperan): FichasDe {
  const conAlgo = ORDEN_DE_FICHAS.filter((t) => (e[t] ?? 0) > 0)
  const fichas = conAlgo.slice(0, 3).map((tipo) => ({ tipo, n: e[tipo], texto: textoDeFicha(tipo, e[tipo]) }))
  const mas = conAlgo.slice(3).reduce((s, t) => s + e[t], 0)
  return { fichas, mas }
}

/** Los textos: «Hasta 30 recompensas te esperan» / «Hasta 1 recompensa te espera». */
export const tituloDeRecompensas = (n: number): { antes: string; n: string; despues: string } => ({ antes: 'Hasta', n: String(n), despues: n === 1 ? 'recompensa te espera' : 'recompensas te esperan' })
export const textoDeDias = (dias: number): string => `Tienes ${dias} ${dias === 1 ? 'día' : 'días'}`

/** ¿Hay pantalla? Con algo por ganar y, fuera del «Modo viajes de prueba», con días por delante (`dias` null = sin plazo). */
export function hayRecompensas(e: Esperan | null | undefined, dias: number | null, sinPlazo: boolean): e is Esperan {
  return Boolean(e && e.total > 0 && (sinPlazo || (dias !== null && dias >= 1)))
}

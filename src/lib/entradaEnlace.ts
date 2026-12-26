import type { StopEntrada } from './types'
import { buildActivitySearchUrl } from './affiliateLinks'

/**
 * A DÓNDE LLEVA EL BOTÓN DE UNA ENTRADA. Si hay entrada, siempre hay botón (V124c, Eric; cambia la V28):
 *   1. la página EXACTA de esa actividad en Civitatis (la de la API o la de los datos): con nuestro aid y la campaña al abrirla;
 *   2. si no, la web OFICIAL de entradas del sitio (`oficial`), SIN aid: «Comprar en la web oficial» (V107d);
 *   3. si tampoco, la búsqueda de ESE SITIO en Civitatis (si allí ya no está, ofrece otras).
 */
export interface EnlaceDeCompra {
  url: string
  /** La web oficial del sitio (no es Civitatis: sin aid). */
  oficial: boolean
}

export function enlaceDeCompraDeEntrada(entrada: Pick<StopEntrada, 'nombre' | 'url' | 'civitatis' | 'oficial'>, destino: string, sitio: string | null = null): EnlaceDeCompra {
  const civitatis = entrada.civitatis?.url ?? entrada.url
  if (civitatis) return { url: civitatis, oficial: false }
  if (entrada.oficial) return { url: entrada.oficial, oficial: true }
  return { url: buildActivitySearchUrl(`${sitio ?? entrada.nombre} ${destino}`), oficial: false }
}

/** El texto del botón: «Ver horas y reservar» (Civitatis) o «Comprar en la web oficial» (V107d; antes «Entradas en la web oficial»). */
export const textoDelBotonDeEntrada = (enlace: EnlaceDeCompra | null, porDefecto: string): string => (enlace?.oficial ? 'Comprar en la web oficial' : porDefecto)

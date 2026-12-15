import { urlDeTarjeta, urlMiniatura } from './miniatura'

/**
 * (V93c §6b) QUÉ IMÁGENES SE PINTAN EN LA FOTO GRANDE DE UNA PARADA, de abajo arriba. Puro, para probarlo sin navegador.
 *  · Con una foto propia: la miniatura (4-7 KB, casi siempre ya guardada porque «Tu día» la pide), encima la de tarjeta (25-100 KB) y encima la grande (150 KB-1 MB): con poca cobertura se ve el sitio desde el principio.
 *  · La que falla se quita; las demás se quedan. Sin ninguna de la guardada, la que diga el servidor (`otra`). Sin ninguna, lista vacía: el degradado.
 */
export function capasDeLaFoto(foto: string, otra: string, rotas: string[]): string[] {
  const sirve = (url: string | null | undefined): url is string => Boolean(url) && !rotas.includes(url as string)
  const de = (url: string) => [urlMiniatura(url), urlDeTarjeta(url), url].filter(sirve)
  const guardada = foto ? de(foto) : []
  // La miniatura sola es muy pequeña: si es lo único que queda, antes se prueba la del servidor.
  const buena = guardada.some((u) => u !== urlMiniatura(foto))
  const nueva = !buena && otra && otra !== foto ? de(otra) : []
  return [...new Set([...guardada, ...nueva])]
}

/** ¿Hay que preguntar al servidor por otra? Solo cuando ni la grande ni la de tarjeta de la guardada cargan. */
export function hayQuePedirOtra(foto: string, rotas: string[]): boolean {
  return Boolean(foto) && rotas.includes(foto) && rotas.includes(urlDeTarjeta(foto) ?? foto)
}

/**
 * (V104b) ¿Son la misma foto? Sin la versión (`?v=`), con la grande, la de tarjeta (`_p`) y la miniatura (`mini/…webp`) del mismo archivo contando como una. La ficha de una parada enseña la MISMA foto que su
 * tarjeta: si lo que devuelve el servidor es otra cosa distinta de la que lleva la tarjeta, la ficha usa la de la tarjeta.
 */
export function mismaFoto(a: string | null | undefined, b: string | null | undefined): boolean {
  if (!a || !b) return false
  const base = (u: string) => u.replace(/\?.*$/, '').replace(/_p\.jpg$/, '.jpg').replace('/mini/', '/').replace(/\.webp$/, '.jpg')
  return base(a) === base(b)
}

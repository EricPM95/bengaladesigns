/**
 * El código de afiliado de Civitatis, en un solo sitio para todos los destinos (Tanda 6o): cualquier enlace de Civitatis (entradas, excursiones, Free Tour,
 * búsquedas) sale con `aid=5206`, lo lleve ya o no, y si trae otro `aid` se cambia por el nuestro. Los enlaces que no son de Civitatis no se tocan.
 * Lo usa la app justo antes de seguir un enlace (CampaignLinks y openTicketShop) y lo recorre la prueba de la 6o.
 */
import { DESTINOS_CIVITATIS } from './civitatisDestinos.js'

export const CIVITATIS_AID = '5206'
/** El campo de campaña cuando no hay viaje (V106e §10). Con viaje, el código del viaje: `jutrip-XXXXX` (los viajes de antes siguen con `app-XXXXX`). */
export const CAMPAIGN_SIN_VIAJE = 'jutrip'
/** Los códigos de campaña que valen: `jutrip-XXXXX` (nuevos), `app-XXXXX` (viajes ya creados) y `v-XXXXX`. Una sola copia: la usan el servidor y la app. */
export const CAMPAIGN_PATTERN = /^(jutrip|app|v)-[A-Z0-9]{5}$/

/** (V117a) Desde dónde se reserva: es el `cmp` del enlace (`jutrip_ficha`, `jutrip_dias`…), para saber qué funciona. */
export const ORIGENES_DE_RESERVA = ['ficha', 'dias', 'reservas', 'entradas', 'explorar', 'hoy']
/** Los `cmp` que puede traer una venta con esta forma. */
export const ORIGEN_PATTERN = /^jutrip_(ficha|dias|reservas|entradas|explorar|hoy)$/

/** (V117a) El mercado (idioma de la web) según el país del viajero. La app está en español: sin país o país que no se conoce, `es`. */
export function mercadoDePais(iso) {
  const pais = String(iso ?? '').toUpperCase()
  if (pais === 'MX') return 'mx'
  if (pais === 'AR') return 'ar'
  if (pais === 'BR') return 'br'
  if (pais === 'PT') return 'pt'
  if (pais === 'IT') return 'it'
  if (['US', 'GB', 'IE', 'CA', 'AU', 'NZ'].includes(pais)) return 'en'
  return 'es'
}

/**
 * La dirección en la web de su mercado. `mx` y `ar` usan las mismas direcciones que España; en `en`, `it`, `pt` y `br` las páginas de cada actividad tienen otro nombre (la de España puesta en inglés
 * abre un listado, no la actividad), así que solo se traduce la PÁGINA DEL DESTINO (`/es/roma/` → `/en/rome/`) y lo demás se queda en la de España.
 */
function enSuMercado(parsed, mercado) {
  if (!mercado || mercado === 'es' || !parsed.pathname.startsWith('/es/')) return
  if (mercado === 'mx' || mercado === 'ar') {
    parsed.pathname = `/${mercado}/${parsed.pathname.slice(4)}`
    return
  }
  const trozo = parsed.pathname.slice(4).replace(/\/$/, '')
  const destino = DESTINOS_CIVITATIS.find((d) => d.es === trozo)
  if (destino?.[mercado]) parsed.pathname = `/${mercado}/${destino[mercado]}/`
}

const ES_FECHA = /^\d{4}-\d{2}-\d{2}$/

/**
 * (V117a, respuesta de Civitatis del 23-dic) EL ENLACE QUE SIGUE EL VIAJERO: `aid=5206`, `cmp=jutrip_<origen>` (siempre), las fechas `fromDate`/`toDate` y la web de su mercado.
 * Una búsqueda cuyo texto es el nombre de un destino («roma») va a la página del destino. No se precarga ni la hora ni la sesión. Lo que no es de Civitatis vuelve igual.
 * @param {string} url
 * @param {{ origen?: string | null, desde?: string | null, hasta?: string | null, mercado?: string | null }} [options]
 */
export function enlaceDeReserva(url, { origen = null, desde = null, hasta = null, mercado = 'es' } = {}) {
  if (!url || !isCivitatisUrl(url)) return url
  const parsed = new URL(url)
  if (parsed.pathname === '/es/buscar') {
    const q = (parsed.searchParams.get('q') ?? '').trim().toLowerCase()
    const destino = DESTINOS_CIVITATIS.find((d) => d.es === q)
    if (destino) {
      parsed.pathname = `/es/${destino.es}/`
      parsed.searchParams.delete('q')
    }
  }
  enSuMercado(parsed, mercado)
  parsed.searchParams.set('aid', CIVITATIS_AID)
  parsed.searchParams.set('cmp', ORIGENES_DE_RESERVA.includes(origen) ? `jutrip_${origen}` : CAMPAIGN_SIN_VIAJE)
  if (ES_FECHA.test(desde ?? '') && ES_FECHA.test(hasta ?? '')) {
    parsed.searchParams.set('fromDate', desde)
    parsed.searchParams.set('toDate', hasta)
  } else {
    parsed.searchParams.delete('fromDate')
    parsed.searchParams.delete('toDate')
  }
  return parsed.toString()
}

/** El buscador de Civitatis para una búsqueda (`pompeya desde roma`): ya con el `aid`. Es de donde salen los enlaces de «Reservar» de entradas y excursiones. */
export function civitatisSearchUrl(query) {
  return stampCivitatis(`https://www.civitatis.com/es/buscar?q=${encodeURIComponent(query)}`)
}

/** ¿Es un enlace de Civitatis (civitatis.com o un subdominio)? */
export function isCivitatisUrl(url) {
  try {
    return /(^|\.)civitatis\.com$/.test(new URL(url).hostname)
  } catch {
    return false
  }
}

/**
 * El enlace con `aid` y, si hay, el código de campaña del viaje. Lo que no es de Civitatis (o no es un enlace) vuelve igual.
 * @param {string} url
 * @param {{ campaignParam?: string, campaignCode?: string | null }} [options]
 */
export function stampCivitatis(url, { campaignParam = 'cmp', campaignCode = null } = {}) {
  if (!url || !isCivitatisUrl(url)) return url
  const parsed = new URL(url)
  parsed.searchParams.set('aid', CIVITATIS_AID)
  // (V106e §10) Toda venta de la web de reservas sale marcada como JUTRIP: con viaje, su código (`jutrip-8F3K2`); sin viaje, `cmp=jutrip`. Un código que el enlace ya trae no se pisa.
  if (campaignCode) parsed.searchParams.set(campaignParam, campaignCode)
  else if (!parsed.searchParams.get(campaignParam)) parsed.searchParams.set(campaignParam, CAMPAIGN_SIN_VIAJE)
  return parsed.toString()
}

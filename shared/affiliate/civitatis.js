/**
 * El código de afiliado de Civitatis, en un solo sitio para todos los destinos (Tanda 6o): cualquier enlace de Civitatis (entradas, excursiones, Free Tour,
 * búsquedas) sale con `aid=5206`, lo lleve ya o no, y si trae otro `aid` se cambia por el nuestro. Los enlaces que no son de Civitatis no se tocan.
 * Lo usa la app justo antes de seguir un enlace (CampaignLinks y openTicketShop) y lo recorre la prueba de la 6o.
 */
export const CIVITATIS_AID = '5206'
/** El campo de campaña cuando no hay viaje (V106e §10). Con viaje, el código del viaje: `jutrip-XXXXX` (los viajes de antes siguen con `app-XXXXX`). */
export const CAMPAIGN_SIN_VIAJE = 'jutrip'
/** Los códigos de campaña que valen: `jutrip-XXXXX` (nuevos), `app-XXXXX` (viajes ya creados) y `v-XXXXX`. Una sola copia: la usan el servidor y la app. */
export const CAMPAIGN_PATTERN = /^(jutrip|app|v)-[A-Z0-9]{5}$/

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

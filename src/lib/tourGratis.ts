/**
 * (V119a §5) Un free tour, o cualquier tour gratis, no lleva precio: ni campo en su hoja, ni fila en sus datos, ni línea en el presupuesto (la propina, quien quiera, como gasto suyo en la cartera).
 * Pura: se reconoce por el nombre («Free Tour», «tour gratis») o porque la actividad llega como «Gratis». Un precio 0 no vale: en los datos es «no se sabe».
 */
const NOMBRE_DE_TOUR_GRATIS = /\bfree[\s-]?(walking[\s-]?)?tour\b|\btour\s+(a pie\s+)?(gratis|gratuito)\b|\bvisita guiada gratu?i(ta|s)\b/i

export function esTourGratis(r: { refId?: string | null; name?: string | null; excursion?: { title?: string | null; priceLabel?: string | null } | null; excursionData?: { title?: string | null; priceLabel?: string | null } | null }): boolean {
  const e = r.excursion ?? r.excursionData
  if (e?.priceLabel?.trim().toLowerCase() === 'gratis') return true
  return [r.refId, r.name, e?.title].some((t) => Boolean(t) && NOMBRE_DE_TOUR_GRATIS.test(t as string))
}

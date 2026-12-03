/**
 * (V94a, guía §2.1 y §2.3) ¿ESTE DESTINO YA ESTABA EN EL PASAPORTE? Se mira en los viajes que ya están en memoria (los de «Mis viajes»): otro viaje al mismo destino que ya ha acabado.
 * `null` = no se sabe (la lista no está cargada): entonces no se dice «un destino más para tu pasaporte». Sin consultas nuevas.
 */
interface ViajeConocido {
  id: string
  route?: { destination?: string; answers?: { dateRange?: { start?: string; end?: string } | null } } | null
}

const norm = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()

export function destinoRepetido(viajes: ViajeConocido[] | null | undefined, viajeActual: string | null, destino: string, hoyIso: string = new Date().toISOString().slice(0, 10)): boolean | null {
  if (!viajes) return null
  return viajes.some((t) => t.id !== viajeActual && norm(t.route?.destination ?? '') === norm(destino) && Boolean(t.route?.answers?.dateRange?.end) && (t.route?.answers?.dateRange?.end as string) < hoyIso)
}

/** (V126b §1 y §3) Reserva y tarjeta de embarque, sin líos: los textos y las cuentas. Puro (sin React ni imports). */
export const TITULO_RESERVA_ANADIDA = 'Ya hemos añadido los datos de tu reserva'
export const GRIS_RESERVA_ANADIDA = 'Cuando hagas el check-in, sube tus tarjetas de embarque.'
export const TITULO_ES_LA_RESERVA = 'Esto es la reserva, no la tarjeta de embarque'
export const GRIS_ES_LA_RESERVA = 'La tarjeta te la da la aerolínea al hacer el check-in, normalmente 24 h antes.'
/** (V127a §4) La misma regla al revés: en la reserva no entra una tarjeta. */
export const TITULO_ES_UNA_TARJETA = 'Esto es una tarjeta de embarque, no la reserva'
export const GRIS_ES_UNA_TARJETA = 'Súbela en Tarjetas de embarque.'
export const LINEA_CHECKIN = 'Súbelas cuando hagas el check-in, normalmente 24 h antes.'
export const LINEA_UN_SOLO_ARCHIVO = 'Cada uno puede subir la suya, o súbelas todas en un archivo y las repartimos.'

/** «Súbelas cuando hagas el check-in…» sale solo si falta alguna tarjeta y queda más de 1 día para el vuelo. */
export function tocaLineaDelCheckin(vuelo: string | null | undefined, hoy: string, puestas: number, total: number): boolean {
  if (!vuelo || puestas >= total) return false
  return (Date.parse(`${vuelo}T12:00:00Z`) - Date.parse(`${hoy}T12:00:00Z`)) / 86_400_000 > 1
}

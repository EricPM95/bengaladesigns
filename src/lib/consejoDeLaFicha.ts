/**
 * (V103g) La etiqueta de la tarjeta del consejo de la ficha: «Nuestro consejo»; «El mejor momento» SOLO si el consejo habla de la hora o del momento de ir («a primera hora», «al atardecer», «de noche», «el primer turno»…).
 * Mira el texto que de verdad se enseña (puede cambiar según el día y la hora de la ruta), así que vale igual para todos los destinos. Pura.
 */
const HABLA_DEL_MOMENTO = /primera hora|última hora|\btemprano\b|primer turno|\batardecer\b|anochec|al caer la (tarde|noche|luz)|\bde noche\b|por la (mañana|tarde|noche)|a mediodía|puesta de sol|\bamanecer\b|mejor momento|a esta hora/i

export function etiquetaDelConsejo(texto: string): 'El mejor momento' | 'Nuestro consejo' {
  return HABLA_DEL_MOMENTO.test(texto) ? 'El mejor momento' : 'Nuestro consejo'
}

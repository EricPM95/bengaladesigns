/**
 * (V86b) EL COLOR DE CADA PAÍS, UNA SOLA TABLA para todos los mapas: el mapa plano del pasaporte, el globo de la tarjeta «Mi pasaporte» y la bola de «La vuelta al mundo». Los colores son los de Design (PM2).
 * Cada país lleva el color de SU LUGAR en la lista de países visitados del pasaporte (el primero, el primer color…): así los países visitados nunca se repiten de color (hasta 10) y es el mismo en todos los mapas.
 * Un país que no está en esa lista (por ejemplo, el de un viaje que aún no tiene su página) recibe un color que sale solo de su código, siempre el mismo.
 */
export const COLORES_DE_PAIS = ['#E8913A', '#4FA66A', '#6C8EC9', '#E0B341', '#C86A7C', '#D87A5A', '#7DB7A8', '#9B86C9', '#C9A24A', '#5BA7B5']

/** `visitados`: los códigos (iso) de los países visitados, SIN repetir y en el orden del pasaporte. */
export function colorDePais(iso: string, visitados?: readonly string[]): string {
  const code = String(iso).toLowerCase()
  const lugar = visitados ? visitados.findIndex((v) => String(v).toLowerCase() === code) : -1
  if (lugar >= 0) return COLORES_DE_PAIS[lugar % COLORES_DE_PAIS.length]
  let h = 0
  for (const ch of code) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  return COLORES_DE_PAIS[h % COLORES_DE_PAIS.length]
}

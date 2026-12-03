/**
 * (V94a, guía §3.3) «Pide la cacio e pepe o la carbonara»: solo con el dato de qué pedir del restaurante (`what_to_order`: una lista de platos). Los dos primeros, sin los paréntesis.
 * Lo que no es una lista de platos (una descripción de la cocina o un precio: así vienen los restaurantes de Lanzarote) no se convierte en «Pide…»: sin dato, solo los minutos.
 */
export function platosParaPedir(texto: string | null | undefined): string | null {
  const t = (texto ?? '').trim()
  if (!t || /€|precio/i.test(t) || t[0] !== t[0].toUpperCase()) return null
  const limpio = t.replace(/\s*\([^)]*\)/g, '').split(':')[0]
  const platos = limpio.split(',').map((x) => x.trim().replace(/\.$/, '')).filter(Boolean).slice(0, 2)
  if (platos.length === 0) return null
  const junto = platos.join(' o ')
  return junto[0].toLowerCase() + junto.slice(1)
}

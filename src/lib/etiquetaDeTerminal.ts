/**
 * (V86 §3) LA TERMINAL, IGUAL EN TODAS PARTES: una sola función para RESERVAS (la caja TERMINAL de «Datos del vuelo») y HOY (las tarjetas de llegada y de vuelta).
 * «1» → «T1» · «t1» → «T1» · «Terminal 2» → «T2» · «4S» → «T4S»  ·  un nombre largo («Terminal Sur», «Norte») se queda como está, sin la palabra «Terminal» delante.
 * Vacío → cadena vacía. Vale igual para todos los destinos y para aeropuertos, estaciones y puertos (en un tren o un ferry el dato es otra cosa y se deja tal cual: solo se llama con aviones).
 */
export function etiquetaDeTerminal(terminal: string | null | undefined): string {
  const t = (terminal ?? '').trim().replace(/^terminal\s*/i, '')
  if (!t) return ''
  if (/^T\d[0-9A-Za-z]?$/i.test(t)) return t.toUpperCase()
  if (/^[0-9A-Za-z]{1,2}$/.test(t)) return `T${t.toUpperCase()}`
  return t
}

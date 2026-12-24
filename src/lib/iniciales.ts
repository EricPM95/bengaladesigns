/** (V120b §3) La letra del círculo de una persona: una; si otra del viaje empieza por la misma, dos («LE» / «LU»). Pura. */
export function inicialEntre(nombre: string | null | undefined, todos: readonly (string | null | undefined)[]): string {
  const limpio = (t: string | null | undefined) => (t ?? '').trim().toLocaleUpperCase('es')
  const mio = limpio(nombre)
  if (!mio) return '·'
  const choca = todos.filter((t) => limpio(t).startsWith(mio[0])).length > 1
  return choca ? mio.slice(0, 2) : mio[0]
}

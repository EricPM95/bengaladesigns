/** (V120b §3) La letra del círculo de una persona: una; si otra del viaje empieza por la misma, dos («LE» / «LU»); (V123f) si con dos siguen iguales, tres («ANA» / «AND»). Pura. */
export function inicialEntre(nombre: string | null | undefined, todos: readonly (string | null | undefined)[]): string {
  const limpio = (t: string | null | undefined) => (t ?? '').trim().toLocaleUpperCase('es')
  const mio = limpio(nombre)
  if (!mio) return '·'
  const choca = todos.filter((t) => limpio(t).startsWith(mio[0])).length > 1
  if (!choca) return mio[0]
  const dos = mio.slice(0, 2)
  return todos.filter((t) => limpio(t).startsWith(dos)).length > 1 ? mio.slice(0, 3) : dos
}

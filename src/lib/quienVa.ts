/**
 * (V120b §3) «¿QUIÉN VA?»: la pregunta, el texto gris y los niños, en un solo sitio para todas las hojas de reserva.
 * «¿Quién va?» solo dice quién va; el dinero lo dice «¿Quién lo ha pagado?» y el precio se reparte entre los ADULTOS que van.
 */
export type CosaReservada = 'vuelo' | 'tren' | 'bus' | 'ferry' | 'alojamiento' | 'coche' | 'entradas' | 'freetour' | 'excursion' | 'seguro' | 'otra'

/** 17 años o menos es «Niño». Sin edad conocida, adulto. */
export const esNino = (p: { edad?: number | null } | null | undefined): boolean => p?.edad != null && p.edad <= 17

export const PREGUNTA_QUIEN_VA: Record<CosaReservada, string> = {
  vuelo: '¿Quién va en este vuelo?',
  tren: '¿Quién va en este tren?',
  bus: '¿Quién va en este autobús?',
  ferry: '¿Quién va en este ferry?',
  alojamiento: '¿Quién se aloja aquí?',
  coche: '¿Quién va en este coche?',
  entradas: '¿Quién va?',
  freetour: '¿Quién va?',
  excursion: '¿Quién va?',
  seguro: '¿A quién cubre?',
  otra: '¿Quién va?',
}

/** El texto gris fijo de debajo (solo en viajes de más de una persona). */
export function ayudaQuienVa(cosa: CosaReservada): string {
  if (cosa === 'seguro') return 'Marca solo a los que lo contratasteis juntos. Si alguien tiene el suyo, no lo marques.'
  if (cosa === 'alojamiento' || cosa === 'coche') return 'Marca solo a los que reservasteis juntos. Si alguien reservó por su cuenta, no lo marques.'
  return 'Marca solo a los que comprasteis juntos. Si alguien se compró su billete por su cuenta, no lo marques.'
}

/** Entre quién se reparte el dinero: los adultos; si solo van niños, quien paga. */
export function repartenEntre(entre: readonly string[], ninos: ReadonlySet<string>, pagan: readonly string[]): string[] {
  const adultos = entre.filter((id) => !ninos.has(id))
  return adultos.length > 0 ? adultos : [...pagan]
}

/**
 * (V129z §3) VOLVER A ENTRAR EN UNA RESERVA: NUNCA SE NOMBRA A QUIEN LEE. Un solo sitio para las frases.
 * Vuelo, tren, autobús, ferry, entradas y excursiones: si la reserva es tuya, «Ya estás otra vez en este vuelo»; si no, «Ya vas en el vuelo de ERIC».
 * Alojamiento y coche: «Ya compartes alojamiento con ERIC», con quien administra el viaje; si quien vuelve administra, con otra persona que vaya.
 */
export interface Cosa {
  /** «el vuelo», «la entrada», «los vuelos». */
  el: string
  /** «este vuelo», «esta entrada», «estos vuelos». */
  este: string
}

export const cosaDe = (nombre: string, femenino = false, plural = false): Cosa => ({
  el: `${plural ? (femenino ? 'las' : 'los') : femenino ? 'la' : 'el'} ${nombre}`,
  este: `${plural ? (femenino ? 'estas' : 'estos') : femenino ? 'esta' : 'este'} ${nombre}`,
})

/** `de` es el nombre (ya en mayúsculas) de quien compró; `esMia`, si la compró quien lee. */
export const yaVasEn = (cosa: Cosa, esMia: boolean, de: string): string => (esMia ? `Ya estás otra vez en ${cosa.este}` : `Ya vas en ${cosa.el} de ${de}`)

/** La persona con quien se comparte: quien administra, si va y no es quien lee; si no, otra de las que van. */
export function conQuienCompartes<P extends { id: string; esAdmin?: boolean }>(gente: readonly P[], van: readonly string[], yoId: string | null): P | undefined {
  const otras = gente.filter((p) => p.id !== yoId)
  return otras.find((p) => p.esAdmin && van.includes(p.id)) ?? otras.find((p) => van.includes(p.id)) ?? otras.find((p) => p.esAdmin)
}

export const yaCompartes = (que: 'alojamiento' | 'coche', nombre: string): string => `Ya compartes ${que} con ${nombre || 'el grupo'}`

import type { BloqueDeSubida } from './subirReserva'
import { mandarAOtroBloque } from './mandarAOtroBloque'

/**
 * (V132a §3) QUÉ ES un papel, mirado en el móvil (GRATIS, sin IA ni servidor) ANTES de guardarlo: la tarjeta de embarque por su código y los PDF por sus palabras.
 * Solo se decide con una ventaja clara; si no, null y el papel se queda donde se subió. Las fotos sin código de avión no se pueden saber. CONSULTAS A SUPABASE: ninguna.
 */
const PALABRAS: [BloqueDeSubida, RegExp, number][] = [
  ['vuelo', /\b(tarjeta de embarque|boarding pass|carta d.imbarco|puerta de embarque|boarding time)\b/g, 3],
  ['vuelo', /\b(vuelos?|flights?|aeropuerto|airport|aerol[ií]nea|airline|vueling|ryanair|iberia|easyjet)\b/g, 1],
  ['alojamiento', /\b(check-?in|check-?out|habitaci[oó]n|room|noches|nights|alojamiento|accommodation)\b/g, 1],
  ['alojamiento', /\b(hotel|hostal|apartamentos?)\b/g, 1],
  ['tren', /\b(trenitalia|italo|renfe|ouigo|iryo|frecciarossa|carrozza|and[eé]n|binario)\b/g, 3],
  ['tren', /\b(tren|train|treno)\b/g, 1],
  ['bus', /\b(autob[uú]s|autocar|flixbus|alsa|pullman)\b/g, 2],
  ['ferry', /\b(ferry|fred\.? ?olsen|naviera|l[ií]neas romero|biosfera express|embarcaci[oó]n)\b/g, 2],
  ['coche', /\b(rent a car|car rental|alquiler de(l)? (coche|veh[ií]culo)|autonoleggio)\b/g, 3],
  ['entrada', /\b(entradas?|biglietto|ingresso|admission|musei|museo|museum|colosseo|coliseo|galleria|galer[ií]a|catacumbas?)\b/g, 1],
  ['excursion', /\b(excursi[oó]n|free tour|visita guiada|guided tour)\b/g, 2],
]

export function claseDelTexto(texto: string): BloqueDeSubida | null {
  const t = texto.toLowerCase().replace(/\s+/g, ' ')
  const puntos = new Map<BloqueDeSubida, number>()
  for (const [clase, re, peso] of PALABRAS) {
    const n = new Set(t.match(re) ?? []).size
    if (n) puntos.set(clase, (puntos.get(clase) ?? 0) + n * peso)
  }
  const orden = [...puntos].sort((a, b) => b[1] - a[1])
  if (orden.length === 0 || orden[0][1] < 2) return null
  if (orden[1] && orden[0][1] - orden[1][1] < 2) return null
  return orden[0][0]
}

const MISMO = (a: BloqueDeSubida, b: BloqueDeSubida) => a === b || (['entrada', 'excursion'].includes(a) && ['entrada', 'excursion'].includes(b))

export async function queEsElPapel(archivo: File): Promise<BloqueDeSubida | null> {
  try {
    const esPdf = archivo.type === 'application/pdf' || /\.pdf$/i.test(archivo.name)
    const { leerCodigosEnElMovil, leerBCBP, textoDelPdf } = await import('./billeteLeer')
    const codigos = await leerCodigosEnElMovil(archivo).catch(() => null)
    const texto = esPdf ? await textoDelPdf(archivo) : ''
    const clase = claseDelTexto(texto)
    // La reserva de un vuelo no es una tarjeta: el código de avión decide «vuelo» en los dos casos.
    if (codigos?.conCodigo && codigos.codigos.some((c) => leerBCBP(c.texto))) return 'vuelo'
    return clase
  } catch {
    return null
  }
}

/** (V133d §2) El bloque de un medio de transporte. */
export const bloqueDeMedio = (mode: string | null | undefined): BloqueDeSubida => (mode === 'tren' || mode === 'bus' || mode === 'ferry' || mode === 'coche' ? mode : 'vuelo')

/** Si el papel es claramente de OTRO bloque, lo manda allí (con el archivo, sin volver a elegirlo), cierra la hoja abierta y devuelve true. «Otra reserva» vale para todo. */
export async function desviarSiNoEsDeAqui(archivo: File, esperado: BloqueDeSubida | 'seguro'): Promise<boolean> {
  if (esperado === 'otra') return false
  const clase = await queEsElPapel(archivo)
  if (!clase || (esperado !== 'seguro' && MISMO(esperado, clase))) return false
  // (V133d §2) Una póliza habla de vuelos y de hoteles: si el papel habla de un seguro, se queda en «Seguro».
  if (esperado === 'seguro') {
    const { textoDelPdf } = await import('./billeteLeer')
    const texto = await textoDelPdf(archivo).catch(() => '')
    if (/seguro de viaje|p[oó]liza|insurance|asegurad[oa]/i.test(texto)) return false
  }
  window.dispatchEvent(new Event('jutrip:cerrar-hoja'))
  mandarAOtroBloque(clase, archivo)
  return true
}

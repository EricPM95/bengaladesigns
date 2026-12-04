/**
 * LOS TEXTOS DEL RESUMEN DEL DÍA Y DEL VIAJE (Tanda 8B5). Funciones puras (sin React) para poder probarlas: siempre empiezan por mayúscula, con el singular y el plural bien puestos.
 */

/** Las filas con número: «1 Pedazo nuevo», «2 Pedazos nuevos». */
export const FILAS: Record<string, [string, string]> = {
  pedazo: ['Gema nueva', 'Gemas nuevas'],
  coleccion: ['Colección completa', 'Colecciones completas'],
  emblema: ['Emblema Oculto', 'Emblemas Ocultos'],
  dorado: ['Dorado encontrado', 'Dorados encontrados'],
  coleccion_dorados: ['Colección oculta', 'Colecciones ocultas'],
  pais: ['País nuevo', 'Países nuevos'],
  destino_nuevo: ['Destino nuevo', 'Destinos nuevos'],
  continente: ['Continente nuevo', 'Continentes nuevos'],
  maravilla: ['Maravilla del mundo', 'Maravillas del mundo'],
  patrimonio: ['Patrimonio de la Humanidad', 'Patrimonios de la Humanidad'],
  viajero: ['Logro de viajero', 'Logros de viajero'],
}
export const ORDEN_FILAS = ['pedazo', 'coleccion', 'emblema', 'dorado', 'coleccion_dorados', 'pais', 'destino_nuevo', 'continente', 'maravilla', 'patrimonio', 'viajero']

export const fila = (clave: string, n: number): string => FILAS[clave]?.[n === 1 ? 0 : 1] ?? ''

/** «El Vaticano» → «del Vaticano»; «Roma» → «de Roma». */
const DE = (nombre: string): string => (/^el\s/i.test(nombre) ? `del ${nombre.replace(/^el\s/i, '')}` : `de ${nombre}`)
const NOMBRE_SELLO: Record<string, string> = { roma: 'Roma', vaticano: 'El Vaticano' }

/** La fila del sello (sin número): si nace, «Tu medalla de Roma, en bronce» («Tu medalla del Vaticano, en plata»); si solo sube, «Tu medalla sube a oro» (por la mañana, «subió»). */
export function textoDeSello(nace: boolean, selloId: string, grado: string, nombre?: string | null, pasado = false): string {
  // (V84) A la mañana siguiente, en pasado: «Tu medalla subió a oro».
  if (!nace) return pasado ? `Tu medalla subió a ${grado}` : `Tu medalla sube a ${grado}`
  return `Tu medalla ${DE(nombre || NOMBRE_SELLO[selloId] || selloId)}, en ${grado}`
}

/** La línea de abajo del resumen: «Roma aún esconde 9 secretos.» / «…1 secreto.» / «Has encontrado todos los secretos de Roma.». */
export function lineaDeSecretos(ciudad: string, total: number, encontrados: number, antes = false): string | null {
  if (!(total > 0)) return null
  const lugar = ciudad || 'este destino'
  // Antes del viaje (nada encontrado y nada empezado): «Roma esconde 14 secretos», sin «aún».
  if (antes && encontrados === 0) return `${lugar} esconde ${total} ${total === 1 ? 'secreto' : 'secretos'}`
  const quedan = total - encontrados
  if (quedan <= 0) return `Has encontrado todos los secretos de ${lugar}.`
  return `${lugar} aún esconde ${quedan} ${quedan === 1 ? 'secreto' : 'secretos'}.`
}

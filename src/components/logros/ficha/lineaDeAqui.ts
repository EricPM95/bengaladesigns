/**
 * (V103h, Design «Ficha de parada» › «Estás aquí» 1-6) LO QUE DICE LA FILA DEL SITIO DESDE CUYA FICHA SE ABRIÓ UNA COLECCIÓN. Pura (sin React), para probarla. Manda lo primero que sea verdad:
 *   conseguida  · la gema ya la tiene: «✓ Conseguida el sábado 19 de diciembre».
 *   despues     · el viaje ya pasó: «Para la próxima vez».
 *   sin_pase    · sin pase (salvo que su día sea el día de prueba): candado y «Gánala con el Pase Roma».
 *   sin_ruta    · no está en la ruta (o su día ya pasó): «Añádelo a tu ruta para ganarla» y [+ Añadir].
 *   hoy         · es de hoy: «Ganas esta gema hoy». NUNCA «hoy» si no lo es.
 *   otro_dia    · otro día del viaje: «La ganas el sábado 19».
 */
export type TipoDeAqui = 'conseguida' | 'despues' | 'sin_pase' | 'sin_ruta' | 'hoy' | 'otro_dia'

export interface LineaDeAqui {
  tipo: TipoDeAqui
  texto: string
}

const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
const dia = (f: string | null | undefined): Date | null => (f && /^\d{4}-\d{2}-\d{2}/.test(f) ? new Date(`${f.slice(0, 10)}T12:00:00Z`) : null)

export interface SitioDeAqui {
  visto: boolean
  fecha?: string | null
  en_ruta?: boolean
  dia?: { fecha: string | null } | null
}

export function lineaDeAqui(s: SitioDeAqui, { hoy, fin, sinPase, fechaDePrueba, ciudad }: { hoy: string; /** El último día del viaje (null = sin viaje). */ fin: string | null; sinPase: boolean; fechaDePrueba: string | null; ciudad: string }): LineaDeAqui {
  if (s.visto) {
    const d = dia(s.fecha)
    return { tipo: 'conseguida', texto: d ? `✓ Conseguida el ${DIAS[d.getUTCDay()]} ${d.getUTCDate()} de ${MESES[d.getUTCMonth()]}` : '✓ Conseguida' }
  }
  if (fin && hoy > fin) return { tipo: 'despues', texto: 'Para la próxima vez' }
  const suDia = s.dia?.fecha ? s.dia.fecha.slice(0, 10) : null
  // Un día de la ruta que ya pasó sin ver el sitio ya no es «tu ruta».
  const enRuta = Boolean(s.en_ruta && (!suDia || suDia >= hoy))
  if (sinPase && !(enRuta && suDia && suDia === fechaDePrueba)) return { tipo: 'sin_pase', texto: `Gánala con el Pase ${ciudad}` }
  if (!enRuta) return { tipo: 'sin_ruta', texto: 'Añádelo a tu ruta para ganarla' }
  if (suDia === hoy) return { tipo: 'hoy', texto: 'Ganas esta gema hoy' }
  const d = dia(suDia)
  return { tipo: 'otro_dia', texto: d ? `La ganas el ${DIAS[d.getUTCDay()]} ${d.getUTCDate()}` : 'Está en tu ruta' }
}

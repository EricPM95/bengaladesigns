import type { HorarioDeParada } from './horarioDeParada'

/**
 * (V103k) La línea naranja de la tarjeta de una parada en DÍAS, SOLO con pase (Design «Cabecera del día», caso E). Solo dos textos:
 *   · «Cerrado ese día»: el sitio no abre en todo el día;
 *   · «Puede que llegues con el sitio cerrado»: solo si AUN CON MARGEN se llegaría claramente después de la última entrada o del cierre (o en mitad del cierre de mediodía). La hora de llegada es estimada: ante la duda, no se avisa.
 * Función pura: sin red. Desaparece sola en cuanto la parada cabe (se vuelve a calcular al pintar).
 */
export const CERRADO_ESE_DIA = 'Cerrado ese día'
export const LLEGAS_CERRADO = 'Puede que llegues con el sitio cerrado'
/** El margen: se avisa solo si llegando esta media hora antes de lo calculado seguiría cerrado. */
export const MARGEN_DE_LLEGADA_MIN = 30

const aMin = (hhmm: string | null | undefined): number | null => {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(hhmm ?? '').trim())
  return m ? Number(m[1]) * 60 + Number(m[2]) : null
}

export function lineaDeCierre(horario: HorarioDeParada | null | undefined, cerradaEseDia: boolean, llegadaMin: number | null | undefined): string | null {
  if (cerradaEseDia || horario?.cerrado) return CERRADO_ESE_DIA
  if (llegadaMin == null || !horario || horario.luz) return null
  const tramos = horario.tramos.map((t) => ({ abre: aMin(t.abre), cierra: aMin(t.cierra) }))
  // Sin horas claras (o un cierre pasada la medianoche) no se avisa.
  if (tramos.length === 0 || tramos.some((t) => t.abre == null || t.cierra == null || t.cierra <= t.abre)) return null
  const seguro = tramos as { abre: number; cierra: number }[]
  const pronto = llegadaMin - MARGEN_DE_LLEGADA_MIN
  const limite = aMin(horario.ultimaEntrada) ?? seguro[seguro.length - 1].cierra
  if (pronto > limite) return LLEGAS_CERRADO
  const enElHueco = seguro.some((t, i) => i + 1 < seguro.length && pronto > t.cierra && llegadaMin + MARGEN_DE_LLEGADA_MIN < seguro[i + 1].abre)
  return enElHueco ? LLEGAS_CERRADO : null
}

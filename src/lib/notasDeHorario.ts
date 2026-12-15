/**
 * (V104f, Design «Horario de la ficha») Las notas de debajo de la caja del horario, de los DATOS de la ficha de cada sitio (`schedule.closed`, `schedule.free_days`, `schedule.notes`):
 * «Fechas cerrado» (rojo), «Entrada gratis» (verde) y «Bueno saber» (azul). Sin dato no sale (nunca se inventa). Vale para todos los destinos.
 */
import type { NotaDeHorario } from '../components/route/dayDetail/FichaPiezas'

const MESES: Record<string, string> = { ene: 'enero', feb: 'febrero', mar: 'marzo', abr: 'abril', may: 'mayo', jun: 'junio', jul: 'julio', ago: 'agosto', sep: 'septiembre', sept: 'septiembre', oct: 'octubre', nov: 'noviembre', dic: 'diciembre' }

/** «25 dic» → «25 de diciembre»; lo que no es una fecha corta («Primer domingo de cada mes») se queda tal cual. */
export function fechaEnPalabras(texto: string): string {
  return texto.trim().replace(/^(\d{1,2})\s+([a-záéíóú]{3,4})\.?$/i, (todo, dia: string, mes: string) => (MESES[mes.toLowerCase()] ? `${dia} de ${MESES[mes.toLowerCase()]}` : todo))
}

/** «25 de diciembre y 1 de enero»; con tres o más, «a, b y c». */
export function listaEnPalabras(lista: readonly string[]): string {
  const partes = lista.map(fechaEnPalabras).filter(Boolean)
  return partes.length > 1 ? `${partes.slice(0, -1).join(', ')} y ${partes.at(-1)}` : (partes[0] ?? '')
}

export function notasDeHorario(schedule: { closed?: string[]; free_days?: string[]; notes?: string } | null | undefined): NotaDeHorario[] {
  if (!schedule) return []
  const notas: NotaDeHorario[] = []
  if (schedule.closed?.length) notas.push({ tipo: 'cerrado', texto: listaEnPalabras(schedule.closed) })
  if (schedule.free_days?.length) notas.push({ tipo: 'gratis', texto: listaEnPalabras(schedule.free_days) })
  if (schedule.notes?.trim()) notas.push({ tipo: 'saber', texto: schedule.notes.trim() })
  return notas
}

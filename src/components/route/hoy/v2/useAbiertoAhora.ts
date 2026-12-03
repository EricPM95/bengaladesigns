import { useAbiertoSiempre, useHorarioDeParadas } from '../../../../lib/horarioDeParada'

const minutos = (t: string) => Number(t.split(':')[0]) * 60 + Number(t.split(':')[1])

/** (V94a) ¿Está abierto ahora un sitio? «Abierto» pide al menos media hora por delante; «desconocido» es que los datos no lo dicen. Sin consultas nuevas. */
export function useAbiertoAhora(destino: string, dateIso: string | null): (nombre: string, ahoraMin: number) => 'abierto' | 'cerrado' | 'desconocido' {
  const horarioDe = useHorarioDeParadas(destino, dateIso)
  const abiertoSiempre = useAbiertoSiempre(destino)
  return (nombre, ahoraMin) => {
    const h = horarioDe({ name: nombre })
    if (!h) return abiertoSiempre({ name: nombre }) ? 'abierto' : 'desconocido'
    return !h.cerrado && h.tramos.some((t) => ahoraMin >= minutos(t.abre) && ahoraMin <= minutos(t.cierra) - 30) ? 'abierto' : 'cerrado'
  }
}

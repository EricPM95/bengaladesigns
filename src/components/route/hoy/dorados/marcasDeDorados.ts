/** (V95a) Lo que el móvil recuerda de los Dorados: los escondidos HOY (la cruz; otro día vuelven), los ya encontrados desde este móvil (mientras el servidor se entera) y los sonidos que ya sonaron. */
const lee = (k: string): string[] => {
  try {
    const l = JSON.parse(window.localStorage.getItem(k) ?? '[]')
    return Array.isArray(l) ? l : []
  } catch {
    return []
  }
}
const guarda = (k: string, l: string[]) => {
  try {
    window.localStorage.setItem(k, JSON.stringify(l))
  } catch {
    /* sin almacenamiento: dura lo que la pantalla */
  }
}
const claveHoy = (viaje: string, fecha: string) => `trazo:dorado:escondidos:${viaje}:${fecha}`
const claveHallados = (viaje: string) => `trazo:dorado:hallados:${viaje}`

export const escondidosHoy = (viaje: string, fecha: string) => lee(claveHoy(viaje, fecha))
export const esconderDorado = (viaje: string, fecha: string, id: string) => guarda(claveHoy(viaje, fecha), [...new Set([...escondidosHoy(viaje, fecha), id])])
export const recuperarDorado = (viaje: string, fecha: string, id: string) => guarda(claveHoy(viaje, fecha), escondidosHoy(viaje, fecha).filter((x) => x !== id))
export const doradosHallados = (viaje: string) => lee(claveHallados(viaje))
export const apuntarHallado = (viaje: string, id: string) => guarda(claveHallados(viaje), [...new Set([...doradosHallados(viaje), id])])

/** (V95b) Los Dorados que YA HAN AVISADO (ha salido su tarjeta): el mapa de logros pinta su círculo hasta que se encuentran. Se guarda en el móvil, por destino, con los metros de la última vez (el círculo se estrecha). */
export interface DoradoAvisado {
  id: string
  lat: number
  lng: number
  metros: number
}
const claveAvisados = (destino: string) => `trazo:dorado:avisados:${destino}`
export function doradosAvisados(destino: string): DoradoAvisado[] {
  return (lee(claveAvisados(destino)) as unknown as DoradoAvisado[]).filter((x) => x && Number.isFinite(x.lat) && Number.isFinite(x.lng) && Number.isFinite(x.metros))
}
export function apuntarAvisado(destino: string, a: DoradoAvisado): void {
  guarda(claveAvisados(destino), [...doradosAvisados(destino).filter((x) => x.id !== a.id), a] as unknown as string[])
}

/** Un sonido, una sola vez por clave y solo con la app a la vista. `sonido` null: solo se apunta. */
export function sonarUnaVez(clave: string, sonido: (() => void) | null): void {
  if (typeof document === 'undefined' || document.visibilityState !== 'visible') return
  const k = `trazo:dorado:sonado:${clave}`
  try {
    if (window.localStorage.getItem(k) === '1') return
    window.localStorage.setItem(k, '1')
  } catch {
    return
  }
  sonido?.()
}

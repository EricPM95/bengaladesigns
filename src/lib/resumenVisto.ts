import { llamar } from './logros'

/**
 * (V94b, guía §1.16b) La app ha enseñado un resumen (el del día o el del viaje): se lo dice al servidor para que la notificación de ese resumen ya no salga.
 * CADA CUÁNTO: una vez por resumen visto y móvil (se apunta en el móvil). CUÁNTO BAJA: menos de 0,1 KB (`{ok}`); el servidor lee 1 o 2 filas de una columna y guarda una marca.
 * Si falla (sin cobertura), se vuelve a intentar la próxima vez que se abra.
 */
export function anotarResumenVisto(tripId: string | null | undefined, que: 'dia' | 'viaje' | 'libro', fecha: string | null = null): void {
  if (!tripId || (que === 'dia' && !fecha)) return
  const clave = `trazo:resumen-visto:${tripId}:${que}${fecha ? `:${fecha}` : ''}`
  try {
    if (localStorage.getItem(clave)) return
  } catch {
    /* sin almacén, se manda igual */
  }
  void llamar<{ ok: boolean }>('/api/avisos-viaje/visto', { cuerpo: { tripId, que, fecha } }).then((r) => {
    if (!r?.ok) return
    try {
      localStorage.setItem(clave, '1')
    } catch {
      /* nada */
    }
  })
}

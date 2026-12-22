import type { Route } from '../../../../lib/types'
import { AvisoDeHoy, D_AVISO, FilaDeAviso, useAvisoCerrado } from './AvisosHoy'

/**
 * (V113i) Lo útil del transporte de un día especial («El 24 de diciembre el bus, el tranvía y el metro paran a las 21:00.»), ARRIBA en HOY ese día. Antes salía dentro de la ventana de fechas
 * especiales al abrir la ruta; ahora esa ventana solo enseña la fecha especial y los cierres. El texto lo da el motor (`transporte` del aviso de esa fecha, de los datos del destino:
 * `destination_config.transporte_festivos`); aquí no se escribe ninguna frase. Fila informativa de siempre (amarilla, `FilaDeAviso`) con su X; cerrada, no vuelve ese día.
 * Cada destino con su transporte: sin dato, no sale (Lanzarote, ahora, no tiene).
 */
export function AvisoDeTransporteHoy({ route, dayId, dateIso }: { route: Route; dayId: string; dateIso: string }) {
  const aviso = (route.dateNotices ?? []).find((notice) => notice.transporte && (notice.dateIso ?? '').slice(0, 10) === dateIso)
  const [cerrado, cerrar] = useAvisoCerrado(`${dayId}:${dateIso}`, 'transporte-festivo')
  if (!aviso?.transporte || cerrado) return null
  return (
    <AvisoDeHoy id="transporte-festivo" prio={5.5}>
      <FilaDeAviso tono="amarillo" icono={D_AVISO.reloj} titulo={aviso.transporte} cruz onIrse={cerrar} datos={{ 'data-hoy-aviso-transporte': '1' }} />
    </AvisoDeHoy>
  )
}

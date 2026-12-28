import { useRouteStore } from '../../../store/useRouteStore'
import { enlaceComoLlegarAlojamiento } from '../../../lib/direccionAlojamiento'
import { Icono } from '../../ui/Icono'
import { CirculoMarmol } from '../../ui/marmol'
import { D_FILAS } from './FilasDeDatos'

/**
 * (V129e §3 y §4; Design «Tu coche · en el mapa», 4) Una fila de la lista de una reserva con un sitio: el rótulo en gris, el sitio en negrita debajo y, a la derecha, «cómo llegar» en un círculo de mármol.
 * La usan el coche (recogida y devolución) y el alojamiento (dirección). Sin consultas: el enlace abre los mapas del móvil.
 */
export function FilaConComoLlegar({ clave, rotulo, lugar, punto, modo = 'transit', sinRaya = false }: { clave: string; rotulo: string; lugar: string; punto?: { lat: number; lng: number } | null; modo?: 'transit' | 'driving'; sinRaya?: boolean }) {
  const ciudad = useRouteStore((s) => s.route?.destination ?? null)
  const enlace = enlaceComoLlegarAlojamiento(lugar, ciudad, punto, modo)
  return (
    <div className="flex items-center gap-2.5 py-2.5" data-fila-fina={clave} data-billete-fila={clave} data-fila-como-llegar={clave} style={{ borderTop: sinRaya ? undefined : '1px dotted rgba(181,138,46,.35)' }}>
      <span aria-hidden="true" className="flex h-5 w-5 flex-none items-center justify-center" style={{ color: '#B58A2E' }}>
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          <path d={D_FILAS.estacion} />
        </svg>
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span style={{ font: "500 13px/1.3 'Geist'", color: '#6F6A60' }}>{rotulo}</span>
        <span className="[overflow-wrap:anywhere]" style={{ font: "700 14.5px/1.3 'Geist'", color: '#1C2230' }} {...(clave === 'direccion' ? { 'data-direccion-tarjeta': '' } : {})}>
          {lugar}
        </span>
      </span>
      {enlace && (
        <a href={enlace} target="_blank" rel="noopener noreferrer" aria-label={`Cómo llegar: ${lugar}`} data-como-llegar={clave} className="zona-toque flex-none">
          <CirculoMarmol>
            <Icono nombre="comoIr" size={17} />
          </CirculoMarmol>
        </a>
      )}
    </div>
  )
}

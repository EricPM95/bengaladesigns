import { enlaceComoLlegarAlojamiento } from '../../../lib/direccionAlojamiento'
import type { Estacion } from '../../../lib/estacionDeSalida'
import { Icono } from '../../ui/Icono'
import { ESTILO_ICONO_MARMOL } from '../../ui/marmol'

/**
 * (V132d §3) «Cómo llegar» a la estación (o el puerto) de salida, junto a su nombre: el mismo círculo de mármol con `comoIr` de `FilaConComoLlegar`, más pequeño para caber en la línea del billete.
 * Sin consultas: el enlace abre los mapas del móvil.
 */
export function ComoLlegarEstacion({ estacion }: { estacion: Estacion | null }) {
  const enlace = estacion ? enlaceComoLlegarAlojamiento(estacion.lugar, estacion.ciudad) : null
  if (!estacion || !enlace) return null
  return (
    <a href={enlace} target="_blank" rel="noopener noreferrer" aria-label={`Cómo llegar: ${estacion.lugar}`} data-como-llegar="estacion" className="zona-toque flex h-7 w-7 flex-none items-center justify-center rounded-full" style={ESTILO_ICONO_MARMOL}>
      <Icono nombre="comoIr" size={14} />
    </a>
  )
}

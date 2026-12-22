import { abrirAvisoPase } from '../../lib/avisoPase'
import { usePasePintable } from '../../lib/pago'
import { CandadoRedondo, LineaConPase, useDestinoDelPase } from './Candado'

/**
 * (V113p; Design «Tu vuelo, con más datos» D) EL AVISO DEL PASE DE «LLEGADA Y VUELTA»: una línea fina con su candado, con el fondo transparente de Design, lo ÚLTIMO del bloque (debajo del billete de la vuelta).
 * «Con el Pase Roma adaptamos tu primer y tu último día a tus vuelos, para que tengas una buena experiencia de viaje.» Solo sin pase (con pase, o sin saberlo todavía, no se pinta). Ya NO va dentro de la hoja «Tu vuelo».
 * El nombre del pase es el del destino del viaje (nunca escrito a mano). Al tocarla se abre el aviso pequeño del pase. Sin consultas.
 */
export function AvisoDelPaseEnBloque() {
  const estado = usePasePintable()
  const destino = useDestinoDelPase()
  if (estado !== 'sin') return null
  return (
    <button
      type="button"
      onClick={() => abrirAvisoPase('vuelo', { destino: destino || undefined })}
      data-aviso-pase-bloque="llegada"
      data-linea-pase="llegada-bloque"
      className="mx-3.5 mb-3.5 flex items-center gap-3 rounded-[16px] px-3 py-2.5 text-left"
      style={{ width: 'calc(100% - 28px)', background: 'rgba(28,34,48,.04)', border: '1px solid rgba(28,34,48,.08)' }}
    >
      <CandadoRedondo diametro={26} datos="aviso-pase-bloque" />
      <span className="min-w-0 flex-1" style={{ font: "400 13.5px/1.4 'Geist'", color: 'rgba(28,34,48,.7)' }}>
        <LineaConPase sobre="claro" texto="Con el {pase} adaptamos tu primer y tu último día a tus vuelos, para que tengas una buena experiencia de viaje." destino={destino} />
      </span>
    </button>
  )
}

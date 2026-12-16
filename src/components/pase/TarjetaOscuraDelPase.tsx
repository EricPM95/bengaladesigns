import { abrirAvisoPase } from '../../lib/avisoPase'
import { usePasePintable } from '../../lib/pago'
import { AZUL_PASE, SOMBRA_PASE, CandadoRedondo, LineaConPase, useDestinoDelPase } from './Candado'

/**
 * (V105a; Design «Hoja alojamiento» A y «Vuelo con escala» A) LA TARJETA OSCURA DEL PASE dentro de una hoja: el candado en su círculo y UNA frase seguida, con «Pase Roma» en oro. UNA pieza para «Tu alojamiento» y «Tu vuelo».
 * Solo a quien no tiene el pase (con pase, o mientras no se sabe, no se pinta). Al tocarla se abre la página del pase. Sin consultas (0 KB).
 */
export function TarjetaOscuraDelPase({ texto, datos, clave }: { /** La frase, con `{pase}` donde va «Pase Roma». */ texto: string; datos: string; /** Qué se ha tocado, para el pase. */ clave: string }) {
  const estado = usePasePintable()
  const destino = useDestinoDelPase()
  if (estado !== 'sin') return null
  return (
    <button type="button" onClick={() => abrirAvisoPase(clave)} data-tarjeta-pase={datos} data-linea-pase={datos} className="flex w-full items-center gap-3 rounded-[20px] border-none text-left" style={{ background: AZUL_PASE, boxShadow: SOMBRA_PASE, padding: '13px 14px' }}>
      <CandadoRedondo diametro={30} datos={`tarjeta-${datos}`} />
      <span className="min-w-0 flex-1" style={{ font: "400 14px/1.45 'Geist'", color: 'rgba(251,243,226,.88)' }}>
        <LineaConPase texto={texto} destino={destino} />
      </span>
    </button>
  )
}

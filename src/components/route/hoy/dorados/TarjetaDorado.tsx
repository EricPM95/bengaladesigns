import { textoDeDistancia, puedeBoton } from '../../../../../shared/logros/dorados.js'
import { ICONOS } from '../../../../lib/iconos'
import { SimboloDorado } from '../../../logros/dorados/Escudo'
import { BOTON_ORO } from '../../../ui/botonesOro'
import { ESTILO_TARJETA } from '../../../ui/marmol'

/**
 * (V95a; Design «Dorados de Roma», DR1-DR3; V112c §4, Design «Menos pantallas en HOY», captura 06) LA TARJETA DE UN DORADO QUE ANDA CERCA. Sale ABAJO, como las demás tarjetas pequeñas (`TarjetaDeAbajo`, la pone
 * `DoradoDeHoy`): tarjeta de mármol con el símbolo del destino (el laurel de Roma, el volcán de Lanzarote) a la izquierda, «DORADO 1 DE 5», «Hay un Dorado cerca» y «A 300 m» con la flecha de «Cómo llegar»;
 * a unos 40 m (en coche, menos de 100) debajo sale el botón dorado [¡Lo tengo delante!] (en coche, [¡Lo hemos visto al pasar!]); más lejos, sin botón. Toda ella se toca y abre el mapa con la zona;
 * la cruz pequeña la esconde por hoy. Es solo la pintura: la usan HOY (`CuerpoDeDorado` dentro de la tarjeta de abajo) y el estudio de sonidos (`TarjetaDorado`, con su propio marco).
 */
export const unDoradoDe = (nombreDelConjunto: string) => nombreDelConjunto.replace(/^Dorados\b/, 'Un Dorado')

interface PropsDeCuerpo {
  /** «Dorados de Roma» */
  conjunto: string
  metros: number
  enCoche: boolean
  enviando?: boolean
  /** Cuántos Dorados lleva ya encontrados el viajero y cuántos tiene el destino: «DORADO 1 DE 5» es el siguiente por encontrar. */
  encontrados?: number
  total?: number
  /** El símbolo del destino («laurel», «volcan»). */
  simbolo?: string
  onAbrir: () => void
  onCerrar: () => void
  onDelante: () => void
}

export function CuerpoDeDorado({ conjunto, metros, enCoche, enviando = false, encontrados = 0, total = 5, simbolo = 'laurel', onAbrir, onCerrar, onDelante }: PropsDeCuerpo) {
  const alLado = puedeBoton(metros, enCoche)
  const texto = textoDeDistancia(metros, enCoche)
  const partes = /^A unos ([\d,]+) (m|km)$/.exec(texto)
  const titulo = unDoradoDe(conjunto)
  const n = Math.min(total, encontrados + 1)
  return (
    <div data-dorado-tarjeta={alLado ? 'al-lado' : 'cerca'} data-dorado-texto={texto} className="relative">
      {/* Toda la tarjeta se toca: abre el mapa con la zona. */}
      <button type="button" data-dorado-abrir aria-label={`${titulo}. ${texto}. Buscarlo en el mapa`} onClick={onAbrir} className="absolute inset-0 border-0 bg-transparent p-0" />
      <div className="pointer-events-none relative flex items-center" style={{ gap: 12, padding: `12px 46px ${alLado ? 10 : 14}px 14px` }}>
        <span className="flex flex-none items-center justify-center" style={{ width: 76, height: 76 }}>
          <SimboloDorado simbolo={simbolo} tam={76} encendidos={Math.min(5, encontrados)} />
        </span>
        <span className="flex min-w-0 flex-1 flex-col" style={{ gap: 3 }}>
          <span data-dorado-etiqueta style={{ font: "700 10.5px 'Geist Mono',monospace", letterSpacing: '.16em', color: '#A9782A', textTransform: 'uppercase' }}>Dorado {n} de {total}</span>
          <b style={{ font: "400 23px/1.08 'Instrument Serif',serif", color: '#1C2230', textWrap: 'balance' as never }}>Hay un Dorado cerca</b>
          <span className="flex items-center" style={{ gap: 5, color: 'rgba(28,34,48,.66)', font: "600 13px 'Geist'" }}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={ICONOS.comoIr} /></svg>
            {alLado ? (
              <span>{texto}</span>
            ) : (
              <span>
                A <b data-dorado-metros style={{ font: 'inherit', fontWeight: 700 }}>{partes?.[1]}</b> {partes?.[2]}
              </span>
            )}
          </span>
        </span>
      </div>
      {alLado && (
        <div className="relative" style={{ padding: '0 14px 14px' }}>
          <button type="button" data-dorado-delante disabled={enviando} onClick={onDelante} className="flex w-full items-center justify-center border-0" style={{ ...BOTON_ORO, height: 48, borderRadius: 999, font: "700 15px 'Geist'", opacity: enviando ? 0.7 : 1 }}>
            {enCoche ? '¡Lo hemos visto al pasar!' : '¡Lo tengo delante!'}
          </button>
        </div>
      )}
      <button type="button" data-dorado-cerrar aria-label="Esconder el Dorado por hoy" onClick={onCerrar} className="zona-toque absolute flex items-center justify-center rounded-full border-0 p-0" style={{ right: 8, top: 8, width: 26, height: 26, background: 'rgba(28,34,48,.07)', zIndex: 2 }}>
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#4A3510" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
      </button>
    </div>
  )
}

/** La tarjeta con su propio marco (para el estudio de sonidos, que la enseña suelta sobre un fondo de HOY). */
export function TarjetaDorado(props: PropsDeCuerpo) {
  return (
    <div className="relative flex-none overflow-hidden" style={{ ...ESTILO_TARJETA, borderRadius: 26, color: '#1C2230' }}>
      <CuerpoDeDorado {...props} />
    </div>
  )
}

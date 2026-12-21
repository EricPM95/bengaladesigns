import { Fragment, type CSSProperties } from 'react'
import { abrirPase, usePasePintable } from '../../lib/pago'
import { abrirAvisoPase } from '../../lib/avisoPase'
import { AVISO_PASE_TEXTOS_POR_DESTINO } from '../../lib/avisoPaseTextos'
import { useRouteStore } from '../../store/useRouteStore'
import { DORADO } from '../ui/botonesOro'

/** El candado de Design (`Piezas/Pase Estilo` 01), tal cual: 13 px, trazo de 2,4 en marrón oscuro. */
export function CandadoDeDesign({ size = 13, color = '#4A3510' }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" style={{ flex: 'none' }} aria-hidden="true">
      <path d="M7 11V8a5 5 0 0 1 10 0v3M6 11h12v9H6z" />
    </svg>
  )
}

/** Los colores de lo bloqueado por el pase (Tanda 10N5 §6b, `Piezas/Pase Estilo` 01): azul oscuro con dorado, los mismos en la caja, en las pastillas y en las tarjetas bloqueadas. */
export const AZUL_PASE = 'linear-gradient(135deg,#1C2230,#252F55 60%,#1C2230)'
export const SOMBRA_PASE = 'inset 0 0 0 1.3px rgba(233,199,122,.55),0 10px 18px -12px rgba(14,21,48,.7)'
export const ORO_PASE = DORADO

/** El destino del pase: el del viaje abierto (nunca escrito a mano). */
export function useDestinoDelPase(): string {
  return useRouteStore((s) => s.route?.destination) ?? ''
}

/** «Con el {pase}, …»: el marcador `{pase}` sale en oro y en negrita como «Pase Roma» (el nombre del pase del destino, tal cual el diseño). */
export function LineaConPase({ texto, destino, sobre = 'oscuro' }: { texto: string; destino: string; /** 'claro': sobre fondo claro (la línea en gris de Design: «Pase Roma» en dorado oscuro, subrayado). */ sobre?: 'oscuro' | 'claro' }) {
  const partes = texto.split('{pase}')
  return (
    <>
      {partes.map((p, i) => (
        <Fragment key={i}>
          {i > 0 && <b style={sobre === 'claro' ? { fontWeight: 700, color: '#8E6820', textDecoration: 'underline', textUnderlineOffset: 3 } : { fontWeight: 700, color: '#F3D88F' }}>{destino ? `Pase ${destino}` : 'Pase'}</b>}
          {p}
        </Fragment>
      ))}
    </>
  )
}

/**
 * LA CAJA DE «ESTO LO PIDE EL PASE» DE TODA LA APP (Tanda 10N5 §6b; `Piezas/Pase Estilo` 01, «Dentro de Alojamiento, sin pase»; antes, el candado de la Tanda 10G). Quien no tiene el pase ve lo que el pase le daría,
 * cerrado y con su invitación: una caja pequeña, en azul oscuro con dorado, con el título («¿En qué zona te alojas?»), una línea («Con el **Pase Roma**, adaptamos tu ruta a tu alojamiento.») y el botón dorado
 * pequeño [candado Ver]. Pequeña a propósito: no agobia ni ocupa la pantalla. Al tocarla se abre `abrirPase()` (la película del pase). Es la ÚNICA pieza: RESERVAS, DÍAS, EXPLORAR, el alojamiento y Logros son esta.
 *
 * (Tanda 10N5 §0.2) Mientras no se sabe si hay pase, NO se pinta (ni cerrada ni abierta); al llegar la respuesta se repinta sola. Con pase no sale nunca, ni aunque quien la monta se equivoque.
 */
export function Candado({
  titulo,
  texto,
  boton = 'Ver',
  datos = 'candado',
  className = '',
  destino,
}: {
  titulo: string
  /** La línea, con `{pase}` donde va «Pase Roma» en oro: «Con el {pase}, adaptamos tu ruta a tu alojamiento.» */
  texto: string
  boton?: string
  datos?: string
  className?: string
  /** Solo las capturas y la prueba: el destino a mano (por defecto, el del viaje abierto). */
  destino?: string
}) {
  const estado = usePasePintable()
  const deLaRuta = useDestinoDelPase()
  if (estado !== 'sin') return null
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={abrirPase}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          abrirPase()
        }
      }}
      data-candado={datos}
      data-caja-pase="1"
      className={`relative flex w-full shrink-0 cursor-pointer items-center gap-3 overflow-hidden rounded-[20px] text-left ${className}`}
      style={{ background: AZUL_PASE, boxShadow: SOMBRA_PASE, color: '#FBF3E2', padding: '11px 12px 11px 16px' }}
    >
      <span className="flex min-w-0 flex-1 flex-col" style={{ gap: 1 }}>
        <span style={{ font: "400 20px/1.1 'Instrument Serif',serif" }}>{titulo}</span>
        <span style={{ font: "400 12.5px/1.3 'Geist'", color: 'rgba(251,243,226,.72)' }}>
          <LineaConPase texto={texto} destino={destino ?? deLaRuta} />
        </span>
      </span>
      <span data-caja-pase-ver="1" className="flex flex-none items-center" style={{ height: 34, padding: '0 13px', borderRadius: 12, background: ORO_PASE, color: '#4A3510', gap: 6, font: "700 13px 'Geist'" }}>
        <CandadoDeDesign />
        {boton}
      </span>
      <span aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden" style={{ borderRadius: 'inherit' }}>
        <span className="absolute" style={{ top: '-20%', bottom: '-20%', left: 0, width: '22%', background: 'linear-gradient(90deg,transparent,rgba(255,236,170,.2),transparent)', animation: 'pase-brillo 5.5s ease-in-out infinite' }} />
      </span>
    </div>
  )
}

/**
 * EL CANDADO DEL PASE, SIEMPRE IGUAL (Tanda 10N11 §1; `Piezas/Vuelo Reservas` «¿Dónde te alojas?», `Pase Estilo`, `Recuerdos Ficha`, `Viaje Compartido`):
 * el candado dorado (#F3D88F) sobre un círculo azul oscuro (#1C2230) con un filo dorado (1,5 px #B58A2E).
 * `pequeno` = 22 px (el de las líneas en gris, con el candado de 11); `medio` = 34 px (el de la esquina de un bloque, con el candado de 16).
 * `esquina` lo coloca arriba a la derecha del bloque (el bloque tiene que ser `relative`).
 */
export function CandadoRedondo({ tamano = 'pequeno', diametro, esquina = false, className = '', datos = 'candado-redondo' }: { tamano?: 'pequeno' | 'medio'; /** Un diámetro a medida (20, 22, 26, 30, 34, 54 en Design); el candado de dentro mide la mitad. */ diametro?: number; esquina?: boolean; className?: string; datos?: string }) {
  const medio = tamano === 'medio'
  const d = diametro ?? (medio ? 34 : 22)
  const lado = Math.round(d / 2)
  return (
    <span
      aria-hidden="true"
      data-candado-redondo={tamano}
      data-candado-dato={datos}
      className={className}
      style={{
        width: d,
        height: d,
        flex: 'none',
        borderRadius: '50%',
        background: '#1C2230',
        border: '1.5px solid #B58A2E',
        display: esquina ? 'flex' : 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        boxSizing: 'border-box',
        ...(esquina ? { position: 'absolute', top: -8, right: -6, zIndex: 2 } : {}),
      }}
    >
      <svg width={lado} height={lado} viewBox="0 0 24 24" fill="none" stroke="#F3D88F" strokeWidth={d >= 34 ? 2 : 2.2} strokeLinecap="round" strokeLinejoin="round" style={{ flex: 'none' }}>
        <path d="M7 11V8a5 5 0 0 1 10 0v3M6 11h12v9H6z" />
      </svg>
    </span>
  )
}

/**
 * LA LINEA DEL PASE (Tanda 10N11 §1): la frase en gris de Design con su `CandadoRedondo` pequeño a la izquierda.
 * «Con el {pase} adaptamos tu primer y tu último día a tus vuelos, para que aproveches al máximo tu viaje.» Solo se pinta a quien NO tiene el pase
 * (con pase, fuera: «con el pase, sin frases del pase») y no mientras no se sabe. Al tocarla se abre el aviso pequeño (`abrirAvisoPase(clave)`); con `abreLaLista`, la lista del pase (`abrirPase()`).
 */
export function LineaDelPase({ texto, datos = 'linea-pase', className = '', destino, estilo, clave = 'generico', abreLaLista = false }: { texto: string; /** La clave del aviso pequeño que abre al tocarla (`avisoPaseTextos.ts`): lo bloqueado abre el aviso, no la lista. */ clave?: string; /** (V103d) Al tocarla se abre directamente la lista del pase (la página del destino). */ abreLaLista?: boolean; datos?: string; className?: string; destino?: string; estilo?: CSSProperties }) {
  const estado = usePasePintable()
  const deLaRuta = useDestinoDelPase()
  if (estado !== 'sin') return null
  const abrir = () => (abreLaLista ? abrirPase() : abrirAvisoPase(clave, { destino: destino ?? (deLaRuta || undefined) }))
  // (LZ2a §3) El texto propio del destino (Lanzarote: la zona adapta cada día); Roma y los demás, el de siempre.
  texto = AVISO_PASE_TEXTOS_POR_DESTINO[destino ?? deLaRuta]?.[clave]?.linea2 ?? texto
  return (
    <span
      role="button"
      tabIndex={0}
      onClick={abrir}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          abrir()
        }
      }}
      data-linea-pase={datos}
      className={`zona-toque zt-sin-x cursor-pointer ${className}`}
      // (V106e §11) La línea del pase va SIEMPRE en la tarjeta azul noche con el candado dorado (la de Design «Hoja alojamiento» A), también fuera de RESERVAS.
      style={{ display: 'flex', gap: 12, alignItems: 'center', background: AZUL_PASE, boxShadow: SOMBRA_PASE, borderRadius: 20, padding: '13px 14px', font: "400 14px/1.45 'Geist'", color: 'rgba(251,243,226,.88)', ...estilo }}
    >
      <CandadoRedondo diametro={30} datos={datos} />
      <span style={{ minWidth: 0, flex: 1 }}>
        <LineaConPase texto={texto} destino={destino ?? deLaRuta} />
      </span>
    </span>
  )
}

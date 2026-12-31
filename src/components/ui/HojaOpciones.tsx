import { tituloDeHoja } from './tituloDeHoja'
import { useEffect, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useArrastreParaCerrar } from './Hoja'
import { CruzDeHoja } from './CruzDeHoja'
import { TiradorDeHoja } from './TiradorDeHoja'
import { FONDO_DE_HOJA } from './fondoDeHoja'
import { ESTILO_ICONO_MARMOL } from './marmol'

/**
 * LA HOJA DE OPCIONES, IGUAL EN TODA LA APP (V93a, Eric 2-dic; el aspecto de «Un descanso», Design «Anadir Descanso»; sustituye al de filas grandes con cuadrados de color de la 10N4).
 * Hoja desde abajo con tirador y ✕, el título a la izquierda (y, si hace falta, arriba pequeño qué es). Filas compactas: icono pequeño en su círculo, título en negrita y una línea gris. Dos tipos con el MISMO aspecto:
 *  · SELECTOR (las filas llevan `elegida`): la elegida en azul noche con ✓; el botón dorado abajo, si la hoja confirma.
 *  · MENÚ (sin `elegida`): cada fila con su «›», sin botón dorado.
 * La que no se puede, en gris diciendo por qué; borrar, SIEMPRE en rojo (`peligro`).
 * (V97c, Eric 9-dic; Design «Menu Parada») Aspecto nuevo de las filas, el mismo en TODAS las hojas de este tipo: cada fila con su borde dorado fino y su sombra suave; el icono en un círculo dorado de 44 px
 * (es un ICONO, no un botón dorado); la flecha «›» en un círculo claro a la derecha; la que no se puede usar, con borde a rayas grises y apagada (dice por qué); «Quitar» en rojo suave (círculo rosado). Arriba, junto al
 * título, la foto pequeña del sitio (`foto`: la dirección o, con `null`, el degradado; sin la prop, no sale). Mismos textos y mismas acciones: solo cambia el aspecto.
 *
 * USO
 *   <HojaOpciones etiqueta="Parada" titulo="Fontana di Trevi" onCerrar={cerrar} datos="parada">
 *     <OpcionTarjeta tono="arena" icono={ICONOS_OPCION.cambiar} titulo="Cambiar parada" linea="Elige otro sitio" flecha onClick={…} />
 *     <OpcionTarjeta tono="gris" icono={ICONOS_OPCION.arriba} titulo="Mover antes" linea="Ya es la primera del día" deshabilitada />
 *     <OpcionTarjeta tono="rojo" icono={ICONOS_OPCION.papelera} titulo="Quitar parada" linea="Sale de tu ruta. Puedes deshacerlo" peligro onClick={…} />
 *   </HojaOpciones>
 *
 *   HojaOpciones:  `etiqueta` (pequeña, se pone en mayúsculas), `titulo` (grande), `onCerrar`, `z` (nivel, 94 por defecto), `datos` (data-hoja-opciones, para las pruebas),
 *                  `foto` (V97c: la foto pequeña del sitio, junto al título; `null` = el degradado; sin la prop, sin foto),
 *                  `cabecera` (algo entre el título y las opciones: p. ej. la lista de personas de «Personas del viaje»). Los hijos son las tarjetas (o cualquier contenido).
 *   OpcionTarjeta: `tono` (se conserva por los que ya lo pasan; desde la V93a todos los círculos son iguales), `icono` (el trazo SVG de 24×24: un `d` de ICONOS_OPCION, o un ReactNode), `titulo`, `linea`,
 *                  `flecha` (el «›»), `peligro` (rojo: tarjeta rosa, título rojo), `deshabilitada` (gris claro; `linea` dice por qué), `elegida` (el estilo de elegir: azul oscuro, texto claro,
 *                  icono en oro), `discontinua` (borde de rayas: «Añadir a alguien»), `derecha` (algo a la derecha, antes del «›»), `href` (enlace que abre fuera), `datos` (data-opcion-hoja), `atributos` (data-* extra).
 *   `HojaOpciones` lleva su propia hoja (portal): no hace falta envolverla en `Hoja`.
 */

export type TonoOpcion = 'salvia' | 'arena' | 'azul' | 'gris' | 'rojo'

/** Los trazos de los iconos de Design (24×24, grosor 1.7), por si una opción nueva quiere el mismo. */
export const ICONOS_OPCION = {
  cambiar: 'M7 7h13l-4-4M17 17H4l4 4',
  calendario: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',
  arriba: 'M12 19V5M6 11l6-6 6 6',
  abajo: 'M12 5v14M6 13l6 6 6-6',
  papelera: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6',
  pin: 'M12 21s-6-5.5-6-10a6 6 0 0 1 12 0c0 4.5-6 10-6 10zM12 8.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z',
  mochila: 'M6 8h12l1 12H5zM9 8V6a3 3 0 0 1 6 0v2',
  llave: 'M15 7a4 4 0 1 0-3.9 5L3 20v1h3v-2h2v-2l3-3M17 9h.01',
  salir: 'M9 4H5v16h4M16 8l4 4-4 4M20 12H9',
  mas: 'M12 5v14M5 12h14',
  candado: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3',
  ojo: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z',
  camara: 'M4 8h3l2-3h6l2 3h3v12H4zM12 10.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z',
  galeria: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M9 9.5h.01',
  volver: 'M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3',
  mapa: 'M9 4L3 6v14l6-2 6 2 6-2V4l-6 2zM9 4v14M15 6v14',
  ficha: 'M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h7',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  campana: 'M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4',
  circulo: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16z',
  /** (10S7) «Reorganizar este día» (Piezas/Reorganizar R4): dos flechas en sentidos contrarios. */
  reorganizar: 'M4 8h10l3-3 3 3M20 16H10l-3 3-3-3M17 5v6M7 13v6',
} as const

/**
 * (V104d, P4) La foto pequeña junto al título: SOLO con una foto de verdad. Sin foto (`null`, `undefined` o una dirección que no carga) no sale ningún cuadrito: nunca el degradado vacío.
 * (Estaba en «Añadir» entre dos paradas —siempre vacío—, en la hoja de una parada sin foto y en «¿De qué sitio es esta foto?».)
 */
function FotoDeLaHoja({ foto }: { foto?: string | null }) {
  const [fallo, setFallo] = useState<string | null>(null)
  if (!foto || fallo === foto) return null
  return (
    <span data-hoja-opciones-foto="foto" aria-hidden="true" style={{ flex: 'none', width: 56, height: 56, borderRadius: 16, overflow: 'hidden', background: '#E9DFC8', boxShadow: '0 8px 14px -8px rgba(28,34,48,.6),0 0 0 2px #FFFDF8' }}>
      <img src={foto} alt="" loading="lazy" draggable={false} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} onError={() => setFallo(foto)} />
    </span>
  )
}

export function HojaOpciones({
  etiqueta,
  titulo,
  onCerrar,
  children,
  cabecera,
  z = 94,
  datos,
  foto,
  hayQueElegir = false,
}: {
  /** (V130n) Sin ✕ ni tirador: la hoja se contesta con sus botones. */
  hayQueElegir?: boolean
  etiqueta?: string
  titulo: ReactNode
  onCerrar: () => void
  children?: ReactNode
  cabecera?: ReactNode
  z?: number
  datos?: string
  foto?: string | null
}) {
  const arrastre = useArrastreParaCerrar(onCerrar)
  useEffect(() => {
    const alTeclear = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCerrar()
    }
    window.addEventListener('keydown', alTeclear)
    return () => window.removeEventListener('keydown', alTeclear)
  }, [onCerrar])

  return createPortal(
    // El portal sigue a sus padres en el árbol de React y el menú vive dentro de tarjetas que se abren al tocarlas: aquí se corta el toque.
    <div data-hoja={datos ?? ''} data-hoja-opciones={datos ?? ''} onClick={(e) => e.stopPropagation()} style={{ position: 'fixed', inset: 0, zIndex: z }} role="dialog" aria-modal="true" aria-label={typeof titulo === 'string' ? titulo : etiqueta}>
      <div className="hoja-fondo" onClick={onCerrar} style={{ position: 'absolute', inset: 0, background: FONDO_DE_HOJA }} />
      <div
        className="hoja-panel hoja-marmol"
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          maxHeight: '92%',
          margin: '0 auto',
          maxWidth: 520,
          overflowY: 'auto',
          scrollbarWidth: 'none',
          translate: arrastre.dy > 0 ? `0 ${arrastre.dy}px` : undefined,
          transition: arrastre.arrastrando ? 'none' : 'translate .2s ease-out',
          borderRadius: '32px 32px 0 0',
          background: 'linear-gradient(180deg,#FFFAEC,#F8F0DC)',
          color: '#1C2230',
          padding: '10px 18px calc(26px + env(safe-area-inset-bottom))',
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
          boxShadow: '0 -20px 40px rgba(0,0,0,.25)',
          fontFamily: "'Geist',system-ui,sans-serif",
        }}
      >
        {/* El tirador: se agarra y se baja para cerrar (la zona de agarre es más alta que la rayita). */}
        {!hayQueElegir && <span data-hoja-tirador="1" {...arrastre.props} style={{ alignSelf: 'stretch', height: 24, margin: '-8px 40px -8px', flex: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', touchAction: 'none', cursor: 'grab' }}>
          <TiradorDeHoja />
        </span>}
        {/* (V81) Título y cabecera juntos: con el teclado del iPhone abierto se quedan fijos arriba y la lista se desliza debajo (regla en index.css). */}
        <div data-hoja-cabecera="1" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', alignItems: foto ? 'center' : 'flex-start', justifyContent: 'space-between', gap: 14, paddingTop: 6 }}>
            <FotoDeLaHoja foto={foto} />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 3, minWidth: 0, flex: 1, textAlign: 'left' }}>
              {etiqueta && <span data-hoja-opciones-etiqueta style={{ font: "600 10.5px 'Geist Mono',monospace", letterSpacing: '.18em', color: '#B58A2E', textTransform: 'uppercase' }}>{etiqueta}</span>}
              <span data-hoja-opciones-titulo data-titulo-de-hoja="1" style={{ ...tituloDeHoja(30), textWrap: 'pretty', overflowWrap: 'anywhere' }}>{titulo}</span>
            </div>
            {!hayQueElegir && <CruzDeHoja enLinea onCerrar={onCerrar} datos={{ 'data-hoja-cerrar': '1' }} />}
          </div>
          {cabecera}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>{children}</div>
      </div>
    </div>,
    document.body,
  )
}

export function OpcionTarjeta({
  icono,
  titulo,
  linea,
  flecha = false,
  peligro = false,
  deshabilitada = false,
  elegida,
  discontinua = false,
  derecha,
  onClick,
  href,
  datos,
  atributos,
  sinCirculo = false,
  sinFlecha = false,
}: {
  /** (V99) El icono es una pieza (un logro): sin el círculo dorado detrás, y ocupa lo que ocupaba el círculo. Solo en «Elige un logro» de «Presumir de mi colección». */
  sinCirculo?: boolean
  /** (V114b, punto 8) Sin el «›» de la derecha, aunque sea una fila de menú (el menú de una parada: la flecha no sirve para nada). */
  sinFlecha?: boolean
  tono?: TonoOpcion
  icono?: string | ReactNode
  titulo: ReactNode
  linea?: ReactNode
  flecha?: boolean
  peligro?: boolean
  deshabilitada?: boolean
  elegida?: boolean
  discontinua?: boolean
  /** Algo a la derecha, antes del «›» (un «Solo Eric» con candado, un ✓ dorado…). */
  derecha?: ReactNode
  onClick?: () => void
  href?: string
  datos?: string
  atributos?: Record<string, string>
}) {
  const selector = elegida !== undefined
  const marcada = elegida === true
  const colorTitulo = marcada ? '#FFFDF8' : deshabilitada ? 'rgba(28,34,48,.4)' : peligro ? '#B83A3A' : '#1C2230'
  const lado = 44
  // El «›» es del menú (la fila hace algo o lleva a otra pantalla); en un selector la señal es el ✓.
  const conFlecha = !sinFlecha && !deshabilitada && (flecha || !selector)
  const estilo = {
    display: 'flex',
    alignItems: 'center',
    flex: 'none',
    gap: 12,
    width: '100%',
    minHeight: 52,
    padding: '11px 12px 11px 11px',
    borderRadius: 26,
    textAlign: 'left' as const,
    textDecoration: 'none',
    color: '#1C2230',
    background: marcada ? 'var(--azul-noche-degradado)' : deshabilitada ? 'rgba(255,253,248,.45)' : '#FFFDF9',
    border: marcada ? '1px solid #1C2230' : deshabilitada ? '1px dashed rgba(28,34,48,.18)' : peligro ? '1px solid rgba(200,70,70,.3)' : discontinua ? '1.5px dashed rgba(181,138,46,.7)' : '1px solid rgba(181,138,46,.14)',
    boxShadow: deshabilitada ? 'none' : marcada ? '0 14px 24px -16px rgba(14,21,48,.7)' : peligro ? '0 10px 18px -14px rgba(160,40,40,.5)' : '0 1px 2px rgba(28,34,48,.05), 0 12px 24px -16px rgba(28,34,48,.3)',
    opacity: deshabilitada ? 0.85 : 1,
    cursor: deshabilitada ? 'default' : 'pointer',
    boxSizing: 'border-box' as const,
  }
  const contenido = (
    <>
      {icono && (
        <span aria-hidden="true" data-opcion-icono="1" data-sin-circulo={sinCirculo ? '1' : undefined} style={sinCirculo ? { width: lado, height: lado, flex: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center' } : { width: lado, height: lado, flex: 'none', borderRadius: '50%', ...(marcada ? { background: 'rgba(243,216,143,.14)', boxShadow: 'none', color: '#F3D88F' } : deshabilitada ? { background: 'rgba(255,253,246,.5)', boxShadow: 'inset 0 0 0 1px rgba(28,34,48,.1)', color: 'rgba(28,34,48,.35)' } : peligro ? { background: 'linear-gradient(145deg,#FFF6F4,#FBE3DF)', boxShadow: 'inset 0 0 0 1px rgba(200,70,70,.3)', color: '#B83A3A' } : ESTILO_ICONO_MARMOL),  display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
          {typeof icono === 'string' ? (
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
              <path d={icono} />
            </svg>
          ) : (
            <span style={{ display: 'inline-flex' }}>{icono}</span>
          )}
        </span>
      )}
      <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
        <span data-opcion-titulo style={{ font: "700 16px/1.25 'Geist'", color: colorTitulo }}>{titulo}</span>
        {linea && (
          <span data-opcion-linea style={{ font: "500 13px/1.3 'Geist'", color: marcada ? 'rgba(255,253,248,.72)' : deshabilitada ? 'rgba(28,34,48,.38)' : 'rgba(28,34,48,.6)' }}>
            {linea}
          </span>
        )}
      </span>
      {derecha}
      {marcada && (
        // (V111c, Design N, O, P) El check va en un círculo dorado.
        <span data-opcion-marca="1" aria-hidden="true" style={{ flex: 'none', width: 28, height: 28, borderRadius: '50%', background: 'var(--dorado-pestana)', boxShadow: 'inset 0 1px 0 rgba(255,255,255,.55), 0 4px 8px -4px rgba(0,0,0,.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#4A3510' }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 12.5l4.5 4.5L19 7.5" />
          </svg>
        </span>
      )}
      {conFlecha && (
        <span data-opcion-flecha="1" aria-hidden="true" style={{ flex: 'none', width: 28, height: 28, borderRadius: '50%', background: peligro ? '#FBE9E6' : '#F3ECDD', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={peligro ? '#B83A3A' : '#8A6420'} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 6l6 6-6 6" />
          </svg>
        </span>
      )}
    </>
  )
  const comunes = { 'data-opcion-hoja': datos ?? '', 'data-peligro': peligro ? '1' : undefined, 'data-deshabilitada': deshabilitada ? '1' : undefined, 'data-flecha': flecha ? '1' : undefined, 'data-elegida': elegida ? '1' : undefined, ...atributos }
  if (href && !deshabilitada)
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" onClick={onClick} {...comunes} style={estilo}>
        {contenido}
      </a>
    )
  return (
    <button type="button" disabled={deshabilitada} aria-pressed={elegida || undefined} onClick={onClick} {...comunes} style={estilo}>
      {contenido}
    </button>
  )
}

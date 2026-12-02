import { useEffect, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useArrastreParaCerrar } from './Hoja'
import { CruzDeHoja } from './CruzDeHoja'
import { TiradorDeHoja } from './TiradorDeHoja'
import { FONDO_DE_HOJA } from './fondoDeHoja'

/**
 * LA HOJA DE OPCIONES, IGUAL EN TODA LA APP (V93a, Eric 2-dic; el aspecto de «Un descanso», Design «Anadir Descanso»; sustituye al de filas grandes con cuadrados de color de la 10N4).
 * Hoja desde abajo con tirador y ✕, el título a la izquierda (y, si hace falta, arriba pequeño qué es). Filas compactas: icono pequeño en su círculo, título en negrita y una línea gris. Dos tipos con el MISMO aspecto:
 *  · SELECTOR (las filas llevan `elegida`): la elegida en azul noche con ✓; el botón dorado abajo, si la hoja confirma.
 *  · MENÚ (sin `elegida`): cada fila con su «›», sin botón dorado.
 * La que no se puede, en gris diciendo por qué; borrar, SIEMPRE en rojo (`peligro`).
 *
 * USO
 *   <HojaOpciones etiqueta="Parada" titulo="Fontana di Trevi" onCerrar={cerrar} datos="parada">
 *     <OpcionTarjeta tono="arena" icono={ICONOS_OPCION.cambiar} titulo="Cambiar parada" linea="Elige otro sitio para este hueco" flecha onClick={…} />
 *     <OpcionTarjeta tono="gris" icono={ICONOS_OPCION.arriba} titulo="Mover antes" linea="Ya es la primera del día" deshabilitada />
 *     <OpcionTarjeta tono="rojo" icono={ICONOS_OPCION.papelera} titulo="Quitar parada" linea="Sale de tu ruta. Puedes deshacerlo" peligro onClick={…} />
 *   </HojaOpciones>
 *
 *   HojaOpciones:  `etiqueta` (pequeña, se pone en mayúsculas), `titulo` (grande), `onCerrar`, `z` (nivel, 94 por defecto), `datos` (data-hoja-opciones, para las pruebas),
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

export function HojaOpciones({
  etiqueta,
  titulo,
  onCerrar,
  children,
  cabecera,
  z = 94,
  datos,
}: {
  etiqueta?: string
  titulo: ReactNode
  onCerrar: () => void
  children?: ReactNode
  cabecera?: ReactNode
  z?: number
  datos?: string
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
        className="hoja-panel"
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
          background: '#FBF3E2',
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
        <span data-hoja-tirador="1" {...arrastre.props} style={{ alignSelf: 'stretch', height: 24, margin: '-8px 40px -8px', flex: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', touchAction: 'none', cursor: 'grab' }}>
          <TiradorDeHoja />
        </span>
        {/* (V81) Título y cabecera juntos: con el teclado del iPhone abierto se quedan fijos arriba y la lista se desliza debajo (regla en index.css). */}
        <div data-hoja-cabecera="1" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10, paddingTop: 6 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 3, minWidth: 0 }}>
              {etiqueta && <span data-hoja-opciones-etiqueta style={{ font: "600 10.5px 'Geist Mono',monospace", letterSpacing: '.18em', color: '#6F4E37', textTransform: 'uppercase' }}>{etiqueta}</span>}
              <span data-hoja-opciones-titulo style={{ font: "400 30px/1.05 'Instrument Serif',serif", textWrap: 'pretty', overflowWrap: 'anywhere' }}>{titulo}</span>
            </div>
            <CruzDeHoja enLinea onCerrar={onCerrar} datos={{ 'data-hoja-cerrar': '1' }} />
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
}: {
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
  const colorTitulo = marcada ? '#FFFDF8' : peligro ? '#B83A3A' : '#1C2230'
  const lado = selector ? 40 : 34
  // El «›» es del menú (la fila hace algo o lleva a otra pantalla); en un selector la señal es el ✓.
  const conFlecha = !deshabilitada && (flecha || !selector)
  const estilo = {
    display: 'flex',
    alignItems: 'center',
    flex: 'none',
    gap: 12,
    width: '100%',
    minHeight: 52,
    padding: selector ? '11px 12px' : '9px 12px',
    borderRadius: 18,
    textAlign: 'left' as const,
    textDecoration: 'none',
    color: '#1C2230',
    background: marcada ? '#1C2230' : '#fff',
    border: marcada ? '1px solid #1C2230' : peligro ? '1px solid rgba(200,60,60,.3)' : discontinua ? '1.5px dashed rgba(181,138,46,.7)' : '1px solid rgba(181,138,46,.35)',
    opacity: deshabilitada ? 0.45 : 1,
    cursor: deshabilitada ? 'default' : 'pointer',
    boxSizing: 'border-box' as const,
  }
  const contenido = (
    <>
      {icono && (
        <span aria-hidden="true" data-opcion-icono="1" style={{ width: lado, height: lado, flex: 'none', borderRadius: '50%', background: marcada ? 'rgba(243,216,143,.14)' : peligro ? '#F6DCDA' : '#F3ECDD', color: marcada ? '#F3D88F' : peligro ? '#B83A3A' : '#1C2230', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
          {typeof icono === 'string' ? (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d={icono} />
            </svg>
          ) : (
            <span style={{ display: 'inline-flex' }}>{icono}</span>
          )}
        </span>
      )}
      <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
        <span data-opcion-titulo style={{ font: "700 15px/1.2 'Geist'", color: colorTitulo }}>{titulo}</span>
        {linea && (
          <span data-opcion-linea style={{ font: "500 12.5px/1.35 'Geist'", color: marcada ? 'rgba(255,253,248,.72)' : 'rgba(28,34,48,.6)' }}>
            {linea}
          </span>
        )}
      </span>
      {derecha}
      {marcada && (
        <svg data-opcion-marca="1" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#F3D88F" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" style={{ flex: 'none' }} aria-hidden="true">
          <path d="M5 12.5l4.5 4.5L19 7.5" />
        </svg>
      )}
      {conFlecha && (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="rgba(28,34,48,.4)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ flex: 'none' }} aria-hidden="true">
          <path d="M9 5l7 7-7 7" />
        </svg>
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

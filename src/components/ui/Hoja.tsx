import { tituloDeHoja } from './tituloDeHoja'
import { BOTON_CLARO, BOTON_ORO } from './botonesOro'
import { useEffect, useRef, useState, type PointerEvent as EventoPuntero, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { CruzDeHoja } from './CruzDeHoja'
import { FONDO_DE_HOJA } from './fondoDeHoja'

/**
 * La hoja que sube desde abajo (el diseño de las cuentas: «Pase Cuenta»): fondo que oscurece, asa, equis de 44 px y el contenido. Se cierra con la equis, tocando fuera o con Esc.
 * `oscura`: el fondo azul noche de la pantalla de entrar (texto claro). `z`: el nivel, por si va por encima de otra hoja.
 */
export function Hoja({
  onCerrar,
  etiqueta,
  titulo,
  children,
  oscura = false,
  z = 90,
  sinCerrar = false,
  datos,
  baja = false,
  sinCerrarFuera = false,
}: {
  onCerrar?: () => void
  etiqueta?: string
  titulo?: ReactNode
  children?: ReactNode
  oscura?: boolean
  z?: number
  /** `true`: sin equis ni cierre al tocar fuera (una pregunta que hay que contestar). */
  sinCerrar?: boolean
  datos?: string
  /** (Tanda 10N §6c) Hoja BAJA, para los menús de tres puntitos y las preguntas cortas: menos relleno y el título más pequeño; no ocupa media pantalla. */
  baja?: boolean
  /** (V119a §1) Tocar fuera no la cierra: solo la cruz y deslizarla (la de invitar, para que no se vaya sola al volver de «Compartir»). */
  sinCerrarFuera?: boolean
}) {
  const arrastre = useArrastreParaCerrar(!sinCerrar ? onCerrar : undefined)
  useEffect(() => {
    if (!onCerrar || sinCerrar) return undefined
    const alTeclear = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCerrar()
    }
    window.addEventListener('keydown', alTeclear)
    return () => window.removeEventListener('keydown', alTeclear)
  }, [onCerrar, sinCerrar])

  return createPortal(
    <div data-hoja={datos ?? ''} style={{ position: 'fixed', inset: 0, zIndex: z }} role="dialog" aria-modal="true" aria-label={typeof titulo === 'string' ? titulo : etiqueta}>
      <div className="hoja-fondo" onClick={sinCerrar || sinCerrarFuera ? undefined : onCerrar} style={{ position: 'absolute', inset: 0, background: FONDO_DE_HOJA }} />
      <div
        className={`hoja-panel${oscura ? "" : " hoja-marmol"}`}
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          maxHeight: '92%',
          translate: arrastre.dy > 0 ? `0 ${arrastre.dy}px` : undefined,
          transition: arrastre.arrastrando ? 'none' : 'translate .2s ease-out',
          overflowY: 'auto',
          scrollbarWidth: 'none',
          borderRadius: '32px 32px 0 0',
          background: oscura ? '#1C2230' : '#FFFDF8',
          color: oscura ? '#FFFDF8' : '#1C2230',
          padding: baja ? '10px 18px calc(20px + env(safe-area-inset-bottom))' : '12px 18px calc(30px + env(safe-area-inset-bottom))',
          display: 'flex',
          flexDirection: 'column',
          gap: baja ? 8 : 12,
          margin: '0 auto',
          maxWidth: 520,
        }}
      >
        {/* El tirador: se agarra y se baja para cerrar (la zona de agarre es más alta que la rayita). */}
        <span data-hoja-tirador="1" {...arrastre.props} style={{ alignSelf: 'stretch', height: 24, margin: '-8px 40px -8px', flex: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', touchAction: 'none', cursor: sinCerrar ? undefined : 'grab' }}>
          <span aria-hidden="true" style={{ width: 42, height: 4, borderRadius: 4, background: 'rgba(128,128,128,.35)' }} />
        </span>
        {!sinCerrar && onCerrar && (
          <CruzDeHoja onCerrar={onCerrar} oscura={oscura} estilo={{ right: 8, top: 8 }} />
        )}
        {etiqueta && <span style={{ font: "600 10px 'Geist Mono',monospace", letterSpacing: '.16em', textTransform: 'uppercase', color: oscura ? '#F3D59A' : 'rgb(var(--accent-hover))' }}>{etiqueta}</span>}
        {titulo && <span data-titulo-de-hoja="1" style={{ paddingRight: 34, ...tituloDeHoja(baja ? 21 : 25), textWrap: 'pretty' }}>{titulo}</span>}
        {children}
      </div>
    </div>,
    document.body,
  )
}

/**
 * (Tanda 10N §6c) Cerrar una hoja deslizándola hacia abajo: se agarra por el tirador, baja con el dedo y, pasados 90 px (o con un tirón rápido), se cierra; si no, vuelve a su sitio.
 */
export function useArrastreParaCerrar(onCerrar?: () => void) {
  const [dy, setDy] = useState(0)
  const [arrastrando, setArrastrando] = useState(false)
  const inicio = useRef<{ y: number; t: number } | null>(null)
  const props = onCerrar
    ? {
        onPointerDown: (e: EventoPuntero) => {
          inicio.current = { y: e.clientY, t: Date.now() }
          setArrastrando(true)
          ;(e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId)
        },
        onPointerMove: (e: EventoPuntero) => {
          if (inicio.current) setDy(Math.max(0, e.clientY - inicio.current.y))
        },
        onPointerUp: (e: EventoPuntero) => {
          const ini = inicio.current
          inicio.current = null
          setArrastrando(false)
          if (!ini) return
          const bajo = Math.max(0, e.clientY - ini.y)
          const rapido = bajo > 40 && Date.now() - ini.t < 250
          if (bajo > 90 || rapido) onCerrar()
          setDy(0)
        },
        onPointerCancel: () => {
          inicio.current = null
          setArrastrando(false)
          setDy(0)
        },
      }
    : {}
  return { dy, arrastrando, props }
}

/**
 * Los botones de las hojas (V53 §1 y §3): UN solo dorado, `BOTON_ORO` (principal, oscuro y dorado son el mismo), y el blanco con borde, `BOTON_CLARO` (secundario). Los dos del mismo tamaño (52 px, esquinas de 16).
 */
export function BotonHoja({ children, tipo = 'principal', onClick, disabled, datos, enviar = false }: { children: ReactNode; tipo?: 'principal' | 'oscuro' | 'secundario' | 'dorado'; onClick?: () => void; disabled?: boolean; datos?: string; enviar?: boolean }) {
  const estilos = tipo === 'secundario' ? { ...BOTON_CLARO, font: "700 15px 'Geist'" } : { ...BOTON_ORO, border: 'none', font: "700 15px 'Geist'" }
  return (
    <button
      type={enviar ? 'submit' : 'button'}
      onClick={onClick}
      disabled={disabled}
      data-boton-hoja={datos ?? tipo}
      style={{ ...estilos, minHeight: 52, padding: '0 12px', textAlign: 'center', lineHeight: 1.2, flex: 'none', borderRadius: 16, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: disabled ? 'default' : 'pointer', opacity: disabled ? 0.5 : 1, width: '100%' }}
    >
      {children}
    </button>
  )
}

/** (V53 §3) Dos opciones: los dos botones del mismo tamaño, LADO A LADO (el dorado y el blanco con borde). Con tres o más: dorado, blanco con borde debajo y la salida como `EnlaceHoja` (texto pequeño). */
export function DosBotonesHoja({ children }: { children: ReactNode }) {
  return (
    <div data-dos-botones style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
      {children}
    </div>
  )
}

/** El enlace subrayado de las hojas («¿No te llega? Enviar otra vez»), con su línea pequeña debajo si hace falta. */
export function EnlaceHoja({ children, onClick, subtitulo, disabled, datos }: { children: ReactNode; onClick?: () => void; subtitulo?: string; disabled?: boolean; datos?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      data-enlace-hoja={datos ?? ''}
      style={{ alignSelf: 'center', minHeight: 44, padding: '0 8px', border: 'none', background: 'transparent', color: 'inherit', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 2, cursor: disabled ? 'default' : 'pointer', opacity: disabled ? 0.55 : 1 }}
    >
      <span style={{ font: "500 12.5px 'Geist'", opacity: 0.8, textDecoration: 'underline', textUnderlineOffset: 3 }}>{children}</span>
      {subtitulo && <span style={{ font: "400 11px 'Geist'", opacity: 0.55 }}>{subtitulo}</span>}
    </button>
  )
}

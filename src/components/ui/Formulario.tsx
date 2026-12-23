import { useEffect, useRef, useState, type ReactNode } from 'react'
import { CirculoMarmol } from './marmol'
import { Icono } from './Icono'
import type { NombreIcono } from '../../lib/iconos'

/**
 * (V111c, «Mármol y oro», Design R) LAS PIEZAS COMUNES DE TODO FORMULARIO (vuelo, tren, autobús, ferry, coche, alojamiento, entrada, excursión, «otra», compartir viaje…):
 *   · `CabeceraDeFormulario` ... el círculo de mármol con el icono del tipo, la etiqueta pequeña en dorado («AÑADIR UNA RESERVA») y el título grande («Tren»).
 *   · `AyudaDeGuardar` ......... (V116b) «* Obligatorio», en gris pequeño debajo del botón dorado mientras falte algo; y al tocar el botón apagado marca en rojo suave lo que falta y lleva la hoja hasta ahí.
 * Los campos blancos son la clase `campo-marmol` (`src/index.css`); el día elegido, azul noche con la fecha en dorado (`var(--azul-noche-degradado)`); el botón de guardar, `BOTON_ORO` (apagado mientras falte algo).
 * Los asteriscos y el «· opcional» son de `MarcaDeCampo.tsx`. Un formulario nuevo usa estas piezas; nunca otra cabecera ni otra frase de ayuda.
 */
export const TEXTO_DE_AYUDA_DE_GUARDAR = '* Obligatorio'

export function CabeceraDeFormulario({ icono, kicker, titulo, id, datos, tamano = 25, children }: { icono: NombreIcono; kicker: string; titulo: ReactNode; /** El id del título (para los lectores de pantalla y para `aria-labelledby`). */ id?: string; /** `data-*` del título, para las pruebas. */ datos?: Record<string, string>; tamano?: number; /** Algo bajo el título (la fecha de «Casi lista»…). */ children?: ReactNode }) {
  return (
    <div data-cabecera-de-formulario className="flex items-center gap-3 pr-12">
      <CirculoMarmol lado={48} datos="formulario">
        <Icono nombre={icono} size={22} />
      </CirculoMarmol>
      <div className="flex min-w-0 flex-col gap-1">
        <p data-formulario-kicker className="m-0 uppercase" style={{ font: "600 10.5px 'Geist Mono',monospace", letterSpacing: '.16em', color: '#B58A2E' }}>
          {kicker}
        </p>
        <h2 data-titulo-de-hoja="1" id={id} className="titulo-de-hoja m-0 leading-[1.05] text-text" style={{ fontSize: tamano }} {...datos}>
          {titulo}
        </h2>
        {children}
      </div>
    </div>
  )
}

/** (V116b) Tiene que ir justo DETRÁS del botón de guardar. `faltan`: los selectores (dentro de la hoja) de lo que falta; `alTocar`: p. ej. cambiar a la pestaña donde falta. Un botón apagado no da clics: se deja sin eventos y se mira si el toque cayó encima. */
export function AyudaDeGuardar({ falta, faltan, alTocar }: { falta: boolean; faltan?: () => string[]; alTocar?: () => void }) {
  const ref = useRef<HTMLParagraphElement>(null)
  const [toques, setToques] = useState(0)
  const llevado = useRef(0)
  const alTocarRef = useRef(alTocar)
  alTocarRef.current = alTocar

  useEffect(() => {
    if (!falta) {
      setToques(0)
      llevado.current = 0
      return
    }
    const boton = ref.current?.previousElementSibling as HTMLElement | null
    if (!boton) return
    boton.style.pointerEvents = 'none'
    const mirar = (e: MouseEvent) => {
      const r = boton.getBoundingClientRect()
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return
      if (!ref.current?.closest('[role="dialog"]')?.contains(e.target as Node)) return
      alTocarRef.current?.()
      setToques((n) => n + 1)
    }
    document.addEventListener('click', mirar, true)
    return () => {
      document.removeEventListener('click', mirar, true)
      boton.style.pointerEvents = ''
    }
  }, [falta])

  // En cada pintado: lo que ya se ha rellenado deja de estar marcado.
  useEffect(() => {
    const hoja = ref.current?.closest('[role="dialog"]') ?? document.body
    hoja.querySelectorAll('[data-falta-marcado]').forEach((el) => el.removeAttribute('data-falta-marcado'))
    if (!falta || toques === 0 || !faltan) return
    const elementos = faltan()
      .map((s) => hoja.querySelector(s))
      .filter((el): el is Element => el !== null)
      .sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1))
    elementos.forEach((el) => el.setAttribute('data-falta-marcado', ''))
    if (llevado.current !== toques && elementos[0]) {
      llevado.current = toques
      elementos[0].scrollIntoView({ block: 'center', behavior: 'smooth' })
    }
  })

  if (!falta) return null
  return (
    <p ref={ref} data-ayuda-de-guardar className="m-0 mt-2 text-center text-[13px] font-medium leading-[1.3] text-text/55">
      {TEXTO_DE_AYUDA_DE_GUARDAR}
    </p>
  )
}

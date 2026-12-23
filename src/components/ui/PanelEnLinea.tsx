import { useEffect, useLayoutEffect, useState, type ReactNode, type RefObject } from 'react'
import { createPortal } from 'react-dom'

/**
 * (V114b, punto 1) Un panel que se despliega DENTRO de la misma hoja, justo debajo del campo que lo abre (la rueda de la hora y el calendario de la fecha), sin abrir otra hoja ni cerrar la de debajo.
 * Se pone como un bloque nuevo tras el campo; si el campo va en una fila de varios (dos horas lado a lado, una rejilla), tras toda la fila, para que ocupe el ancho entero de la hoja como en Design.
 * Todo en el navegador: sin consultas a Supabase. Al abrirse se desliza (con suavidad) solo si quedaría fuera de la vista.
 */
export function PanelEnLinea({ ancla, children }: { ancla: RefObject<HTMLElement | null>; children: ReactNode }) {
  const [hueco, setHueco] = useState<HTMLElement | null>(null)
  useLayoutEffect(() => {
    const boton = ancla.current
    if (!boton) return
    let tras: HTMLElement = boton
    let p = boton.parentElement
    for (let i = 0; i < 4 && p; i++) {
      if (p.matches("[role='dialog']")) break
      const css = getComputedStyle(p)
      const enFila = p.children.length > 1 && ((css.display.includes('flex') && css.flexDirection.startsWith('row')) || css.display === 'grid')
      if (enFila) {
        tras = p
        break
      }
      p = p.parentElement
    }
    const el = document.createElement('div')
    el.setAttribute('data-panel-en-linea', '1')
    el.style.cssText = 'width:100%;flex:none'
    tras.after(el)
    setHueco(el)
    return () => {
      el.remove()
      setHueco(null)
    }
  }, [ancla])
  useEffect(() => {
    if (!hueco) return
    const id = window.requestAnimationFrame(() => {
      const r = hueco.getBoundingClientRect()
      const alto = window.visualViewport?.height ?? window.innerHeight
      if (r.bottom > alto - 8 || r.top < 0) hueco.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
    })
    return () => window.cancelAnimationFrame(id)
  }, [hueco])
  return hueco ? createPortal(children, hueco) : null
}

/** El círculo azul noche con el ✓ dorado de la hoja de la hora de siempre (captura 11), abajo a la derecha de la rueda o del calendario. */
export function CirculoGuardar({ onClick, etiqueta, deshabilitado, datos }: { onClick: () => void; etiqueta: string; deshabilitado?: boolean; datos?: Record<string, string> }) {
  return (
    <button type="button" onClick={onClick} disabled={deshabilitado} aria-label={etiqueta} {...datos} className="zona-toque flex h-10 w-10 items-center justify-center rounded-full bg-text text-[#F3D88F] disabled:opacity-40">
      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
        <path d="M5 12.5l4.5 4.5L19 7.5" />
      </svg>
    </button>
  )
}

/** El borde dorado del campo mientras su rueda o calendario está abierto (Design B). */
export const BORDE_DE_CAMPO_ABIERTO = { boxShadow: '0 0 0 1.5px #B58A2E' } as const

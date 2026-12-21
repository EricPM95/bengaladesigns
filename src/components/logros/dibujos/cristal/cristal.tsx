import { useEffect, useMemo, useState, type ReactNode } from 'react'

/**
 * (V111h §8) Los 14 emblemas de Roma en su «versión de cristal» (Design: `emblemas-cristal.js`, 142 KB). Cada uno es HTML de 600×600 con su animación en CSS: misma forma y mismo movimiento que los de antes.
 * Se baja SOLO cuando hace falta un emblema de Roma (un trozo aparte: el arranque de la app no pesa más) y `EMBLEMAS_CSS` se añade a la página UNA vez.
 * Un emblema que falta (silueta «?») o de otro destino sigue con su dibujo de siempre.
 */
interface Modulo {
  EMBLEMAS: Record<string, string>
  EMBLEMAS_CSS: string
}
let promesa: Promise<Modulo> | null = null
let listo: Modulo | null = null
const esperando = new Set<() => void>()

export function cargarCristal(): Promise<Modulo> {
  if (!promesa) {
    promesa = import('./emblemas-cristal.js').then((m: Modulo) => {
      if (typeof document !== 'undefined' && !document.getElementById('emblemas-cristal-css')) {
        const st = document.createElement('style')
        st.id = 'emblemas-cristal-css'
        st.textContent = m.EMBLEMAS_CSS
        document.head.appendChild(st)
      }
      listo = m
      esperando.forEach((f) => f())
      return m
    })
  }
  return promesa
}

/** Los emblemas de cristal ya bajados (o null mientras llegan). */
export function useCristal(): Modulo | null {
  const [, setN] = useState(0)
  useEffect(() => {
    if (listo) return undefined
    const f = () => setN((x) => x + 1)
    esperando.add(f)
    void cargarCristal()
    return () => {
      esperando.delete(f)
    }
  }, [])
  return listo
}

export const hayCristalDe = (id: string): boolean => (listo ? id in listo.EMBLEMAS : true)

const MESES_LARGOS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
/** La moneda del Coliseo lleva la fecha en que se encontró (la de hoy si no se dice): «17 de octubre» y «de 2026» en las dos líneas de abajo. */
function conFechaDeLaMoneda(html: string, fecha?: string | null): string {
  const d = fecha && /^\d{4}-\d{2}-\d{2}/.test(fecha) ? new Date(`${fecha.slice(0, 10)}T12:00:00`) : new Date()
  return html.replace(/>\d{1,2} de [a-záéíóú]+<\/text>/, `>${d.getDate()} de ${MESES_LARGOS[d.getMonth()]}</text>`).replace(/>de \d{4}<\/text>/, `>de ${d.getFullYear()}</text>`)
}

/** El emblema de cristal de `id`, de ancho y alto `tam`. `animado`: en bucle (como siempre); sin ello queda quieto. */
export function EmblemaDeCristal({ id, tam, animado, fecha = null }: { id: string; tam: number; animado: boolean; fecha?: string | null }): ReactNode {
  const m = useCristal()
  const html = useMemo(() => {
    const h = m?.EMBLEMAS[id]
    if (!h) return null
    return id === 'coliseo' ? conFechaDeLaMoneda(h, fecha) : h
  }, [m, id, fecha])
  return (
    <span className={animado ? 'dib-mov' : 'dib-quieto'} data-emblema-cristal={id} style={{ display: 'inline-block', width: tam, height: tam, flex: 'none', position: 'relative' }}>
      {html && <span aria-hidden style={{ position: 'absolute', left: 0, top: 0, width: 600, height: 600, transform: `scale(${(tam / 600).toFixed(4)})`, transformOrigin: '0 0' }} dangerouslySetInnerHTML={{ __html: html }} />}
    </span>
  )
}

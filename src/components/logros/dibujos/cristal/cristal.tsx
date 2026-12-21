import { useEffect, useMemo, useState, type ReactNode } from 'react'

/**
 * (V111h §8, V112f) Los emblemas de cristal (Design: `emblemas-cristal.js`). Cada uno es HTML de 600×600 con su animación en CSS: misma forma y mismo movimiento que los de antes.
 * Separados por destino: `roma/emblemas-cristal.js` (los 14 de Roma) y `lanzarote/emblemas-cristal.js` (los 11 de Lanzarote), cada uno con su CSS.
 * Cada destino se baja SOLO cuando hace falta uno de sus emblemas (un trozo aparte: el arranque de la app no pesa más) y su `EMBLEMAS_CSS` se añade a la página UNA vez
 * (las animaciones que los dos destinos comparten tienen el mismo nombre y el mismo contenido: no se pisan).
 * Un emblema que falta (silueta «?») o de otro destino (Pompeya) sigue con su dibujo de siempre.
 */
interface Modulo {
  EMBLEMAS: Record<string, string>
  EMBLEMAS_CSS: string
}
export type DestinoDeCristal = 'roma' | 'lanzarote'
/** Las claves de cristal de Lanzarote (los ids de `data/logros/lanzarote.json › emblemas`); todo lo demás es de Roma. */
export const CRISTAL_DE_LANZAROTE: readonly string[] = ['timanfaya', 'jameos', 'cueva_de_los_verdes', 'mirador_del_rio', 'fundacion_manrique', 'el_golfo', 'la_geria', 'la_graciosa', 'papagayo', 'lz_madrugador', 'atardecer_atlantico']
export const destinoDeCristal = (id: string): DestinoDeCristal => (CRISTAL_DE_LANZAROTE.includes(id) ? 'lanzarote' : 'roma')

const CARGADORES: Record<DestinoDeCristal, () => Promise<Modulo>> = {
  roma: () => import('./roma/emblemas-cristal.js'),
  lanzarote: () => import('./lanzarote/emblemas-cristal.js'),
}
const promesas: Partial<Record<DestinoDeCristal, Promise<Modulo>>> = {}
const listos: Partial<Record<DestinoDeCristal, Modulo>> = {}
const esperando = new Set<() => void>()

/** Baja los emblemas de cristal del destino al que pertenece `id` (por omisión, Roma). */
export function cargarCristal(id = 'coliseo'): Promise<Modulo> {
  const d = destinoDeCristal(id)
  if (!promesas[d]) {
    promesas[d] = CARGADORES[d]().then((m: Modulo) => {
      const idCss = `emblemas-cristal-css-${d}`
      if (typeof document !== 'undefined' && !document.getElementById(idCss)) {
        const st = document.createElement('style')
        st.id = idCss
        st.textContent = m.EMBLEMAS_CSS
        document.head.appendChild(st)
      }
      listos[d] = m
      esperando.forEach((f) => f())
      return m
    })
  }
  return promesas[d] as Promise<Modulo>
}

/** Los emblemas de cristal ya bajados del destino de `id` (o null mientras llegan). */
export function useCristal(id: string): Modulo | null {
  const [, setN] = useState(0)
  const d = destinoDeCristal(id)
  useEffect(() => {
    if (listos[d]) return undefined
    const f = () => setN((x) => x + 1)
    esperando.add(f)
    void cargarCristal(id)
    return () => {
      esperando.delete(f)
    }
  }, [d, id])
  return listos[d] ?? null
}

export const hayCristalDe = (id: string): boolean => {
  const m = listos[destinoDeCristal(id)]
  return m ? id in m.EMBLEMAS : true
}

const MESES_LARGOS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
/** La moneda del Coliseo lleva la fecha en que se encontró (la de hoy si no se dice): «17 de octubre» y «de 2026» en las dos líneas de abajo. */
function conFechaDeLaMoneda(html: string, fecha?: string | null): string {
  const d = fecha && /^\d{4}-\d{2}-\d{2}/.test(fecha) ? new Date(`${fecha.slice(0, 10)}T12:00:00`) : new Date()
  return html.replace(/>\d{1,2} de [a-záéíóú]+<\/text>/, `>${d.getDate()} de ${MESES_LARGOS[d.getMonth()]}</text>`).replace(/>de \d{4}<\/text>/, `>de ${d.getFullYear()}</text>`)
}

/** El emblema de cristal de `id`, de ancho y alto `tam`. `animado`: en bucle (como siempre); sin ello queda quieto. */
export function EmblemaDeCristal({ id, tam, animado, fecha = null }: { id: string; tam: number; animado: boolean; fecha?: string | null }): ReactNode {
  const m = useCristal(id)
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

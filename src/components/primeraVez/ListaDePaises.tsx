import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { FlagIcon } from '../ui/FlagIcon'
import { CampoDeBusqueda, coincideConBusqueda, sinTildesNiMayusculas } from '../ui/CampoDeBusqueda'
import { nombreDelPais, paisesOrdenados } from '../../lib/paisVive'

/**
 * (V102a) «¿En qué país vives?»: el buscador «Busca tu país» y la lista, que ocupa TODO el alto que le dejen (el padre es una columna con `min-h-0`). Sin consultas: filtra la lista que ya está en memoria.
 * Escribir «Mé» (o «me») deja México. `delMovil` sale arriba del todo.
 */
export function ListaDePaises({ valor, onElegir, delMovil }: { valor: string | null; onElegir: (iso: string | null) => void; delMovil: string | null }): ReactNode {
  const [q, setQ] = useState('')
  const todos = useMemo(() => paisesOrdenados(delMovil).map((iso) => ({ iso, nombre: nombreDelPais(iso) })), [delMovil])
  // Primero los que EMPIEZAN por lo escrito («Mé» → México antes que Camerún); detrás, los que lo llevan dentro.
  const empieza = (nombre: string) => (sinTildesNiMayusculas(nombre).startsWith(sinTildesNiMayusculas(q)) ? 0 : 1)
  const encontrados = todos.filter((p) => coincideConBusqueda([p.nombre], q))
  const paises = q.trim() ? [...encontrados].sort((a, b) => empieza(a.nombre) - empieza(b.nombre)) : encontrados
  const lista = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (lista.current) lista.current.scrollTop = 0
  }, [q])
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2.5">
      <CampoDeBusqueda valor={q} onCambio={setQ} placeholder="Busca tu país" datos="primera-vez-pais" />
      <div ref={lista} data-paises className="min-h-0 flex-1 overflow-y-auto" style={{ borderRadius: 26, background: '#FFFDF8', border: '1px solid rgba(28,34,48,.08)', scrollbarWidth: 'none', padding: '6px 14px' }}>
        {paises.length === 0 && <span data-busqueda-vacia="1" className="block px-1 py-3 text-[14.5px] font-medium leading-[1.4]">{`No encontramos nada con "${q.trim()}"`}</span>}
        {paises.map(({ iso, nombre }) => {
          const on = valor === iso
          return (
            <button key={iso} type="button" data-pais={iso} aria-pressed={on} onClick={() => onElegir(on ? null : iso)} className="flex w-full items-center gap-3 text-left" style={{ minHeight: 50, padding: '0 14px', borderRadius: 16, border: on ? '1.5px dashed rgba(28,34,48,.45)' : '1.5px solid transparent', background: on ? '#FBF3E2' : 'transparent', font: `400 ${on ? 21 : 19}px 'Instrument Serif',serif`, color: on ? '#1C2230' : 'rgba(28,34,48,.6)' }}>
              <span className="flex flex-none items-center justify-center" style={{ width: 28, height: 20, fontSize: 28, overflow: 'hidden', borderRadius: 3 }}>
                <FlagIcon countryCode={iso.toLowerCase()} className="!block !h-full !w-full !rounded-none" />
              </span>
              <span className="flex-1">{nombre}</span>
              {on && <span aria-hidden="true">✓</span>}
            </button>
          )
        })}
      </div>
    </div>
  )
}

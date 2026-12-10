/**
 * (V98b, solo desarrollo) EL BANCO DE LAS PIEZAS DE LOGROS: pinta las que se le pidan, cada una en su caja, para medir su cuerpo y para las capturas de `pruebaV98b`.
 * Se carga a demanda desde la prueba (`import('/src/dev/piezasLogros.tsx')`); la app no lo importa.
 */
import { createRoot, type Root } from 'react-dom/client'
import { Chapa, Emblema, Insignia, Sello, type GradoDeSello } from '../components/logros/dibujos'
import { sitiosDeColeccion } from '../components/logros/dibujos/Insignia'
import { EscudoDorado } from '../components/logros/dorados/Escudo'

export interface Pieza {
  tipo: 'chapa' | 'sello' | 'insignia' | 'emblema' | 'dorado'
  id: string
  tam: number
  /** chapa: escalón; sello: grado ('' = apagado); insignia: 'vacia' | 'medias' | 'completa'; emblema: '' */
  variante?: string
  gris?: boolean
  /** chapa: con la medida de las listas */
  lista?: boolean
  destino?: string
}

function Dibujo({ p }: { p: Pieza }) {
  if (p.tipo === 'chapa') return <Chapa logro={p.id} escalon={p.variante || undefined} tam={p.tam} bloqueado={p.gris} destino={p.destino} numero={37} de={100} progreso={p.id === 'doce_meses' ? (p.gris ? '3' : undefined) : p.id === 'cuatro_estaciones' ? (p.gris ? 1 : undefined) : undefined} circulo={p.lista} />
  if (p.tipo === 'dorado') return <EscudoDorado dibujo={p.variante || null} tam={p.tam} />
  if (p.tipo === 'sello') return <Sello id={p.id} grado={(p.variante || 'bronce') as GradoDeSello} tam={p.tam} apagado={!p.variante} animado={false} />
  if (p.tipo === 'insignia') {
    const s = sitiosDeColeccion(p.id)
    const ganados = p.variante === 'completa' ? s : p.variante === 'medias' ? s.slice(0, Math.ceil(s.length / 2)) : []
    return (
      <span style={{ display: 'flex', filter: ganados.length ? 'none' : 'grayscale(1)', opacity: ganados.length ? 1 : 0.45 }}>
        <Insignia coleccion={p.id} ganados={ganados} completa={p.variante === 'completa'} tam={p.tam} />
      </span>
    )
  }
  return <Emblema id={p.id} tam={p.tam} animado={false} />
}

let raiz: Root | null = null
const caja = document.createElement('div')
caja.dataset.bancoDePiezas = '1'

/** Pinta las piezas en una rejilla de celdas de `celda` px sobre el fondo crema de las listas, por encima de todo. */
export function poner(piezas: Pieza[], celda = 180, columnas = 2): void {
  if (!raiz) {
    document.body.appendChild(caja)
    raiz = createRoot(caja)
  }
  raiz.render(
    <div style={{ position: 'fixed', inset: 0, zIndex: 9999, overflow: 'auto', background: '#F6EFE0' }}>
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(${columnas},${celda}px)`, justifyContent: 'center' }}>
        {piezas.map((p, i) => (
          <div key={i} data-pieza={`${p.tipo}:${p.id}:${p.variante ?? ''}${p.gris ? ':gris' : ''}`} data-tipo={p.tipo} data-id={p.id} data-tam={p.tam} style={{ width: celda, height: celda, position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', outline: '1px solid rgba(28,34,48,.1)', background: p.tipo === 'emblema' ? '#1C2230' : undefined }}>
            <Dibujo p={p} />
            <span style={{ position: 'absolute', left: 3, bottom: 2, font: '9px monospace', color: p.tipo === 'emblema' ? '#fff' : '#555' }}>{p.id}</span>
          </div>
        ))}
      </div>
    </div>,
  )
}

export function quitar(): void {
  raiz?.unmount()
  raiz = null
  caja.remove()
}

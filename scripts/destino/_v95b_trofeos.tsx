/**
 * (V95b, solo para sacar las imagenes) Pinta TODOS los emblemas ocultos de todos los destinos (`data/logros/*.json` › emblemas) con su dibujo real de «encontrado», uno en cada hueco de 150 x 150.
 * Lo usa `generarTrofeosV95b.mjs`: congela las animaciones en el momento elegido y guarda la imagen quieta. No es parte de la app.
 */
import { createRoot } from 'react-dom/client'
import { useEffect, useRef } from 'react'
import { Emblema } from '../../src/components/logros/dibujos'
import { EscudoDorado } from '../../src/components/logros/dorados/Escudo'

const datos = import.meta.glob('../../data/logros/*.json', { eager: true }) as Record<string, { default: { emblemas?: { id: string }[]; dorados?: { sitios: { id: string; dibujo: string; nombre: string; pendiente?: unknown }[] } } }>
const ids: { id: string; destino: string }[] = []
for (const [ruta, m] of Object.entries(datos)) {
  const destino = ruta.split('/').pop()!.replace('.json', '')
  for (const e of m.default.emblemas ?? []) ids.push({ id: e.id, destino })
}

const dorados = Object.entries(datos).flatMap(([ruta, m]) => (m.default.dorados?.sitios ?? []).filter((s) => !s.pendiente).map((s) => ({ ...s, destino: ruta.split('/').pop()!.replace('.json', '') })))

// (Eric, 4-dic) Dos imagenes quietas con dibujo propio, SOLO para el mapa (la escena y el emblema animado de la app no cambian):
// la Fontana de Trevi con su fachada (arco central y columnas) y la moneda cayendo al agua; los Museos Vaticanos con las dos manos grandes, casi tocandose, sin la bola de luz.
const QUIETOS: Record<string, { ancho: number; alto: number; caja: string; grosor: number; dibujo: string }> = {
  fontana_de_trevi: {
    ancho: 84, alto: 91, caja: '0 0 60 65', grosor: 1.4,
    dibujo:
      '<path d="M19 12V7h22v5M27 7a3 3.4 0 0 1 6 0M7 12h46M8 15.5h44"/>' + // el atico, el escudo y la cornisa
      '<path d="M11 15.5V40M18 15.5V40M42 15.5V40M49 15.5V40"/>' + // las columnas
      '<path d="M22 40V27a8 8 0 0 1 16 0v13"/>' + // el arco central
      '<circle cx="30" cy="26" r="2"/><path d="M30 28v6M27 40l3-6 3 6M27.5 31l2.5-1.5 2.5 1.5"/>' + // la estatua del nicho
      '<path d="M13.2 21h2.6v5h-2.6zM44.2 21h2.6v5h-2.6zM13.2 30h2.6v5h-2.6zM44.2 30h2.6v5h-2.6z" stroke-width="1"/>' +
      '<path d="M7 40h46M9 40l5 4 6-2.5 5 3 5-2 6 2.5 5-3 6 2 4-4" stroke-width="1.1"/>' + // las rocas
      '<path d="M8 53c3.5-2 7 2 11 0s7 2 11 0 7 2 11 0 7 2 11 0"/><path d="M14 60c3-1.6 6 1.6 9 0s6 1.6 9 0 6 1.6 9 0" opacity=".55"/>' + // el agua
      '<path d="M55 38q-3 1-5 5" stroke-width="1" opacity=".7"/><circle cx="45" cy="48" r="4.4" fill="#F3D59A" stroke="#FFF6D2"/><circle cx="45" cy="48" r="2" stroke="#8C6420" stroke-width=".9"/>', // la moneda
  },
  museos_vaticanos: {
    ancho: 110, alto: 57, caja: '1 9 102 53', grosor: 1.7,
    // Las dos manos de la Creacion, de contorno: la de la izquierda sube y la de la derecha es la misma girada; los indices se quedan a un paso.
    dibujo: ['', 'rotate(180 51.8 34.7)']
      .map((giro) => '<g transform="' + giro + '"><path fill="rgba(243,213,154,.22)" d="M2 44C10 42 15 36 23 32.6C28 30.6 33 30.8 38 32L48 33.6C50.3 34 50 36.8 47.6 36.6L37.5 35.8C40.5 37 44 38.6 44.2 40.8C44.2 42.8 42 42.8 40.6 41.8C38.6 40.4 37 39.8 35.4 39.6C37.2 41.4 38.8 43.4 37.8 45C36.6 46.4 35 45.2 34 44.2C32.4 42.6 31 42 29.6 41.8C30.4 43.4 31 45.4 29.4 46.2C27.8 46.8 27 45.2 26.4 44.2C25.4 42.8 24 42.8 22 43.6C15 47 10 52 2 55"/><path d="M26 35.4C29 36.4 32 36.4 35 35.6"/></g>')
      .join(''),
  },
}

function Trofeo({ id, destino }: { id: string; destino: string }) {
  const hueco = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const q = QUIETOS[id]
    const svg = q && hueco.current?.querySelector('svg')
    if (!q || !svg) return
    svg.setAttribute('width', String(q.ancho))
    svg.setAttribute('height', String(q.alto))
    svg.setAttribute('viewBox', q.caja)
    svg.setAttribute('stroke-width', String(q.grosor))
    svg.innerHTML = q.dibujo
    hueco.current!.dataset.quieto = '1'
  }, [id])
  return (
    <div ref={hueco} data-trofeo={id} data-destino={destino} style={{ width: 150, height: 150, position: 'relative' }}>
      <Emblema id={id} animado tam={150} fecha={null} />
    </div>
  )
}

createRoot(document.getElementById('trofeos')!).render(
  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 150px)', gap: 20, padding: 20 }}>
    {ids.map(({ id, destino }) => (
      <Trofeo key={id} id={id} destino={destino} />
    ))}
    {dorados.map((d) => (
      <div key={d.id} data-dorado={d.id} data-destino={d.destino} data-nombre={d.nombre} style={{ width: 150, height: 150 }}>
        <EscudoDorado dibujo={d.dibujo} tam={120} />
      </div>
    ))}
  </div>,
)

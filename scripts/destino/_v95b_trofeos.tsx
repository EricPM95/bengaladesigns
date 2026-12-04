/**
 * (V95b, solo para sacar las imagenes) Pinta TODOS los emblemas ocultos de todos los destinos (`data/logros/*.json` › emblemas) con su dibujo real de «encontrado», uno en cada hueco de 150 x 150.
 * Lo usa `generarTrofeosV95b.mjs`: congela las animaciones en el momento elegido y guarda la imagen quieta. No es parte de la app.
 */
import { createRoot } from 'react-dom/client'
import { Emblema } from '../../src/components/logros/dibujos'
import { EscudoDorado } from '../../src/components/logros/dorados/Escudo'

const datos = import.meta.glob('../../data/logros/*.json', { eager: true }) as Record<string, { default: { emblemas?: { id: string }[]; dorados?: { sitios: { id: string; dibujo: string; nombre: string; pendiente?: unknown }[] } } }>
const ids: { id: string; destino: string }[] = []
for (const [ruta, m] of Object.entries(datos)) {
  const destino = ruta.split('/').pop()!.replace('.json', '')
  for (const e of m.default.emblemas ?? []) ids.push({ id: e.id, destino })
}

const dorados = Object.entries(datos).flatMap(([ruta, m]) => (m.default.dorados?.sitios ?? []).filter((s) => !s.pendiente).map((s) => ({ ...s, destino: ruta.split('/').pop()!.replace('.json', '') })))

createRoot(document.getElementById('trofeos')!).render(
  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 150px)', gap: 20, padding: 20 }}>
    {ids.map(({ id, destino }) => (
      <div key={id} data-trofeo={id} data-destino={destino} style={{ width: 150, height: 150, position: 'relative' }}>
        <Emblema id={id} animado tam={150} fecha={null} />
      </div>
    ))}
    {dorados.map((d) => (
      <div key={d.id} data-dorado={d.id} data-destino={d.destino} data-nombre={d.nombre} style={{ width: 150, height: 150 }}>
        <EscudoDorado dibujo={d.dibujo} tam={120} />
      </div>
    ))}
  </div>,
)

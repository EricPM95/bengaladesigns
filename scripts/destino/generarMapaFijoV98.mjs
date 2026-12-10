// (V98) La IMAGEN FIJA del primer paso de crear el viaje («Origen Destino»): el trozo del mapa del mundo que se ve al abrir (Europa, el Mediterráneo y el norte de África), ya trazado, para
// que el mapa NUNCA salga en blanco mientras se baja la silueta entera (`tierra110.json`, 84 KB aparte). Va dentro del código de la pantalla (`mapaFijo.ts`): se pinta en el primer fotograma.
// Es la MISMA proyección y el MISMO dibujo que el mapa de verdad (mismas funciones de `mapaMundo.ts`), recortado a una caja (lo de fuera se aplasta contra el borde, que no se ve) y simplificado.
//   node scripts/destino/generarMapaFijoV98.mjs
import fs from 'node:fs'

const LADO = 2400
const proyectar = (lng, lat) => [((lng + 180) / 360) * LADO, ((1 - Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360)) / Math.PI) / 2) * LADO]
const [cx, cy] = proyectar(6, 34)
const SPAN = 400
// La caja que se dibuja (más grande que lo que se ve a 390 px de ancho; en el ordenador el marco también es de móvil).
const caja = { x0: cx - 330, x1: cx + 330, y0: cy - 480, y1: cy + 620 }
const tierra = JSON.parse(fs.readFileSync('src/components/logros/pantallas/mundo/tierra110.json', 'utf8'))
const LAT_MIN = -75
const LAT_MAX = 80

const aplasta = (p) => [Math.max(caja.x0, Math.min(caja.x1, p[0])), Math.max(caja.y0, Math.min(caja.y1, p[1]))]
function simplificar(pts, e) {
  if (pts.length < 3) return pts
  const [a, b] = [pts[0], pts[pts.length - 1]]
  let max = 0
  let idx = 0
  const dx = b[0] - a[0]
  const dy = b[1] - a[1]
  const L = Math.hypot(dx, dy) || 1
  for (let i = 1; i < pts.length - 1; i++) {
    const d = Math.abs(dy * pts[i][0] - dx * pts[i][1] + b[0] * a[1] - b[1] * a[0]) / L
    if (d > max) { max = d; idx = i }
  }
  if (max <= e) return [a, b]
  return [...simplificar(pts.slice(0, idx + 1), e).slice(0, -1), ...simplificar(pts.slice(idx), e)]
}

let d = ''
for (const anillos of Object.values(tierra)) {
  for (const a of anillos) {
    const n = Math.floor(a.length / 2)
    if (n < 3) continue
    let alguno = false
    const pts = []
    for (let i = 0; i < n; i++) {
      const p = proyectar(a[2 * i] / 10, Math.max(LAT_MIN, Math.min(LAT_MAX, a[2 * i + 1] / 10)))
      if (p[0] >= caja.x0 && p[0] <= caja.x1 && p[1] >= caja.y0 && p[1] <= caja.y1) alguno = true
      pts.push(p)
    }
    // Un anillo que cruza el antimeridiano ya no cae en esta caja (Europa y África no lo cruzan).
    if (!alguno) continue
    if (pts.some((p, i) => i > 0 && Math.abs(p[0] - pts[i - 1][0]) > LADO / 2)) continue
    const limpios = []
    for (const p of pts.map(aplasta)) {
      const u = limpios[limpios.length - 1]
      if (!u || Math.abs(u[0] - p[0]) > 0.01 || Math.abs(u[1] - p[1]) > 0.01) limpios.push(p)
    }
    // Los puntos que quedan pegados al borde de la caja se dejan solo en las esquinas (nunca se ven).
    // (un anillo es cerrado: se parte por la mitad para que la simplificación tenga dos extremos distintos)
    const m = Math.floor(limpios.length / 2)
    const s = [...simplificar(limpios.slice(0, m + 1), 0.5).slice(0, -1), ...simplificar(limpios.slice(m), 0.5)]
    if (s.length < 3) continue
    d += 'M' + s.map((p) => `${Math.round(p[0])} ${Math.round(p[1])}`).join('L') + 'Z'
  }
}
const salida = `// (V98) GENERADO por scripts/destino/generarMapaFijoV98.mjs: no se edita a mano. La imagen fija del mapa de «Origen Destino» (Europa, el Mediterráneo y el norte de África), para que el mapa no salga nunca en blanco.
export const MAPA_FIJO = { cx: ${cx.toFixed(2)}, cy: ${cy.toFixed(2)}, span: ${SPAN}, d: ${JSON.stringify(d)} } as const
`
fs.writeFileSync('src/components/trazo/mapaFijo.ts', salida)
console.log(`mapaFijo.ts: ${(salida.length / 1024).toFixed(1)} KB (${d.length} caracteres de trazado)`)

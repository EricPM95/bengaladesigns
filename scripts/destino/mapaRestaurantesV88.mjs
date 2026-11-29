// V88: dibuja un mapa sencillo (SVG, sin internet) con los restaurantes de Lanzarote a los que se les han puesto coordenadas, y la tabla con su enlace al mapa. Salida: docs/dias/V88_capturas/mapa_restaurantes_lanzarote.svg y .md
import fs from 'node:fs'
const d = JSON.parse(fs.readFileSync('data/dias/lanzarote/_restaurantes.json', 'utf8'))
const filas = new Map()
const recorre = (o) => {
  if (Array.isArray(o)) return o.forEach(recorre)
  if (!o || typeof o !== 'object') return
  if (typeof o.nombre === 'string' && /Mapbox Search Box \(2026-11-29\)/.test(o.coord_fuente ?? '')) filas.set(o.nombre, o)
  Object.values(o).forEach(recorre)
}
recorre(d)
const lista = [...filas.values()]
const W = 900, H = 720, M = 70
const oeste = -13.9, este = -13.35, sur = 28.82, norte = 29.27
const x = (lng) => M + ((lng - oeste) / (este - oeste)) * (W - 2 * M)
const y = (lat) => H - M - ((lat - sur) / (norte - sur)) * (H - 2 * M)
const pts = lista.map((r, i) => `<g><circle cx="${x(r.lng).toFixed(1)}" cy="${y(r.lat).toFixed(1)}" r="7" fill="#C2581C" stroke="#fff" stroke-width="2"/><text x="${(x(r.lng) + 11).toFixed(1)}" y="${(y(r.lat) + 4).toFixed(1)}" font-size="13" font-family="sans-serif" fill="#1C2230">${i + 1}. ${r.nombre.replace(/&/g, 'y')}</text></g>`).join('\n')
const rej = []
for (let lng = -13.9; lng <= -13.35 + 1e-9; lng += 0.1) rej.push(`<line x1="${x(lng).toFixed(1)}" y1="${M}" x2="${x(lng).toFixed(1)}" y2="${H - M}" stroke="#E5DCC8"/><text x="${x(lng).toFixed(1)}" y="${H - M + 18}" font-size="11" text-anchor="middle" fill="#777" font-family="sans-serif">${lng.toFixed(1)}</text>`)
for (let lat = 28.85; lat <= 29.27; lat += 0.1) rej.push(`<line x1="${M}" y1="${y(lat).toFixed(1)}" x2="${W - M}" y2="${y(lat).toFixed(1)}" stroke="#E5DCC8"/><text x="${M - 8}" y="${(y(lat) + 4).toFixed(1)}" font-size="11" text-anchor="end" fill="#777" font-family="sans-serif">${lat.toFixed(2)}</text>`)
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="#FBF7EE"/><text x="${M}" y="34" font-size="18" font-family="serif" fill="#1C2230">Restaurantes de Lanzarote con coordenada nueva (V88): ${lista.length}</text>${rej.join('')}${pts}</svg>`
fs.writeFileSync('docs/dias/V88_capturas/mapa_restaurantes_lanzarote.svg', svg)
const md = ['| # | Restaurante | lat, lng | Mapa | Fuente |', '|---|---|---|---|---|', ...lista.map((r, i) => `| ${i + 1} | ${r.nombre} | ${r.lat}, ${r.lng} | https://www.openstreetmap.org/?mlat=${r.lat}&mlon=${r.lng}#map=18/${r.lat}/${r.lng} | ${r.coord_fuente} |`)].join('\n')
fs.writeFileSync('docs/dias/V88_capturas/restaurantes_lanzarote.md', md + '\n')
console.log(lista.length, 'restaurantes')

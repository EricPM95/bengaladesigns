// V86f: el estado de logros de Lanzarote (y de Roma) armado con los DATOS REALES del destino (colecciones, sitios, nombres, emblemas), para las capturas y pruebaV86f con navegador (demo de logros: sin Supabase).
//   `ganadoHoy` es la MISMA función pura que usa el servidor (`server/logros/vistas.js`), no una copia.
import fs from 'node:fs'
import { ganadoHoy } from '../../server/logros/vistas.js'

const leer = (f) => JSON.parse(fs.readFileSync(f, 'utf8'))
const DESTINOS = {
  lanzarote: { datos: leer('data/logros/lanzarote.json'), catalogo: leer('data/pipeline_v2/lanzarote.json'), sello: 'lanzarote' },
  roma: { datos: (() => { const r = leer('data/logros/roma.json'); return r.destinos ? r.destinos.roma : r })(), catalogo: leer('data/pipeline_v2/roma.json'), sello: 'roma' },
}
const EN_AYER = '2026-11-23T10:00:00Z'
const EN_HOY = '2026-11-25T10:00:00Z'

/**
 * @param {object} o
 * @param {'lanzarote'|'roma'} o.destino
 * @param {string[]} o.vistos sitios ya ganados (de cualquier colección)
 * @param {string[]} o.hoy sitios ganados HOY (deben estar también en `vistos`)
 * @param {string[]} o.emblemas ids de emblemas encontrados; `emblemasHoy` los de hoy
 */
export function estadoDe({ destino = 'lanzarote', vistos = [], hoy = [], emblemas = [], emblemasHoy = [], grado = null, viaje = { id: 'demo', inicio: '2026-11-23', fin: '2026-11-28', hoy: '2026-11-25' } } = {}) {
  const { datos: d, catalogo, sello } = DESTINOS[destino]
  const nombre = Object.fromEntries((catalogo.places ?? []).map((p) => [p.id, p.name]))
  const colecciones = d.colecciones.map((c) => {
    const ganados = c.sitios.filter((s) => vistos.includes(s))
    return { id: c.id, nombre: c.nombre, n: ganados.length, total: c.sitios.length, completa: ganados.length === c.sitios.length, en_tu_ruta: false, nuevo_hoy: c.sitios.some((s) => hoy.includes(s)), sitios: c.sitios.map((s) => ({ sitio: s, visto: vistos.includes(s), nombre: nombre[s] ?? s, en_ruta: false })) }
  })
  const colecs = [...colecciones.filter((c) => c.nuevo_hoy), ...colecciones.filter((c) => !c.nuevo_hoy)]
  const s0 = d.sellos[0]
  const nSello = d.colecciones.find((c) => c.id === s0.coleccion).sitios.filter((s) => vistos.includes(s)).length
  const grados = s0.grados
  const gradoIx = grado ? grados.findIndex((g) => g.grado === grado) : -1
  const siguiente = grados[gradoIx + 1] ?? null
  const tiene = (logro, escalon) => {
    if (logro === 'pedazo') {
      const sitio = String(escalon).split(':')[1]
      return vistos.includes(sitio) ? { en: hoy.includes(sitio) ? EN_HOY : EN_AYER, hoy: hoy.includes(sitio) } : null
    }
    if (logro === 'emblema') return emblemas.includes(escalon) ? { en: emblemasHoy.includes(escalon) ? EN_HOY : EN_AYER, hoy: emblemasHoy.includes(escalon) } : null
    return null
  }
  const deHoy = ganadoHoy({ d, tiene, delHoy: (it) => Boolean(it?.hoy), hoy: viaje.hoy })
  return {
    ok: true,
    destino,
    ciudad: d.ciudad,
    puntito: false,
    sellos: [{ id: sello, nombre: d.ciudad, grado: grado, nombre_grado: grado ? grados[gradoIx].nombre : null, linea: null, n: nSello, total: s0 ? d.colecciones.find((c) => c.id === s0.coleccion).sitios.length : 0, siguiente: siguiente ? { grado: siguiente.grado, faltan: siguiente.desde - nSello, nombre: siguiente.nombre } : null, alcanzados: grados.slice(0, gradoIx + 1).map((g) => g.grado) }],
    colecciones: colecs,
    de_hoy: deHoy,
    secretos: { total: d.emblemas.length, encontrados: emblemas.length, texto: '', encontrados_lista: d.emblemas.filter((e) => emblemas.includes(e.id)).map((e) => ({ id: e.id, nombre: e.nombre, linea: e.linea ?? '', en: emblemasHoy.includes(e.id) ? EN_HOY : EN_AYER })) },
    pendiente: { sorpresas: 0, pedazos: 0, dias_para_reclamar: null, plazo_pasado: true, texto: null },
    viaje,
  }
}
export const NOMBRES = (destino) => Object.fromEntries((DESTINOS[destino].catalogo.places ?? []).map((p) => [p.id, p.name]))
export const DATOS = (destino) => DESTINOS[destino].datos

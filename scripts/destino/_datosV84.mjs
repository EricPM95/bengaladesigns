// V84: datos de ejemplo de los resúmenes (del día y del viaje) para las capturas y la prueba: los de la V79 (Roma y Lanzarote) con la cuenta por categorías que el servidor manda en el resumen DEL DÍA.
import { ROMA, LANZAROTE, VIAJERO, EN } from './_datosV79_a.mjs'
export { ROMA, LANZAROTE, VIAJERO, EN }

const clonar = (x) => JSON.parse(JSON.stringify(x))
/** Lo que cuenta el servidor en `por_categoria` (los viajeros, juntos como «viajero»). */
export function conCuentas(d) {
  const c = clonar(d)
  const por = {}
  for (const g of c.resumen.ganado) {
    const k = g.logro.startsWith('viajero:') ? 'viajero' : g.logro
    por[k] = (por[k] ?? 0) + 1
  }
  c.resumen.por_categoria = por
  return c
}
/** Un día con una sola cosa (R1b): un pedazo de los imprescindibles y la medalla que nace en bronce. */
export function unaSolaCosa() {
  const c = clonar(ROMA)
  c.estado.sellos[0] = { ...c.estado.sellos[0], grado: 'bronce', nombre_grado: 'Primeros pasos en Roma', siguiente: { grado: 'plata', faltan: 3, nombre: 'Roma te atrapa' }, alcanzados: ['bronce'] }
  c.estado.sellos[1] = { ...c.estado.sellos[1], grado: null }
  c.resumen.ganado = [{ clave: 'roma|pedazo|imprescindibles:s0', logro: 'pedazo', escalon: 'imprescindibles:s0', destino: 'roma', en: EN }, { clave: 'roma|sello|roma:bronce', logro: 'sello', escalon: 'roma:bronce', destino: 'roma', en: EN }]
  return conCuentas(c)
}
/** Un día sin nada ganado (R3). */
export function sinNada() {
  const c = clonar(ROMA)
  c.resumen.ganado = []
  c.resumen.por_categoria = {}
  return c
}
/** Un destino sin medalla todavía (gris). */
export function sinMedalla() {
  const c = sinNada()
  c.estado.sellos[0] = { ...c.estado.sellos[0], grado: null, nombre_grado: null, alcanzados: [] }
  c.estado.sellos[1] = { ...c.estado.sellos[1], grado: null }
  return c
}
const degradado = (a, b) => `data:image/svg+xml;base64,${Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="200" height="200" fill="url(#g)"/></svg>`).toString("base64")}`
export const FOTOS = [degradado('#E0B890', '#7A4E2E'), degradado('#9DB4D8', '#3E5A7A'), degradado('#C8B090', '#5A3A2A'), degradado('#E8C89A', '#A8683A'), degradado('#8BB4D6', '#3A5E86')]

/** Pone los datos de ejemplo en la app (módulo `api.ts`) y abre el resumen del día (`manana`: el de ayer por la mañana) o el del viaje. */
export async function abrirResumen(a, d, { tipo = 'dia', manana = false, fotos = FOTOS, fotosTotal = null } = {}) {
  await a.evaluar(`(async () => {
    const api = await window.__imp('/src/components/logros/momentos/api.ts')
    const ui = await window.__imp('/src/components/logros/momentos/useMomentosUI.ts')
    window.__estudioVisor = {}
    api.datosDePrueba.estado = ${JSON.stringify(d.estado)}
    api.datosDePrueba.resumen = ${JSON.stringify(d.resumen)}
    api.datosDePrueba.fotos = ${JSON.stringify(fotos)}
    api.datosDePrueba.fotosTotal = ${fotosTotal === null ? 'undefined' : fotosTotal}
    api.datosDePruebaViajero.v = ${JSON.stringify(VIAJERO)}
    ui.useMomentosUI.getState().${tipo === 'dia' ? `abrirResumenDia({ iso: '${d.estado.viaje.fin}', manana: ${manana} })` : 'abrirResumenViaje()'}
    return true
  })()`)
}

// V86d: capturas en modo iPhone (390x844, demo de logros: no toca Supabase) del botón flotante de logros después del viaje (abre el Resumen del viaje) y del Resumen del viaje
// (sin «Ver todos mis logros», con la tarjeta de sorpresas a la vista, sin fotos repetidas y sin comita suelta).
//   APP_URL=http://localhost:5173 node scripts/destino/_conCola.mjs node scripts/destino/capturasV86d.mjs
// Escribe docs/dias/V86d_capturas/*.jpg. Un Chrome, cerrado al acabar.
import fs from 'node:fs'
import path from 'node:path'
import { abrirViaje } from './_montajeV84.mjs'
import { LANZAROTE, ROMA, FOTOS } from './_datosV84.mjs'

const CAP = path.resolve('docs/dias/V86d_capturas')
fs.mkdirSync(CAP, { recursive: true })
const clonar = (x) => JSON.parse(JSON.stringify(x))
const { a, ev, montar, dia, hay, despejar } = await abrirViaje(true)
try {
  await a.evaluar("window.__imp = (p) => { const e = performance.getEntriesByType('resource').map((r) => r.name).find((n) => n.includes(p)); return import(e ?? p) }; true")
  const d = clonar(LANZAROTE)
  d.estado.viaje = { id: 'demo', inicio: dia(1), fin: dia(5), hoy: dia(7) } // el viaje ya acabó
  const sitio = (s, n, di) => ({ sitio: s, nombre: n, fecha: dia(di), dia: di, colecciones: ['Los imprescindibles de Lanzarote'], falta: ['pedazo'] })
  d.estado.pendiente = { sorpresas: 2, pedazos: 2, dias_para_reclamar: 20, plazo_pasado: false, texto: 'x', pendientes: [sitio('jameos', 'Jameos del Agua', 2), sitio('mirador', 'Mirador del Río', 3)] }
  d.resumen.pendiente = d.estado.pendiente
  await a.evaluar(`(async () => {
    const api = await window.__imp('/src/components/logros/momentos/api.ts')
    window.__estudioVisor = {}
    api.datosDePrueba.estado = ${JSON.stringify(d.estado)}
    api.datosDePrueba.resumen = ${JSON.stringify(d.resumen)}
    api.datosDePrueba.fotos = ${JSON.stringify([FOTOS[0], FOTOS[0], FOTOS[1], FOTOS[2], FOTOS[3]])}
    api.datosDePrueba.fotosTotal = 9
    return true })()`).catch(() => null)
  await montar({ iso: dia(7), min: 9 * 60 })
  await ev("(async () => { (await import('/src/store/useLogrosStore.ts')).useLogrosStore.setState({ puntito: false }); return true })()")
  await a.esp(500)
  await ev("(async () => { (await import('/src/store/useLogrosStore.ts')).useLogrosStore.setState({ puntito: true }); return true })()")
  for (let i = 0; i < 20 && !(await ev("document.querySelector('[data-boton-logros]')?.getAttribute('aria-label')?.includes('Lanzarote') ?? false")); i++) await a.esp(400)
  await despejar(2)
  // El resumen sale solo una vez al acabar el viaje (HOY): se cierra para ver el botón y se vuelve a abrir con él.
  await a.evaluar("(async () => { (await import('/src/components/logros/momentos/useMomentosUI.ts')).useMomentosUI.getState().cerrarResumenViaje(); return true })()")
  await a.esp(1200)
  console.log('boton', await ev("document.querySelector('[data-boton-logros]')?.dataset.botonLogrosAbre + ' | ' + document.querySelector('[data-boton-logros]')?.getAttribute('aria-label')"))
  await a.captura(path.join(CAP, 'boton_flotante_despues_del_viaje.jpg'))
  await a.evaluar("document.querySelector('[data-boton-logros]').click(); true")
  await a.esp(4500)
  console.log('abre resumen:', await hay('[data-resumen-del-viaje]'), '| hoja logros:', await hay('[data-hoja-logros]'))
  await a.captura(path.join(CAP, 'resumen_viaje_arriba.jpg'))
  await a.evaluar("(() => { const h = document.querySelector('[data-resumen-cuerpo]'); if (h) h.scrollTo(0, 99999); return true })()")
  await a.esp(700)
  await a.captura(path.join(CAP, 'resumen_viaje_abajo.jpg'))
  console.log('hecho')
} finally {
  a.cerrar()
}
process.exit(0)

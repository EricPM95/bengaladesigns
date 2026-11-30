// V86f (T3): la hoja que sale al ganar una gema que suma en 3 colecciones (la principal y «También suma en…») y la pantalla de la ronda (UNA, no una por colección). Demo de logros (sin Supabase).
//   APP_URL=http://localhost:5173 node scripts/destino/_conCola.mjs node scripts/destino/capturasV86f_gemas.mjs
import fs from 'node:fs'
import path from 'node:path'
import { abrirViaje } from './_montajeV84.mjs'
const CAP = path.resolve('docs/dias/V86f_capturas')
fs.mkdirSync(CAP, { recursive: true })
const { a, despejar } = await abrirViaje(false)
try {
  await a.evaluar("window.__imp = (p) => { const e = performance.getEntriesByType('resource').map((r) => r.name).find((n) => n.includes(p)); return import(e ?? p) }; true")
  await despejar(2)
  // La hora real de Roma saca la hoja «Hoy ya no da tiempo a todo»: se cierra con [Dejarlo como está] para ver solo lo de las gemas.
  await a.evaluar("(() => { const b = [...document.querySelectorAll('button')].find((x) => (x.textContent || '').trim() === 'Dejarlo como está'); b?.click(); return Boolean(b) })()")
  await a.esp(900)
  const suma = (coleccion, nombre, n, total) => ({ tipo: 'suma', cat: 'pedazo', coleccion, destino: 'roma', nombre, n, total, sitios: ['coliseo'], linea: `${n} de ${total}` })
  await a.evaluar(`(async () => {
    const vs = await window.__imp('/src/components/logros/visto/vistoStore.ts')
    const parada = { tripId: 'demo', dayId: 'd', dayNumber: 1, stopId: 's', nombre: 'Coliseo' }
    vs.abrirHoja({ tipo: 'ganado', parada, nombreSitio: 'Coliseo', fotoDentro: null, mensaje: null, pedazo: ${JSON.stringify({ ...suma('imprescindibles', 'Los imprescindibles de Roma', 1, 8), tambien: ['Las 4 joyas de Roma', 'La Roma antigua'] })} })
    return true })()`)
  await a.esp(2200)
  await a.captura(path.join(CAP, 'app_T3_hoja_al_ganarla.jpg'))
  await despejar(3)
  await a.evaluar(`(async () => {
    const lg = await window.__imp('/src/store/useLogrosStore.ts')
    lg.useLogrosStore.setState({ momentos: ${JSON.stringify([suma('imprescindibles', 'Los imprescindibles de Roma', 1, 8), suma('cuatro_joyas', 'Las 4 joyas de Roma', 1, 4), suma('roma_antigua', 'La Roma antigua', 1, 6)])} })
    return true })()`)
  for (let i = 0; i < 30 && !(await a.evaluar("Boolean(document.querySelector('[data-pedazos-tambien-suma-en]'))")); i++) await a.esp(500)
  await a.esp(5500)
  await a.captura(path.join(CAP, 'app_T3_pantalla_de_gemas.jpg'))
  console.log('hecho')
} finally {
  a.cerrar()
}
process.exit(0)

// V136a: el desarrollo y las pruebas no gastan Mapbox. RUTA, DÍAS (todos los días), EXPLORAR, RESERVAS y HOY en Roma y Lanzarote («nuestra ruta» y «la hago yo»): ni UNA petición a *.mapbox.com.
//   APP_URL=http://localhost:5199 node scripts/destino/pruebaV136a.mjs [codigo]
//   `medir`: cuántos tramos se le preguntarían a Directions al abrir DÍAS, sin la matriz («antes») y con ella («después»), sin que salga ninguna petición.
import fs from 'node:fs'
import { abrirViaje, R } from './_montajeV84.mjs'
import { esMapbox, mapboxBloqueado } from '../../shared/dev/sinMapboxReal.js'

const QUE = process.argv[2] ?? 'todo'
let n = 0
let mal = 0
const debe = (cond, texto) => {
  n++
  if (!cond) mal++
  console.log(cond ? '  bien' : '  MAL', texto)
}

console.log('1. Código')
const leer = (p) => fs.readFileSync(p, 'utf8')
debe(esMapbox('https://api.mapbox.com/x') && esMapbox('https://a.tiles.mapbox.com/x') && !esMapbox('https://mapbox.com.ejemplo.org/x'), 'reconoce lo que es de Mapbox')
const calla = () => undefined
debe(mapboxBloqueado({}, calla) && !mapboxBloqueado({ PERMITIR_MAPBOX_REAL: '1' }, calla) && !mapboxBloqueado({ NODE_ENV: 'production' }, calla) && !mapboxBloqueado({ VERCEL: '1' }, calla), 'el servidor: bloqueado en desarrollo; producción, no')
debe(/\*\.mapbox\.com/.test(leer('scripts/destino/_enLaApp.mjs')), 'el Chrome de prueba corta Mapbox')
for (const f of ['src/lib/mapboxDirections.ts', 'src/lib/mapboxGeocoding.ts', 'src/lib/mapboxReverseGeocode.ts', 'src/lib/mapboxAttractionsSearch.ts', 'src/lib/nearbyPlacesSearch.ts', 'src/lib/portadaDelMapa.ts'])
  debe(!/import\.meta\.env\??\.VITE_MAPBOX_TOKEN/.test(leer(f)), `${f}: la clave para pedir sale de lib/mapbox`)
for (const f of ['server/routeAlgorithm.js', 'server/index.js', 'server/panel/proximamente.js']) debe(/mapboxBloqueado\(\)/.test(leer(f)), `${f}: mira el bloqueo antes de pedir`)

const deMapbox = (v) => v.a.peticiones.filter(esMapbox)

async function viaje(lanza, aMano) {
  const NOM = `${lanza ? 'Lanzarote' : 'Roma'}${aMano ? ' · la hago yo' : ''}`
  console.log(`2. ${NOM}`)
  const v = await abrirViaje(lanza, { rutaApp: '/?cuentas=off&logros=on&logrosDemo=1&apertura=0&hoy2=on&version=pago' })
  const { a, ev } = v
  try {
    if (aMano) await ev(`(async () => { const b = JSON.parse(window.__base); b.planMode = 'manual'; b.days = b.days.map((z) => ({ ...z, dayType: 'manual' })); ${R}.setState({ route: b }); return true })()`)
    for (const modo of ['route', 'days', 'explore', 'bookings', 'today']) {
      await ev(`(() => null)()`)
      await ev(`${R}.getState().setMode('${modo}')`)
      await a.esp(2500)
      if (modo === 'days') {
        const dias = await ev(`${R}.getState().route.days.map((d) => d.id)`)
        for (const id of dias) {
          await ev(`${R}.getState().setActiveDayId(${JSON.stringify(id)})`)
          await a.esp(900)
        }
      }
      debe(deMapbox(v).length === 0, `${NOM} · ${modo}: ninguna petición a Mapbox (${deMapbox(v).length})`)
    }
  } finally {
    a.cerrar()
  }
}

/** Tramos DISTINTOS que se le preguntarían a Mapbox al abrir todos los días, como la primera vez (sin nada guardado en el móvil). No sale nada: bloqueado, solo se apuntan. */
async function medir(lanza, sinMatriz) {
  const v = await abrirViaje(lanza, { antes: `localStorage.removeItem('jutrip:tramos'); window.__sinTramosSabidos = ${sinMatriz}` })
  const { a, ev } = v
  try {
    await ev(`${R}.getState().setMode('route')`)
    await a.esp(1500)
    await a.evaluar('window.__tramosAMapbox = new Set(); true')
    await ev(`${R}.getState().setMode('days')`)
    const dias = await ev(`${R}.getState().route.days.map((d) => d.id)`)
    for (const id of dias) {
      await ev(`${R}.getState().setActiveDayId(${JSON.stringify(id)})`)
      await a.esp(3000)
    }
    const pedidos = await a.evaluar('window.__tramosAMapbox.size')
    console.log(`  ${lanza ? 'Lanzarote' : 'Roma'} · ${dias.length} días · ${sinMatriz ? 'antes (sin matriz)' : 'después'}: Directions ${pedidos} · salidas de verdad ${deMapbox(v).length}`)
  } finally {
    a.cerrar()
  }
}

if (QUE === 'medir') {
  for (const lanza of [false, true]) for (const sin of [true, false]) await medir(lanza, sin)
} else if (QUE !== 'codigo') {
  for (const lanza of [false, true]) for (const aMano of [false, true]) await viaje(lanza, aMano)
}
console.log(`\n${n} comprobaciones, ${mal} fallos`)
process.exit(mal ? 1 : 0)

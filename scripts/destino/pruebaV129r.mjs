// (V129r) El pase antes de saber si lo hay, quien va en el coche paga, y el servidor no lee en «Sin pase (prueba)».
//   node scripts/destino/pruebaV129r.mjs       → reglas y servidor
//   APP_URL=http://localhost:5199 node scripts/destino/pruebaV129r.mjs app   → además, las pantallas (Chrome, sin Supabase): Roma y Lanzarote, «nuestra ruta» y «la hago yo»
import { createServer } from 'vite'
import { registrarLeerBillete } from '../../server/billete/lectura.js'

let n = 0
let fallos = 0
const debe = (ok, que) => {
  n++
  if (!ok) fallos++
  console.log(`  ${ok ? 'bien' : 'MAL '} ${String(que).slice(0, 300)}`)
}

console.log('A. El servidor: en «Sin pase (prueba)» no se lee, aunque la cuenta tenga pase')
let iaLlamada = false
let cadena = []
const app = { post: (ruta, ...h) => { if (ruta === '/api/read-ticket') cadena = h }, get: () => {}, use: () => {} }
for (const sin of [true, false]) {
  registrarLeerBillete(app, { express: { json: () => (_q, _r, s) => s() }, anthropic: { messages: { create: () => { iaLlamada = true } } }, admin: { rpc: async (f) => ({ data: f === 'pases_de' ? [{ estado: 'activo' }] : true, error: null }) }, quienEs: async () => ({ id: 'u1' }), tokenDe: () => 't', cobroPara: async () => true, sinPaseDePrueba: async () => sin, logCallCost: () => {}, extractJsonText: (t) => t, logAnthropicError: () => {} })
  let estado = 200
  let paso = false
  const res = { status: (e) => ((estado = e), res), json: () => res, on: () => res }
  await cadena[0]({ body: {}, headers: {} }, res, () => (paso = true))
  debe(sin ? estado === 403 && !paso : paso, sin ? `rechazado (${estado})` : 'con pase y sin el modo, pasa')
}
debe(!iaLlamada, 'sin llamar a la IA')

console.log('B. Quien va en el coche paga')
const vite = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true }, appType: 'custom', logLevel: 'error' })
const { conLosDelCoche } = await vite.ssrLoadModule('/src/lib/reservaCompartida.ts')
const fila = (clave, datos) => ({ tipo: 'coche', refId: 'coche', clave, datos })
const r = conLosDelCoche({ coche: ['eric'] }, [fila('ali', { respuesta: { va: true } }), fila('leo', { respuesta: { va: true }, precio: { amount: 5 } }), fila('eva', { respuesta: { va: false } })], [{}])
debe(r.coche.join() === 'eric,ali', `se añade quien dijo que sí (no quien lo compró aparte ni quien dijo que no): ${r.coche}`)
await vite.close()

if (process.argv[2] === 'app') {
  const { abrirViaje, R } = await import('./_montajeV84.mjs')
  for (const lanza of [false, true]) {
    const NOM = lanza ? 'Lanzarote' : 'Roma'
    const { a, ev } = await abrirViaje(lanza)
    try {
      for (const aMano of [false, true]) {
        for (const caso of ['pendiente', 'sin pase', 'con pase']) {
          await ev(`(async () => {
            const st = ${R}; const r = JSON.parse(window.__base)
            const { supabase } = await import('/src/lib/supabaseClient.ts')
            const vacio = { select: () => vacio, eq: () => vacio, in: () => vacio, order: () => Promise.resolve({ data: [], error: null }), then: (ok) => ok({ data: [], error: null }) }
            if (supabase) { supabase.from = () => vacio; supabase.rpc = async () => ({ data: null, error: null }) }
            const sin = (await import('/src/store/useSinPasePrueba.ts')).useSinPasePrueba.getState()
            const pago = await import('/src/lib/pago.ts')
            sin.poner(${caso === 'sin pase'})
            st.setState({ route: { ...r, ${aMano ? "planMode: 'manual'," : ''} cuentasEntre: {}, arrivalFlightTime: null, arrivalCodigo: null, arrivalCompania: null, departureFlightTime: null, departureCodigo: null, departureCompania: null }, transportBookings: {}, screen: 'route', reservations: [], accommodationSelections: {} })
            if (${caso === 'pendiente'}) pago.fijarPaseDesconocido('v-' + Math.random()); else pago.fijarServidorDiceSinPase(false, r.id)
            st.getState().setActiveDayId(null); st.getState().setMode('bookings')
            return true })()`)
          await a.esp(1200)
          await ev(`(() => { [...document.querySelectorAll('nav[aria-label="Barra del viaje"] button')].find((x) => /Reservas/i.test(x.textContent))?.click(); return true })()`)
          await a.esp(600)
          await ev(`(async () => { (await import('/src/store/useReservasFocusStore.ts')).useReservasFocusStore.getState().pedir('aloj'); return true })()`)
          await a.esp(900)
          await ev(`(async () => { (await import('/src/store/useAlojamientoUi.ts')).useAlojamientoUi.getState().abrirTuAlojamiento((await import('/src/store/useRouteStore.ts')).useRouteStore.getState().route.days[0].id); return true })()`)
          await a.esp(900)
          await a.esp(900)
          await ev(`(() => { window.__lecturas = 0; window.__leyendo = false; if (!window.__fetchDeAntes) { window.__fetchDeAntes = window.fetch; window.fetch = (...x) => { if (String(x[0]?.url ?? x[0]).includes('/api/read-ticket')) window.__lecturas++; return window.__fetchDeAntes(...x) } } const i = document.querySelector('[data-la-reserva] input[type=file]'); if (!i) return false; const dt = new DataTransfer(); dt.items.add(new File([new Uint8Array([137, 80, 78, 71])], 'reserva.png', { type: 'image/png' })); i.files = dt.files; i.dispatchEvent(new Event('change', { bubbles: true })); window.__leyendo = /Leyendo/.test(document.body.innerText); return true })()`)
          await a.esp(1500)
          const h = JSON.parse(await ev(`JSON.stringify({ reserva: Boolean(document.querySelector('[data-la-reserva]')), junto: Boolean(document.querySelector('[data-subir-en-hoja]')), lecturas: window.__lecturas, leyendo: window.__leyendo || /Leyendo tu/.test(document.body.innerText), conPase: Boolean(document.querySelector('[data-alojamiento-con-pase]')) })`))
          debe(h.reserva && (caso === 'con pase' ? h.conPase : !h.junto && h.lecturas === 0 && !h.leyendo && !h.conPase), `${NOM} · ${aMano ? 'la hago yo' : 'nuestra ruta'} · ${caso}: ${JSON.stringify(h)}`)
          await ev(`(() => { for (const d of document.querySelectorAll('[role=dialog]')) d.querySelector('[data-cruz], button[aria-label="Cerrar"]')?.click(); return true })()`)
          await a.esp(500)
        }
      }
    } finally {
      a.cerrar()
    }
  }
}

console.log(`\n${n} comprobaciones, ${fallos} fallos`)
process.exit(fallos ? 1 : 0)

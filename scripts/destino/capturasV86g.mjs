// V86g: capturas en modo iPhone (390x844) de «Hoy vuelves a casa»: sin vuelo (VLs), con vuelo (VLc) y más abajo (VLc2), en Lanzarote (ACE → BCN) y en Roma; la vuelta en tren y en ferry. No toca Supabase (demo de logros).
//   APP_URL=http://localhost:5173 node scripts/destino/_conCola.mjs node scripts/destino/capturasV86g.mjs [lanza|roma|otros]
// Escribe docs/dias/V86g_capturas/app_*.jpg (o CAP=otra carpeta). Un Chrome, cerrado al acabar.
import fs from 'node:fs'
import path from 'node:path'
import { abrirViaje, R } from './_montajeV84.mjs'

const CAP = path.resolve(process.env.CAP ?? 'docs/dias/V86g_capturas')
fs.mkdirSync(CAP, { recursive: true })
const DEST = process.argv[2] ?? 'lanza'
const lanza = DEST === 'lanza'
const { a, ev, montar, dia } = await abrirViaje(lanza)
const VUELTA = dia(lanza ? 6 : 4)
const sinVuelo = "st.setState({ route: { ...st.getState().route, departureFlightTime: null, planVuelta: null } })"
const conVuelo = (hora) => `
  st.setState({ route: { ...st.getState().route, departureFlightTime: '${hora}', departureFechaVista: '${VUELTA}', departureCodigo: 'VY3063', departureCompania: 'Vueling' } })
  st.setState({ billetes: undefined })`
const textoDe = () => a.evaluar("(document.querySelector('[data-hoy-vuelta-tarjeta]')?.innerText ?? '(sin tarjeta)').replace(/\\s+/g, ' ')")
const sacar = async (nombre, scroll = 0) => {
  await a.esp(1200)
  if (scroll) await a.evaluar(`(() => { const s = document.querySelector('[data-hoy-scroll],main,[data-pantalla-hoy]') ; const el = document.querySelector('[data-hoy-vuelta-tarjeta]'); if (el) el.scrollIntoView({ block: 'start' }); window.scrollBy(0, ${scroll}); return true })()`)
  await a.esp(500)
  await a.captura(path.join(CAP, `app_${nombre}.jpg`))
  console.log(nombre, '|', (await textoDe()).slice(0, 300))
}
try {
  if (DEST === 'lanza' || DEST === 'roma') {
    const p = DEST
    await montar({ iso: VUELTA, min: 10 * 60, setup: sinVuelo })
    await sacar(`VLs_${p}_sin_vuelo`)
    await montar({ iso: VUELTA, min: 10 * 60, setup: conVuelo('19:30') })
    await sacar(`VLc_${p}_con_vuelo`)
    await sacar(`VLc2_${p}_mas_abajo`, 420)
  }
  if (DEST === 'otros') {
    // La vuelta en tren y en ferry (Roma): el medio sale de las respuestas del viaje.
    for (const medio of ['tren', 'ferry']) {
      await montar({ iso: VUELTA, min: 10 * 60, setup: `${sinVuelo}; st.setState({ route: { ...st.getState().route, returnTransportOptionId: '${medio === 'tren' ? 'train' : 'ferry'}' } })` })
      await sacar(`otros_${medio}_sin`)
      await montar({ iso: VUELTA, min: 10 * 60, setup: `${conVuelo('19:30')}; st.setState({ route: { ...st.getState().route, returnTransportOptionId: '${medio === 'tren' ? 'train' : 'ferry'}' } })` })
      await sacar(`otros_${medio}_con`)
    }
  }
} finally {
  a.cerrar()
}

// Captura la ficha del Free Tour (Roma y Lanzarote) a 390 px. Uso: node _conCola.mjs node _v104b_cap_ft.mjs [--lanza] <carpeta> <prefijo>
import fs from 'node:fs'
import { abrirViaje, R } from './_montajeV84.mjs'
const lanza = process.argv.includes('--lanza')
const [carpeta, prefijo] = process.argv.filter((x) => !x.startsWith('--')).slice(2)
fs.mkdirSync(carpeta, { recursive: true })
const datos = JSON.parse(fs.readFileSync(`data/pipeline_v2/${lanza ? 'lanzarote' : 'roma'}.json`, 'utf8'))
const ft = datos.default_free_tour
const v = await abrirViaje(lanza, { rutaApp: '/?cuentas=off&logros=on&logrosDemo=1&apertura=0&hoy2=on' })
const { a } = v
try {
  const entry = { name: ft.name, meeting_point: ft.meeting_point, tip: ft.tip ?? null, covers: ft.covers, duration_min: ft.duration_minutes, coordinates: Array.isArray(ft.coordinates) ? { lat: ft.coordinates[0], lng: ft.coordinates[1] } : { lat: 0, lng: 0 }, photo_name: ft.photo_from }
  await a.evaluar(`(async () => { const { freeTourStopFrom } = await import('/src/lib/freeTourManual.ts'); const st = (${R}).getState(); const s = freeTourStopFrom(${JSON.stringify(entry)}, { id: 'ft104', name: ${JSON.stringify(ft.name)}, placeNames: [${JSON.stringify(ft.name)}], time: '10:00' }); const days = st.route.days.map((d, i) => i === 0 ? { ...d, stops: [...d.stops, s] } : d); st.setRoute({ ...st.route, days }); st.setActiveDayId(days[0].id); st.setMode('days'); return true })()`)
  await a.esp(2500)
  await a.evaluar(`(() => { const t = Array.from(document.querySelectorAll('span.font-display')).find((x) => x.textContent.startsWith(${JSON.stringify(ft.name)})); (t.closest('button') ?? t).click(); return Boolean(t) })()`)
  let abierta = false
  for (let i = 0; i < 40 && !abierta; i++) { await a.esp(500); abierta = await a.evaluar("Boolean(document.querySelector('[data-ficha-panel] [data-ficha-cuerpo] [data-ficha-seccion], [data-ficha-panel] [data-free-tour-resumen]'))") }
  await a.esp(2500)
  const info = await a.evaluar(`JSON.stringify({ abierta: ${abierta}, secciones: [...document.querySelectorAll('[data-ficha-panel] [data-ficha-seccion]')].map((x) => x.getAttribute('data-ficha-seccion')), banderita: Boolean(document.querySelector('[data-ficha-panel] h1 svg, [data-ficha-panel] h1 img')), datoMal: Boolean(document.querySelector('[data-cuentanos-dato-mal]')), texto: document.querySelector('[data-free-tour-resumen]')?.innerText.replace(/\\s+/g,' ').slice(0,900) })`)
  console.log(info)
  for (const [n, sel, bloque] of [[1, '[data-ficha-panel] [data-ficha-seccion=consejo]', 'start'], [2, '[data-ficha-panel] [data-ficha-seccion=free-tour-veras]', 'start'], [3, '[data-ficha-panel] [data-ficha-seccion=punto-de-encuentro]', 'end']]) {
    await a.evaluar(`(() => { document.querySelector('${sel}')?.scrollIntoView({ block: '${bloque}' }); return true })()`)
    await a.esp(900)
    await a.captura(`${carpeta}/${prefijo}_${n}.jpg`)
  }
} finally { await a.cerrar() }

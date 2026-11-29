// V87: capturas en modo iPhone (390 de ancho, alta para ver el día entero) de DÍAS con cada caso: Free Tour a las 10:00 (Roma), cena movida por una reserva (Lanzarote), excursión sin paradas (Lanzarote y Roma) y el paseo en barco con cena.
//   APP_URL=http://localhost:5173 API_URL=http://localhost:8787 node scripts/destino/_conCola.mjs node scripts/destino/capturasV87.mjs free|exroma   (Roma)
//   … capturasV87.mjs cena,barco,exlz   (Lanzarote). Un solo Chrome cada vez.
// Un Chrome, cerrado al acabar. No toca Supabase (cuentas=off). Escribe docs/dias/V87_capturas/*.jpg y V87_capturas/_textos.json (el texto de cada día, para el REPASO).
import path from 'node:path'
import fs from 'node:fs'
import { abrirV80 } from './_v80_a_comun.mjs'

const CAP = path.resolve('docs/dias/V87_capturas')
fs.mkdirSync(CAP, { recursive: true })
const quiero = (process.argv[2] ?? 'free').split(',')
const R = "(await import('/src/store/useRouteStore.ts')).useRouteStore"
const textos = {}
const alta = async (v, alto = 2300) => { await v.a.cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: alto, deviceScaleFactor: 1, mobile: true }); await v.a.esp(900) }
const baja = (v) => v.a.cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true })
// El viaje de pruebas tiene fechas de noviembre (ya pasadas): Reorganizar no toca los días pasados; se pone en el futuro (la misma duración).
async function aFuturo(v) {
  await v.ev(`(async () => { const st = ${R}; const r = JSON.parse(JSON.stringify(st.getState().route)); r.answers.dateRange = { start: '2027-03-08', end: '2027-03-13' }; st.setState({ route: r, dev_simulated_today_iso: '2027-03-01' }); return true })()`)
  await v.a.esp(800)
}
async function verDia(v, n, archivo, clave) {
  await v.ev(`(async () => { const st = ${R}; const r = st.getState().route; const d = r.days.find((x) => x.dayNumber === ${n}); st.getState().setMode('days'); st.getState().setActiveDayId(d.id); return true })()`)
  await v.a.esp(2500)
  await alta(v)
  // Si el día lleva una reserva suelta (la «Otra»), se baja a ella para que se vea con lo que tiene alrededor.
  await v.a.evaluar("(() => { const e = document.querySelector('[data-hoy-reserva-extra]') || document.querySelector('[data-excursion-dia]'); if (e) e.scrollIntoView({ block: 'center' }); return true })()")
  await v.a.esp(1200)
  textos[clave] = await v.a.evaluar("document.body.innerText.replace(/\s+/g, ' ').slice(0, 1800)")
  await v.a.captura(path.join(CAP, archivo))
  await baja(v)
}
const hh = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
void hh

const roma = quiero.includes('free') || quiero.includes('exroma') ? await abrirV80('roma') : null
const lanza = quiero.includes('cena') || quiero.includes('exlz') || quiero.includes('barco') ? await abrirV80('lanza') : null
try {
  if (roma && quiero.includes('free')) {
    const info = await roma.ev(`(async () => { const r = ${R}.getState().route; return { start: r.answers.dateRange?.start, dias: r.days.map((d) => ({ n: d.dayNumber, id: d.id, tipo: d.dayType, paradas: d.stops.length })) } })()`)
    console.log('ROMA', JSON.stringify(info))
    const dia = 2
    const fecha = await roma.ev(`(async () => { const r = ${R}.getState().route; const [y, m, d] = r.answers.dateRange.start.split('-').map(Number); const f = new Date(Date.UTC(y, m - 1, d + ${dia - 1})); return f.toISOString().slice(0, 10) })()`)
    await roma.ev(`(async () => { const st = ${R}; st.getState().addReservation({ id: 'ft-v87', kind: 'entrada', refId: 'Free Tour', name: 'Free Tour por Roma', placeNames: ['Free Tour por Roma'], dateIso: ${JSON.stringify(fecha)}, dayNumber: null, time: '10:00', paraQuien: null }, null, null); return true })()`)
    await roma.a.esp(12000)
    await verDia(roma, dia, 'free_tour_10_dias.jpg', 'free')
  }
  if (lanza && quiero.includes('cena')) {
    await aFuturo(lanza)
    const info = await lanza.ev(`(async () => { const r = ${R}.getState().route; return { start: r.answers.dateRange?.start, dias: r.days.map((d) => ({ n: d.dayNumber, tipo: d.dayType, paradas: d.stops.length, comidas: d.meals.map((m) => m.mealTime + '@' + m.time) })) } })()`)
    console.log('LANZAROTE', JSON.stringify(info))
    const dn = info.dias.find((d) => d.tipo !== 'excursion' && d.paradas > 1 && d.comidas.some((c) => c.startsWith('dinner')))?.n ?? 2
    const cenaMin = info.dias.find((d) => d.n === dn).comidas.find((c) => c.startsWith('dinner'))?.split('@')[1] ?? '20:00'
    const [ch, cm] = cenaMin.split(':').map(Number)
    const ini = ch * 60 + cm - 40
    const fecha = await lanza.ev(`(async () => { const r = ${R}.getState().route; const [y, m, d] = r.answers.dateRange.start.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d + ${dn - 1})).toISOString().slice(0, 10) })()`)
    await lanza.ev(`(async () => { ${R}.getState().addReservation({ id: 'otra-v87', kind: 'otra', refId: 'otra:taller', name: 'Taller de cerámica', placeNames: [], dateIso: ${JSON.stringify(fecha)}, dayNumber: null, time: ${JSON.stringify(hh(ini))}, lugar: 'Teguise', paraQuien: null }, null, null); return true })()`)
    await lanza.a.esp(2500)
    textos.cena_datos = { dia: dn, cenaAntes: cenaMin, reservaA: hh(ini) }
    await verDia(lanza, dn, 'cena_movida_dias.jpg', 'cena')
    await lanza.ev(`(async () => { ${R}.getState().removeReservation?.('otra-v87'); return true })()`)
  }
  if (quiero.includes('exlz') || quiero.includes('exroma')) {
    for (const [v, nombre] of [[lanza, 'lanzarote'], [roma, 'roma']]) {
      if (!v) continue
      const dn = await v.ev(`(async () => { const r = ${R}.getState().route; return r.days.find((d) => d.dayType === 'excursion' || d.isExcursionDay)?.dayNumber ?? null })()`)
      console.log('EXCURSION', nombre, dn)
      if (dn) await verDia(v, dn, `excursion_sin_paradas_${nombre}_dias.jpg`, `excursion_${nombre}`)
    }
  }
  if (lanza && quiero.includes('barco')) {
    await aFuturo(lanza)
    const info = await lanza.ev(`(async () => { const r = ${R}.getState().route; return r.days.map((d) => ({ n: d.dayNumber, tipo: d.dayType, paradas: d.stops.map((s) => s.time + ' ' + s.name + ' (' + s.durationMinutes + ')'), comidas: d.meals.map((m) => m.mealTime + '@' + m.time) })) })()`)
    const cand = info.filter((d) => d.tipo !== 'excursion' && d.paradas.length >= 4)
    const dn = (cand.at(-1) ?? info[1]).n
    console.log('BARCO dia', dn, JSON.stringify(info.find((d) => d.n === dn)))
    const fecha = await lanza.ev(`(async () => { const r = ${R}.getState().route; const [y, m, d] = r.answers.dateRange.start.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d + ${dn - 1})).toISOString().slice(0, 10) })()`)
    textos.barco_antes = info.find((d) => d.n === dn)
    await lanza.ev(`(async () => { ${R}.getState().addReservation({ id: 'barco-v87', kind: 'otra', refId: 'otra:barco', name: 'Paseo en barco con cena al atardecer', placeNames: [], dateIso: ${JSON.stringify(fecha)}, dayNumber: null, time: '19:00', lugar: 'Puerto', paraQuien: null }, null, null); const m = await import('/src/lib/acomodarActividad.ts'); const n = await m.acomodarElDiaALaActividad('barco-v87'); window.__v87_movidas = n; return n })()`)
    await lanza.a.esp(3000)
    textos.barco_movidas = await lanza.ev('window.__v87_movidas')
    textos.barco_despues = await lanza.ev(`(async () => { const r = ${R}.getState().route; return r.days.map((d) => ({ n: d.dayNumber, paradas: d.stops.map((s) => s.time + ' ' + s.name), pend: (d.spareStops ?? []).map((s) => s.name) })) })()`)
    await verDia(lanza, dn, 'barco_cena_dias.jpg', 'barco')
  }
} finally {
  fs.writeFileSync(path.join(CAP, '_textos.json'), JSON.stringify(textos, null, 1))
  if (roma) await roma.cerrar()
  if (lanza) await lanza.cerrar()
}
process.exit(0)

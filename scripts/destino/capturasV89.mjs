// V89 · Capturas de la app (modo iPhone, 390 de ancho; los días largos con el alto de la pantalla estirado para verlos enteros) para ponerlas al lado de su dibujo de Design en REPASO_V89.md.
//   APP_URL=http://localhost:5173 node scripts/destino/_conCola.mjs node scripts/destino/capturasV89.mjs
// Sin Supabase (cuentas=off). Un Chrome, cerrado al acabar. Salida: docs/dias/V89_capturas/app_*.jpg
import path from 'node:path'
import { abrirV80, montar } from './_v80_a_comun.mjs'

const R = "(await import('/src/store/useRouteStore.ts')).useRouteStore"
const SALIDA = 'docs/dias/V89_capturas'
const POMPEYA = { id: 'pompeya_sorrento', title: 'Pompeya y Sorrento', length: 'full-day', durationLabel: '12-13 h', price: 98 }
const FLORENCIA = { id: 'florencia_tren', title: 'Excursión a Florencia en tren de alta velocidad', length: 'full-day', durationLabel: '13 h', price: 149, page: { nameBefore: 'Excursión a', nameDestination: 'Florencia', nameAfter: '' } }
const VENECIA = { id: 'venecia_tren', title: 'Venecia en tren de alta velocidad', length: 'full-day', durationLabel: '15 h', price: 243 }
const tren = (id, time, returnTime, origen, destino, extra = {}) => ({ id, kind: 'tren', refId: id, name: `Tren a ${destino}`, time, returnTime, origen, destinoDeViaje: destino, compania: 'Italo', noMueve: true, unidaA: 'florencia_tren', ...extra })

const v = await abrirV80('roma', { demo: true })
const { a, ev } = v
const alto = async (h) => {
  await a.cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: h, deviceScaleFactor: 1, mobile: true })
  await a.esp(900)
}
const arriba = async (sel = '[data-hoy-excursion]') => {
  await a.evaluar(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (e) e.scrollIntoView({ block: 'start' }); return true })()`)
  await a.esp(900)
}
const foto = (n) => a.captura(path.resolve(`${SALIDA}/app_${n}.jpg`))
try {
  await alto(1500)
  const F = '2026-11-25'
  // EX14 · nada guardado, tren elegido
  await montar(v, { dia: 3, min: 9 * 60, fecha: F, excursion: POMPEYA })
  await a.evaluar(`(async () => { const st = ${R}; const r = JSON.parse(JSON.stringify(st.getState().route)); r.excursionesComoVas = { pompeya: 'tren' }; st.setState({ route: r }); return true })()`)
  await a.esp(1200)
  await arriba()
  await foto('EX14')
  // EX14d · con una excursión (lo de entrada)
  await a.evaluar(`(async () => { const st = ${R}; const r = JSON.parse(JSON.stringify(st.getState().route)); r.excursionesComoVas = null; st.setState({ route: r }); return true })()`)
  await a.esp(1200)
  await arriba()
  await foto('EX14d')
  // EX11 · Florencia en tren, con billete de ida (con código) y el de vuelta que falta, a media tarde
  await montar(v, { dia: 3, min: 15 * 60, fecha: '2026-11-28', excursion: FLORENCIA, pos: { lat: 43.7696, lng: 11.2558 }, reservas: [tren('t-ida', '08:15', '09:50', 'Roma Termini', 'Florencia Santa Maria Novella'), tren('t-vuelta', '19:10', null, 'Florencia Santa Maria Novella', 'Roma Termini')] })
  await a.evaluar(`(async () => { const B = (await import('/src/store/useBilleteStore.ts')).useBilleteStore; const tid = (await import('/src/store/useSyncStore.ts')).useSyncStore.getState().activeTripId ?? null; B.getState().cargar(tid); B.getState().ponerExcursion(tid, 't-ida', { personas: null, localizador: 'K7M2QX', codigo: { texto: 'X', formato: 'qr', imagen: null, dibujo: 'data:image/svg+xml;utf8,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 4 4%22%3E%3Crect width=%224%22 height=%224%22 fill=%22%23000%22/%3E%3C/svg%3E' }, dueno: null }); return true })()`)
  await a.esp(1500)
  await arriba()
  await foto('EX11')
  // EX13 · Venecia, un lugar que aún no está en la app
  await montar(v, { dia: 3, min: 9 * 60, fecha: '2026-11-28', excursion: VENECIA, reservas: [tren('t-ven', '08:15', '12:00', 'Roma Termini', 'Venecia Santa Lucia', { unidaA: 'venecia_tren' })] })
  await a.esp(1200)
  await arriba()
  await foto('EX13')
  // EX10 · organizada
  await montar(v, { dia: 3, min: 9 * 60, fecha: '2026-11-28', excursion: { ...FLORENCIA, id: 'florencia_pisa', title: 'Florencia y Pisa' }, reservas: [{ id: 'r-fl', kind: 'excursion', refId: 'florencia_pisa', name: 'Florencia y Pisa', time: '07:30', excursionId: 'florencia_pisa', locator: 'ABC123' }] })
  await a.esp(1200)
  await arriba()
  await foto('EX10')
  // R14 y R14b · RESERVAS
  await montar(v, { dia: 3, min: 9 * 60, fecha: '2026-11-25', excursion: FLORENCIA, reservas: [tren('t-ida', '08:15', '09:50', 'Roma Termini', 'Florencia Santa Maria Novella', { compania: 'Italo' }), tren('t-vuelta', '19:10', null, 'Florencia Santa Maria Novella', 'Roma Termini', { compania: 'Italo' })] })
  await a.evaluar(`(async () => { const B = (await import('/src/store/useBilleteStore.ts')).useBilleteStore; const tid = (await import('/src/store/useSyncStore.ts')).useSyncStore.getState().activeTripId ?? null; B.getState().cargar(tid); for (const id of ['t-ida']) B.getState().ponerExcursion(tid, id, { personas: null, localizador: 'K7M2QX', codigo: { texto: 'X', formato: 'qr', imagen: null, dibujo: 'data:image/svg+xml;utf8,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 4 4%22%3E%3Crect width=%224%22 height=%224%22 fill=%22%23000%22/%3E%3C/svg%3E' }, dueno: null }); ${R}.getState().setMode('bookings'); return true })()`)
  await a.esp(2000)
  await a.evaluar("(() => { if (!document.querySelector('[data-excursion-unida]')) document.querySelector('[data-cabecera-clara=\"excursiones\"]')?.click(); return true })()")
  await a.esp(1200)
  await arriba('[data-cabecera-excursiones]')
  await foto('R14b')
  // R14 · los dos con su código
  await a.evaluar(`(async () => { const B = (await import('/src/store/useBilleteStore.ts')).useBilleteStore; const tid = (await import('/src/store/useSyncStore.ts')).useSyncStore.getState().activeTripId ?? null; B.getState().ponerExcursion(tid, 't-vuelta', { personas: null, localizador: 'K7M2QY', codigo: { texto: 'X', formato: 'qr', imagen: null, dibujo: 'data:image/svg+xml;utf8,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 4 4%22%3E%3Crect width=%224%22 height=%224%22 fill=%22%23000%22/%3E%3C/svg%3E' }, dueno: null }); return true })()`)
  await a.esp(1200)
  await foto('R14')
  // R15 · DÍAS (Pompeya, como en la prueba: el día con su excursión elegida y un billete unido)
  await montar(v, { dia: 3, min: 9 * 60, fecha: F, excursion: POMPEYA, reservas: [{ id: 'r-t', kind: 'tren', refId: 'r-t', name: 'Tren a Pompeya', time: '08:15', returnTime: '10:40', origen: 'Roma Termini', destinoDeViaje: 'Pompei Scavi', compania: 'Trenitalia', noMueve: true, unidaA: 'pompeya_sorrento' }, { id: 'r-t2', kind: 'tren', refId: 'r-t2', name: 'Tren a Roma', time: '19:10', origen: 'Pompei Scavi', destinoDeViaje: 'Roma Termini', compania: 'Trenitalia', noMueve: true, unidaA: 'pompeya_sorrento' }] })
  await a.evaluar(`(async () => { const B = (await import('/src/store/useBilleteStore.ts')).useBilleteStore; const tid = (await import('/src/store/useSyncStore.ts')).useSyncStore.getState().activeTripId ?? null; B.getState().cargar(tid); B.getState().ponerExcursion(tid, 'r-t', { personas: null, localizador: 'K7M2QX', codigo: { texto: 'X', formato: 'qr', imagen: null, dibujo: 'data:image/svg+xml;utf8,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 4 4%22%3E%3Crect width=%224%22 height=%224%22 fill=%22%23000%22/%3E%3C/svg%3E' }, dueno: null }); const st = ${R}; const r = JSON.parse(JSON.stringify(st.getState().route)); const d = r.days.find((x) => x.dayNumber === 3); d.interruptor = { mode: 'excursion', default: 'excursion', excursionId: 'pompeya_sorrento', percentPhrase: null, other: null }; st.setState({ route: r }); st.getState().setMode('days'); st.getState().setActiveDayId(d.id); return true })()`)
  await a.esp(3000)
  console.log('R15 billetes', await ev("document.querySelectorAll('[data-fila-billete-unido]').length"))
  await arriba('[data-billetes-unidos]')
  await foto('R15')
  // EX14i · La Graciosa, solo dos opciones (Lanzarote)
  console.log('capturas de Roma hechas')
} finally {
  v.cerrar()
}
const w = await abrirV80('lanza')
try {
  await w.a.cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 1500, deviceScaleFactor: 1, mobile: true })
  const dia = w.sonda.dias.find((d) => d.tipo === 'excursion').n
  await montar(w, { dia, fecha: '2026-11-27', min: 8 * 60 })
  await w.a.esp(1200)
  await w.a.evaluar("(() => { document.querySelector('[data-hoy-excursion]')?.scrollIntoView({ block: 'start' }); return true })()")
  await w.a.esp(900)
  await w.a.captura(path.resolve(`${SALIDA}/app_EX14i.jpg`))
  console.log('captura de Lanzarote hecha')
} finally {
  w.cerrar()
}

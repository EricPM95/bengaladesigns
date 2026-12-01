// V90 · Segunda tanda de capturas: el aviso «Venecia ya está en Jutrip…», «La vuelta al mundo» con sus 9 metas y las dos imágenes para compartir (S1 y S2, 1080 × 1920) tal como salen.
//   APP_URL=http://localhost:5173 node scripts/destino/capturasV90_b.mjs
// Sin Supabase (cuentas=off). Un Chrome, cerrado al acabar. Salida: docs/dias/V90_capturas/app_*.jpg y compartir_*.png
import fs from 'node:fs'
import path from 'node:path'
import { abrirV80 } from './_v80_a_comun.mjs'

const SALIDA = 'docs/dias/V90_capturas'
const v = await abrirV80('roma', { demo: true })
const { a } = v
const foto = (n) => a.captura(path.resolve(`${SALIDA}/app_${n}.jpg`))
const viaje = (id, inicio, fin) => ({
  id,
  destination: 'Madrid',
  answers: { dateRange: { start: inicio, end: fin }, originPlace: { name: 'Sídney, Australia', countryCode: 'AU', coordinates: { lat: -33.8688, lng: 151.2093 } } },
  days: [{ id: `${id}-d1`, dayNumber: 1, city: 'Madrid', stops: [{ id: `${id}-p`, name: 'Plaza Mayor', coordinates: { lat: 40.4155, lng: -3.7074 } }] }],
})
const guardarPng = async (nombre) => {
  const data = await a.evaluar(`(async () => { const i = document.querySelector('img[alt="La imagen para compartir"]'); if (!i) return null; const b = await (await fetch(i.src)).blob(); const r = await new Promise((ok) => { const f = new FileReader(); f.onload = () => ok(f.result); f.readAsDataURL(b) }); return JSON.stringify({ d: r, w: i.naturalWidth, h: i.naturalHeight }) })()`)
  if (!data) return null
  const { d, w, h } = JSON.parse(data)
  fs.writeFileSync(path.resolve(`${SALIDA}/compartir_${nombre}.png`), Buffer.from(d.split(',')[1], 'base64'))
  return { w, h }
}
try {
  // 1. El aviso de «Venecia ya está en Jutrip» (la campana), con el texto del servidor.
  const texto = 'Venecia ya está en Jutrip: tus fotos del 12 de marzo te dan 3 gemas y su medalla de bronce'
  await a.evaluar(`(async () => { const S = await import('/src/store/useAvisosStore.ts'); S.useAvisosStore.getState().poner([{ id: 'v90-venecia', tipo: 'sorpresas', texto: ${JSON.stringify(texto)}, quien: null, creado_en: new Date().toISOString(), leido: false, payload: { texto: ${JSON.stringify(texto)}, destino: 'Venecia' }, etiqueta: null, detalle: 'Venecia' }]); S.useAvisosStore.getState().abrir(); return true })()`)
  await a.esp(2000)
  await foto('aviso_venecia')
  await a.evaluar("(async () => { const S = await import('/src/store/useAvisosStore.ts'); S.useAvisosStore.getState().cerrar(); return true })()")
  await a.esp(500)

  // 2. La vuelta al mundo con las 9 metas: cuatro viajes largos acabados (Sídney ↔ Madrid) y, en otra captura, solo uno.
  const poner = (n) => a.evaluar(`(async () => { const Y = await import('/src/store/useSyncStore.ts'); const viajes = ${JSON.stringify([viaje('t1', '2025-01-05', '2025-01-12'), viaje('t2', '2025-05-05', '2025-05-12'), viaje('t3', '2025-09-05', '2025-09-12'), viaje('t4', '2026-01-05', '2026-01-12')])}.slice(0, ${n}).map((route) => ({ id: route.id, route, created_at: '2025-01-01T00:00:00Z', updated_at: '2026-01-13T00:00:00Z' })); Y.useSyncStore.setState({ savedTrips: viajes }); return true })()`)
  await poner(4)
  await a.evaluar("(async () => { const P = await import('/src/components/logros/pantallas/useLogrosPantallas.ts'); P.useLogrosPantallas.getState().abrir({ t: 'vuelta_mundo' }); return true })()")
  await a.esp(5000)
  await foto('vuelta_9_metas_arriba')
  await a.evaluar("(() => { const e = document.querySelector('[data-metas]'); if (e) e.scrollIntoView({ block: 'center' }); return true })()")
  await a.esp(800)
  await foto('vuelta_9_metas')
  // 3. S1 · [Compartir] de la vuelta al mundo: la imagen.
  await a.evaluar("(() => { document.querySelector('[data-compartir-vuelta]')?.click(); return true })()")
  await a.esp(6000)
  await foto('compartir_S1_pantalla')
  const s1 = await guardarPng('S1_vuelta_al_mundo')
  const letra = await a.evaluar("JSON.stringify({ serif: document.fonts.check(\"400 20px 'Instrument Serif'\"), geist: document.fonts.check(\"400 20px 'Geist'\"), mono: document.fonts.check(\"400 20px 'Geist Mono'\") })")
  console.log('S1', JSON.stringify(s1), 'fuentes', letra)
  await a.evaluar("(async () => { const M = await import('/src/components/logros/momentos/useMomentosUI.ts'); M.useMomentosUI.getState().cerrarCompartir(); return true })()")
  await a.esp(500)
  // 4. S2 · [Compartir mi día]: con tres fotos de ese día.
  await a.evaluar(`(async () => { const M = await import('/src/components/logros/momentos/useMomentosUI.ts'); M.useMomentosUI.getState().abrirCompartir({ tipo: 'dia', ciudad: 'Roma', manana: false, medalla: { id: 'roma', grado: 'oro' }, lineas: ['3 gemas nuevas', '1 emblema oculto', '1 medalla de bronce'], iso: '2026-03-12', fotos: ['/fotos/roma/dia_coliseo.jpg', '/fotos/roma/dia_fontana_de_trevi.jpg', '/fotos/roma/dia_basilica_san_pedro.jpg'] }); return true })()`)
  await a.esp(6000)
  await foto('compartir_S2_pantalla')
  const s2 = await guardarPng('S2_mi_dia')
  console.log('S2', JSON.stringify(s2))
  await a.evaluar("(async () => { const M = await import('/src/components/logros/momentos/useMomentosUI.ts'); M.useMomentosUI.getState().cerrarCompartir(); return true })()")
  await a.evaluar(`(async () => { const M = await import('/src/components/logros/momentos/useMomentosUI.ts'); M.useMomentosUI.getState().abrirCompartir({ tipo: 'dia', ciudad: 'Roma', manana: false, medalla: { id: 'roma', grado: 'oro' }, lineas: ['1 colección', '2 gemas nuevas'], iso: '2026-03-12', fotos: [] }); return true })()`)
  await a.esp(5000)
  const s2b = await guardarPng('S2_mi_dia_sin_fotos')
  console.log('S2 sin fotos', JSON.stringify(s2b))
} finally {
  await a.cerrar()
}

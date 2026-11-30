// V86c: capturas en modo iPhone (390x844, demo de logros: no toca Supabase) de H6 con la foto del Mirador del Río (también con la foto guardada rota) y de [Usar mi ubicación] («Buscando…» y «Activa tu ubicación»).
//   APP_URL=http://localhost:5173 node scripts/destino/_conCola.mjs node scripts/destino/capturasV86c.mjs
// Escribe docs/dias/V86c_capturas/*.jpg. Un Chrome, cerrado al acabar.
import fs from 'node:fs'
import path from 'node:path'
import { abrirViaje } from './_montajeV84.mjs'

const CAP = path.resolve('docs/dias/V86c_capturas')
fs.mkdirSync(CAP, { recursive: true })
const { a, ev, montar, dia, hay, despejar } = await abrirViaje(true)
const R = "(await import('/src/store/useRouteStore.ts')).useRouteStore"
try {
  const esperarH6 = async () => { for (let i = 0; i < 30 && !(await hay('[data-sitio-sin-marcar]')); i++) await despejar(1); await a.esp(4500) }
  // 1. H6 con las fotos de la app (el Mirador del Río con la suya)
  await montar({ iso: dia(3), min: 9 * 60, marcar: 2, paradas: 6, hechas: 1 })
  await esperarH6()
  await a.captura(path.join(CAP, 'H6_mirador_con_foto_app.jpg'))
  // 2. H6 con la foto del Mirador guardada en el viaje que ya no existe: sale la del servidor (antes, un cuadro en blanco)
  await montar({ iso: dia(3), min: 9 * 60, marcar: 2, paradas: 6, hechas: 1, setup: "{ const d = r.days.find((x) => x.dayNumber === 2); const m = d.stops.find((x) => /Mirador del R/i.test(x.name)); if (m) { m.photoUrl = '/fotos/lanzarote/esta_foto_ya_no_existe.jpg'; m.photoSmall = m.photoUrl; m.photoMini = null } }" })
  await esperarH6()
  await a.captura(path.join(CAP, 'H6_mirador_foto_rota_plan_b.jpg'))
  // 3. [Usar mi ubicación] con el móvil que dice «no»
  await ev(`(async () => { ${R}.getState().setMode('explore'); return true })()`)
  await montar({ iso: dia(3), min: 9 * 60, marcar: 2, paradas: 6, hechas: 0 })
  await ev("(async () => { const m = await import('/src/lib/avisosUnaVez.ts'); const id = (await import('/src/store/useRouteStore.ts')).useRouteStore.getState().route.id; m.marcarDicho(id, '" + dia(2) + "', 'cierre-del-dia'); return true })()")
  for (let i = 0; i < 6; i++) await despejar(1)
  await ev("(() => { const b = [...document.querySelectorAll('button')].find((x) => /Dejarlo como está/.test(x.textContent || '')); if (b) b.click(); return true })()")
  await a.esp(800)
  // El móvil tarda en decir «no» (para poder ver «Buscando…»)
  await ev("(() => { navigator.geolocation.getCurrentPosition = (ok, err) => { setTimeout(() => err && err({ code: 1, message: 'denied' }), 1500) }; return true })()")
  await ev("(() => { document.querySelector('[data-hoy-usar-ubicacion],[data-hoy-ubicacion-boton]')?.scrollIntoView({ block: 'center' }); return true })()")
  await a.esp(500)
  await ev("(() => { document.querySelector('[data-hoy-usar-ubicacion],[data-hoy-ubicacion-boton]')?.click(); return true })()")
  await a.esp(500)
  await a.captura(path.join(CAP, 'ubicacion_1_buscando.jpg'))
  for (let i = 0; i < 20 && !/Activa tu ubicación/.test(await ev('document.body.innerText')); i++) await a.esp(250)
  await a.esp(700)
  await a.captura(path.join(CAP, 'ubicacion_2_activa_tu_ubicacion.jpg'))
  console.log('hecho')
} finally {
  a.cerrar()
}
process.exit(0)

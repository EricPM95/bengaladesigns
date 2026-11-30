// V86f (P1): «Mis viajes» del Perfil con el icono de logros en cada viaje TERMINADO (la medalla actual de su destino o la copa); sin icono en el viaje en curso y en el próximo. Demo de logros (sin Supabase).
//   APP_URL=http://localhost:5173 node scripts/destino/_conCola.mjs node scripts/destino/capturasV86f_perfil.mjs
import fs from 'node:fs'
import path from 'node:path'
import { preparar, ponerViajes, abrirPerfil } from './_v83_preparar.mjs'
const CAP = path.resolve('docs/dias/V86f_capturas')
fs.mkdirSync(CAP, { recursive: true })
const P = await preparar()
const { app, ev } = P
try {
  await ponerViajes(P)
  // Lo que manda el servidor en `destinos` (GET /api/logros/perfil): Roma con la medalla de oro y Lanzarote con la de bronce; Sevilla, Nueva York y Estambul, sin medalla (viajes hechos sin destino de logros: la copa).
  await ev(`__imp('/src/lib/logrosDemo_perfil.ts').then((m) => { m.ponerPerfilDemo({ destinos: [{ clave: 'roma', ciudad: 'Roma', sello: { id: 'roma', grado: 'oro' }, medallas: { n: 3, total: 4 }, colecciones: { n: 1, total: 11 }, secretos: { n: 3, total: 14 } }, { clave: 'lanzarote', ciudad: 'Lanzarote', sello: { id: 'lanzarote', grado: 'bronce' }, medallas: { n: 1, total: 4 }, colecciones: { n: 0, total: 7 }, secretos: { n: 1, total: 11 } }] }); return true })`)
  await abrirPerfil(P)
  await ev("document.querySelector('[data-mis-viajes]')?.scrollIntoView({ block: 'start' }); true")
  await app.esp(1200)
  const tarjetas = JSON.parse(await ev("JSON.stringify([...document.querySelectorAll('[data-tarjeta-de-viaje]')].map((t) => ({ id: t.dataset.tarjetaDeViaje, etiqueta: t.dataset.etiquetaDeViaje, icono: t.querySelector('[data-logros-del-viaje]')?.dataset.logrosDelViajeIcono ?? 'sin icono' })))"))
  console.log(tarjetas.map((t) => `${t.id} (${t.etiqueta}): ${t.icono}`).join('\n'))
  for (const id of ['v-lanzarote', 'v-roma-2', 'v-sevilla']) {
    await ev(`(() => { const t = document.querySelector('[data-tarjeta-de-viaje="${id}"]'); t?.scrollIntoView({ inline: 'center', block: 'nearest' }); return Boolean(t) })()`)
    await app.esp(900)
    await app.captura(path.join(CAP, `app_P1_${id}.jpg`))
  }
  // Al tocar el icono de logros de un viaje terminado: el Resumen del viaje de ESE viaje
  await ev(`document.querySelector('[data-tarjeta-de-viaje="v-roma-2"] [data-logros-del-viaje]')?.click(); true`)
  await app.esp(4500)
  console.log('abre el Resumen del viaje:', await ev("Boolean(document.querySelector('[data-resumen-del-viaje]'))"))
  await app.captura(path.join(CAP, 'app_P1_abre_resumen.jpg'))
  console.log('hecho')
} finally {
  app.cerrar()
}
process.exit(0)

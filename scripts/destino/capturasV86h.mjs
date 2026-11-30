// V86h: capturas en modo iPhone (390x844) del día de vuelta de Lanzarote (con y sin el coche guardado en RESERVAS), de las dos tarjetas de la vuelta (con pase y sin pase) y de la hoja tras ganar una gema. Demo (sin Supabase).
//   APP_URL=http://localhost:5173 node scripts/destino/_conCola.mjs node scripts/destino/capturasV86h.mjs [coche|pase|gema]
// Escribe docs/dias/V86h_capturas/*.jpg. Un Chrome a la vez, cerrado al acabar.
import fs from 'node:fs'
import path from 'node:path'
import { ABRIR } from './_montajeV79_a.mjs'
import { abrirViaje } from './_montajeV84.mjs'

const CAP = path.resolve('docs/dias/V86h_capturas')
fs.mkdirSync(CAP, { recursive: true })
const QUE = process.argv[2] ?? 'todo'
const COCHE = { provider: 'Cicar', startDate: '2026-11-08', endDate: '2026-11-13', precio: null, codigo: 'CK-48213', lugarDevolucion: 'Aeropuerto de Lanzarote (Arrecife)', horaDevolucion: '16:15' }
const BILLETE = { terminal: '1', asiento: '12A', localizador: 'K7M2QX', qr: true }

async function sacarTarjeta(a, nombre, sel = '[data-hoy-vuelta-tarjeta],[data-hoy-vuelves-h14]') {
  await a.evaluar(`(() => { const c = document.querySelector('${sel}'); if (c) c.scrollIntoView({ block: 'start' }); return true })()`)
  await a.esp(1500)
  await a.captura(path.join(CAP, nombre))
  console.log(nombre, '|', String(await a.evaluar(`(document.querySelector('${sel}') ?? document.body).innerText.replace(/\\s+/g, ' ').slice(0, 260)`)))
}

if (QUE === 'todo' || QUE === 'coche') {
  const { a, montar } = await ABRIR(true)
  try {
    await montar({ hora: '18:05', min: 10 * 60, coche: COCHE, billete: BILLETE })
    await sacarTarjeta(a, 'lanza_vuelta_con_coche_guardado.jpg')
    await montar({ hora: '18:05', min: 10 * 60, coche: null, billete: BILLETE })
    await sacarTarjeta(a, 'lanza_vuelta_sin_coche_guardado.jpg')
    await montar({ hora: '19:40', min: 16 * 60 + 50, salio: 15 * 60 + 30, coche: COCHE })
    await a.evaluar("(() => { const c = document.querySelector('[data-hoy-cerrar-viaje]'); if (c) c.scrollIntoView({ block: 'center' }); return true })()")
    await a.esp(1500)
    await a.captura(path.join(CAP, 'lanza_ya_en_el_aeropuerto_cerrar_claro.jpg'))
  } finally {
    a.cerrar()
  }
}
if (QUE === 'todo' || QUE === 'pase') {
  const { a, montar } = await ABRIR(true)
  try {
    for (const [sinPase, nombre] of [[false, 'vuelta_CON_pase.jpg'], [true, 'vuelta_SIN_pase.jpg']]) {
      await montar({ hora: '18:05', min: 10 * 60, coche: COCHE, billete: BILLETE, sinPase })
      await sacarTarjeta(a, nombre)
    }
  } finally {
    a.cerrar()
  }
}
if (QUE === 'todo' || QUE === 'gema') {
  const { a, despejar } = await abrirViaje(false)
  try {
    await a.evaluar("window.__imp = (p) => { const e = performance.getEntriesByType('resource').map((r) => r.name).find((n) => n.includes(p)); return import(e ?? p) }; true")
    await despejar(2)
    await a.evaluar("(() => { const b = [...document.querySelectorAll('button')].find((x) => (x.textContent || '').trim() === 'Dejarlo como está'); b?.click(); return Boolean(b) })()")
    await a.esp(900)
    await a.evaluar(`(async () => {
      const vs = await window.__imp('/src/components/logros/visto/vistoStore.ts')
      const parada = { tripId: 'demo', dayId: 'd', dayNumber: 1, stopId: 's', nombre: 'Coliseo' }
      vs.abrirHoja({ tipo: 'ganado', parada, nombreSitio: 'Coliseo', fotoDentro: null, mensaje: null, esImportante: true, pedazo: { tipo: 'suma', cat: 'pedazo', coleccion: 'imprescindibles', destino: 'roma', nombre: 'Los imprescindibles de Roma', n: 1, total: 8, sitios: ['coliseo'], linea: '1 de 8' } })
      return true })()`)
    await a.esp(2200)
    await a.captura(path.join(CAP, 'hoja_tras_una_gema_sin_recuerdo.jpg'))
    console.log('hoja gema |', String(await a.evaluar("document.body.innerText.replace(/\\s+/g, ' ').slice(0, 300)")))
  } finally {
    a.cerrar()
  }
}
process.exit(0)

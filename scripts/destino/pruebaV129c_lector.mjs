// (V129c) LA LECTURA CON EL LECTOR DE VERDAD. Se lanza A MANO (cuesta unos céntimos), nunca en el build:  node scripts/destino/pruebaV129c_lector.mjs [carpeta]
// Usa la ruta real del servidor (server/billete/lectura.js) con la IA de verdad y los documentos de PRUEBA de Eric (sin nada real). No toca Supabase.
import fs from 'node:fs'
import path from 'node:path'
import express from 'express'
import { config } from 'dotenv'
import Anthropic from '@anthropic-ai/sdk'

config({ path: '.env.local', quiet: true })
const { registrarLeerBillete } = await import('../../server/billete/lectura.js')

const carpeta = process.argv[2] ?? path.join(process.env.USERPROFILE ?? '', 'Downloads', 'hoy', 'pruebas')
const paradas = []
const anthropic = new Anthropic()
const crear = anthropic.messages.create.bind(anthropic.messages)
anthropic.messages.create = async (p) => {
  const r = await crear(p)
  paradas.push({ parada: r.stop_reason, salida: r.usage?.output_tokens })
  return r
}
const app = express()
app.use((req, res, next) => { res.set({ 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*' }); if (req.method === 'OPTIONS') return res.end(); next() })
registrarLeerBillete(app, {
  anthropic,
  MODEL: 'claude-sonnet-4-6',
  logCallCost: () => {},
  extractJsonText: (t) => { const f = t.trim().match(/```(?:json)?\s*([\s\S]*?)```/i); return (f ? f[1] : t).trim() },
  logAnthropicError: (c, e) => console.log(`  [${c}] ${e?.message ?? e}`),
  express,
  admin: { rpc: async () => ({ data: true, error: null }) },
  quienEs: async () => ({ id: 'prueba', is_anonymous: false }),
  tokenDe: () => 'x',
  cobroPara: async () => false,
})
const servidor = app.listen(0)
const url = `http://127.0.0.1:${servidor.address().port}/api/read-ticket`

let n = 0
let fallos = 0
const debe = (ok, que) => {
  n++
  if (!ok) fallos++
  console.log(`  ${ok ? 'bien' : 'MAL '} ${que}`)
}
const leer = async (archivo, tipo) => {
  const data = fs.readFileSync(path.join(carpeta, archivo)).toString('base64')
  const media_type = archivo.endsWith('.pdf') ? 'application/pdf' : 'image/png'
  const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ file: { data, media_type }, year_hint: 2027, ...(tipo ? { tipo } : {}), ...(tipo ? {} : { mode: 'avion' }) }) })
  const d = await r.json()
  console.log(`\n${archivo}${tipo ? ` (${tipo})` : ''} → ${r.status} · ${JSON.stringify(paradas.at(-1))}`)
  // (V129c) Lo que no puede volver a pasar: que no llegue nada.
  debe(r.ok && Object.entries(d).some(([k, v]) => k !== 'parece' && k !== 'codigo_caja' && k !== 'es_bono' && v != null && v !== false && !(Array.isArray(v) && !v.length) && !(typeof v === 'object' && !Object.values(v).some(Boolean))), 'HA LLEGADO ALGO (si falla: la lectura está rota)')
  if (process.env.VER) console.log(JSON.stringify(d))
  return d
}

// Con `app`: los mismos documentos por el lector de LA APP (en un Chrome de prueba, con Vite ya encendido), que habla con este servidor.
if (process.argv.includes('app')) {
  const { abrirApp } = await import('./_enLaApp.mjs')
  const a = await abrirApp()
  try {
    for (const [archivo, fn] of [['7_reserva_vuelos_ida_y_vuelta.pdf', 'leerBillete'], ['15_tarjeta_ALICIA_completa.png', 'leerBillete'], ['9_reserva_hotel.pdf', 'leerReservaAlojamiento'], ['13_compra_entradas_santangelo_3_QR.pdf', 'leerEntrada'], ['13_compra_entradas_santangelo_3_QR.pdf', 'leerEntradasVarias'], ['14_bono_catacumbas_para_canjear.pdf', 'leerEntrada']]) {
      const b64 = fs.readFileSync(path.join(carpeta, archivo)).toString('base64')
      const r = await a.evaluar(`(async () => {
        if (!window.__real) window.__real = window.fetch
        window.fetch = (u, o) => String(u).includes('/api/read-ticket') ? window.__real('${url}', o) : window.__real(u, o)
        const m = await import('/src/lib/billeteLeer.ts')
        const bytes = Uint8Array.from(atob('${b64}'), (c) => c.charCodeAt(0))
        const r = await m.${fn}(new File([bytes], '${archivo}', { type: '${archivo.endsWith('.pdf') ? 'application/pdf' : 'image/png'}' }), { anioPorDefecto: 2027, todo: true })
        return JSON.stringify(r, (k, v) => (k === 'recorte' || k === 'imagen' || (typeof v === 'string' && v.length > 200) ? '…' : v))
      })()`)
      console.log(`\nEN LA APP · ${fn} · ${archivo}\n${r}`)
    }
  } finally { await a.cerrar() }
  servidor.close()
  process.exit(0)
}

const vuelo = await leer('7_reserva_vuelos_ida_y_vuelta.pdf')
const tramo = (i) => vuelo.tramos?.[i] ?? {}
debe(vuelo.tramos?.length === 2 && tramo(0).numero?.replace(/\s/g, '') === 'ZZ1802' && tramo(0).hora_salida === '08:30' && tramo(0).hora_llegada === '11:15', `ida ZZ1802 08:30→11:15: ${tramo(0).numero} ${tramo(0).hora_salida}→${tramo(0).hora_llegada}`)
debe(tramo(1).numero?.replace(/\s/g, '') === 'ZZ1807' && tramo(1).hora_salida === '19:40' && tramo(1).hora_llegada === '21:25', `vuelta ZZ1807 19:40→21:25: ${tramo(1).numero} ${tramo(1).hora_salida}→${tramo(1).hora_llegada}`)
debe(vuelo.pasajeros?.length === 3 && vuelo.total?.amount === 312.45, `3 personas y 312,45 €: ${vuelo.pasajeros?.length} ${vuelo.total?.amount}`)

const tarjeta = await leer('15_tarjeta_ALICIA_completa.png')
debe(tarjeta.asiento === '14E' && tarjeta.origen?.terminal === '1' && tarjeta.hora_embarque === '07:50' && /23/.test(tarjeta.equipaje ?? '') && !tarjeta.origen?.puerta, `14E, T1, embarque 07:50, 23 kg, sin puerta: ${tarjeta.asiento} ${tarjeta.origen?.terminal} ${tarjeta.hora_embarque} ${tarjeta.equipaje} ${tarjeta.origen?.puerta}`)

const hotel = await leer('9_reserva_hotel.pdf', 'alojamiento')
const h = JSON.stringify(hotel)
for (const [que, re] of [['Hotel Prueba Roma', /Hotel Prueba Roma/i], ['entrada 18 ene', /2027-01-18/], ['salida 22 ene', /2027-01-22/], ['14:00', /14:00/], ['11:00', /11:00/], ['teléfono', /\+39|\b0?6[ \d]{7,}/], ['HPR-55120', /HPR-55120/], ['640 €', /640/]]) debe(re.test(h), `hotel: ${que}`)
if (!process.env.VER) console.log('  ' + h.slice(0, 400))

const entradas = await leer('13_compra_entradas_santangelo_3_QR.pdf', 'entrada')
debe(entradas.fecha === '2027-01-21' && entradas.hora === '15:00' && entradas.localizador === 'EPR-30871' && entradas.total?.amount === 54, `21 ene 15:00, EPR-30871, 54 €: ${entradas.fecha} ${entradas.hora} ${entradas.localizador} ${entradas.total?.amount}`)
const varias = await leer('13_compra_entradas_santangelo_3_QR.pdf', 'entradas_varias')
debe(varias.entradas?.length === 3 && varias.entradas.every((e) => e.nombre && e.codigo_caja), `3 QR con nombre: ${varias.entradas?.map((e) => e.nombre).join(', ')}`)

const bono = await leer('14_bono_catacumbas_para_canjear.pdf', 'entrada')
debe(bono.fecha === '2027-01-20' && bono.hora === '16:00' && bono.total?.amount === 45 && bono.es_bono === true, `20 ene 16:00, 45 €, bono: ${bono.fecha} ${bono.hora} ${bono.total?.amount} ${bono.es_bono}`)

servidor.close()
console.log(`\n${n} comprobaciones, ${fallos} fallos`)
process.exit(fallos ? 1 : 0)

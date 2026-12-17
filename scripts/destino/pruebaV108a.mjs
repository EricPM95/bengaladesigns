// V108a: lo que la app cumple de la certificación de Civitatis. Sin llamar al sandbox real: datos simulados.
//   node scripts/destino/pruebaV108a.mjs
import fs from 'node:fs'
import { crearCache } from '../../server/civitatis/cache.js'
import { crearServicioCivitatis } from '../../server/civitatis/servicio.js'
import * as mapeo from '../../server/civitatis/mapeo.js'
import os from 'node:os'
import path from 'node:path'
import { build } from 'esbuild'

const fallos = []
let n = 0
const debe = (c, t) => { n++; if (!c) fallos.push(t) }

const cat = (id, price, originalPrice, canBookAlone = true) => ({ id, text: id === 0 ? 'Adultos' : 'Niños', price, originalPrice, canBookAlone })
const calCon = {
  activityId: '1', currency: 'EUR', hasHours: true,
  schedule: [{ date: '2027-02-01', baseRatesId: ['a'] }],
  baseRates: { a: { hours: [
    { hour: '10:00', quota: -1, rates: [{ id: 0, categories: [cat(0, 45, 60), cat(1, 20, 30, false)] }] },
    { hour: '12:00', quota: 3, rates: [{ id: 0, categories: [cat(0, 53, 53)] }] },
    { hour: '15:00', quota: 0, rates: [{ id: 0, categories: [cat(0, 53, 53)] }] },
  ] } },
}
const calSin = {
  activityId: '2', currency: 'USD', hasHours: false,
  schedule: [{ date: '2027-02-01', baseRatesId: ['b'] }],
  baseRates: { b: { hours: [{ hour: null, quota: -1, rates: [{ id: 0, categories: [cat(0, 21, 21), cat(1, 0, 0, false)] }] }] } },
}

// 1. El precio de cada hora sale del calendario (adulto, el que se reserva solo), con el de antes si es mayor.
const f = mapeo.precioDeLaFranja(calCon.baseRates.a.hours[0])
debe(f.precio === 45 && f.original === 60, 'precio y original de la franja con descuento')
debe(mapeo.precioDeLaFranja(calCon.baseRates.a.hours[1]).original === null, 'sin descuento no hay original')
const d = mapeo.horasParaLaApp(calCon, '2027-02-01', { avisarHasta: 10, ultimasHasta: 3 })
debe(d.conHoras === true && d.horas.length === 2, 'con horas: salen las libres (la de quota 0 no)')
debe(d.horas[0].precio === 45 && d.horas[0].original === 60 && d.horas[1].precio === 53, 'cada hora lleva su precio')
debe(d.precioDia === 45 && d.originalDia === 60 && d.moneda === 'EUR', 'el precio del día es el más barato del calendario y lleva su moneda')

// 2. hasHours falso: solo el día.
const s = mapeo.horasParaLaApp(calSin, '2027-02-01')
debe(s.conHoras === false && s.horas.length === 0 && s.sinPlazas === false, 'hasHours falso: sin horas y con plaza')
debe(s.precioDia === 21 && s.moneda === 'USD', 'hasHours falso: precio del día, en la moneda pedida')
debe(mapeo.horasParaLaApp(calSin, '2027-03-01').sinPlazas === true, 'día fuera del calendario: sin plazas')
debe(mapeo.calendarioConHoras({ hasHours: false, baseRates: calCon.baseRates }) === false, 'hasHours falso manda sobre las franjas')

// 3. La ficha: isCategoryPaxGroup, hasDynamicPrice, originalPrice.
const ficha = mapeo.fichaDeActividad({ id: 9, title: 'X', minimumPrice: 40, originalPrice: 50, currency: 'MXN', isCategoryPaxGroup: true, hasDynamicPrice: true, minimumPaxPerBooking: 2 })
debe(ficha.esGrupo === true && ficha.precioDinamico === true && ficha.minPasajeros === 2, 'la ficha trae grupo, precio dinámico y mínimo')
debe(ficha.original === 50 && ficha.moneda === 'MXN', 'precio de antes mayor: se guarda para tacharlo, con su moneda')
debe(mapeo.fichaDeActividad({ id: 9, title: 'X', minimumPrice: 40, originalPrice: 40, currency: 'EUR' }).original === null, 'precio igual: nada que tachar')
const corta = mapeo.fichaCorta({ id: 9, title: 'X', minimumPrice: 40, originalPrice: 50, currency: 'EUR', hasDynamicPrice: true })
debe(corta.original === 50 && corta.precioDinamico === true && corta.esGrupo === false, 'la tarjeta corta lleva el original y las banderas')

// 4. La moneda del viajero se pide tal cual (si Civitatis la admite); si no, EUR.
const pedidas = []
const cliente = { entorno: 'sandbox', cliente: null, async pedir(ruta, o) { pedidas.push({ ruta, consulta: o?.consulta }); return { ok: true, estado: 200, datos: ruta.startsWith('/calendar') ? calCon : {} } } }
const svc = crearServicioCivitatis({ activa: true, cliente, cache: crearCache() })
await svc.horasLibres(1, '2027-02-01', { moneda: 'usd' })
await svc.horasLibres(1, '2027-02-02', { moneda: 'MXN' })
await svc.horasLibres(1, '2027-02-03', { moneda: 'JPY' })
await svc.horasLibres(1, '2027-02-04', { moneda: '../x' })
await svc.horasLibres(1, '2027-02-05')
const mons = pedidas.map((p) => p.consulta.currency)
debe(mons.join(',') === 'USD,MXN,EUR,EUR,EUR', `monedas pedidas: ${mons.join(',')}`)
const ajustes = JSON.parse(fs.readFileSync('data/civitatis/ajustes.json', 'utf8'))
debe(ajustes.monedas_admitidas.includes('USD') && !ajustes.monedas_admitidas.includes('JPY'), 'lista de monedas admitidas en los ajustes')
debe(ajustes.ttl_segundos.actividad <= 14400 && ajustes.ttl_segundos.calendario <= 14400, 'caché de 4 h como mucho')
debe(ajustes.peticiones_por_segundo <= 20, 'no más de 20 peticiones por segundo')

// 5. Las horas en botones llevan su precio.
const salida = path.join(os.tmpdir(), `horasDeInicio_${process.pid}.mjs`)
await build({ entryPoints: ['src/lib/horasDeInicio.ts'], bundle: true, format: 'esm', platform: 'node', outfile: salida, logLevel: 'silent' })
const { horasDeInicio } = await import(`file://${salida.replace(/\\/g, '/')}`)
fs.rmSync(salida, { force: true })
const botones = horasDeInicio({ libres: d.horas, moneda: d.moneda })
debe(botones[0].precio === 45 && botones[0].original === 60 && botones[0].moneda === 'EUR', 'el botón de la hora lleva precio, original y moneda')

// 6. Los archivos de la certificación existen y no llevan claves ni token.
for (let i = 1; i <= 6; i++) {
  const p = `docs/civitatis/certificacion/logs/caso${i}.jsonl`
  debe(fs.existsSync(p), `log del caso ${i}`)
  if (!fs.existsSync(p)) continue
  const t = fs.readFileSync(p, 'utf8')
  debe(!/eyJ[A-Za-z0-9_-]{10,}/.test(t) && !/"token":"[^(]/.test(t) && !/password|Bearer/i.test(t), `el log ${i} no lleva token ni claves`)
  for (const l of t.trim().split('\n')) { try { JSON.parse(l) } catch { debe(false, `línea no JSON en el log ${i}`) } }
}
debe(fs.existsSync('docs/civitatis/certificacion/RESULTADOS.md') && fs.existsSync('scripts/civitatis/certificacion.mjs'), 'RESULTADOS.md y el script')
debe(/Cómo lo usa JUTRIP/.test(fs.readFileSync('docs/civitatis/certificacion/RESULTADOS.md', 'utf8')), '«Cómo lo usa JUTRIP» en RESULTADOS.md')

console.log(`pruebaV108a: ${n} comprobaciones · ${fallos.length} fallos`)
for (const x of fallos) console.log('  FALLO', x)
process.exit(fallos.length ? 1 : 0)

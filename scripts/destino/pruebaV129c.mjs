// (V129c) Sin IA y sin Supabase: una lectura que falla o sale vacía no cuenta; [Poner a 0] del panel; y el aviso del tope se ve. Con la IA de verdad: pruebaV129c_lector.mjs (a mano).
import fs from 'node:fs'
import express from 'express'
const { registrarLeerBillete, lecturaVacia } = await import('../../server/billete/lectura.js')
const { crearServicioUsuarios } = await import('../../server/panel/usuarios.js')

let n = 0
let fallos = 0
const debe = (ok, que) => {
  n++
  if (!ok) fallos++
  console.log(`  ${ok ? 'bien' : 'MAL '} ${que}`)
}
debe(lecturaVacia({ modo: null, tramos: [], origen: { codigo: null }, es_bono: false }), 'todo null es vacía')
debe(!lecturaVacia({ origen: { codigo: 'BCN' } }), 'con un dato no es vacía')

let dia = 0
let viaje = 0
let respuesta = null
const app = express()
registrarLeerBillete(app, {
  anthropic: { messages: { create: async () => { if (!respuesta) throw new Error('caída'); return { content: [{ type: 'text', text: respuesta }] } } } },
  MODEL: 'x', logCallCost: () => {}, extractJsonText: (t) => t, logAnthropicError: () => {}, express,
  admin: { rpc: async (f) => { if (f === 'registrar_lectura') dia++; if (f === 'devolver_lectura') dia--; if (f === 'registrar_lectura_de_viaje') viaje++; if (f === 'devolver_lectura_de_viaje') viaje--; return { data: true, error: null } } },
  quienEs: async () => ({ id: 'u', is_anonymous: false }), tokenDe: () => 'x', cobroPara: async () => false,
})
const s = app.listen(0)
const pedir = async (r) => {
  respuesta = r
  const res = await fetch(`http://127.0.0.1:${s.address().port}/api/read-ticket`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ file: { data: 'aGk=', media_type: 'image/png' }, trip_id: '11111111-1111-1111-1111-111111111111' }) })
  return res.status
}
debe((await pedir(null)) === 502 && dia === 0 && viaje === 0, `la que falla no cuenta (${dia}, ${viaje})`)
debe((await pedir('esto no es JSON')) === 502 && dia === 0 && viaje === 0, `la respuesta cortada no cuenta (${dia}, ${viaje})`)
debe((await pedir('{}')) === 200 && dia === 0 && viaje === 0, `la vacía no cuenta (${dia}, ${viaje})`)
debe((await pedir('{"asiento":"14E"}')) === 200 && dia === 1 && viaje === 1, `la buena cuenta una (${dia}, ${viaje})`)
s.closeAllConnections()
s.close()

const borrado = []
const admin = {
  from: (t) => {
    const q = { select: () => q, eq: (c, v) => (q.op === 'delete' ? (borrado.push([t, c, v]), q) : q), in: (c, v) => (borrado.push([t, c, v]), q), delete: () => ((q.op = 'delete'), q), maybeSingle: async () => ({ data: { traveler_id: 'ali' } }), then: (ok) => ok({ data: t === 'trip_members' ? [{ user_id: 'eric' }] : [], error: null }) }
    return q
  },
}
const u = crearServicioUsuarios({ admin, datos: () => ({}), leer: async () => ({}), destinos: () => [] })
debe((await u.reiniciarLecturas('x')).estado === 400, 'un viaje que no vale, 400')
const r = await u.reiniciarLecturas('11111111-1111-1111-1111-111111111111')
const de = (t) => borrado.filter((x) => x[0] === t)
debe(r.estado === 200 && de('lecturas_por_viaje').length === 1 && de('lecturas_de_documentos').some((x) => x[1] === 'user_id' && x[2].join() === 'ali,eric') && de('lecturas_de_documentos').some((x) => x[1] === 'dia'), `[Poner a 0] borra el del viaje y el de hoy de sus personas: ${JSON.stringify(borrado.filter((x) => x[0] !== 'trip_members'))}`)

const lee = (f) => fs.readFileSync(f, 'utf8')
debe(/leido\.datos\.aviso \? leido\.datos\.aviso/.test(lee('src/components/route/reservas/LlegadaYVuelta.tsx')), 'la hoja del vuelo enseña el aviso del tope')
debe(/avisarFallo\(d\.aviso/.test(lee('src/components/route/reservas/SubirTarjetas.tsx')) && /avisarFallo\(d\.aviso/.test(lee('src/components/route/reservas/TarjetasDeEmbarque.tsx')), 'las tarjetas enseñan el aviso arriba')
console.log(`\n${n} comprobaciones, ${fallos} fallos`)
process.exitCode = fallos ? 1 : 0

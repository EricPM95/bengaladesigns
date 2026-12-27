// (V128a) El correo reenviado: firma, remitente, lectura, viaje y avisos. Sin red y sin Supabase (todo de mentira). Datos inventados.
//   node scripts/destino/pruebaV128a.mjs
import crypto from 'node:crypto'
import express from 'express'
import { registrarRutaCorreoEntrante, firmaBuena, esParaIgnorar, elegirViaje, textoPlano, resumenDe, MAX_CORREOS_POR_HORA } from '../../server/correoEntrante.js'

let n = 0, fallos = 0
const debe = (ok, que) => { n++; if (!ok) fallos++; console.log((ok ? '  bien ' : '  MAL ') + que) }
const CLAVE = 'whsec_' + Buffer.from('clave-de-mentira-para-la-prueba').toString('base64')
const firmar = (cuerpo, momento = Math.floor(Date.now() / 1000)) => ({ 'svix-id': 'msg_1', 'svix-timestamp': String(momento), 'svix-signature': 'v1,' + crypto.createHmac('sha256', Buffer.from(CLAVE.slice(6), 'base64')).update(`msg_1.${momento}.${cuerpo}`).digest('base64') })

debe(firmaBuena(firmar('{}'), '{}', CLAVE), 'firma buena')
debe(!firmaBuena(firmar('{}'), '{"a":1}', CLAVE) && !firmaBuena({}, '{}', CLAVE) && !firmaBuena(firmar('{}'), '{}', undefined) && !firmaBuena(firmar('{}', 1000), '{}', CLAVE), 'firma mala, sin firma, sin clave o vieja: nada')
debe(esParaIgnorar('no-responder@jutrip.app') && esParaIgnorar('MAILER-DAEMON@x.example') && esParaIgnorar('a@b.example', { 'Auto-Submitted': 'auto-replied' }) && !esParaIgnorar('Ana <ana@b.example>'), 'no se contestan los nuestros, los automáticos ni los «no entregado»')
debe(textoPlano('<style>p{}</style><p>Vuelo&nbsp;VY 100</p><img src="x">') === 'Vuelo VY 100', 'el HTML se queda en texto')
const viajes = [{ id: 'a', destino: 'Roma', inicio: '2027-02-10', fin: '2027-02-14' }, { id: 'b', destino: 'Lanzarote', inicio: '2027-02-12', fin: '2027-02-18' }]
debe(elegirViaje(viajes, 'Fwd: Reserva', { fecha: '2027-02-16', ultima: '2027-02-16', sitios: [] }) === 'b', 'por las fechas')
debe(elegirViaje(viajes, 'Para Roma', { fecha: '2027-02-16', ultima: '2027-02-16', sitios: [] }) === 'a', 'manda el nombre del asunto')
debe(elegirViaje(viajes, 'Reserva', { fecha: '2027-02-13', ultima: '2027-02-13', sitios: ['Lanzarote'] }) === 'b', 'con dos por fechas, por el destino')
debe(elegirViaje(viajes, 'Reserva', { fecha: '2027-02-13', ultima: '2027-02-13', sitios: [] }) === null && elegirViaje(viajes, 'x', { fecha: '2027-08-01', ultima: '2027-08-01', sitios: [] }) === null, 'varios o ninguno: lo elige la persona')
debe(resumenDe('vuelo', { fecha: '2026-10-31', origen: { ciudad: 'Madrid' }, destino: { ciudad: 'Barcelona' } }) === 'tu vuelo Madrid → Barcelona del 31 oct', 'el texto del aviso')

// La ruta entera, con todo de mentira.
const estado = { uid: 'u1', pase: true, correos: [], avisos: [], filas: [], recientes: 0, ia: null, cartas: {} }
const consulta = (datos) => { const q = { select: () => q, eq: () => q, gte: () => q, like: () => q, limit: () => q, then: (ok) => ok(datos()) }; return q }
const admin = {
  rpc: async (nombre, p) => {
    if (nombre === 'cuenta_por_correo') return { data: p.p_correo === 'ana@b.example' ? estado.uid : null, error: null }
    if (nombre === 'pases_de') return { data: estado.pase ? [{ estado: 'activo' }] : [], error: null }
    if (nombre === 'crear_aviso') { estado.avisos.push(p.p_payload.texto); return { data: true } }
    return { data: true, error: null }
  },
  from: (tabla) => ({
    select: (cols, opts) => {
      if (tabla === 'trips') return consulta(() => ({ data: [{ id: 'a', destino: 'Roma', inicio: '2027-02-10', fin: '2027-02-14' }] }))
      if (tabla === 'trip_members') return consulta(() => ({ data: [] }))
      if (opts?.head) return consulta(() => ({ count: estado.recientes }))
      let buscada = null; const q = consulta(() => ({ data: estado.filas.filter((f) => f.huella === buscada).map(() => ({ id: 'ya' })) })); q.eq = (c, v) => { if (c === 'huella') buscada = v; return q }; return q
    },
    insert: async (fila) => { estado.filas.push(fila); return { error: null } },
  }),
}
const anthropic = { messages: { create: async (p) => { estado.pedido = p; return { content: [{ type: 'text', text: JSON.stringify(estado.ia) }] } } } }
const fetchFn = async (url) => ({ ok: true, status: 200, json: async () => estado.cartas[url.split('/').pop()] })
const app = express()
registrarRutaCorreoEntrante(app, { express, admin, env: { RESEND_WEBHOOK_SECRET: CLAVE, RESEND_API_KEY: 'x' }, anthropic, extractJsonText: (t) => t, correo: { enviar: async (c) => void estado.correos.push(c) }, fetchFn, consola: { error: () => {} } })
const servidor = app.listen(0)
const URL_ = `http://127.0.0.1:${servidor.address().port}/api/correo-recibido`
const mandar = async (de, id = 'e1', firma = true) => {
  const cuerpo = JSON.stringify({ type: 'email.received', data: { email_id: id, from: de, subject: 'Fwd: tu reserva' } })
  const r = await fetch(URL_, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(firma ? firmar(cuerpo) : {}) }, body: cuerpo })
  return { estado: r.status, ...(await r.json()) }
}
estado.cartas.e1 = { from: 'ana@b.example', subject: 'Fwd: tu reserva', html: '<p>Vuelo VY 100</p>', headers: {}, attachments: [] }
estado.cartas.e2 = { from: 'otro@b.example', html: '<p>Hola</p>', headers: {} }
estado.ia = { modo: 'avion', numero: 'VY 100', localizador: 'ZZT123', fecha: '2027-02-10', origen: { ciudad: 'Barcelona' }, destino: { ciudad: 'Roma' }, tipo_documento: 'vuelo', pasajeros: [{ nombre: 'ANA', bebe: false, documento: '123' }] }

debe((await mandar('ana@b.example', 'e1', false)).estado === 401 && estado.filas.length === 0, 'sin firma: nada')
let r = await mandar('otro@b.example', 'e2')
debe(r.que === 'sin_cuenta' && estado.correos.at(-1).asunto === 'No encontramos tu cuenta' && estado.correos.at(-1).de.includes('no-responder@jutrip.app') && !estado.pedido, `remitente desconocido: respuesta y sin leer (${r.que})`)
estado.pase = false
r = await mandar('ana@b.example')
debe(r.que === 'sin_pase' && estado.correos.at(-1).asunto === 'Leer reservas es del Pase' && !estado.pedido, 'sin pase: respuesta y sin leer')
estado.pase = true
r = await mandar('ana@b.example')
const fila = estado.filas[0]
debe(r.que === 'guardada' && fila.trip_id === 'a' && fila.tipo === 'vuelo' && fila.lectura.numero === 'VY 100' && /Vuelo VY 100/.test(estado.pedido.messages[0].content.at(-1).text), `con pase: leída y colocada en Roma (${r.que})`)
debe(!JSON.stringify(fila).includes('"123"') && !JSON.stringify(fila).includes('<p>'), 'no se guarda el documento de identidad ni el correo')
debe(estado.avisos.at(-1) === 'Hemos leído tu vuelo Barcelona → Roma del 10 feb. Ábrelo en Reservas para añadirlo.', `aviso: ${estado.avisos.at(-1)}`)
r = await mandar('ana@b.example')
debe(r.que === 'repetida' && estado.avisos.at(-1) === 'Esta reserva ya estaba en tu viaje.' && estado.filas.length === 1, 'la misma otra vez: no se duplica')
estado.ia = { ...estado.ia, fecha: '2027-08-01', localizador: 'ZZT999' }
r = await mandar('ana@b.example')
debe(r.que === 'guardada' && estado.filas[1].trip_id === null && estado.avisos.at(-1) === 'Tienes una reserva por colocar.', 'sin viaje que cuadre: por colocar')
estado.ia = { ...estado.ia, localizador: 'ZZT555', cancelado: true }
r = await mandar('ana@b.example')
debe(r.que === 'cancelado' && estado.filas.length === 2 && /está cancelado/.test(estado.avisos.at(-1)), 'cancelación: avisa y no quita nada')
estado.ia = { tipo_documento: null }
r = await mandar('ana@b.example')
debe(r.que === 'sin_reserva' && estado.correos.at(-1).asunto === 'No hemos encontrado ninguna reserva en este correo', 'un correo sin viaje: respuesta corta')
estado.recientes = MAX_CORREOS_POR_HORA
r = await mandar('ana@b.example')
debe(r.que === 'limite', `más de ${MAX_CORREOS_POR_HORA} por hora: no se lee`)
servidor.close()
console.log(`\n${n} comprobaciones, ${fallos} fallos`)
process.exit(fallos ? 1 : 0)

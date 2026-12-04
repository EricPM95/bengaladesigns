// V94b · §6 Las notificaciones de lo que te espera, con la base de datos y el envío de MENTIRA (no se manda nada de verdad). La usa pruebaV94b.
import fs from 'node:fs'
import { cargarDatosDeAvisos, crearServicioAvisosViaje, registrarRutasAvisosViaje } from '../../server/avisosViaje.js'
import { crearServicioAvisos } from '../../server/avisos.js'
import { localDe, planDelViaje } from '../../shared/avisos/avisosDelViaje.js'
import { claveDeEspera, loGanadoDicho, loQueFaltaEnReservas, planDeEspera } from '../../shared/avisos/avisosDeEspera.js'
import { ESPERA, MAX_LETRAS } from '../../shared/avisos/textosDeNotificaciones.js'
import { crearBaseDeAvisos } from './_baseDeAvisosDeMentira.mjs'

const ZONA = 'Europe/Rome'
const ENV = { PASES_COBRO_ACTIVO: 'false', PUSH_ACTIVO: 'true', VAPID_PUBLIC_KEY: 'publica-de-mentira', VAPID_PRIVATE_KEY: 'privada-de-mentira', VAPID_CONTACTO: 'mailto:prueba@example.test', CRON_SECRET: 'secreto-de-mentira' }
const json = (f) => JSON.parse(fs.readFileSync(f, 'utf8'))
const pipeline = json('data/pipeline_v2/roma.json')

const parada = (id, name, time, extra = {}) => ({ id, name, time, durationMinutes: 60, coordinates: { lat: 41.89, lng: 12.49 }, ...extra })
const RUTA = {
  destination: 'Roma',
  answers: { dateRange: { start: '2026-12-20', end: '2026-12-23' } },
  departureFlightTime: '18:00',
  transportContext: {},
  days: [
    { id: 'd1', dayNumber: 1, stops: [parada('a', 'Coliseo', '10:00')] },
    { id: 'd2', dayNumber: 2, stops: [parada('b', 'Panteón', '11:00'), parada('c', 'Fontana de Trevi', '12:00')] },
    { id: 'd3', dayNumber: 3, stops: [parada('d', 'Castillo de Sant\'Angelo', '10:00')] },
    { id: 'd4', dayNumber: 4, isReturnLeg: true, stops: [] },
  ],
}
const ENTRADAS = () => {
  const sinPago = (n) => (pipeline.places ?? []).some((p) => p.name === n && p.entrada_de_pago)
  const lista = (l) => (l ?? []).filter((n) => !sinPago(n))
  return { orden: { arriba: lista(pipeline.entradas_reservas_orden?.arriba), mas: lista(pipeline.entradas_reservas_orden?.mas) }, grupos: (pipeline.entradas_reservas ?? []).map((e) => ({ name: e.nombre, places: e.lugares ?? [] })), sitios: ['Coliseo', 'Castillo de Sant\'Angelo'] }
}

function mundo({ route = RUTA, bookings = { reservations: [] }, ganado = [], sorpresas = 0, reloj } = {}) {
  const enviados = []
  const viaje = { trip_id: 't1', user_id: 'u1', route, bookings, creado: '2026-11-01T10:00:00Z' }
  const base = crearBaseDeAvisos({ viajes: [viaje], usuarios: { 'token-u1': { id: 'u1', email: 'uno@example.test' }, 'token-u2': { id: 'u2', email: 'dos@example.test' } } })
  const webpush = { setVapidDetails() {}, sendNotification: async (_s, payload) => enviados.push(JSON.parse(payload)) }
  const servicio = crearServicioAvisosViaje({ admin: base.admin, destinos: { roma: { destino: 'Roma', timezone: ZONA } }, env: ENV, cargarWebPush: async () => ({ default: webpush }), tiempo: async () => ({ value: null }), datos: cargarDatosDeAvisos(), marca: () => ({ nombre: 'JUTRIP' }), log: { warn() {} }, ahora: () => reloj ?? new Date(), entradasDelDestino: ENTRADAS, ganadoDe: async () => ({ ok: true, ganado, pendiente: { sorpresas } }) })
  const vuelta = async (iso) => {
    base.estado.reloj = new Date(iso)
    const antes = enviados.length
    await servicio.tick(new Date(iso))
    return enviados.slice(antes)
  }
  const diaria = async (iso) => {
    base.estado.reloj = new Date(iso)
    await servicio.planificarProximos(new Date(iso))
  }
  return { base, servicio, enviados, vuelta, diaria, viaje }
}
const deEspera = (lista) => lista.filter((n) => /\|espera:/.test(n.tag))
const GANADO = [{ logro: 'pedazo', escalon: 'x:a' }, { logro: 'pedazo', escalon: 'x:b' }, { logro: 'pedazo', escalon: 'y:c' }, { logro: 'sello', escalon: 'roma:bronce' }]

export async function comprobarNotificaciones(debe) {
  /* Los textos de la guía, y todos de 100 letras como mucho. */
  const dia = ESPERA.resumenDia(loGanadoDicho(GANADO, 'Roma'))
  debe(dia.titulo === 'Ya tienes el resumen de tu día' && dia.cuerpo === 'Hoy has conseguido 3 gemas y la medalla de bronce de Roma. ¿Lo vemos?', 'texto-resumen-dia', `${dia.titulo} · ${dia.cuerpo}`)
  const todos = [
    dia,
    ESPERA.resumenViaje(false, { destino: 'Roma', dias: 4 }),
    ESPERA.resumenViaje(true, { destino: 'Lanzarote', dias: 6 }),
    ESPERA.sorpresas({ n: 3, destino: 'Lanzarote', quedan: 5 }),
    ESPERA.vispera(false, 'Roma'),
    ESPERA.vispera(true, 'Lanzarote'),
    ESPERA.vueloYAlojamiento({ vuelo: true, alojamiento: true, destino: 'Lanzarote', dias: 7 }),
    ESPERA.entradas({ destino: 'Roma', dias: 7, faltan: [{ clase: 'entrada', nombre: 'Coliseo', a: 'al Coliseo' }] }),
    ESPERA.entradas({ destino: 'Roma', dias: 7, faltan: ['Museos Vaticanos y Capilla Sixtina', 'Galería Borghese', 'Castillo de Sant\'Angelo', 'Domus Aurea'].map((n) => ({ clase: 'entrada', nombre: n, a: `a ${n}` })) }),
    ESPERA.aniversario(false, 'Roma'),
  ]
  const largos = todos.filter((t) => !t || t.cuerpo.length > MAX_LETRAS)
  debe(largos.length === 0, 'cien-letras', todos.map((t) => t?.cuerpo.length).join(' '))
  debe(todos[3].titulo === 'Te quedan 3 sorpresas por reclamar en Lanzarote' && todos[3].cuerpo === 'Con tus fotos del viaje, en un momento. Quedan 5 días.', 'texto-sorpresas', `${todos[3].titulo} · ${todos[3].cuerpo}`)
  debe(todos[4].titulo === 'Mañana empieza tu viaje a Roma' && todos[4].cuerpo === 'Tu ruta, tus reservas y tu compañero ya están listos.', 'texto-vispera', `${todos[4].titulo} · ${todos[4].cuerpo}`)
  debe(todos[6].titulo === 'Aún no has guardado tu vuelo ni tu alojamiento' && todos[6].cuerpo === 'Tu viaje a Lanzarote empieza en 7 días.', 'texto-reservas', `${todos[6].titulo} · ${todos[6].cuerpo}`)
  debe(todos[7].titulo === 'Aún no has guardado tu entrada al Coliseo' && /^Aún no has guardado 4 entradas$/.test(todos[8].titulo), 'texto-entradas', `${todos[7].titulo} · ${todos[8].titulo}: ${todos[8].cuerpo}`)
  debe(todos[9].titulo === 'Hace un año estabas en Roma' && todos[9].cuerpo === '¿Volvemos a verlo? Tus fotos y lo que conseguiste, aquí.', 'texto-aniversario', todos[9].cuerpo)

  /* Cuándo toca cada una. */
  const plan = planDeEspera({ route: RUTA, zona: ZONA, ahora: new Date('2026-12-01T00:00:00Z') })
  const cuando = (tipo) => plan.filter((p) => p.tipo === tipo).map((p) => `${p.fecha} ${String(Math.floor(p.min / 60)).padStart(2, '0')}:${String(p.min % 60).padStart(2, '0')}`)
  debe(cuando('espera_dia').join() === '2026-12-20 22:00,2026-12-21 22:00,2026-12-22 22:00', 'hora-resumen-dia', cuando('espera_dia').join())
  debe(cuando('espera_viaje')[0] === '2026-12-23 20:00', 'hora-resumen-viaje', `${cuando('espera_viaje')} (2 h después del vuelo de las 18:00)`)
  debe(cuando('espera_vispera')[0] === '2026-12-19 20:00', 'hora-vispera', cuando('espera_vispera')[0])
  debe(cuando('espera_sorpresas')[0] === '2027-01-17 10:00', 'hora-sorpresas', `${cuando('espera_sorpresas')[0]} (25 días después del final: quedan 5 de los 30)`)
  debe(cuando('espera_vuelo')[0] === '2026-12-13 11:00', 'hora-reservas', `${cuando('espera_vuelo')[0]} (7 días antes)`)
  debe(cuando('espera_aniversario')[0] === '2027-12-20 11:00', 'hora-aniversario', cuando('espera_aniversario')[0])
  const acabado = JSON.parse(JSON.stringify(RUTA))
  acabado.days[1].stops = acabado.days[1].stops.map((s) => ({ ...s, checkedInAt: '2026-12-21T17:00:00Z' }))
  const antes = planDeEspera({ route: acabado, zona: ZONA, ahora: new Date('2026-12-21T10:00:00Z') }).find((p) => p.clave === 'espera_dia:2026-12-21')
  debe(antes && antes.min === 18 * 60 + 30, 'resumen-antes-si-el-dia-acabo', antes ? localDe(antes.instante, ZONA).min : 'nada')
  debe(planDelViaje({ route: RUTA, zona: ZONA, datos: cargarDatosDeAvisos() }).every((a) => !a.tipo.startsWith('espera')), 'no-cuentan-en-los-cuatro', 'los avisos del viaje de siempre no cambian')
  const falta = loQueFaltaEnReservas({ route: RUTA, bookings: { reservations: [{ kind: 'entrada', refId: 'Coliseo, Foro y Palatino', placeNames: ['Coliseo'] }] }, entradas: ENTRADAS(), datos: cargarDatosDeAvisos() })
  debe(falta.vuelo && falta.alojamiento && !falta.entradas.some((e) => /Coliseo/.test(e.nombre)) && falta.entradas.some((e) => /Sant/.test(e.nombre)), 'lo-que-falta', JSON.stringify(falta))
  const lleno = loQueFaltaEnReservas({ route: { ...RUTA, arrivalFlightTime: '10:00' }, bookings: { reservations: [], accommodationSelections: { d1: { name: 'Hotel' } } }, entradas: ENTRADAS() })
  debe(!lleno.vuelo && !lleno.alojamiento, 'lo-guardado-no-falta', JSON.stringify(lleno))

  /* El envío (de mentira). Las 22:00 de Roma en diciembre = las 21:00 UTC. */
  {
    const m = mundo({ ganado: GANADO })
    await m.vuelta('2026-12-20T08:00:00Z')
    const sale = deEspera(await m.vuelta('2026-12-20T21:00:00Z'))
    debe(sale.length === 1 && sale[0].titulo === 'Ya tienes el resumen de tu día', 'resumen-sin-ver-sale', sale.map((n) => n.titulo).join(' · ') || 'nada')
    const otra = deEspera(await m.vuelta('2026-12-20T21:05:00Z'))
    debe(otra.length === 0, 'resumen-una-vez', String(otra.length))
  }
  {
    const m = mundo({ ganado: GANADO })
    await m.vuelta('2026-12-20T08:00:00Z')
    const r = await m.servicio.visto('u1', 't1', 'dia', '2026-12-20')
    const sale = deEspera(await m.vuelta('2026-12-20T21:00:00Z'))
    debe(r.ok === true && sale.length === 0, 'resumen-visto-no-sale', JSON.stringify(r) + ' ' + sale.length)
    const ajeno = await m.servicio.visto('u2', 't1', 'viaje')
    debe(ajeno.ok === false && !m.base.reservados.has(`u2|${claveDeEspera('t1', 'espera_viaje')}`), 'visto-solo-del-propio', JSON.stringify(ajeno))
  }
  {
    const m = mundo({ ganado: [] })
    await m.vuelta('2026-12-20T08:00:00Z')
    debe(deEspera(await m.vuelta('2026-12-20T21:00:00Z')).length === 0, 'sin-nada-ganado-no-sale', 'nada')
  }
  {
    // 7 días antes: vuelo y alojamiento; al día siguiente, las entradas. Nunca dos el mismo día. La planifica la tarea diaria.
    const m = mundo()
    await m.diaria('2026-12-13T09:00:00Z')
    const d7 = [...deEspera(await m.vuelta('2026-12-13T10:00:00Z')), ...deEspera(await m.vuelta('2026-12-13T10:05:00Z')), ...deEspera(await m.vuelta('2026-12-13T10:10:00Z'))]
    debe(d7.length === 1 && d7[0].titulo === 'Aún no has guardado tu vuelo ni tu alojamiento', 'siete-dias-antes-una', d7.map((n) => n.titulo).join(' · ') || 'nada')
    await m.diaria('2026-12-14T09:00:00Z')
    const d6 = [...deEspera(await m.vuelta('2026-12-14T10:00:00Z')), ...deEspera(await m.vuelta('2026-12-14T10:05:00Z'))]
    debe(d6.length === 1 && /^Aún no has guardado (\d+ entradas|tu entrada)/.test(d6[0].titulo), 'al-dia-siguiente-las-entradas', d6.map((n) => `${n.titulo}: ${n.cuerpo}`).join(' · ') || 'nada')
    await m.diaria('2026-12-15T09:00:00Z')
    debe(deEspera(await m.vuelta('2026-12-15T10:05:00Z')).length === 0, 'reservas-una-vez', 'no se repiten')
    // La víspera, a las 20:00.
    const v = deEspera(await m.vuelta('2026-12-19T19:00:00Z'))
    debe(v.length === 1 && v[0].titulo === 'Mañana empieza tu viaje a Roma', 'vispera-sale', v.map((n) => n.titulo).join() || 'nada')
  }
  {
    // Dos que tocan el mismo día: solo una.
    const m = mundo({ ganado: GANADO })
    await m.vuelta('2026-12-23T08:00:00Z')
    m.base.reservados.add('u1|espera-hoy:2026-12-23')
    const s = deEspera(await m.vuelta('2026-12-23T19:00:00Z'))
    debe(s.length === 0 && !m.base.reservados.has(`u1|${claveDeEspera('t1', 'espera_viaje')}`), 'nunca-dos-el-mismo-dia', String(s.length))
  }
  {
    // El resumen del viaje, 2 h después del vuelo; las sorpresas, 25 días después, planificadas durante el viaje.
    const m = mundo({ sorpresas: 2 })
    await m.vuelta('2026-12-23T08:00:00Z')
    const r = deEspera(await m.vuelta('2026-12-23T19:00:00Z'))
    debe(r.length === 1 && r[0].titulo === 'El resumen de tu viaje a Roma está listo' && r[0].cuerpo === 'Todo lo que has conseguido en 4 días, en una sola pantalla.', 'resumen-viaje-sale', r.map((n) => `${n.titulo}: ${n.cuerpo}`).join() || 'nada')
    const s = deEspera(await m.vuelta('2027-01-17T09:00:00Z'))
    debe(s.length === 1 && s[0].titulo === 'Te quedan 2 sorpresas por reclamar en Roma', 'sorpresas-sale', s.map((n) => n.titulo).join() || 'nada')
    const a = deEspera(await m.vuelta('2027-12-20T10:00:00Z'))
    debe(a.length === 1 && a[0].titulo === 'Hace un año estabas en Roma', 'aniversario-sale', a.map((n) => n.titulo).join() || 'nada')
    const sin = mundo({ sorpresas: 0 })
    await sin.vuelta('2026-12-23T08:00:00Z')
    debe(deEspera(await sin.vuelta('2027-01-17T09:00:00Z')).length === 0, 'sin-sorpresas-no-sale', 'nada')
  }
  {
    // La ruta nueva y la tarea diaria.
    const m = mundo()
    const rutas = {}
    registrarRutasAvisosViaje({ get(r, h) { rutas[`GET ${r}`] = h }, post(r, h) { rutas[`POST ${r}`] = h } }, { admin: m.base.admin, servicio: m.servicio, esAdmin: () => false, env: ENV })
    const llamar = async (token, body) => {
      const res = { codigo: 200, status(c) { this.codigo = c; return this }, json(x) { this.cuerpo = x; return this } }
      await rutas['POST /api/avisos-viaje/visto']({ get: () => token, headers: { authorization: token }, body }, res)
      return res
    }
    const sin = await llamar(undefined, { tripId: 't1', que: 'viaje' })
    const bien = await llamar('Bearer token-u1', { tripId: 't1', que: 'viaje' })
    debe(sin.codigo === 401 && bien.cuerpo?.ok === true, 'ruta-visto', `${sin.codigo} ${JSON.stringify(bien.cuerpo)}`)
    let llamada = null
    const campana = crearServicioAvisos({ admin: { rpc: async (n) => ({ data: n === 'usuarios_para_avisos' ? [] : null, error: null }) }, destinos: {}, env: {}, log: { warn() {} } })
    campana.enLaTareaDiaria(async (i) => (llamada = i))
    await campana.tareaProgramada(new Date('2026-12-13T09:00:00Z'))
    debe(llamada instanceof Date, 'tarea-diaria-planifica', String(llamada))
  }
}

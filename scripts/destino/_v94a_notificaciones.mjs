// V94a: LAS NOTIFICACIONES CON EL MÓVIL BLOQUEADO hablan como la guía del compañero (§1.16): título con el dato y una frase corta. Trozo de prueba puro (sin red, sin Chrome, sin Supabase): lo importa pruebaV94a
// y también corre solo: node scripts/destino/_v94a_notificaciones.mjs
import fs from 'node:fs'
import { pathToFileURL } from 'node:url'
import { cargarDatosDeAvisos, crearServicioAvisosViaje } from '../../server/avisosViaje.js'
import { planDelViaje } from '../../shared/avisos/avisosDelViaje.js'
import { descodificarAviso, MAX_LETRAS } from '../../shared/avisos/textosDeNotificaciones.js'
import { crearBaseDeAvisos } from './_baseDeAvisosDeMentira.mjs'

const GANCHOS = /gladiadores|moneda|cúpula abierta|capital de Italia|isla de los volcanes|Bernini|Moisés/i
const GENERO = /\b(bienvenid[oa]s?|tranquil[oa]s?|list[oa]s?|cansad[oa]s?|encantad[oa]s?|preparad[oa]s?)\b/i
const PROHIBIDO = /civitatis|booking|getyourguide|\bsellos?\b|pedazos?|trozos?|\p{Extended_Pictographic}|va a llover|ha parado de llover|undefined|null|NaN|\{|\}/iu
// En grupo no queda ningún verbo en singular de los que usan estas frases (y al revés).
// (V113k, Eric) Los títulos de las 6 notificaciones que llegan al móvil llevan su emoji (🎁 🏅 📖 ⏳ 🎟️ ☀️); cualquier otro dibujo sigue prohibido.
const EMOJIS_DE_LAS_6 = /[\u{1F381}\u{1F3C5}\u{1F4D6}\u{23F3}\u{1F39F}\u{2600}]\uFE0F?/gu
const SINGULAR = /(^|[\s¿¡])(llegas|sales|tienes|quieres|deja|llega|devuelve|lleva|llegarás|vuelves|ves|Tu|tu)(?=[\s,.:?!]|$)/
const PLURAL = /(^|[\s¿¡])(llegáis|salís|tenéis|queréis|dejad|llegad|devolved|llevad|llegaréis|volvéis|veis|Vuestr[oa]|vuestr[oa])(?=[\s,.:?!]|$)/

export function comprobarNotificaciones(ok) {
  const datos = cargarDatosDeAvisos()
  const { route: LZ } = JSON.parse(fs.readFileSync(new URL('../../docs/dias/_hoy3_ruta_eric.json', import.meta.url), 'utf8'))
  const meteo = (o = {}) => ({ probability: Array.from({ length: 24 }, (_, h) => (o.lluvia?.includes(h) ? o.p ?? 90 : 0)), precipitation: Array(24).fill(0), cloud: Array.from({ length: 24 }, (_, h) => (o.nubes?.includes(h) ? 95 : 0)), gust: Array.from({ length: 24 }, (_, h) => (o.viento?.includes(h) ? 70 : 10)) })
  const parada = (id, time, name, lat, lng, extra = {}) => ({ id, time, name, coordinates: { lat, lng }, durationMinutes: 60, ...extra })
  const ROMA = {
    destination: 'Roma',
    answers: { dateRange: { start: '2026-10-12', end: '2026-10-15' } },
    defaultTransport: 'public',
    arrivalFlightTime: '09:00',
    departureFlightTime: '20:00',
    days: [
      { dayNumber: 1, title: 'Llegada', stops: [parada('a', '12:00', 'Panteón', 41.8986, 12.4769)] },
      { dayNumber: 2, title: 'Roma Antigua', sunsetText: '18:05', stops: [parada('b', '09:00', 'Castillo de Sant\'Angelo', 41.9031, 12.4663), parada('c', '11:00', 'Coliseo', 41.8902, 12.4922), parada('d', '14:00', 'Foro Romano y Palatino', 41.892, 12.485), parada('h', '15:00', 'Panteón', 41.8986, 12.4769), parada('e', '16:00', 'Fontana de Trevi', 41.9009, 12.4833)] },
      { dayNumber: 3, title: 'Vaticano', sunsetText: '18:03', stops: [parada('f', '09:00', 'Museos Vaticanos y Capilla Sixtina', 41.9065, 12.4536), parada('g', '17:00', 'Terraza del Pincio', 41.9111, 12.4779)] },
      { dayNumber: 4, title: 'Vuelta', isReturnLeg: true, stops: [] },
    ],
  }
  const primero = { ...ROMA.days[1], stops: ROMA.days[1].stops.slice(1) }
  const romaEjemplo = { ...ROMA, days: [ROMA.days[0], primero, ROMA.days[2], ROMA.days[3]] }
  const reservas = [{ id: 'r', kind: 'entrada', name: 'Coliseo', dateIso: '2026-10-13', time: '11:00' }]
  const plan = planDelViaje({ route: romaEjemplo, reservations: reservas, zona: 'Europe/Rome', datos })
  const de = (lista, tipo, dia) => lista.find((a) => a.tipo === tipo && (!dia || a.diaFecha === dia))
  const igual = (a, titulo, frase, que) => ok(a?.titulo === titulo && a?.frase === frase, `V94a notificaciones: ${que}: «${titulo}» / «${frase}» (sale «${a?.titulo}» / «${a?.frase}»)`)
  // Los ejemplos de §1.16, con sus datos. (El coliseo a las 11:00 es la primera parada: el buenos días es el de la reserva; sin reserva, el normal.)
  const sinReservas = planDelViaje({ route: romaEjemplo, zona: 'Europe/Rome', datos })
  igual(de(sinReservas, 'manana', '2026-10-13'), '¡Buenos días!', '¡Vaya día nos espera! Hoy, del Coliseo a la Fontana de Trevi.', 'buenos días de §1.16')
  // (V113k, Eric) «Sal ya…» solo sale para una ENTRADA con hora y solo si se va justo de tiempo: se busca la hora con la que, en el día completo, la entrada va justa.
  const justa = (nombre, dia, fecha) => { for (let m = 10 * 60 + 5; m <= 19 * 60; m += 5) { const time = `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`; const r = [{ id: 'j', kind: 'entrada', name: nombre, dateIso: fecha, time }]; const pl = planDelViaje({ route: ROMA, reservations: r, zona: 'Europe/Rome', datos }); const a = pl.find((x) => x.tipo === 'turno'); if (a) return { a, time, r } } return null }
  const jc = justa('Coliseo', 1, '2026-10-13')
  igual(jc?.a, `🎟️ Sal ya para llegar a tu entrada de las ${jc?.time} en el Coliseo`, 'Allí son muy puntuales: si sales ya, llegas con calma.', 'la entrada estricta de §1.16')
  ok(planDelViaje({ route: romaEjemplo, reservations: reservas, zona: 'Europe/Rome', datos }).every((a) => a.tipo !== 'turno'), 'V94a notificaciones: una entrada que es lo primero del día no avisa con «Sal ya» (lo dice el buenos días)')
  igual(de(plan, 'manana', '2026-10-13'), '¡Buenos días!', 'Hoy empezamos visitando el Coliseo: tenemos entrada a las 11:00, así que llega a las 10:30.', 'buenos días con reserva temprano')
  const norte = planDelViaje({ route: { ...romaEjemplo, days: [ROMA.days[0], { ...primero, stops: [parada('n', '10:00', 'Plaza de España', 41.906, 12.4823), parada('o', '12:00', 'Piazza del Popolo', 41.9107, 12.4763)] }] , departureFlightTime: null }, zona: 'Europe/Rome', datos })
  igual(de(norte, 'atardecer', '2026-10-13'), 'Hoy el sol se pone a las 18:05', '¿Lo vemos desde la Terraza del Pincio?', 'el atardecer de §1.16')
  igual(de(plan, 'atardecer', '2026-10-14'), 'Hoy ves el atardecer en la Terraza del Pincio', 'Llega un cuarto de hora antes: es cuando más bonito está.', 'el atardecer con el sitio en la ruta')
  igual(de(plan, 'llegada'), 'Llegas a Roma', '¡Por fin! Deja las maletas en el alojamiento y vamos a ver el Panteón.', 'la llegada')
  igual(de(plan, 'vuelta_manana'), 'Hoy vuelves a casa', 'Tu vuelo sale a las 20:00.', 'la vuelta sin hora de salir')
  const tarde = planDelViaje({ route: { ...romaEjemplo, arrivalFlightTime: '20:30' }, zona: 'Europe/Rome', datos })
  igual(de(tarde, 'llegada'), 'Llegas a Roma', 'Hoy toca cenar con calma y recargar pilas: mañana empezamos con fuerza.', 'la llegada tarde')
  const jm = justa('Panteón', 2, '2026-10-13')
  const margen = planDelViaje({ route: ROMA, reservations: jm?.r ?? [], zona: 'Europe/Rome', datos })
  igual(de(margen, 'turno'), `🎟️ Sal ya para llegar a tu entrada de las ${jm?.time} en el Panteón`, 'Si sales ya, llegas con calma.', 'una entrada con margen no afirma puntualidad (sin trayecto, sin minutos)')
  const sinDatos = planDelViaje({ route: ROMA, reservations: jc?.r ?? [], zona: 'Europe/Rome', datos: { tiempo: datos.tiempo, atardecer: datos.atardecer } })
  ok(!/puntuales/.test(de(sinDatos, 'turno')?.frase ?? ''), 'V94a notificaciones: sin el archivo de puntualidad no se afirma que nadie es puntual')
  const tren = planDelViaje({ route: romaEjemplo, reservations: [{ id: 't', kind: 'tren', name: 'Roma - Florencia', dateIso: '2026-10-14', time: '15:00' }, { id: 'x', kind: 'excursion', name: 'Pompeya', dateIso: '2026-10-14', time: '08:30' }], zona: 'Europe/Rome', datos })
  ok(tren.every((a) => a.tipo !== 'turno'), 'V94a notificaciones: un tren o una excursión ya no avisan con «Sal ya» (solo una entrada, y solo si se va justo)')

  // Todo lo que puede salir, en Roma y en Lanzarote, con y sin tiempo (solo y grupo).
  const planes = [norte, plan, sinReservas, tarde, margen, tren, planDelViaje({ route: { ...ROMA, arrivalFlightTime: null }, zona: 'Europe/Rome', datos })]
  const reservasLz = [{ id: 'c', kind: 'entrada', name: 'Cueva de los Verdes', dateIso: '2026-11-10', time: '11:30' }]
  for (const o of [null, { lluvia: [10, 11, 15], p: 60 }, { lluvia: [10, 11, 15], p: 85 }, { nubes: [12, 13] }, { viento: [12, 13, 15] }, { nubes: [12], viento: [12, 13] }]) planes.push(planDelViaje({ route: LZ, reservations: reservasLz, zona: 'Atlantic/Canary', datos, meteo: () => (o ? meteo(o) : null) }))
  planes.push(planDelViaje({ route: { ...LZ, arrivalFlightTime: null, departureFlightTime: null }, zona: 'Atlantic/Canary', datos }))
  const todos = planes.flat()
  const tipos = new Set(todos.map((a) => a.tipo))
  ok(['llegada', 'manana', 'turno', 'tiempo_noche', 'atardecer', 'vuelta_manana', 'vuelta_salir'].every((t) => tipos.has(t)), `V94a notificaciones: se comprueban las 7 que ya existen (${[...tipos].join(', ')})`)
  const mal = []
  for (const a of todos) {
    for (const grupo of [false, true]) {
      const { titulo, cuerpo } = descodificarAviso(a.texto, { grupo, nombre: grupo ? null : 'Eric' })
      const t = `${titulo} | ${cuerpo}`
      if (!titulo || !cuerpo) mal.push(`vacío: ${a.tipo} ${t}`)
      if (cuerpo.length > MAX_LETRAS) mal.push(`${cuerpo.length} letras: ${t}`)
      if (!/[.?!]$/.test(cuerpo)) mal.push(`sin punto: ${t}`)
      if (GANCHOS.test(t) || GENERO.test(t) || PROHIBIDO.test(t.replace(EMOJIS_DE_LAS_6, ''))) mal.push(`gancho, género o palabra prohibida: ${t}`)
      if ((grupo ? SINGULAR : PLURAL).test(t)) mal.push(`${grupo ? 'singular en grupo' : 'plural en solo'}: ${t}`)
    }
  }
  ok(mal.length === 0, `V94a notificaciones: ${todos.length} avisos de Roma y Lanzarote, en solo y grupo, con título, frase de ${MAX_LETRAS} letras como mucho, sin ganchos ni género (${[...new Set(mal)].slice(0, 5).join(' ; ') || 'bien'})`)
  const conLluvia = planes[8].filter((a) => a.tipo === 'tiempo_noche' || /llover|lluvia/.test(a.frase))
  ok(conLluvia.length > 0 && conLluvia.every((a) => !/previsión marca/.test(a.frase)), 'V94a notificaciones: con menos del 70 % se habla de que puede llover, nunca como seguro')
  ok(planes[9].some((a) => /^La previsión marca lluvia /.test(a.frase)), 'V94a notificaciones: con 70 % o más, «La previsión marca lluvia…»')
}

/** El envío de verdad (base y web-push de mentira): título, grupo, nombre y las filas de antes. */
export async function comprobarEnvio(ok) {
  const datos = cargarDatosDeAvisos()
  const { route } = JSON.parse(fs.readFileSync(new URL('../../docs/dias/_hoy3_ruta_eric.json', import.meta.url), 'utf8'))
  const mundo = ({ miembros = [], nombres = { u1: 'ERIC prueba' } } = {}) => {
    const enviados = []
    const base = crearBaseDeAvisos({ viajes: [{ trip_id: 't1', user_id: 'u1', route, bookings: { reservations: [] } }], miembros, nombres })
    const servicio = crearServicioAvisosViaje({ admin: base.admin, destinos: { lanzarote: { destino: 'Lanzarote', timezone: 'Atlantic/Canary' } }, env: { PUSH_ACTIVO: 'true', VAPID_PUBLIC_KEY: 'a', VAPID_PRIVATE_KEY: 'b', VAPID_CONTACTO: 'mailto:a@example.test' }, cargarWebPush: async () => ({ setVapidDetails() {}, sendNotification: async (s, p) => void enviados.push(JSON.parse(p)) }), tiempo: async () => ({ value: null }), datos, marca: () => ({ nombre: 'JUTRIP' }), log: { warn() {} } })
    const tic = (iso) => { base.estado.reloj = new Date(iso); return servicio.tick(new Date(iso)) }
    return { base, enviados, tic }
  }
  const solo = mundo()
  await solo.tic('2026-11-10T08:56:00Z')
  ok(solo.enviados[0]?.titulo === '¡Buenos días, ERIC!' /* (V120b) nombres en mayúscula */ && /^¡.*(nos espera|tenemos por delante)/.test(solo.enviados[0]?.cuerpo) && solo.enviados[0]?.url === '/?hoy=1', `V94a envío: sale con el nombre en el título (${solo.enviados[0]?.titulo})`)
  // (V117b) `travelers` se lee dos veces en la primera vuelta: la zona del móvil al planificar y el nombre al mandar.
  const lecturas = solo.base.estado.llamadas.filter((n) => n === 'travelers').length
  ok(lecturas === 2, `V94a envío: el nombre se lee una sola vez, solo al mandar (lecturas de travelers: ${lecturas}, una es la zona)`)
  await solo.tic('2026-11-10T09:01:00Z')
  ok(solo.base.estado.llamadas.filter((n) => n === 'travelers').length === lecturas, 'V94a envío: en la vuelta siguiente (ya mandado) no se vuelve a leer')
  const sin = mundo({ nombres: {} })
  await sin.tic('2026-11-10T08:56:00Z')
  ok(sin.enviados[0]?.titulo === '¡Buenos días!', 'V94a envío: sin nombre, «¡Buenos días!»')
  const grupo = mundo({ miembros: [{ trip_id: 't1', user_id: 'u2' }] })
  // (V113k) El aviso de la vuelta ya no va al móvil: se comprueba con los buenos días (los dos reciben el suyo, sin nombre en grupo).
  await grupo.tic('2026-11-10T08:56:00Z')
  ok(grupo.enviados.length === 2 && grupo.enviados[0].cuerpo === grupo.enviados[1].cuerpo && /tenemos por delante|nos espera/.test(grupo.enviados[0].cuerpo), 'V94a envío: con más personas unidas, los buenos días llegan a todas con la misma frase en plural')
  const vieja = mundo()
  await vieja.tic('2026-11-10T08:00:00Z')
  for (const f of vieja.base.filas.values()) if (f.tipo === 'manana' && f.dia_fecha === '2026-11-10') f.texto = 'Buenos días. Hoy toca El norte de Manrique: sal de casa a las 9:26.'
  await vieja.tic('2026-11-10T08:56:00Z')
  ok(vieja.enviados[0]?.titulo === 'JUTRIP' && vieja.enviados[0]?.cuerpo === 'Buenos días. Hoy toca El norte de Manrique: sal de casa a las 9:26.', 'V94a envío: una fila de antes (sin título) se manda como siempre')
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  let n = 0
  const fallos = []
  const ok = (c, t) => { n++; if (!c) fallos.push(t) }
  comprobarNotificaciones(ok)
  await comprobarEnvio(ok)
  console.log(`V94a notificaciones: ${n} comprobaciones · ${fallos.length} fallos`)
  for (const f of fallos) console.log(`  FALLO ${f}`)
  process.exit(fallos.length ? 1 : 0)
}

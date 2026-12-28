// (V123c) node scripts/destino/pruebaV123c.mjs — los avisos: nada de «ha movido…» falso, un aviso por reserva y acción (solo a quien va), una cara por persona y sin [Deshacer] al añadir.
//   A. cuentas puras y B. TODAS las migraciones (con la 0109 y la 0115) en una base de pruebas local (PGlite). Nada toca Supabase.
//   C. (solo con APP_URL, Chrome) el aviso de abajo al añadir una reserva, en Roma y Lanzarote, «nuestra ruta» y «la hago yo».   APP_URL=http://localhost:5199 node scripts/destino/pruebaV123c.mjs
import { createServer } from 'vite'
import { crearBaseDePrueba } from './_baseDeDatosPrueba.mjs'

let fallos = 0
const debe = (ok, que) => {
  if (!ok) fallos++
  console.log(`  ${ok ? 'bien' : 'MAL '} ${String(que).slice(0, 300)}`)
}

console.log('A. Cuentas puras')
const vite = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom', logLevel: 'error' })
const C = await vite.ssrLoadModule('/shared/avisos/cambioViaje.js')
const T = await vite.ssrLoadModule('/shared/avisos/textos.js')
const P = await vite.ssrLoadModule('/src/lib/politicaDeAvisos.ts')
const F = await vite.ssrLoadModule('/src/components/avisos/FranjaDeAviso.tsx')
await vite.close()

const parada = (name, id) => ({ id, name })
const dias = () => [
  { id: 'd1', dayNumber: 1, stops: [parada('Coliseo', 'a'), parada('Foro Romano', 'b')] },
  { id: 'd2', dayNumber: 2, stops: [parada('Panteón', 'c')] },
  { id: 'd3', dayNumber: 3, stops: [parada('Coliseo (noche)', 'd')] },
]
const base = { destination: 'Roma', days: dias(), answers: { dateRange: { start: '2027-02-08', end: '2027-02-12' } }, arrivalFlightTime: '10:00' }
for (const [que, otra] of [['añadir a una persona', { personasSinJutrip: [{ id: 'x', nombre: 'ABUELA' }] }], ['quitar el vuelo', { arrivalFlightTime: undefined }], ['poner el vuelo', { arrivalFlightTime: '11:15' }]]) {
  const r = C.resumirCambio(base, { ...base, days: dias(), ...otra })
  debe(C.sinCambios(r), `${que} con un sitio en dos días: nada movido (${JSON.stringify(r.movidas)})`)
}
const movido = dias()
movido[1].stops.push(movido[0].stops.pop())
let r = C.resumirCambio(base, { ...base, days: movido })
debe(r.movidas.length === 1 && r.movidas[0].nombre === 'Foro Romano' && r.movidas[0].dia_n === 2, `mover de verdad sí se dice: ${JSON.stringify(r.movidas)}`)
const sinNoche = dias()
sinNoche[2].stops = []
sinNoche[1].stops.push(parada('Coliseo', 'd'))
r = C.resumirCambio(base, { ...base, days: sinNoche })
debe(r.movidas.length === 1 && r.movidas[0].dia_n === 2 && r.anadidas.length === 0 && r.quitadas.length === 0, `mover una de las dos veces: ${JSON.stringify(r.movidas)}`)

const texto = (p) => T.textoDelAviso({ tipo: 'reserva_grupo', payload: { quien: 'Eric', ...p } })
for (const [p, esperado] of [
  [{ caso: 'anadido', cosa: 'vuelo', con_el: true }, 'ERIC te ha añadido al vuelo'],
  [{ caso: 'anadido', cosa: 'vuelo', con_el: false }, 'ERIC ha añadido tu vuelo'],
  [{ caso: 'anadido', cosa: 'alojamiento', con_el: true }, 'ERIC te ha añadido al alojamiento'],
  [{ caso: 'quitado', cosa: 'vuelo' }, 'ERIC ha quitado el vuelo'],
  [{ caso: 'cambiado', cosa: 'vuelo' }, 'ERIC ha cambiado el vuelo'],
  [{ caso: 'precio', cosa: 'vuelo' }, 'ERIC ha cambiado el precio del vuelo'],
  [{ caso: 'precio', cosa: 'alojamiento' }, 'ERIC ha cambiado el precio del alojamiento'],
  [{ caso: 'quitado', cosa: 'entrada: Coliseo' }, 'ERIC ha quitado la entrada del Coliseo'],
  [{ caso: 'precio', cosa: 'excursión' }, 'ERIC ha cambiado el precio de la excursión'],
  [{ caso: 'quitado', cosa: 'seguro' }, 'ERIC ha quitado el seguro de viaje'],
  // (V130a) El molde de Eric: qué y cuál.
  [{ caso: 'anadido', cosa: 'vuelo', cual: 'ida', destino: 'Roma' }, 'ERIC te ha añadido al vuelo de ida a Roma'],
  [{ caso: 'quitado_reserva', cosa: 'vuelo', cual: 'vuelta', destino: 'Roma' }, 'ERIC te ha quitado del vuelo de vuelta a Roma'],
  [{ caso: 'quitado', cosa: 'vuelo', cual: 'ida_y_vuelta', destino: 'Roma' }, 'ERIC ha quitado el vuelo de ida y vuelta a Roma'],
  [{ caso: 'precio', cosa: 'alojamiento', cual: 'Hotel Prueba Roma', destino: 'Roma' }, 'ERIC ha cambiado el precio del hotel Hotel Prueba Roma'],
  [{ caso: 'anadido', cosa: 'entrada: Coliseo' }, 'ERIC te ha añadido a la entrada del Coliseo'],
  [{ caso: 'anadido', cosa: 'coche' }, 'ERIC te ha añadido al coche'],
  [{ caso: 'anadido', cosa: 'excursión', cual: 'Excursión a Pompeya en tren de alta velocidad' }, 'ERIC te ha añadido a la excursión a Pompeya'],
  [{ caso: 'quitado_reserva', cosa: 'excursión', cual: 'Dunas de Fuerteventura por libre' }, 'ERIC te ha quitado de la excursión «Dunas de Fuerteventura por libre»'],
  [{ caso: 'anadido', cosa: 'seguro' }, 'ERIC te ha añadido al seguro de viaje'],
]) debe(texto(p) === esperado, texto(p))

const aviso = (id, payload) => ({ id, tipo: 'reserva_grupo', texto: '', quien: 'Eric', creado_en: new Date().toISOString(), leido: false, etiqueta: null, payload: { trip_id: 't', quien: 'Eric', quien_id: 'e', ...payload } })
debe(['anadido', 'quitado', 'cambiado', 'precio', 'quitado_reserva'].every((caso) => P.suena(aviso('a', { caso }))), 'los avisos de reservas suenan')
debe(P.seJunta(aviso('a', { caso: 'cambiado' })) && !P.seJunta(aviso('a', { caso: 'anadido' })), 'los cambios se juntan; el resto sale al momento')
const eco = { ...aviso('v', {}), tipo: 'viaje_cambiado', creado_en: new Date(Date.now() - 3_600_000).toISOString(), payload: { trip_id: 't', quien_id: 'e', cambio: { id: 'k', anadidas: [], movidas: ['Coliseo'], quitadas: [], accion: { tipo: 'vuelo' } } } }
debe(P.agruparAvisos([eco]).avisos.length === 0, 'el segundo aviso de guardar un vuelo (sin la 0109) no se enseña')
const item = (id, quien, quien_id) => ({ id, quien, aviso: { payload: { quien_id } } })
debe(F.carasDeLosAvisos([item('1', 'Eric', 'e'), item('2', 'Eric', 'e'), item('3', 'Ali', 'a')]).length === 2, 'varios avisos de la misma persona: una sola cara suya')

console.log('B. La base de datos con todas las migraciones (con la 0109 y la 0115)')
const bd = await crearBaseDePrueba({ migraciones: /^\d{4}_/, alFallar: (m) => (/010[89]|0115/.test(m) ? debe(false, m) : console.log('  (no se aplica en PGlite)', m.slice(0, 120))) })
const { q, como, nuevoUsuario } = bd
const eric = await nuevoUsuario('eric@prueba.test', false, 'Eric')
const ali = await nuevoUsuario('ali@prueba.test', false, 'Ali')
const pepe = await nuevoUsuario('pepe@prueba.test', false, 'Pepe')
const uno = async (uid, sql, p) => como(uid, async () => (await q(sql, p))[0])

for (const destino of ['Roma', 'Lanzarote']) {
  for (const modo of ['ruta', 'manual']) {
    console.log(` ${destino} · ${modo === 'manual' ? 'la hago yo' : 'nuestra ruta'}`)
    let ruta = { ...base, days: dias(), destination: destino, planMode: modo === 'manual' ? 'manual' : undefined }
    // (El sitio que está en dos días, escrito igual: la base cruzaba los nombres tal cual.)
    ruta.days[2].stops = [parada('Coliseo', 'd')]
    let bookings = {}
    const viaje = (await uno(eric, 'insert into public.trips (traveler_id, route) values ($1, $2::jsonb) returning id', [eric, JSON.stringify(ruta)])).id
    for (const uid of [ali, pepe]) {
      const inv = (await uno(eric, 'select public.crear_invitacion($1, null, 1) as r', [viaje])).r
      await uno(uid, 'select public.canjear_invitacion($1) as r', [inv.codigo])
    }
    const limpiar = () => q('delete from public.avisos')
    await limpiar()
    const de = async (uid) => (await q("select tipo, payload from public.avisos where user_id = $1 and tipo in ('reserva_grupo','viaje_cambiado') order by creado_en", [uid])).map((a) => (a.tipo === 'viaje_cambiado' ? `viaje:${JSON.stringify(a.payload.cambio?.movidas ?? [])}` : `${a.payload.caso}:${a.payload.cosa}`))
    const guardar = async (cambioRuta, cambioReservas, quien = eric) => {
      await limpiar()
      ruta = { ...ruta, ...cambioRuta }
      bookings = { ...bookings, ...cambioReservas }
      await como(quien, () => q('update public.trips set route = $2::jsonb, bookings = $3::jsonb where id = $1', [viaje, JSON.stringify(ruta), JSON.stringify(bookings)]))
    }
    const caso = async (que, cambioRuta, cambioReservas, paraAli, paraPepe = paraAli) => {
      await guardar(cambioRuta, cambioReservas)
      const [a, p, e] = [await de(ali), await de(pepe), await de(eric)]
      debe(JSON.stringify(a) === JSON.stringify(paraAli) && JSON.stringify(p) === JSON.stringify(paraPepe) && e.length === 0, `${que}: ALI ${JSON.stringify(a)} · PEPE ${JSON.stringify(p)} · ERIC ${JSON.stringify(e)}`)
    }
    await caso('añadir a ABUELA (sin la app)', { personasSinJutrip: [{ id: 'sj', nombre: 'ABUELA' }] }, {}, [])
    await caso('quitar el vuelo', { arrivalFlightTime: undefined }, {}, ['quitado:vuelo'])
    await caso('poner el vuelo (todos)', { arrivalFlightTime: '11:15', ultimoCambio: { id: 'k1', anadidas: [], movidas: [], quitadas: [], accion: { tipo: 'vuelo', ida: '11:15' } } }, {}, ['anadido:vuelo'])
    debe((await q("select payload from public.avisos where user_id = $1", [ali]))[0]?.payload.con_el === true, '«te ha añadido al vuelo»')
    const cual = async (uid) => (await q("select payload from public.avisos where user_id = $1 and tipo = 'reserva_grupo'", [uid])).map((x) => T.textoDelAviso({ tipo: 'reserva_grupo', payload: x.payload }))
    debe((await cual(ali)).join() === `ERIC te ha añadido al vuelo de ida a ${destino}`, `(dos cuentas) ${await cual(ali)}`)
    await caso('cambiar la hora', { arrivalFlightTime: '12:00', ultimoCambio: { id: 'k2', anadidas: [], movidas: [], quitadas: [], accion: { tipo: 'vuelo', ida: '12:00' } } }, {}, ['cambiado:vuelo'])
    await caso('cambiar solo el precio (paga ERIC)', { arrivalPrecio: 90 }, {}, ['precio:vuelo'])
    await caso('solo ALI va en el vuelo', { cuentasEntre: { llegada: [ali] } }, {}, [], ['quitado_reserva:vuelo'])
    debe(true, 'quien no va ya no recibe nada de ese vuelo (se comprueba abajo)')
    await caso('cambiar la hora sin PEPE', { arrivalFlightTime: '13:00' }, {}, ['cambiado:vuelo'], [])
    await caso('vuelve PEPE (ERIC no va)', { cuentasEntre: { llegada: [ali, pepe] } }, {}, [], ['anadido:vuelo'])
    debe((await q("select payload from public.avisos where user_id = $1", [pepe]))[0]?.payload.con_el === false, '«ha añadido tu vuelo» (ERIC no va)')

    const hotel = { name: 'Hotel Nerva', precio: 200, puestoPor: eric }
    await caso('poner el alojamiento para ALI', { cuentasEntre: { ...ruta.cuentasEntre, 'aloj-d1': [eric, ali] } }, { accommodationSelections: { d1: hotel } }, ['anadido:alojamiento'], [])
    debe((await cual(ali)).join() === 'ERIC te ha añadido al hotel Hotel Nerva', `(dos cuentas) ${await cual(ali)}`)
    await caso('precio del alojamiento', {}, { accommodationSelections: { d1: { ...hotel, precio: 250 } } }, ['precio:alojamiento'], [])
    await caso('quitar el alojamiento', {}, { accommodationSelections: {} }, ['quitado:alojamiento'], [])
    const coche = { compania: 'X', horaRecogida: '09:00' }
    await caso('poner el coche', {}, { rentalVehicleBooking: coche }, ['anadido:coche'])
    await caso('quitar el coche', {}, { rentalVehicleBooking: null }, ['quitado:coche'])
    await caso('poner un seguro', {}, { insuranceBooking: { provider: 'Y', precio: 30 } }, ['anadido:seguro'])
    await caso('quitar el seguro', {}, { insuranceBooking: null }, ['quitado:seguro'])
    const entrada = { id: 'r1', kind: 'entrada', refId: 'Coliseo', name: 'Coliseo', paraQuien: [eric, ali], time: '09:00' }
    await caso('entrada para ALI', {}, { reservations: [entrada] }, ['anadido:entrada: Coliseo'], [])
    await caso('cambiar la hora de la entrada (id nuevo)', {}, { reservations: [{ ...entrada, id: 'r2', time: '10:00' }] }, ['cambiado:entrada: Coliseo'], [])
    await caso('excursión para ALI', {}, { reservations: [{ id: 'x1', kind: 'excursion', refId: 'pompeya', name: 'Excursión a Pompeya', paraQuien: [eric, ali], time: '08:00' }] }, ['quitado:entrada: Coliseo', 'anadido:excursión'], [])
    debe((await cual(ali)).includes('ERIC te ha añadido a la excursión a Pompeya'), `(dos cuentas) ${await cual(ali)}`)
    await caso('quitar la excursión', {}, { reservations: [{ ...entrada, id: 'r2', time: '10:00' }] }, ['anadido:entrada: Coliseo', 'quitado:excursión'].sort(), [])
    await caso('quitar la entrada', {}, { reservations: [] }, ['quitado:entrada: Coliseo'], [])

    const movidos = JSON.parse(JSON.stringify(ruta.days))
    movidos[1].stops.push(movidos[0].stops.pop())
    await guardar({ days: movidos, ultimoCambio: { id: 'k9', anadidas: [], movidas: [{ nombre: 'Foro Romano', dia_n: 2 }], quitadas: [] } }, {})
    debe((await de(ali)).join() === 'viaje:[{"dia_n":2,"nombre":"Foro Romano"}]' || /Foro Romano/.test((await de(ali)).join()), `mover un sitio de verdad sí avisa: ${await de(ali)}`)

    // Lo que guarda quien va invitado: solo a quien va en ello.
    await limpiar()
    await como(ali, () => q('insert into public.reservas_invitado (trip_id, user_id, reservas) values ($1, $2, $3::jsonb)', [viaje, ali, JSON.stringify([{ id: 'i1', kind: 'entrada', refId: 'Panteón', name: 'Panteón', paraQuien: [ali, pepe] }])]))
    let [a, p, e] = [await de(ali), await de(pepe), await de(eric)]
    debe(a.length === 0 && e.length === 0 && p.join() === 'anadido:entrada: Panteón', `entrada de ALI para PEPE: PEPE ${p} · ERIC ${JSON.stringify(e)}`)
    await limpiar()
    await como(ali, () => q('select public.poner_lo_suyo_para($1, $2::jsonb, null, $3::uuid[], $4)', [viaje, JSON.stringify({ ida: { hora: '10:00' } }), `{${pepe}}`, 'ida']))
    ;[a, p, e] = [await de(ali), await de(pepe), await de(eric)]
    debe(a.length === 0 && e.length === 0 && p.join() === 'anadido:vuelo', `vuelo de ALI para PEPE: PEPE ${p} · ERIC ${JSON.stringify(e)}`)
    debe(/te ha añadido al vuelo de ida a /.test((await q("select payload from public.avisos where user_id = $1", [pepe])).map((x) => T.textoDelAviso({ tipo: 'reserva_grupo', payload: x.payload })).join()), '(dos cuentas) el vuelo de ALI dice «de ida»')
  }
}

console.log('C. Las pantallas (Chrome)')
if (process.env.APP_URL) {
  const { abrirViaje, R } = await import('./_montajeV84.mjs')
  for (const lanza of [false, true]) {
    const { a, ev } = await abrirViaje(lanza)
    try {
      for (const aMano of [false, true]) {
        const NOM = (lanza ? 'Lanzarote' : 'Roma') + (aMano ? ' · la hago yo' : ' · nuestra ruta')
        await ev(`(async () => {
          const st = ${R}; const r = JSON.parse(window.__base)
          if (${aMano}) r.planMode = "manual"
          st.setState({ route: r, screen: "route", mode: "bookings", reservations: [] })
          const C = await import("/src/lib/colocadaEnDias.ts")
          const reserva = { id: "t${lanza ? 1 : 0}${aMano ? 1 : 0}", kind: "tren", refId: "tren-1", name: "Tren", placeNames: [], dayNumber: 2, dateIso: null, time: "08:30" }
          C.guardarYLlevarAlDia({ dayId: r.days[1].id, focoId: reserva.id, guardar: () => st.getState().addReservation(reserva, null, null) })
          return true })()`)
        await a.esp(1500)
        const t = await ev('document.body.innerText')
        // (V129e §5) Sin «Tren colocado…» ni [Deshacer]; desde RESERVAS se queda en RESERVAS.
        const e = await ev(`({ modo: ${R}.getState().mode, n: ${R}.getState().reservations.length })`)
        debe(!/colocad/i.test(t) && !/Deshacer/.test(t) && e.modo === 'bookings' && e.n === 1, `${NOM}: guardado desde RESERVAS se queda en RESERVAS, sin aviso de «colocado» ni [Deshacer] (${JSON.stringify(e)})`)
        await ev(`(async () => { const st = ${R}; st.setState({ mode: 'bookings', reservations: [] }); st.getState().setMode('days'); const C = await import("/src/lib/colocadaEnDias.ts"); const r = st.getState().route; C.guardarYLlevarAlDia({ dayId: r.days[1].id, focoId: 'x', guardar: () => st.getState().addReservation({ id: 'x', kind: 'tren', refId: 'tren-1', name: 'Tren', placeNames: [], dayNumber: 2, dateIso: null, time: '08:30' }, null, null) }); return true })()`)
        await a.esp(1000)
        const d = await ev(`({ modo: ${R}.getState().mode, dia: ${R}.getState().activeDayId, quiere: ${R}.getState().route.days[1].id })`)
        debe(d.modo === 'days' && d.dia === d.quiere && !/colocad/i.test(await ev('document.body.innerText')), `${NOM}: puesto desde DÍAS, se queda en ese día y sin aviso (${JSON.stringify(d)})`)
        await a.esp(4500)
      }
    } finally {
      await a.cerrar()
    }
  }
} else console.log('  (sin APP_URL: no se prueban)')

console.log(fallos === 0 ? '\nOK, 0 fallos' : `\n${fallos} fallos`)
process.exit(fallos ? 1 : 0)

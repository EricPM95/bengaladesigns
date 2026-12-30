// (V129p) El orden de RESERVAS › Entradas y «Va a otra hora» en los dos móviles.
//   node scripts/destino/pruebaV129p.mjs        → dos cuentas en una base de pruebas local (PGlite) con la 0118
//   APP_URL=http://localhost:5199 node scripts/destino/pruebaV129p.mjs app   → además, las pantallas (Chrome, sin Supabase): Roma y Lanzarote, «nuestra ruta» y «la hago yo», con y sin pase
import fs from 'node:fs'
import { crearBaseDePrueba } from './_baseDeDatosPrueba.mjs'

let n = 0
let fallos = 0
const debe = (ok, que) => {
  n++
  if (!ok) fallos++
  console.log(`  ${ok ? 'bien' : 'MAL '} ${String(que).slice(0, 400)}`)
}

console.log('A. La base de datos: pareja, ALI compra la suya «solo para mí»')
const bd = await crearBaseDePrueba({ migraciones: /^\d{4}_/, alFallar: (m) => (/0118/.test(m) ? debe(false, m) : console.log('  (no se aplica en PGlite)', m.slice(0, 100))) })
const { q, como, nuevoUsuario } = bd
const eric = await nuevoUsuario('eric@prueba.test', false, 'Eric')
const ali = await nuevoUsuario('ali@prueba.test', false, 'Ali')
const otro = await nuevoUsuario('otro@prueba.test', false, 'Otro')
const uno = async (uid, sql, p) => como(uid, async () => (await q(sql, p))[0])
const ruta = { destination: 'Roma', days: [], answers: { companion: 'couple', dateRange: { start: '2027-01-18', end: '2027-01-22' } } }
const viaje = (await uno(eric, 'insert into public.trips (traveler_id, route) values ($1, $2::jsonb) returning id', [eric, JSON.stringify(ruta)])).id
const inv = (await uno(eric, 'select public.crear_invitacion_persona($1, null, 1, $2) as r', [viaje, null])).r
await uno(ali, 'select public.canjear_invitacion($1) as r', [inv.codigo])
const suya = { id: 'res-ali', kind: 'entrada', refId: 'Altar de la Patria', name: 'Altar de la Patria', placeNames: ['Altar de la Patria'], time: '12:30', dateIso: '2027-01-19', dayNumber: 2, paraQuien: [ali], precio: { amount: 18, currency: 'EUR' }, localizador: 'SECRETO' }
await q('insert into public.reservas_invitado (trip_id, user_id, reservas) values ($1, $2, $3::jsonb) on conflict (trip_id, user_id) do update set reservas = excluded.reservas', [viaje, ali, JSON.stringify([suya])])
const grupo = (await uno(eric, 'select public.entradas_del_grupo($1) as r', [viaje])).r
debe(!JSON.stringify(grupo).includes('res-ali'), 'entradas_del_grupo no la devuelve (era la causa)')
const horas = (await uno(eric, 'select public.otras_horas_del_grupo($1) as r', [viaje])).r
const r = horas.flatMap((x) => x.reservas)[0]
debe(r?.id === 'res-ali' && r.time === '12:30' && r.dateIso === '2027-01-19', `ERIC recibe la hora de la de ALI: ${JSON.stringify(horas)}`)
debe(!/SECRETO|precio|localizador/.test(JSON.stringify(horas)), 'sin precio ni localizador')
debe(await uno(otro, 'select public.otras_horas_del_grupo($1) as r', [viaje]).then(() => false, () => true), 'quien no está en el viaje no puede')
// (0122) Lo «solo para mí» de quien administra se aparta del viaje, que lo leen los demás.
await como(eric, () => q('update public.trips set bookings = $2::jsonb where id = $1', [viaje, JSON.stringify({ reservations: [{ ...suya, id: 'res-eric', paraQuien: [eric] }] })]))
const enElViaje = (await uno(ali, 'select bookings as r from public.trips where id = $1', [viaje])).r
debe(!JSON.stringify(enElViaje).includes('res-eric'), 'la de ERIC «solo para mí» no está en el viaje que lee ALI')
await bd.cerrar?.()

if (process.argv[2] === 'app') {
  const { abrirViaje, R } = await import('./_montajeV84.mjs')
  for (const lanza of [false, true]) {
    const NOM = lanza ? 'Lanzarote' : 'Roma'
    const [mio, delGrupo] = lanza ? ['Cueva de los Verdes', 'Jameos del Agua'] : ['Altar de la Patria', 'Coliseo, Foro y Palatino']
    const { a, ev } = await abrirViaje(lanza)
    try {
      for (const [aMano, sinPase] of [[false, false], [true, true]]) {
        console.log(`B. ${NOM} · ${aMano ? 'la hago yo' : 'nuestra ruta'} · ${sinPase ? 'sin pase' : 'con pase'}`)
        await ev(`(async () => {
          const st = ${R}; const r = JSON.parse(window.__base)
          const { supabase } = await import('/src/lib/supabaseClient.ts')
          const vacio = { select: () => vacio, eq: () => vacio, in: () => vacio, order: () => Promise.resolve({ data: [], error: null }), delete: () => vacio, upsert: () => vacio, then: (ok) => ok({ data: [], error: null }) }
          if (supabase) { supabase.from = () => vacio; supabase.rpc = async () => ({ data: null, error: null }) }
          ;(await import('/src/store/useSinPasePrueba.ts')).useSinPasePrueba.getState().poner(${sinPase})
          st.setState({ route: { ...r, ${aMano ? "planMode: 'manual'," : ''} cuentasEntre: {}, personasSinJutrip: [] }, screen: 'route', reservations: [] })
          ;(await import('/src/store/useSyncStore.ts')).useSyncStore.setState({ activeTripId: r.id, savedTrips: [] })
          ;(await import('/src/store/useViajeCompartido.ts')).useViajeCompartido.getState().poner({ tripId: r.id, gente: [['yo', 'eric peña'], ['ali', 'ali ruiz']].map(([id, nombre], i) => ({ id, nombre, inicial: nombre[0].toUpperCase(), foto: null, esAdmin: i === 0, permiso: i === 0 ? 'admin' : 'editar', esYo: i === 0, personaId: null })) })
          const e = (id, ref, time, para, dia) => ({ id, kind: 'entrada', refId: ref, placeNames: [ref], name: ref, dayId: r.days[dia].id, dayNumber: dia + 1, dateIso: new Date(Date.parse(r.answers.dateRange.start + 'T12:00:00Z') + dia * 86400000).toISOString().slice(0, 10), time, paraQuien: para })
          st.getState().addReservation(e('res-mia', ${JSON.stringify(mio)}, '10:00', ['yo'], 1), null, null)
          const lo = (await import('/src/store/useLoSuyo.ts')).useLoSuyo
          lo.getState().ponerGrupo({ entradas: [{ userId: 'ali', reservas: [e('res-grupo', ${JSON.stringify(delGrupo)}, '09:00', ['ali', 'x'], 0)] }], otrasHoras: [{ userId: 'ali', reservas: [e('res-ali', ${JSON.stringify(mio)}, '12:30', ['ali'], 1)] }] })
          st.getState().setActiveDayId(null); st.getState().setMode('explore')
          return true })()`)
        await a.esp(1200)
        await ev(`(() => { [...document.querySelectorAll('nav[aria-label="Barra del viaje"] button')].find((x) => /Reservas/i.test(x.textContent))?.click(); return true })()`)
        await a.esp(1500)
        await ev(`(() => { const b = document.querySelector('[data-blk="entradas"]'); if (b && !b.querySelector('[data-seccion-reservadas]')) b.querySelector('[data-cabecera-bloque], button')?.click(); return true })()`)
        await a.esp(1200)
        const orden = await ev(`[...document.querySelectorAll('[data-blk="entradas"] [data-seccion-reservadas], [data-blk="entradas"] [data-seccion-del-grupo], [data-blk="entradas"] [data-seccion-por-reservar]')].map((x) => x.innerText.trim()).join(' / ')`)
        debe(/^reservadas.*\/ tu grupo ya las tiene.*\/ por reservar/i.test(orden), `orden: ${orden}`)
        const otra = await ev(`(document.querySelector('[data-blk="entradas"] [data-va-a-otra-hora]')?.innerText ?? '').replace(/\\s+/g, ' ')`)
        debe(/Va a otra hora · 12:30/.test(otra), `bajo la mía, la de ALI: ${otra}`)
      }
    } finally {
      a.cerrar()
    }
  }
}

console.log(`\n${n} comprobaciones, ${fallos} fallos`)
process.exit(fallos ? 1 : 0)

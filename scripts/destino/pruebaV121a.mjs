// (V121a) Las dudas de la V120, el final del viaje, el pase (libro 3 veces, luego precios) y cada uno su vuelo en DÍAS y HOY.
//   node scripts/destino/pruebaV121a.mjs        → código y la ruta vieja cerrada (con la API en 8787)
//   APP_URL=http://localhost:5199 node scripts/destino/pruebaV121a.mjs app   → además, en la app (Chrome, sin Supabase): Roma y Lanzarote, «nuestra ruta» y «la hago yo»
//   CAPTURAS=<carpeta> deja capturas ahí
import fs from 'node:fs'
import { llegadaDeLaVuelta, momentoDelFin, momentoDelResumen, momentoDeLaNotificacionDelResumen, yaLlegoDeLaVuelta } from '../../shared/viaje/finDelViaje.js'

let n = 0
let fallos = 0
const debe = (ok, que) => {
  n++
  if (!ok) fallos++
  console.log(`  ${ok ? 'bien' : 'MAL '} ${String(que).slice(0, 600)}`)
}
const leer = (f) => fs.readFileSync(f, 'utf8')
const ig = (a, b) => JSON.stringify(a) === JSON.stringify(b)

console.log('A. El código')
{
  const viaje = (extra, destino) => ({ destination: destino, answers: { dateRange: { start: '2027-02-01', end: '2027-02-04' } }, days: [1, 2, 3, 4].map((d) => ({ dayNumber: d, stops: [] })), ...extra })
  for (const destino of ['Roma', 'Lanzarote']) {
    const solo = viaje({ departureFlightTime: '15:00' }, destino)
    debe(ig(llegadaDeLaVuelta(solo), { fecha: '2027-02-04', min: 17 * 60 }), `${destino}: solo la salida (15:00) → acaba a las 17:00`)
    debe(!yaLlegoDeLaVuelta(solo, '2027-02-04', 17 * 60 - 1) && yaLlegoDeLaVuelta(solo, '2027-02-04', 17 * 60), `${destino}: ni un minuto antes`)
    debe(ig(momentoDelResumen(solo), { fecha: '2027-02-04', min: 18 * 60 }), `${destino}: el resumen, 60 min después`)
    const noche = viaje({ departureFlightTime: '23:00' }, destino)
    debe(ig(momentoDelFin(noche), { fecha: '2027-02-05', min: 60 }) && ig(momentoDeLaNotificacionDelResumen(noche), { fecha: '2027-02-05', min: 9 * 60 }), `${destino}: salida 23:00 → 01:00 y la notificación a las 9:00`)
    debe(llegadaDeLaVuelta(viaje({ departureFlightTime: '15:00', departureOtraHora: '17:05' }, destino)).min === 17 * 60 + 5, `${destino}: con la llegada, manda la llegada`)
    debe(llegadaDeLaVuelta(viaje({ departureFlightTime: '10:00', departureOtraHora: '12:00', departureEscalas: [{ salida: '13:00' }] }, destino)).min === 15 * 60, `${destino}: escala sin llegada → última salida + 2 h`)
    debe(llegadaDeLaVuelta(viaje({}, destino)) === null && ig(momentoDelFin(viaje({}, destino)), { fecha: '2027-02-05', min: 0 }), `${destino}: sin ninguna hora, a las 00:00`)
  }
  debe(!/READ_BOOKING_SYSTEM_PROMPT/.test(leer('server/index.js')) && /app\.post\('\/api\/read-booking'[\s\S]{0,120}status\(410\)/.test(leer('server/index.js')), 'read-booking: cerrada (410) y sin instrucciones para la IA')
  debe(!/comprar/.test(leer('src/lib/pago.ts').match(/export function abrirPase[\s\S]*?\n}/)[0]), 'abrirPase: nadie decide si libro o precios; lo decide el anfitrión')
  debe(/VECES_CON_EXPLICACION = 3/.test(leer('src/lib/botonDelPase.ts')) && /Ver todo lo que incluye/.test(leer('src/components/pase/ListaDelPase.tsx')), 'pase: 3 veces y «Ver todo lo que incluye»')
  try {
    const r = await fetch('http://localhost:8787/api/read-booking', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text: 'Tu entrada' }) })
    debe(r.status === 410, `read-booking en la API: ${r.status}`)
  } catch {
    console.log('  (sin API en 8787: no se comprueba en vivo)')
  }
}

if (process.argv[2] === 'app') {
  const { abrirViaje, R } = await import('./_montajeV84.mjs')
  const CAPTURAS = process.env.CAPTURAS
  if (CAPTURAS) fs.mkdirSync(CAPTURAS, { recursive: true })
  for (const lanza of [false, true]) {
    const NOM = lanza ? 'Lanzarote' : 'Roma'
    const IDA = lanza ? '2026-11-08' : '2026-10-17'
    const { a, ev, hay, texto, montar } = await abrirViaje(lanza)
    const foto = async (x) => CAPTURAS && (await a.captura(`${CAPTURAS}/${NOM}_${x}.jpg`, 85))
    try {
      for (const aMano of [false, true]) {
        const M = `${NOM} · ${aMano ? 'la hago yo' : 'nuestra ruta'}`
        console.log(M)
        /** Un viaje de dos (eric y ali); ali va en FR100 (ida y vuelta) y `quien` es quien mira. */
        const poner = (quien) => `
          const { supabase } = await import('/src/lib/supabaseClient.ts')
          const vacio = { select: () => vacio, eq: () => vacio, in: () => vacio, order: () => Promise.resolve({ data: [], error: null }), delete: () => vacio, upsert: () => vacio, then: (ok) => ok({ data: [], error: null }) }
          if (supabase) { supabase.from = () => vacio; supabase.rpc = async () => ({ data: null, error: null }) }
          sessionStorage.removeItem('trazo:invitado'); sessionStorage.removeItem('trazo:permiso')
          st.setState({ route: { ...st.getState().route, ${aMano ? "planMode: 'manual'," : ''} cuentasEntre: { llegada: ['yo'], vuelta: ['yo'] }, quienVaEn: {}, arrivalMode: 'plane', arrivalCompania: 'Vueling', arrivalCodigo: 'VY400', arrivalFlightTime: '11:15', arrivalOtraHora: '08:30', arrivalOtroPunto: 'Barcelona', departureMode: 'plane', departureCompania: 'Vueling', departureCodigo: 'VY401', departureFlightTime: '16:40', departureOtraHora: '18:30', departureOtroPunto: 'Barcelona' } })
          const rr = st.getState().route
          ;(await import('/src/store/useSyncStore.ts')).useSyncStore.setState({ activeTripId: rr.id, savedTrips: [] })
          ;(await import('/src/store/useViajeCompartido.ts')).useViajeCompartido.getState().poner({ tripId: rr.id, gente: [{ id: 'yo', nombre: 'eric', inicial: 'E', foto: null, esAdmin: true, permiso: 'admin', esYo: ${quien === 'yo'}, personaId: null }, { id: 'ali', nombre: 'ali', inicial: 'A', foto: null, esAdmin: false, permiso: 'recomendar', esYo: ${quien === 'ali'}, personaId: null }] })
          const fila = (refId, vuelo) => ({ tipo: 'vuelo', refId, clave: 'ali', subidoPor: 'ali', para: [], nombre: null, localizador: null, personas: null, codigo: null, actualizado: new Date().toISOString(), datos: { otroVuelo: true, respuesta: { va: false, en: new Date().toISOString() }, creadoPor: 'ali', vuelo } })
          ;(await import('/src/store/useDocumentosDeEntrada.ts')).useDocumentosDeEntrada.setState({ tripId: rr.id, docs: [fila('arrival', { codigo: 'FR100', compania: 'Ryanair', hora: '13:05', otraHora: '10:40', otroPunto: 'Girona' }), fila('departure', { codigo: 'FR101', compania: 'Ryanair', hora: '20:10', otraHora: '22:00', otroPunto: 'Girona' })] })`

        for (const quien of ['ali', 'yo']) {
          const mio = quien === 'ali' ? { ida: 'FR100', no: 'VY400', hora: '13:05' } : { ida: 'VY400', no: 'FR100', hora: '11:15' }
          // HOY, el día de llegada.
          await montar({ iso: IDA, min: 10 * 60, setup: poner(quien) })
          const hoy = await ev('document.body.innerText.replace(/\\s+/g, " ")')
          debe(hoy.includes(mio.hora) && !hoy.includes(mio.no), `${M} · HOY de ${quien}: su vuelo (${mio.hora}) y no el otro. ${hoy.includes(mio.hora) ? '' : hoy.slice(0, 300)}`)
          await foto(`${aMano ? 'mano' : 'ruta'}_hoy_${quien}`)
          // DÍAS, el primer día.
          await ev(`(async () => { const st = ${R}; st.getState().setActiveDayId(st.getState().route.days[0].id); st.getState().setMode('days'); return true })()`)
          await a.esp(2500)
          const dias = await texto('[data-billete-abre-ficha="llegada"]')
          debe(dias.includes(mio.ida) || dias.includes(mio.hora), `${M} · DÍAS de ${quien}: el billete es el suyo: ${dias}`)
          debe(!dias.includes(mio.no), `${M} · DÍAS de ${quien}: sin el del otro`)
          await foto(`${aMano ? 'mano' : 'ruta'}_dias_${quien}`)
          const fin = await ev(`(async () => { const { miRutaAhora } = await import('/src/lib/miVuelo.ts'); const r = ${R}.getState().route; const m = miRutaAhora(r); return [m.arrivalFlightTime, m.departureFlightTime, m.departureOtraHora, r.arrivalFlightTime, r.departureFlightTime] })()`)
          debe(ig(fin, quien === 'ali' ? ['13:05', '20:10', '22:00', '11:15', '16:40'] : ['11:15', '16:40', '18:30', '11:15', '16:40']), `${M} · ${quien}: la vuelta con su hora y la ruta guardada sin tocar: ${JSON.stringify(fin)}`)
        }
      }

      console.log(`${NOM} · el pase`)
      await ev(`(async () => { Object.keys(localStorage).filter((k) => k.startsWith('trazo:pase:')).forEach((k) => localStorage.removeItem(k)); window.__pruebaDelPase = { cobro: true, conPase: false, puede: false, pruebaGastada: true, sabido: true }; const st = ${R}; st.setState({ route: { ...st.getState().route } }); return true })()`)
      for (let vez = 1; vez <= 5; vez++) {
        await ev(`(async () => { (await import('/src/lib/pago.ts')).abrirPase(); return true })()`)
        for (let i = 0; i < 20 && !(await hay('[data-lista-del-pase]')); i++) await a.esp(400)
        await a.esp(900)
        const precios = await hay('[data-hoja-cuantos-sois]')
        debe((await hay('[data-lista-del-pase]')) && precios === (vez > 3), `vez ${vez}: ${precios ? 'precios' : 'el libro'}`)
        if (vez === 4) {
          await foto('pase_precios')
          debe(await hay('[data-ver-todo-lo-que-incluye]'), 'en los precios, «Ver todo lo que incluye»')
          debe(!(await hay('[data-libro-barra]')), 'la barra del libro no tapa los precios')
          await ev(`(() => { document.querySelector('[data-ver-todo-lo-que-incluye]').click(); return true })()`)
          await a.esp(900)
          debe((await hay('[data-lista-del-pase]')) && !(await hay('[data-hoja-cuantos-sois]')), '«Ver todo lo que incluye» abre el libro')
        }
        if (vez === 5) {
          await ev(`(() => { document.querySelector('[data-hoja-cuantos-sois] [aria-label=Cerrar]').click(); return true })()`)
          await a.esp(900)
          debe(!(await hay('[data-lista-del-pase]')), 'la × de los precios (abiertos directos) cierra todo')
        } else {
          await ev(`(() => { [...document.querySelectorAll('[data-lista-del-pase] [aria-label=Cerrar]')].shift()?.click(); return true })()`)
          await a.esp(900)
          debe(!(await hay('[data-lista-del-pase]')), `vez ${vez}: se cierra`)
        }
      }
    } finally {
      a.cerrar()
    }
  }
}

console.log(`\n${n} comprobaciones, ${fallos} fallos`)
process.exit(fallos ? 1 : 0)

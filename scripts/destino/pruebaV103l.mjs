// (V103l) Horarios corregidos, última hora elegible (una antes del cierre), San Pedro abierta, «Hemos colocado tu entrada», el Free Tour no repite y dura 2 h. Roma y Lanzarote.
//   Parte 1 (sin navegador): datos, ruedas, motor y la app de verdad en Node (sin puertos ni red).
//   Parte 2 (un Chrome, con el Vite de pruebas): la hoja de RESERVAS, la rueda y el aviso. Se salta con `solo=puras`. Las horas de la rueda se le dan al navegador calculadas aquí: no depende de la API encendida.
//   node scripts/destino/pruebaV103l.mjs
import fs from 'node:fs'
import { arrancarMotor } from './_v100_motor.mjs'
import { generar } from './revisarRutas.mjs'
import { planViaje } from './viajes20Lib.mjs'
import { horasDeEntrada } from '../../server/engine/reservationPlan.js'

let comprobaciones = 0
const fallos = []
const debe = (ok, que) => {
  comprobaciones++
  if (!ok) {
    fallos.push(que)
    console.log('FALLA:', que)
  }
}
const leer = (f) => JSON.parse(fs.readFileSync(f, 'utf8'))
const DATOS = { Roma: leer('data/pipeline_v2/roma.json'), Lanzarote: leer('data/pipeline_v2/lanzarote.json') }
const sitio = (d, n) => DATOS[d].places.find((p) => p.name === n)
const min = (h) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3, 5))

// ── 1. LOS CUATRO HORARIOS.
for (const [d, n, horario] of [['Roma', 'Cripta de los Capuchinos', '09:30-13:30, 14:30-18:30'], ['Roma', 'Domus Aurea', '09:15-17:15'], ['Roma', 'Boca de la Verdad', '09:30-13:00, 14:00-17:50'], ['Lanzarote', 'Casa-Museo César Manrique', '10:30-17:30']]) {
  debe(sitio(d, n)?.schedule === horario && sitio(d, n).windows.join(', ') === horario, `horario de ${n}: ${horario} (${sitio(d, n)?.schedule})`)
}

// ── 2. LA ÚLTIMA HORA QUE SE PUEDE ELEGIR: una antes del cierre (o la última entrada, si es antes).
const ventanas = (d, n, fecha) => horasDeEntrada(DATOS[d], n, { dateIso: fecha }).ventanas.map((v) => `${v.desde}-${v.hasta}`).join(' ')
for (const [d, n, fecha, esperado] of [
  ['Roma', 'Cúpula de San Pedro', '2027-07-16', '07:00-17:00'],
  ['Roma', 'Cúpula de San Pedro', '2027-01-15', '07:30-16:00'],
  ['Roma', 'Panteón', '2027-07-16', '09:00-18:00'],
  ['Roma', 'Cripta de los Capuchinos', '2027-07-16', '09:30-12:30 14:30-17:30'],
  ['Roma', 'Boca de la Verdad', '2027-07-16', '09:30-12:00 14:00-16:50'],
  ['Roma', 'Domus Aurea', '2027-07-16', '09:15-16:15'],
  ['Lanzarote', 'Casa-Museo César Manrique', '2027-07-16', '10:30-16:30'],
]) debe(ventanas(d, n, fecha) === esperado, `${n} el ${fecha}: ${esperado} (${ventanas(d, n, fecha)})`)
let miradas = 0
for (const [d, D] of Object.entries(DATOS)) {
  for (const p of D.places) {
    for (const fecha of ['2027-01-15', '2027-07-16', '2027-03-24']) {
      const r = horasDeEntrada(D, p.name, { dateIso: fecha })
      for (const v of r.ventanas) {
        if (p.abierto_24h || v.desde === v.hasta) continue
        miradas++
        const cierres = [...String(p.schedule ?? '').matchAll(/-(\d{2}:\d{2})/g)].map((m) => min(m[1]))
        if (cierres.length === 1 && !p.by_period && !p.by_day && !p.by_season && !p.special_hours) debe(min(v.hasta) <= cierres[0] - 60, `${d} ${p.name} ${fecha}: la última hora (${v.hasta}) es una hora antes del cierre`)
      }
    }
  }
}
debe(miradas > 100, `ruedas miradas en todos los sitios (${miradas})`)
debe(horasDeEntrada(DATOS.Roma, DATOS.Roma.default_free_tour.name, { dateIso: '2027-07-16' }).turnos?.includes('21:00') ?? true, 'el Free Tour no tiene tope')

// ── 3. SAN PEDRO EL 24-MAR-2027: por dentro y abierta.
{
  const plan = planViaje({ n: 14, dias: 4, inicio: '2027-03-24', ft: '12:00', diaCuatro: 'roma' })
  const filas = plan.days.flatMap((d) => d.escritoRows ?? []).filter((r) => r.lugar === 'Basílica de San Pedro' && !r.llegada)
  const dentro = filas.find((r) => r.modo !== 'fuera' && r.modo !== 'camino')
  debe(Boolean(dentro) && dentro.t0 < 19 * 60, `San Pedro el 24-mar-2027: por dentro antes de cerrar (${filas.map((r) => `${r.modo} ${r.t0}`)})`)
}

// ── 6. EL FREE TOUR DE ROMA DURA 2 H.
debe(DATOS.Roma.default_free_tour.duration_minutes === 120, 'Free Tour de Roma: 120 min en los datos')
const tours = []; const buscar = (x) => { if (Array.isArray(x)) x.forEach(buscar); else if (x && typeof x === 'object') { if (x.tipo === 'tour') tours.push(x.min); Object.values(x).forEach(buscar) } }; buscar(leer('data/dias/roma/listas.json'))
debe(tours.length > 0 && tours.every((m) => m == null || m === 120), `Free Tour de 120 min en los días escritos (${[...new Set(tours)]})`)

// ── 4 y 5, con la app de verdad en Node.
const motor = await arrancarMotor('scripts/destino/_v103j_entrada.ts', { VITE_CUENTAS_ACTIVAS: 'true', VITE_LOGROS_ACTIVOS: 'true' })
const C = motor.cliente
const espera = (ms) => new Promise((r) => setTimeout(r, ms))
const version = (v) => {
  globalThis.location = new URL(`http://localhost/?version=${v}&cuentas=off&logros=on`)
  sessionStorage.clear()
}
const caso = (id, destino, dias, ft = null) => ({ id, destino, dias, inicio: '2027-05-03', llegada: null, vuelta: null, quien: { companion: 'couple' }, gustos: [], ft, excursion: null, cronotipo: 'normal', zona: destino === 'Lanzarote' ? 'costa_teguise' : null, coche: destino === 'Lanzarote' ? 'alquiler' : null })
const nombres = (d) => d.stops.map((s) => s.name)
const foto = () => JSON.stringify({ d: C.useRouteStore.getState().route.days.map((d) => d.stops.map((s) => `${s.name} ${s.time} ${s.reservedId ?? ''}`)), r: C.useRouteStore.getState().reservations.map((r) => r.id) })
const quieta = async () => {
  let previo = ''
  for (let i = 0; i < 40; i++) {
    await espera(300)
    const ahora = JSON.stringify(C.useRouteStore.getState().route) + (C.useAddFlowStore.getState().toast?.message ?? '')
    if (ahora === previo && i > 1) break
    previo = ahora
  }
}
/** Como [Deshacer] del aviso de abajo (useAddFlowStore). */
const deshacer = async () => {
  C.useAddFlowStore.getState().undo()
  await quieta()
}

for (const [destino, dias] of [['Roma', 4], ['Lanzarote', 5]]) {
  const base = (await generar(motor, caso(`l-${destino}`, destino, dias))).ruta
  await C.fetchDestinationPlaces(destino)
  const catalogo = C.catalogoEnMemoria(destino)
  const cubre = new Set(catalogo.colocacion.cubre)
  debe(cubre.size > 0, `${destino}: el destino dice qué enseña su Free Tour (${[...cubre]})`)
  const porDentro = (s) => s.visitMode === 'dentro' || (s.visitMode !== 'fuera' && !s.passThrough && catalogo.places.find((p) => p.name === s.name)?.type?.startsWith('interior'))
  const repetidas = (d) => d.stops.filter((s) => cubre.has(s.name) && !s.isFreeTour && !s.reservedId && !s.addedByUser && !s.isNightExperience && !s.isNightView && !porDentro(s)).map((s) => s.name)
  const dia = base.days.find((d) => repetidas(d).length > 0)
  debe(Boolean(dia), `${destino}: hay un día con algo que el tour enseña`)
  if (!dia) continue
  const tour = catalogo.freeTourEntry?.name ?? catalogo.freeTourStop?.name ?? DATOS[destino].default_free_tour.name
  const reserva = { id: `ft-${destino}`, kind: 'entrada', refId: 'Free Tour', name: tour, placeNames: [tour], dateIso: C.dateOfDay(base, dia), dayNumber: dia.dayNumber, time: '10:00' }
  for (const v of ['gratis', 'completa']) {
    version(v)
    C.useRouteStore.setState({ destination: base.destination, route: structuredClone(base), reservations: [], rentalVehicleBooking: null })
    C.useAddFlowStore.setState({ toast: null })
    const antes = foto()
    C.useRouteStore.getState().addReservation(reserva)
    await quieta()
    const route = C.useRouteStore.getState().route
    const suDia = route.days.find((d) => d.id === dia.id)
    const parada = suDia.stops.find((s) => s.isFreeTour)
    const et = `${destino} ${v === 'gratis' ? 'sin pase' : 'con pase'}`
    debe(Boolean(parada) && parada.time === '10:00', `${et}: el Free Tour a las 10:00 (${parada?.time})`)
    debe(parada?.durationMinutes === (DATOS[destino].default_free_tour.duration_minutes ?? 120), `${et}: dura lo de sus datos (${parada?.durationMinutes})`)
    debe(repetidas(suDia).length === 0, `${et}: nada de lo que enseña se repite (${repetidas(suDia)})`)
    const pendientes = new Set([...(route.spareStops ?? []), ...(suDia.spareStops ?? []), ...(route.pendingPlaces ?? [])].map((s) => s.name))
    debe(repetidas(dia).every((n) => !pendientes.has(n)), `${et}: no va a «Lugares pendientes»`)
    const aviso = C.useAddFlowStore.getState().toast
    if (v === 'gratis') debe(aviso?.message === 'Hemos colocado tu Free Tour', `${et}: «Hemos colocado tu Free Tour» (${aviso?.message})`)
    else debe(aviso?.message !== 'Hemos colocado tu Free Tour', `${et}: con pase no cambia el aviso (${aviso?.message})`)
    // Al quitar la reserva, vuelven.
    C.useRouteStore.getState().removeReservation(reserva.id)
    await quieta()
    const despues = C.useRouteStore.getState().route.days.find((d) => d.id === dia.id)
    debe(repetidas(dia).every((n) => despues.stops.some((s) => s.name === n)) && !despues.stops.some((s) => s.isFreeTour), `${et}: al quitar la reserva vuelven (${nombres(despues)})`)
    // Y con [Deshacer], todo como antes.
    if (v === 'gratis') {
      C.useRouteStore.setState({ route: structuredClone(base), reservations: [] })
      C.useRouteStore.getState().addReservation(reserva)
      await quieta()
      await deshacer()
      debe(foto() === antes, `${et}: [Deshacer] deja el día y las reservas como antes`)
    }
  }

  // ── 4. SIN PASE: una entrada y su [Deshacer]; una excursión, con su texto.
  version('gratis')
  C.useRouteStore.setState({ destination: destino, route: structuredClone(base), reservations: [] })
  C.useAddFlowStore.setState({ toast: null })
  const parada = base.days.flatMap((d) => d.stops.map((s) => [d, s])).find(([d, s]) => !d.isReturnLeg && !s.isArrival && !s.isNightExperience && !s.passThrough && s.visitMode !== 'fuera' && d.stops.length >= 4)
  const [d, s] = parada
  const antes = foto()
  let restaurado = 0
  C.useRouteStore.getState().addReservation({ id: `e-${destino}`, kind: 'entrada', refId: s.name, name: s.name, placeNames: [s.name], dateIso: C.dateOfDay(base, d), dayNumber: d.dayNumber, time: '17:00' }, null, null, { alDeshacer: () => restaurado++ })
  await quieta()
  const aviso = C.useAddFlowStore.getState().toast
  debe(aviso?.message === 'Hemos colocado tu entrada' && foto() !== antes, `${destino} sin pase: «Hemos colocado tu entrada» (${aviso?.message})`)
  debe(Date.now() - aviso.id < 15000, `${destino}: el plazo del aviso cuenta desde que sale`)
  await deshacer()
  debe(foto() === antes && restaurado === 1, `${destino}: [Deshacer] quita la entrada del día y de RESERVAS, y lo que se guardó con ella (${restaurado})`)
  // Con pase, el texto de siempre.
  version('completa')
  C.useRouteStore.setState({ destination: destino, route: structuredClone(base), reservations: [] })
  C.useAddFlowStore.setState({ toast: null })
  C.useRouteStore.getState().addReservation({ id: `p-${destino}`, kind: 'entrada', refId: s.name, name: s.name, placeNames: [s.name], dateIso: C.dateOfDay(base, d), dayNumber: d.dayNumber, time: '17:00' })
  await quieta()
  debe(!/Hemos colocado/.test(C.useAddFlowStore.getState().toast?.message ?? ''), `${destino} con pase: no cambia (${C.useAddFlowStore.getState().toast?.message})`)
}

// ── 5. EL DÍA GENERADO con Free Tour tampoco repite (Roma).
{
  const catalogo = DATOS.Roma
  const cubre = new Set(catalogo.default_free_tour.covers)
  const repes = []
  let dias = 0
  for (const inicio of ['2027-01-11', '2027-03-24', '2027-07-16', '2027-11-07']) {
    for (const n of [1, 2, 3, 4, 5]) {
      for (const ft of ['10:00', '12:00', '17:00']) {
        const plan = planViaje({ n: 0, dias: n, inicio, ft, diaCuatro: n >= 4 ? 'roma' : null })
        for (const day of plan.days) {
          const filas = day.escritoRows ?? []
          if (!filas.some((r) => r.tipo === 'tour')) continue
          dias++
          for (const r of filas) {
            const tipo = sitio('Roma', r.lugar)?.type ?? ''
            if (r.tipo === 'parada' && cubre.has(r.lugar) && !r.llegada && !r.hora && (r.modo === 'fuera' || r.modo === 'camino' || (r.modo !== 'dentro' && !tipo.startsWith('interior')))) repes.push(`${inicio} ${n}d ft ${ft}: ${r.lugar}`)
          }
        }
      }
    }
  }
  debe(dias >= 40, `días generados con Free Tour mirados (${dias})`)
  debe(repes.length === 0, `ningún día generado repite lo del tour (${repes.slice(0, 5)})`)
}
motor.limpiar()

// ── PARTE 2: un Chrome de verdad (con el Vite ya encendido).
if (!process.argv.includes('solo=puras')) {
  const { abrirViaje, R } = await import('./_montajeV84.mjs')
  const CAP = 'docs/dias/V103l_capturas'
  fs.mkdirSync(CAP, { recursive: true })
  let app = null
  const ev = (cuerpo) => app.a.evaluar(`(async () => { const S = ${R}; const B = await import('/src/lib/bookings.ts'); const route = () => S.getState().route; ${cuerpo} })()`)
  const captura = (n) => app.a.captura(`${CAP}/${n}.jpg`, 82)
  const abajo = () => app.a.evaluar("(() => { const b = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === 'Deshacer'); return b ? b.parentElement.innerText.replace(/\\s+/g, ' ') : null })()")
  try {
    app = await abrirViaje(false, { rutaApp: '/?cuentas=off&logros=on&logrosDemo=1&apertura=0&hoy2=on&version=gratis' })
    const viaje = await ev("const r = route(); const d = r.days.find((x) => x.stops.some((s) => s.name === 'Coliseo')); const o = r.days.find((x) => x.id !== d.id && !x.isReturnLeg && x.dayType !== 'excursion' && new Date(B.dateOfDay(r, x) + 'T12:00:00Z').getUTCDay() !== 0); return { d: d.id, fecha: B.dateOfDay(r, d), o: o.id, otra: B.dateOfDay(r, o) }")
    const horas = { [viaje.fecha]: horasDeEntrada(DATOS.Roma, 'Coliseo', { dateIso: viaje.fecha }), [viaje.otra]: { cerrado: false, ventanas: [{ desde: '08:30', hasta: '10:00' }], turnos: null } }
    const tope = horas[viaje.fecha].ventanas.at(-1).hasta
    // Las horas del sitio, calculadas aquí con la misma función del servidor; el otro día, con un cierre temprano.
    await app.a.evaluar(`(() => { const horas = ${JSON.stringify(horas)}; const de = window.fetch.bind(window); window.fetch = (u, i) => String(u).includes('/api/reservation-hours') ? Promise.resolve(new Response(JSON.stringify(horas[JSON.parse(i.body).date_iso] ?? horas['${viaje.fecha}']), { status: 200, headers: { 'content-type': 'application/json' } })) : de(u, i); return true })()`)
    await ev('window.__antes = JSON.stringify(route()); return true')
    await ev("S.getState().setMode('bookings'); return true")
    await app.a.esp(1500)
    await ev("for (const f of document.querySelectorAll('[data-flecha-bloque=\"cerrada\"]')) f.closest('[data-cabecera-bloque]')?.click(); return true")
    let abierta = false
    for (let i = 0; i < 20 && !abierta; i++) {
      abierta = await ev("const b = Array.from(document.querySelectorAll('[data-blk=\"entradas\"] button')).find((x) => /Añádela|Añadir/.test(x.textContent || '') && (() => { let el = x; while (el && !/Coliseo|Museos Vaticanos|Galería Borghese/.test(el.textContent || '')) el = el.parentElement; return Boolean(el) && el.textContent.includes('Coliseo') })()); if (!b) return false; b.click(); return true")
      if (!abierta) await app.a.esp(500)
    }
    debe(abierta, 'RESERVAS: se abre la hoja de la entrada del Coliseo')
    await app.a.esp(1200)
    await ev(`document.querySelector('[data-dia-cuadrado="${viaje.d}"]')?.click(); return true`)
    await app.a.esp(1200)
    await ev("document.querySelector('[data-campo-de-hora]')?.click(); return true")
    await app.a.esp(900)
    const opciones = await ev("return [...document.querySelectorAll('[data-hoja-de-hora] [role=\"option\"]')].map((x) => x.textContent.trim())")
    debe(opciones.at(-1) === tope, `la rueda del Coliseo acaba en ${tope} (${opciones.at(-1)})`)
    await captura('roma_1_rueda')
    await ev(`[...document.querySelectorAll('[data-hoja-de-hora] [role="option"]')].at(-1).click(); return true`)
    await app.a.esp(900)
    await ev("document.querySelector('[data-hoja-de-hora-guardar]')?.click(); return true")
    await app.a.esp(900)
    const casilla = () => ev("return document.querySelector('[data-campo-de-hora]')?.dataset.vacia === '1' ? null : document.querySelector('[data-campo-de-hora-texto]')?.textContent.trim()")
    debe((await casilla()) === tope, `elegida la última hora (${await casilla()})`)
    await ev(`document.querySelector('[data-dia-cuadrado="${viaje.o}"]')?.click(); return true`)
    await app.a.esp(1500)
    debe((await casilla()) === null, `otro día que cierra antes: la hora fuera de rango se quita (${await casilla()})`)
    debe(await ev("const g = document.querySelector('[data-guardar-reserva]'); return Boolean(g) && g.disabled"), 'y no se puede guardar sin hora')
    await ev(`document.querySelector('[data-dia-cuadrado="${viaje.d}"]')?.click(); return true`)
    await app.a.esp(1200)
    await ev("document.querySelector('[data-campo-de-hora]')?.click(); return true")
    await app.a.esp(900)
    await ev(`[...document.querySelectorAll('[data-hoja-de-hora] [role="option"]')].find((x) => x.textContent.trim() === '12:00')?.click(); return true`)
    await app.a.esp(900)
    await ev("document.querySelector('[data-hoja-de-hora-guardar]')?.click(); return true")
    await app.a.esp(900)
    debe(await ev("const g = document.querySelector('[data-guardar-reserva]'); if (!g || g.disabled) return false; g.click(); return true"), 'se guarda la entrada')
    // (V106d) El aviso de abajo con [Deshacer] dura 4 s: se mira y se pulsa antes (antes se esperaban 4,2 s).
    await app.a.esp(1200)
    // La ventana del pase ya no sale sola (V105d); si saliera, tapa el aviso.
    const habia = await ev("const b = document.querySelector('[data-ventana-del-pase] [data-ahora-no]'); if (!b) return false; b.click(); return true")
    await app.a.esp(300)
    const aviso = await abajo()
    debe(Boolean(aviso) && aviso.includes('Hemos colocado tu entrada'), `el aviso de abajo (${aviso}; ventana: ${habia})`)
    await captura('roma_2_aviso_colocada')
    await ev("[...document.querySelectorAll('button')].find((x) => x.textContent.trim() === 'Deshacer')?.click(); return true")
    await app.a.esp(1200)
    const vuelta = await ev("const a = JSON.parse(window.__antes); return { igual: JSON.stringify(a.days.map((d) => d.stops.map((s) => s.name + s.time))) === JSON.stringify(route().days.map((d) => d.stops.map((s) => s.name + s.time))), reservas: S.getState().reservations.length }")
    debe(vuelta.igual && vuelta.reservas === 0, `Deshacer deja el día y RESERVAS como antes (${JSON.stringify(vuelta)})`)
    await captura('roma_3_deshecho')
  } catch (e) {
    debe(false, `navegador: ${e?.stack ?? e}`)
  } finally {
    try {
      app?.a.cerrar()
    } catch {
      /* ya cerrada */
    }
  }
}

console.log(`\n${comprobaciones} comprobaciones, ${fallos.length} fallos`)
for (const f of fallos) console.log(' -', f)
process.exit(fallos.length ? 1 : 0)

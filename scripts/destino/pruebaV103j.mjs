// (V103j; V105d: la ventana ya no sale sola) Reservas sin pase y con pase, y la ventana que enseña el pase. Roma (a pie) y Lanzarote (en coche).
//   Parte 1 (sin navegador): el motor y la app de verdad en Node (sin puertos ni red), reservando como en RESERVAS.
//   Parte 2 (un Chrome, con el Vite de pruebas): la hoja de RESERVAS, la parada resaltada, el aviso, la ventana y sus capturas a 390 px. Se salta con `solo=puras`.
//   node scripts/destino/pruebaV103j.mjs
import { arrancarMotor } from './_v100_motor.mjs'
import { generar } from './revisarRutas.mjs'

let comprobaciones = 0
const fallos = []
const debe = (ok, que) => {
  comprobaciones++
  if (!ok) {
    fallos.push(que)
    console.log('FALLA:', que)
  }
}

const motor = await arrancarMotor('scripts/destino/_v103j_entrada.ts', { VITE_CUENTAS_ACTIVAS: 'true', VITE_LOGROS_ACTIVOS: 'true' })
const C = motor.cliente
const peticiones = []
const fetchDelMotor = globalThis.fetch
globalThis.fetch = (u, i) => {
  peticiones.push(String(typeof u === 'string' ? u : u.url))
  return fetchDelMotor(u, i)
}
const espera = (ms) => new Promise((r) => setTimeout(r, ms))

const version = (v, cobro = null) => {
  globalThis.location = new URL(`http://localhost/?version=${v}&cuentas=off&logros=on`)
  sessionStorage.clear()
  if (cobro == null) localStorage.removeItem('trazo:pase:cobro')
  else localStorage.setItem('trazo:pase:cobro', cobro)
}

const caso = (id, destino, dias) => ({ id, destino, dias, inicio: '2027-05-03', llegada: null, vuelta: null, quien: { companion: 'couple' }, gustos: [], ft: null, excursion: null, cronotipo: 'normal', zona: destino === 'Lanzarote' ? 'costa_teguise' : null, coche: destino === 'Lanzarote' ? 'alquiler' : null })

const esVisita = (s) => !(s.isArrival || s.isNightExperience || s.isNightView || s.passThrough || s.isFreeTour || s.isBreak || s.isFreeTime || s.isFreeWalk || s.isZoneWalk)
const nombres = (d) => d.stops.map((s) => s.name)
const sinEllas = (lista, fuera) => lista.filter((n) => !fuera.includes(n))
const enMin = (h) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3))
const vecesPorNombre = (r) => r.days.flatMap((d) => d.stops.filter(esVisita).map((s) => s.name)).sort().join('|')

async function reservar(base, v, dia, nombre, hora, id, cobro = null) {
  version(v, cobro)
  C.useRouteStore.setState({ destination: base.destination, route: structuredClone(base), reservations: [], rentalVehicleBooking: null })
  C.useAddFlowStore.setState({ toast: null })
  C.useVentanaDelPase.setState({ datos: null })
  const antes = peticiones.length
  const res = { id, kind: 'entrada', refId: nombre, name: nombre, placeNames: [nombre], dateIso: C.dateOfDay(base, dia), dayNumber: dia.dayNumber, time: hora }
  C.useRouteStore.getState().addReservation(res)
  // (Con pase, el motor rehace el día: se espera a que la ruta se quede quieta.)
  let previo = ''
  for (let i = 0; i < 40; i++) {
    await espera(v === 'gratis' ? 150 : 500)
    const ahora = JSON.stringify(C.useRouteStore.getState().route) + (C.useAddFlowStore.getState().toast?.message ?? '')
    if (ahora === previo && i > 1) break
    previo = ahora
  }
  return { route: C.useRouteStore.getState().route, res, aviso: C.useAddFlowStore.getState().toast, ventana: C.useVentanaDelPase.getState().datos, pedidas: peticiones.slice(antes).filter((u) => /rebuild-day|reservation-plan|generate/.test(u)) }
}

const resumen = []
for (const [destino, dias] of [['Roma', 4], ['Lanzarote', 5]]) {
  const hecho = await generar(motor, caso(`j-${destino}`, destino, dias))
  const base = hecho.ruta
  await C.fetchDestinationPlaces(destino)
  const enCoche = destino === 'Lanzarote'
  const dia = base.days.find((d) => !d.isReturnLeg && d.dayType !== 'excursion' && d.stops.filter(esVisita).length >= 4)
  debe(Boolean(dia), `${destino}: hay un día con 4 visitas o más`)
  const visitas = dia.stops.filter((s) => esVisita(s) && s.visitMode !== 'fuera')

  // ── 1. SIN PASE, el mismo día a otra hora: a su hueco, y lo demás en su orden.
  const primera = visitas[0]
  const s1 = await reservar(base, 'gratis', dia, primera.name, '17:00', `r1-${destino}`)
  const d1 = s1.route.days.find((d) => d.id === dia.id)
  const p1 = d1.stops.find((s) => s.name === primera.name)
  debe(p1?.time === '17:00' && p1.reservedId === s1.res.id, `${destino} sin pase, mismo día: la parada lleva las 17:00 y la marca (${p1?.time})`)
  debe(JSON.stringify(sinEllas(nombres(d1), [primera.name])) === JSON.stringify(sinEllas(nombres(dia), [primera.name])), `${destino} sin pase, mismo día: las demás mantienen su orden y no falta ninguna\n  antes ${nombres(dia)}\n  ahora ${nombres(d1)}`)
  const at1 = d1.stops.indexOf(p1)
  debe(d1.stops.slice(0, at1).every((s) => s.isArrival || s.isNightExperience || enMin(s.time) < 17 * 60) && d1.stops.slice(at1 + 1).every((s) => s.isNightExperience || enMin(s.time) >= 17 * 60), `${destino} sin pase, mismo día: está en su hueco por hora (${d1.stops.map((s) => s.time)})`)
  debe(d1.stops.every((s) => { const a = dia.stops.find((x) => x.id === s.id); return s.id === p1.id || !a || enMin(s.time) >= enMin(a.time) }), `${destino} sin pase, mismo día: ninguna hora se adelanta`)
  debe(d1.stops.every((s) => { const a = dia.stops.find((x) => x.id === s.id); return s.id === p1.id || !a || s.durationMinutes === a.durationMinutes }), `${destino} sin pase: ninguna visita se acorta`)
  debe(JSON.stringify(s1.route.days.filter((d) => d.id !== dia.id)) === JSON.stringify(base.days.filter((d) => d.id !== dia.id)), `${destino} sin pase, mismo día: los demás días, igual`)
  debe(s1.pedidas.length === 0, `${destino} sin pase: no se pide nada al motor (${s1.pedidas})`)
  // (V129e §5, sustituye a V103l: ya no sale «Hemos colocado tu entrada».)
  debe(!/colocad/i.test(s1.aviso?.message ?? ''), `${destino} sin pase: sin el aviso de «colocado» (${s1.aviso?.message})`)
  if (enCoche) {
    debe(Boolean(d1.coche?.activo && d1.coche.ida && d1.coche.vuelta), `${destino}: el día en coche conserva su ida y su vuelta`)
    debe(d1.stops.slice(1).every((s) => s.trayectoCoche || s.isNightExperience), `${destino}: cada parada menos la primera lleva su tramo de llegada (${d1.stops.map((s) => (s.trayectoCoche ? s.trayectoCoche.minutos : '-'))})`)
  }

  // ── 2. SIN PASE, otro día: la parada va al día elegido y a su hueco.
  const otro = base.days.find((d) => d.id !== dia.id && !d.isReturnLeg && d.dayType !== 'excursion' && d.stops.filter(esVisita).length >= 3)
  const viajera = visitas[1] ?? visitas[0]
  const s2 = await reservar(base, 'gratis', otro, viajera.name, '12:00', `r2-${destino}`)
  const de = s2.route.days.find((d) => d.id === dia.id)
  const a = s2.route.days.find((d) => d.id === otro.id)
  const p2 = a.stops.find((s) => s.name === viajera.name)
  debe(Boolean(p2) && p2.time === '12:00' && p2.reservedId === s2.res.id && !de.stops.some((s) => s.name === viajera.name), `${destino} sin pase, otro día: la parada pasa al día elegido a las 12:00`)
  debe(JSON.stringify(nombres(de)) === JSON.stringify(sinEllas(nombres(dia), [viajera.name])) && JSON.stringify(sinEllas(nombres(a), [viajera.name])) === JSON.stringify(nombres(otro)), `${destino} sin pase, otro día: los dos días mantienen el orden de lo demás`)
  debe(vecesPorNombre(s2.route) === vecesPorNombre(base), `${destino} sin pase, otro día: ni falta ni se repite ningún sitio`)
  debe(s2.pedidas.length === 0, `${destino} sin pase, otro día: no se pide nada al motor (${s2.pedidas})`)

  // ── 2b. SIN PASE: la primera visita (la grande) a otro día tampoco rehace nada; un sitio que no estaba en la ruta entra en su hueco; y el Free Tour no quita nada.
  const s2b = await reservar(base, 'gratis', otro, primera.name, '17:00', `r2b-${destino}`)
  debe(s2b.pedidas.length === 0 && s2b.route.days.find((d) => d.id === otro.id).stops.some((s) => s.reservedId === s2b.res.id && s.time === '17:00') && vecesPorNombre(s2b.route) === vecesPorNombre(base), `${destino} sin pase: ${primera.name} a otro día, sin motor y sin perder nada (${s2b.pedidas})`)
  const enRuta = new Set(base.days.flatMap((d) => [...nombres(d), ...(d.spareStops ?? []).map((s) => s.name)]))
  const nuevo = C.catalogoEnMemoria(destino).places.find((p) => p.kind === 'place' && !enRuta.has(p.name) && p.coordinates)
  const s2c = await reservar(base, 'gratis', dia, nuevo.name, '13:00', `r2c-${destino}`)
  const dn = s2c.route.days.find((d) => d.id === dia.id)
  debe(dn.stops.some((s) => s.name === nuevo.name && s.time === '13:00' && s.reservedId === s2c.res.id), `${destino} sin pase: un sitio que no estaba en la ruta (${nuevo.name}) entra en su hueco`)
  debe(JSON.stringify(sinEllas(nombres(dn), [nuevo.name])) === JSON.stringify(nombres(dia)), `${destino} sin pase: al entrar uno nuevo, lo demás igual`)
  version('gratis')
  C.useRouteStore.setState({ destination: destino, route: structuredClone(base), reservations: [] })
  const nombreTour = C.catalogoEnMemoria(destino).freeTourEntry?.name ?? 'Free Tour'
  C.useRouteStore.getState().addReservation({ id: `ft-${destino}`, kind: 'entrada', refId: 'Free Tour', name: nombreTour, placeNames: [nombreTour], dateIso: C.dateOfDay(base, dia), dayNumber: dia.dayNumber, time: '10:00' })
  await espera(300)
  const conTour = C.useRouteStore.getState().route.days.find((d) => d.id === dia.id)
  // (V103l, Eric: sale lo que el tour enseña y no se visita por dentro; nada más.)
  const loEnsena = new Set(C.catalogoEnMemoria(destino).colocacion.cubre)
  debe(conTour.stops.some((s) => s.isFreeTour && s.time === '10:00') && nombres(dia).every((n) => loEnsena.has(n) || conTour.stops.some((s) => s.name === n)), `${destino} sin pase: el Free Tour entra a las 10:00 y no quita nada que no enseñe`)

  // ── 3. CON PASE (y 4: con el cobro apagado): como antes, y el aviso si se ha movido algo más.
  for (const [etiqueta, v, cobro] of [['con pase', 'completa', null], ['cobro apagado', 'completa', '0']]) {
    for (const [cual, d, parada, hora] of [['mismo día', dia, primera, '17:00'], ['otro día', otro, viajera, '12:00']]) {
      const s = await reservar(base, v, d, parada.name, hora, `${etiqueta}-${cual}-${destino}`, cobro)
      const suDia = s.route.days.find((x) => x.stops.some((y) => y.reservedId === s.res.id))
      const p = suDia?.stops.find((y) => y.reservedId === s.res.id)
      debe(Boolean(p) && suDia.id === d.id && p.time === hora, `${destino} ${etiqueta}, ${cual}: va al día elegido a las ${hora} (${suDia?.dayNumber} ${p?.time})`)
      const fuera = sinEllas([...new Set(base.days.flatMap(nombres))], s.route.days.flatMap(nombres))
      debe(fuera.every((n) => s.aviso?.message.includes(n)), `${destino} ${etiqueta}, ${cual}: nada desaparece sin decirlo (${fuera}; ${s.aviso?.message})`)
      debe(!s.ventana, `${destino} ${etiqueta}, ${cual}: sin ventana del pase`)
      resumen.push(`${destino} ${etiqueta} ${cual}: ${s.aviso?.message ?? '(sin aviso)'} | ${nombres(suDia).join(' > ')}`)
    }
  }
  version('completa')

  // ── 5. LA VENTANA: números de verdad, mejora de 10 min o más, sin tocar el día, una sola vez.
  let ventana = null
  let probados = 0
  for (const d of base.days.filter((x) => !x.isReturnLeg && x.dayType !== 'excursion')) {
    for (const parada of d.stops.filter((s) => esVisita(s) && s.visitMode !== 'fuera')) {
      for (const hora of ['10:00', '12:00', '16:00', '17:00']) {
        if (ventana) break
        probados++
        version('gratis')
        C.useRouteStore.setState({ destination: destino, route: structuredClone(base), reservations: [] })
        const res = { id: `v-${probados}`, kind: 'entrada', refId: parada.name, name: parada.name, placeNames: [parada.name], dateIso: C.dateOfDay(base, d), dayNumber: d.dayNumber, time: hora }
        const despues = C.colocarEnSuHora(base, res, d)
        const copia = JSON.stringify(despues)
        const datos = C.ventanaParaLaReserva(base, despues, res)
        debe(JSON.stringify(despues) === copia, `${destino}: calcular la ventana no cambia el día`)
        if (datos) ventana = { datos, res, despues, parada, dia: d, hora }
      }
    }
  }
  debe(Boolean(ventana), `${destino}: hay alguna reserva con la que sale la ventana (${probados} probadas)`)
  if (ventana) {
    const { datos, res, despues, parada, dia: d, hora } = ventana
    debe(datos.gananciaMin >= 10 && datos.km > 0 && datos.duracionMin > 0 && datos.gananciaKm >= 0, `${destino} ventana: ganancia de 10 min o más y números con sentido (${JSON.stringify({ g: datos.gananciaMin, km: datos.km, gk: datos.gananciaKm, dur: datos.duracionMin })})`)
    debe(datos.enCoche === enCoche, `${destino} ventana: en coche = ${enCoche}`)
    debe(JSON.stringify(datos.con.map((p) => p.numero)) === JSON.stringify(datos.con.map((_, i) => i + 1)) && [...datos.sin.map((p) => p.numero)].sort((x, y) => x - y).join() === datos.con.map((p) => p.numero).join(), `${destino} ventana: las mismas paradas en los dos órdenes`)
    debe(datos.sin.filter((p) => p.hora === hora).length === 1, `${destino} ventana: la reservada lleva su hora`)
    resumen.push(`${destino} ventana: ${parada.name} el día ${d.dayNumber} a las ${hora}: ${datos.km.toFixed(1)} km, ${datos.duracionMin} min, ${datos.vueltas.length} vueltas; con pase −${datos.gananciaKm.toFixed(1)} km −${datos.gananciaMin} min`)
    globalThis.__caso = globalThis.__caso ?? {}
    globalThis.__caso[destino] = { dia: d.dayNumber, nombre: parada.name, hora }
    // (V105d) Como en la app: al guardar sin pase la ventana NO se abre; se deja la franja del día. Con el cobro apagado, nada.
    C.useVentanaDelPase.setState({ avisos: {} })
    const s = await reservar(base, 'gratis', d, parada.name, hora, res.id)
    // (V114c) La franja la pone la cuenta de Reorganizar (con el servidor): se comprueba en el navegador («está la franja con Ver cómo»). Aquí, el almacén.
    debe(!s.ventana, `${destino}: al guardar sin pase no se abre la ventana`)
    C.useVentanaDelPase.getState().poner(s.route.id, { reservaId: res.id, datos }, [res.id])
    const franja = C.useVentanaDelPase.getState().avisos[s.route.id]
    version('gratis', '0')
    debe(C.ventanaParaLaReserva(base, despues, res) === null, `${destino}: con el cobro apagado no hay ventana`)
    version('gratis')
    // Una por viaje: otra reserva no la pisa; quitada con la cruz, no vuelve.
    C.useVentanaDelPase.getState().poner(s.route.id, { ...franja, reservaId: 'otra' }, [res.id, 'otra'])
    debe(C.useVentanaDelPase.getState().avisos[s.route.id].reservaId === res.id, `${destino}: una franja por viaje`)
    C.useVentanaDelPase.getState().quitar(s.route.id)
    C.useVentanaDelPase.getState().poner(s.route.id, { ...franja, reservaId: 'otra' }, ['otra'])
    debe(C.useVentanaDelPase.getState().avisos[s.route.id].quitado === true, `${destino}: quitada con la cruz, no vuelve`)
  }
}
motor.limpiar()
console.log('\n' + resumen.join('\n'))

// ── PARTE 2: un Chrome de verdad (con el Vite y la API ya encendidos). ──────────────────────────────────────────────────────
if (!process.argv.includes('solo=puras')) {
  const { abrirViaje, R } = await import('./_montajeV84.mjs')
  const { relojEn } = await import('./_relojEn.mjs') // (V114c) los viajes de la prueba son de oct/nov 2026: el «hoy» del Chrome va antes
  const CAP = 'docs/dias/V103j_capturas' // (V105d: ya no saca capturas de la ventana automática)
  const ruta = (version) => `/?cuentas=off&logros=on&logrosDemo=1&apertura=0&hoy2=on&version=${version}`
  let app = null
  const ev = (cuerpo) => app.a.evaluar(`(async () => { const S = ${R}; const B = await import('/src/lib/bookings.ts'); const V = await import('/src/lib/ventanaDelPase.ts'); const C = await import('/src/lib/colocarEnSuHora.ts'); const route = () => S.getState().route; ${cuerpo} })()`)
  const foto = (nombre) => app.a.captura(`${CAP}/${nombre}.jpg`, 82)
  const ventana = () => app.a.evaluar("(() => { const d = document.querySelector('[data-ventana-del-pase]'); if (!d) return null; const zona = d.querySelector('h2').parentElement; const dorados = [...d.querySelectorAll('button')].filter((b) => getComputedStyle(b).backgroundImage.includes('gradient')); const bajo = document.elementFromPoint(window.innerWidth - 20, window.innerHeight * 0.55); return { pagina: d.getAttribute('data-ventana-del-pase'), texto: d.innerText.replace(/\\s+/g, ' '), sobra: zona.scrollHeight - zona.clientHeight, dorados: dorados.length, tapaTodo: d.contains(bajo) } })()")
  const pestanaALaVista = () => app.a.evaluar("(() => { const p = document.querySelector('[data-pestana-flotante]') ?? document.querySelector('[data-flotante]'); if (!p) return false; const r = p.getBoundingClientRect(); if (!r.width) return false; const e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return Boolean(e) && (e === p || p.contains(e)) })()")
  const pedidas = () => app.a.evaluar("performance.getEntriesByType('resource').filter((e) => /\\/api\\/(rebuild-day|reservation-plan)/.test(e.name)).length")

  /** Abre RESERVAS › Entradas › la hoja de `nombre`, elige el día y la hora y guarda, como el viajero. */
  const reservarEnLaHoja = async (nombre, dayId, hora, captura = null) => {
    await ev("S.getState().setMode('bookings'); return true")
    await app.a.esp(1500)
    await ev("for (const f of document.querySelectorAll('[data-flecha-bloque=\"cerrada\"]')) f.closest('[data-cabecera-bloque]')?.click(); return true")
    await app.a.esp(1500)
    let abierta = false
    for (let i = 0; i < 20 && !abierta; i++) {
      abierta = await ev(`const b = Array.from(document.querySelectorAll('[data-blk="entradas"] button')).find((x) => /Añádela|Añadir/.test(x.textContent || '') && (() => { let el = x; while (el && !/Coliseo|Museos Vaticanos|Galería Borghese/.test(el.textContent || '')) el = el.parentElement; return Boolean(el) && el.textContent.includes(${JSON.stringify(nombre.split(' ')[0])}) })()); if (!b) return false; b.click(); return true`)
      if (!abierta) await app.a.esp(500)
    }
    if (!abierta) return false
    await app.a.esp(1200)
    await ev(`document.querySelector('[data-dia-cuadrado="${dayId}"]')?.click(); return true`)
    await app.a.esp(500)
    // (Los sitios con horas fijas enseñan botones; los demás, la casilla con su rueda.)
    const conBoton = await ev(`const x = document.querySelector('[data-hora-boton="${hora}"]'); if (!x) return false; x.click(); return true`)
    if (!conBoton) {
      await ev("document.querySelector('[data-campo-de-hora]')?.click(); return true")
      await app.a.esp(900)
      const enLista = await ev(`const o = [...document.querySelectorAll('[data-hoja-de-hora] [role="option"]')].find((x) => x.textContent.trim() === '${hora}'); if (!o) return false; o.click(); return true`)
      if (!enLista) {
        for (const [i, columna] of ['Horas', 'Minutos'].entries()) {
          await ev(`const col = document.querySelector('[data-hoja-de-hora] [data-rueda-columna="${columna}"]'); if (col) [...col.querySelectorAll('[role="option"]')].find((o) => o.textContent === '${hora.split(':')[i]}')?.click(); return true`)
          await app.a.esp(900)
        }
      }
      await app.a.esp(900)
      await ev("document.querySelector('[data-hoja-de-hora-guardar]')?.click(); return true")
    }
    await app.a.esp(900)
    if (captura) await foto(captura)
    return ev("const g = document.querySelector('[data-guardar-reserva]'); if (!g || g.disabled) return false; g.click(); return true")
  }
  const marcada = () => app.a.evaluar("(() => { const p = document.querySelector('[data-parada-marcada=\"1\"]'); if (!p) return null; const r = p.getBoundingClientRect(); return { texto: p.innerText.replace(/\\s+/g, ' '), aLaVista: r.top >= 0 && r.top < window.innerHeight } })()")
  const verElDia = async (dayId) => {
    await ev(`S.getState().setMode('days'); S.getState().setActiveDayId('${dayId}'); return true`)
    await app.a.esp(1800)
  }

  try {
    let casoRoma = null
    for (const [lanza, destino] of [[false, 'Roma'], [true, 'Lanzarote']]) {
      const et = destino.toLowerCase()
      // ── SIN PASE ──
      app = await abrirViaje(lanza, { rutaApp: ruta('gratis'), antes: relojEn(lanza ? '2026-11-01' : '2026-10-10') })
      await ev('window.__antes = JSON.stringify(route()); return true')
      // El caso con ventana, con su propio viaje (en Roma, además, un sitio con tarjeta en RESERVAS › Entradas).
      const c = await ev(`
        const r = route()
        for (const d of r.days.filter((x) => !x.isReturnLeg && x.dayType !== 'excursion' && B.dateOfDay(r, x))) {
          for (const s of d.stops.filter((x) => !x.isArrival && !x.isNightExperience && !x.passThrough && !x.isFreeTour && x.visitMode !== 'fuera')) {
            if (${!lanza} && !/Coliseo|Museos Vaticanos|Galería Borghese/.test(s.name)) continue
            for (const hora of ['12:00', '16:00', '17:00', '11:00', '10:00']) {
              const res = { id: 'x', kind: 'entrada', refId: s.name, name: s.name, placeNames: [s.name], dateIso: B.dateOfDay(r, d), dayNumber: d.dayNumber, time: hora }
              const datos = V.compararConElPase(r, C.colocarEnSuHora(r, res, d), res)
              if (datos) return { dayId: d.id, dayNumber: d.dayNumber, nombre: s.name, hora, fecha: res.dateIso }
            }
          }
        }
        return null`)
      // (V130r) En coche Reorganizar casi no ahorra paseos: en Lanzarote «Ver cómo» puede no salir nunca, y está bien.
      if (!c && lanza) { app.a.cerrar(); app = null; continue }
      debe(Boolean(c), `${destino} (navegador): hay una reserva con la que sale la ventana`)
      if (c && !lanza) casoRoma = c
      if (!c) { app.a.cerrar(); app = null; continue }
      await verElDia(c.dayId)
      await foto(`${et}_1_antes_sin_pase`)
      const antesPedidas = await pedidas()
      let puesta = false
      if (!lanza) puesta = await reservarEnLaHoja(c.nombre, c.dayId, c.hora, `${et}_2_hoja`)
      if (!puesta) {
        debe(lanza, `${destino}: la entrada se guarda desde la hoja de RESERVAS`)
        await ev(`S.getState().addReservation({ id: 'res-v103j', kind: 'entrada', refId: ${JSON.stringify(c.nombre)}, name: ${JSON.stringify(c.nombre)}, placeNames: [${JSON.stringify(c.nombre)}], dateIso: '${c.fecha}', dayNumber: ${c.dayNumber}, time: '${c.hora}' }); return true`)
      }
      await app.a.esp(900)
      // (V129e §5) Guardada desde la hoja de RESERVAS, se queda en RESERVAS; puesta desde DÍAS, DÍAS baja hasta la parada.
      if (puesta) {
        debe((await ev('return S.getState().mode')) === 'bookings', `${destino} sin pase: al guardar desde RESERVAS se queda en RESERVAS`)
        await verElDia(c.dayId)
      }
      const m = await marcada()
      if (puesta) debe((await ev(`return route().days.find((x) => x.id === '${c.dayId}').stops.some((s) => s.name === ${JSON.stringify(c.nombre)} && s.time === '${c.hora}')`)), `${destino} sin pase: la parada está en ese día a su hora`)
      else debe(Boolean(m) && m.aLaVista && m.texto.includes(c.nombre.split(' ')[0]), `${destino} sin pase: DÍAS baja hasta la parada y la resalta (${JSON.stringify(m)})`)
      await foto(`${et}_3_resaltada_sin_pase`)
      debe(!(await ventana()), `${destino}: la ventana no sale antes de ver el día`)
      debe(!/movida/i.test(await app.a.evaluar('document.body.innerText')), `${destino} sin pase: sin etiqueta «movida»`)
      debe((await pedidas()) === antesPedidas, `${destino} sin pase: ni plan de reservas ni rehacer días en el servidor`)
      const despues = await ev("return JSON.stringify(route())")
      // (V105d) La ventana no sale sola: la franja del día y, al tocar «Ver cómo», las 3 páginas (el resto, en pruebaV105d).
      await app.a.esp(3000)
      debe(!(await ventana()), `${destino}: la ventana no se abre sola`)
      // (V130r) En coche la franja puede no salir: entonces no hay nada mas que mirar de «Ver como».
      if (lanza && !(await ev("return Boolean(document.querySelector('[data-franja-del-pase] [data-ver-como]'))"))) { app.a.cerrar(); app = null; continue }
      debe(await ev("const b = document.querySelector('[data-franja-del-pase] [data-ver-como]'); if (!b) return false; b.scrollIntoView({ block: 'center' }); b.click(); return true"), `${destino}: está la franja con «Ver cómo»`)
      let v = null
      for (let i = 0; i < 20 && !v; i++) {
        await app.a.esp(200)
        v = await ventana()
      }
      await app.a.esp(1200)
      v = await ventana()
      if (v) { // sin franja no hay páginas que mirar: ya ha fallado arriba; se sigue con el resto
      debe(v?.pagina === '1' && v.texto.includes('Así está tu día') && v.texto.includes(c.hora) && /km/.test(v.texto), `${destino}: página 1 (${v?.texto})`)
      debe(v?.dorados === 1 && v.texto.includes(`Ver el Pase ${destino}`) && !v.texto.includes('Ahora no'), `${destino}: (V114a) un solo dorado y sin «Ahora no»`)
      debe(v?.tapaTodo === true && !(await pestanaALaVista()), `${destino}: la pestaña flotante no tapa la ventana`)
      debe(v?.sobra <= 1, `${destino}: la página 1 cabe sin bajar a 390 px (${v?.sobra})`)
      debe((await ev('return JSON.stringify(route())')) === despues, `${destino}: la ventana no cambia el día`)
      await ev("document.querySelector('[data-ventana-del-pase] [data-cruz-de-hoja]').click(); return true")
      await app.a.esp(500)
      debe(!(await ventana()), `${destino}: la cruz la cierra`)
      }
      // Otro día: la parada va a ese día y se resalta.
      const otro = await ev(`
        S.setState({ route: JSON.parse(window.__antes), reservations: [] })
        const r = route(); const d = r.days.find((x) => x.id !== '${c.dayId}' && !x.isReturnLeg && x.dayType !== 'excursion' && x.stops.length >= 3 && B.dateOfDay(r, x) && new Date(B.dateOfDay(r, x) + 'T12:00:00Z').getUTCDay() !== 0) // (en domingo cierran los Museos)
        S.getState().addReservation({ id: 'res-v103j-3', kind: 'entrada', refId: ${JSON.stringify(c.nombre)}, name: ${JSON.stringify(c.nombre)}, placeNames: [${JSON.stringify(c.nombre)}], dateIso: B.dateOfDay(r, d), dayNumber: d.dayNumber, time: '12:00' })
        return { dayId: d.id }`)
      await app.a.esp(1000)
      const m2 = await marcada()
      const donde = await ev(`const d = route().days.find((x) => x.stops.some((s) => s.reservedId === 'res-v103j-3')); return d ? d.id : null`)
      debe(donde === otro.dayId && Boolean(m2) && m2.aLaVista, `${destino} sin pase, otro día: va a ese día, a la vista y resaltada (${donde}, ${JSON.stringify(m2)})`)
      await foto(`${et}_7_otro_dia_sin_pase`)
      app.a.cerrar()
      app = null

      // ── CON PASE ──
      app = await abrirViaje(lanza, { rutaApp: ruta('completa'), antes: relojEn(lanza ? '2026-11-01' : '2026-10-10') })
      await ev('window.__antes = JSON.stringify(route()); return true')
      const c2 = await ev(`const r = route(); const d = r.days.find((x) => x.dayNumber === ${c.dayNumber}); return { dayId: d.id, fecha: B.dateOfDay(r, d) }`)
      await verElDia(c2.dayId)
      let ok = false
      if (!lanza) ok = await reservarEnLaHoja(c.nombre, c2.dayId, c.hora)
      if (!ok) await ev(`S.getState().addReservation({ id: 'res-v103j-pase', kind: 'entrada', refId: ${JSON.stringify(c.nombre)}, name: ${JSON.stringify(c.nombre)}, placeNames: [${JSON.stringify(c.nombre)}], dateIso: '${c2.fecha}', dayNumber: ${c.dayNumber}, time: '${c.hora}' }); return true`)
      await app.a.esp(2500)
      const aviso = await app.a.evaluar("(() => { const b = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === 'Deshacer'); return b ? b.parentElement.innerText.replace(/\\s+/g, ' ') : null })()")
      debe(Boolean(aviso) && aviso.includes('Hemos ordenado tu día alrededor de tu entrada'), `${destino} con pase: el aviso de abajo con Deshacer (${aviso})`)
      // (V106d) El aviso de abajo con [Deshacer] dura 4 s: se pulsa [Deshacer] nada más verlo (antes se esperaba 1,5 s y ya no estaba).
      const sinVentanaAntes = !(await ventana())
      await ev("const b = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === 'Deshacer'); b?.click(); return true")
      debe(sinVentanaAntes, `${destino} con pase: sin ventana`)
      await app.a.esp(800)
      const vuelta = await ev("const a = JSON.parse(window.__antes); return { igual: JSON.stringify(a.days.map((d) => d.stops.map((s) => s.name + s.time))) === JSON.stringify(route().days.map((d) => d.stops.map((s) => s.name + s.time))), reservas: S.getState().reservations.length }")
      debe(vuelta.igual && vuelta.reservas === 0, `${destino} con pase: Deshacer lo deja como estaba (${JSON.stringify(vuelta)})`)
      app.a.cerrar()
      app = null
    }

    // ── Móvil pequeño, «reducir movimiento» y cobro apagado (Roma). ──
    app = await abrirViaje(false, { rutaApp: ruta('gratis'), antes: relojEn('2026-10-10') })
    await app.a.cdp('Emulation.setDeviceMetricsOverride', { width: 360, height: 640, deviceScaleFactor: 1, mobile: true })
    await app.a.cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
    // (V114c) La franja sale solo si Reorganizar cambia algo: se usa el caso de Roma de antes, no uno fijo (Coliseo a las 12:00).
    const q = casoRoma ?? { nombre: 'Coliseo', hora: '12:00' }
    const poner = `const r = route(); const d = r.days.find((x) => x.stops.some((s) => s.name === ${JSON.stringify(q.nombre)})); S.getState().addReservation({ id: 'res-p', kind: 'entrada', refId: ${JSON.stringify(q.nombre)}, name: ${JSON.stringify(q.nombre)}, placeNames: [${JSON.stringify(q.nombre)}], dateIso: B.dateOfDay(r, d), dayNumber: d.dayNumber, time: '${q.hora}' }); return true`
    await ev(`window.localStorage.setItem('trazo:pase:cobro', '0'); window.__antes = JSON.stringify(route()); ${poner}`)
    await app.a.esp(3500)
    debe(!(await ventana()), 'cobro apagado: la ventana no sale')
    await ev(`window.localStorage.removeItem('trazo:pase:cobro'); S.setState({ route: JSON.parse(window.__antes), reservations: [] }); ${poner}`)
    await app.a.esp(3000)
    await ev("document.querySelector('[data-franja-del-pase] [data-ver-como]')?.click(); return true")
    await app.a.esp(1200)
    let p = await ventana()
    if (p) {
      debe((await ventana()).sobra <= 1, `360x640: la página 1 cabe sin bajar (${(await ventana()).sobra})`)
      await foto('roma_9_movil_360x640_pagina1')
      await ev("document.querySelector('[data-punto-de-pagina]:nth-of-type(2)').click(); return true")
      await app.a.esp(600)
      debe((await ventana()).sobra <= 1, `360x640: la página 2 cabe sin bajar (${(await ventana()).sobra})`)
      await foto('roma_10_movil_360x640_pagina2')
      const botones = await app.a.evaluar("(() => ['[data-ver-el-pase]'].map((s) => { const r = document.querySelector(s).getBoundingClientRect(); return r.bottom <= window.innerHeight && r.height > 30 }))()")
      debe(botones.every(Boolean), `360x640: el botón queda a la vista (V114a: sin «Ahora no») (${botones})`)
    } else debe(false, '360x640: sale la ventana')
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

console.log(`\nCasos con ventana: ${JSON.stringify(globalThis.__caso)}`)
console.log(`\n${comprobaciones} comprobaciones, ${fallos.length} fallos`)
for (const f of fallos) console.log(' -', f)
process.exit(fallos.length ? 1 : 0)

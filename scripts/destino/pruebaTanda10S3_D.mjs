// Tanda 10S3 (agente D): apartados 5, 6 y 7.
// antes → ahora → decisión de Eric (10S10, 1-nov): los bloques de RESERVAS entraban abiertos si faltaba algo → ahora entran CERRADOS siempre; esta prueba los abre al entrar (a los 600 ms) para seguir comprobando lo de dentro.
// antes → ahora → decisión de Eric (V100e, 11-dic, respuestas 6 y 8): la parada reservada se quedaba donde estaba → ahora el DÍA se ordena alrededor de su hora (horas en orden, nada se pierde), y lo que el Free Tour ya enseña sale de ese día.
//   5 · reservar el Free Tour (o cambiarle la hora) funciona como una entrada: su día se ordena alrededor de la hora nueva, ningún otro día se toca, ningún mensaje de mover días;
//       la hoja del Free Tour lleva la rueda de la hora de las entradas (no las seis horas fijas).
//   6 · sin pase, la reserva que no cuadra con la franja (Mañana hasta 14:00, Tarde hasta 20:00, Noche después) lleva debajo la línea gris del pase; con pase, nada.
//   7 · elegir día, en cuadrados (el elegido azul oscuro con ✓ dorado), no en pastillas redondas.
//   APP_URL=http://localhost:5173 API_URL=http://localhost:8787 node scripts/destino/_conCola.mjs node scripts/destino/pruebaTanda10S3_D.mjs
// Capturas (390x844) en docs/dias/capturas_jutrip/10s3_d_*.jpg. Imprime «N comprobaciones, M fallos» y sale con 1 si falla.
import fs from 'node:fs'
import path from 'node:path'
import { abrirApp } from './_enLaApp.mjs'
import { FREE_TOUR_HORAS } from '../../shared/routeEngine/freeTourHoras.js'
// (P2a, V77) El Free Tour va «solo a horas reales»: la hoja del Free Tour con fechas enseña las horas de `shared/routeEngine/freeTourHoras.js` como botones (ya no la rueda de 15 en 15 con 20:15 y 21:00).
// La prueba lee de ahí una hora de la noche (la 1.ª) y una de la tarde, en vez de escribirlas a mano.
const HORA_NOCHE = FREE_TOUR_HORAS.filter((h) => h.franja === 'noche').at(-1).hora
const HORA_TARDE = FREE_TOUR_HORAS.find((h) => h.franja === 'tarde').hora

const APP = process.env.APP_URL ?? 'http://localhost:5173'
const API = process.env.API_URL ?? 'http://localhost:8787'
const SALIDA = path.resolve('docs/dias/capturas_jutrip')
fs.mkdirSync(SALIDA, { recursive: true })
const jpg = (n) => path.join(SALIDA, `10s3_d_${n}.jpg`)
const fallos = []
let comprobaciones = 0
const debe = (cond, regla, texto) => {
  comprobaciones++
  if (!cond) {
    fallos.push({ regla, texto })
    console.log(`  ✗ [${regla}] ${texto}`)
  }
}
const leer = (f) => fs.readFileSync(f, 'utf8')
const CUBRE = JSON.parse(leer('data/pipeline_v2/roma.json')).default_free_tour.covers
/** Las horas de las paradas de día van de menor a mayor. */
const enOrden = (horas) => horas.every((h, i) => i === 0 || h >= horas[i - 1])
const DIA_EN_PAGINA = "const deDia = (x) => x.stops.filter((y) => !y.isNightExperience && !y.isNightView && !y.passThrough);"
const sinComentarios = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')

/* ───────────── 1. El código ───────────── */
console.log('1. El código')
{
  const hoja = leer('src/components/route/reservas/AddReservationSheet.tsx')
  const h = sinComentarios(hoja)
  debe(!/FREE_TOUR_HOURS|horasDelFreeTour/.test(h), 'ap5', 'la hoja ya no usa las seis horas fijas del Free Tour')
  debe(/FREE_TOUR_RUEDA/.test(h) && !/grid grid-cols-3 gap-2/.test(h), 'ap5', 'el Free Tour usa la rueda de la hora (la hoja de la hora) y no la rejilla de seis botones')
  debe(/!isFreeTour && !yaEnSuDia/.test(h), 'ap5', 'el plan de reservas no se pide para el Free Tour ni para una entrada cuyo sitio ya está en ese día')
  debe(/data-dia-cuadrado/.test(h) && !/gap-\[7px\] rounded-full px-3\.5/.test(h), 'ap7', 'los días de la hoja de reservas son cuadrados (no pastillas redondas)')
  const plan = sinComentarios(leer('server/engine/reservationPlan.js'))
  debe(/grande === destData\.default_free_tour\?\.name\) return base/.test(plan), 'ap5', 'el plan de reservas del servidor devuelve «sin cambios» para el Free Tour')
  const store = sinComentarios(leer('src/store/useRouteStore.ts'))
  debe(/reservation\.refId === FREE_TOUR_REF\) \{\s*(?:set\(\{ route: |guardar\()placeReservedEntrance/.test(store), 'ap5', 'el almacén no rehace días con la reserva del Free Tour')
  const reglas = leer('docs/REGLAS_DE_LA_APP.md')
  debe(/Elegir un día, en cuadrados/.test(reglas), 'ap7', 'la regla de elegir día en cuadrados está en REGLAS_DE_LA_APP.md')
}

/* ───────────── 3. El servidor ───────────── */
console.log('3. El plan de reservas del servidor, con el Free Tour')
{
  const body = {
    destination: 'Roma',
    answers: { dateRange: { start: '2026-11-26', end: '2026-11-29' }, month: 11, experiencesPositive: ['imprescindibles', 'free_tour'] },
    all_days: [1, 2, 3, 4].map((n) => ({ day_number: n, city: 'Roma' })),
    must_include_places: [],
    inside_names: [],
    reserva: { placeNames: ['Free Tour por Roma'], dateIso: '2026-11-26', dayNumber: null, time: '21:00' },
    reservas: [{ placeNames: ['Free Tour por Roma'], dateIso: '2026-11-26', dayNumber: null, time: '21:00' }],
    reservas_antes: [],
  }
  const r = await fetch(`${API}/api/reservation-plan`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then((x) => x.json()).catch((e) => ({ error: String(e) }))
  debe(r.cambia === false && !r.mensaje && (r.motivos ?? []).length === 0 && !(r.cambios ?? []).length, 'ap5', `reservar el Free Tour a las 21:00 en su día: sin cambios ni mensaje (${JSON.stringify(r).slice(0, 200)})`)
  const r2 = await fetch(`${API}/api/reservation-plan`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...body, reserva: { ...body.reserva, dateIso: '2026-11-27', time: '10:00' }, reservas: [{ ...body.reservas[0], dateIso: '2026-11-27', time: '10:00' }] }) }).then((x) => x.json()).catch((e) => ({ error: String(e) }))
  debe(r2.cambia === false && !r2.mensaje, 'ap5', `y en otro día: tampoco mueve días (${JSON.stringify(r2).slice(0, 160)})`)
}

/* ───────────── 4. En la app ───────────── */
let app = null
try {
  console.log('4. En la app (con pase)')
  app = await abrirApp(APP, { ruta: '/?cuentas=off&logros=on&logrosDemo=1&apertura=0&version=completa' })
  for (let i = 0; i < 240 && !(await app.evaluar("typeof window.__rutaPrueba === 'function'").catch(() => false)); i++) await app.esp(500)
  for (let intento = 0; intento < 8; intento++) {
    const ok = await app.evaluar('window.__rutaPrueba().then(() => true, (e) => String(e && e.message))').catch((e) => String(e))
    if (ok === true) break
    await app.esp(1500)
  }
  for (let i = 0; i < 90 && !(await app.evaluar("import('/src/store/useRouteStore.ts').then((m) => Boolean(m.useRouteStore.getState().route))")); i++) await app.esp(1000)
  await app.esp(2500)
  for (let i = 0; i < 6; i++) {
    const h = await app.evaluar("(() => { const b = Array.from(document.querySelectorAll('button')).find((x) => /^(Siguiente|Entendido|Vale|Cerrar)$/.test((x.textContent || '').trim())); if (!b) return false; b.click(); return true })()").catch(() => false)
    if (!h) break
    await app.esp(600)
  }
  const ev = (js) => app.evaluar(`(async () => { const R = await import('/src/store/useRouteStore.ts'); const B = await import('/src/lib/bookings.ts'); const route = () => R.useRouteStore.getState().route; const st = () => R.useRouteStore.getState(); ${js} })()`)

  // El Free Tour, en un día con fecha (el segundo día de ciudad), por la mañana como siempre.
  const montado = await ev(`
    const F = await import('/src/lib/freeTourEnDia.ts')
    const r = route()
    const dia = r.days.filter((d) => !d.isReturnLeg && B.dateOfDay(r, d))[1] ?? r.days.find((d) => !d.isReturnLeg)
    const res = await F.anadirFreeTourEnDia(dia.id, { llevar: false })
    return { ok: res.ok, texto: res.texto ?? null, dayId: dia.id }
  `)
  debe(montado.ok === true, 'ap5', `el viaje lleva el Free Tour (${montado.texto})`)
  await app.esp(1500)
  const antes = await ev(`
    const r = route(); const d = r.days.find((x) => x.id === ${JSON.stringify(montado.dayId)})
    const s = d.stops.find((x) => x.isFreeTour)
    return { dateIso: B.dateOfDay(r, d), orden: d.stops.map((x) => x.name), idx: d.stops.indexOf(s), franja: s.franja ?? null, time: s.time, dias: JSON.stringify(r.days.map((x) => ({ id: x.id, n: x.dayNumber, c: x.curatedId ?? null, stops: x.stops.map((y) => y.name) }))) }
  `)
  debe(Boolean(antes.dateIso) && antes.idx >= 0, 'ap5', 'el Free Tour está en un día con fecha')

  // Abrir RESERVAS y la hoja del Free Tour.
  await ev("st().setMode('bookings'); setTimeout(() => { for (const f of document.querySelectorAll('[data-flecha-bloque=\"cerrada\"]')) f.closest('[data-cabecera-bloque]')?.click() }, 600); return true")
  await app.esp(1800)
  await ev(`(() => { const b = document.querySelector('[data-blk="entradas"]'); const cab = b?.firstElementChild; if (cab && b.children.length < 2) cab.click(); return true })()`)
  await app.esp(1500)
  const abrirFT = `(() => { const bloque = document.querySelector('[data-blk="entradas"]'); const b = Array.from(bloque.querySelectorAll('button')).filter((x) => /Añádela/.test(x.textContent || '')).find((x) => /Free Tour/.test(x.closest('[data-tarjeta-por-reservar],[data-tarjeta-reservada],[class*="min-h-"]')?.textContent || '')); if (!b) return false; b.click(); return true })()`
  let abierta = false
  for (let i = 0; i < 20 && !abierta; i++) {
    abierta = await ev(`return ${abrirFT}`)
    if (!abierta) await app.esp(500)
  }
  if (!abierta) {
    // (Plan B: la fila del Free Tour reservable de otra forma.)
    abierta = await ev(`return (() => { const bloque = document.querySelector('[data-blk="entradas"]'); const b = Array.from(bloque.querySelectorAll('button')).find((x) => /Reservar Free Tour|Añádela|Cambiar/.test(x.textContent || '') && /Free Tour/.test(x.closest('[data-tarjeta-por-reservar],[data-tarjeta-reservada],[class*="min-h-"]')?.textContent || '')); if (!b) return false; b.click(); return true })()`)
  }
  debe(abierta, 'ap5', 'se abre la hoja del Free Tour desde RESERVAS')
  await app.esp(1800)
  const hoja = await ev(`
    const d = document.querySelector('#add-reservation-heading')?.closest('[role="dialog"]')
    if (!d) return null
    const dias = Array.from(d.querySelectorAll('[data-dia-cuadrado]'))
    const radios = dias.map((b) => ({ rad: parseFloat(getComputedStyle(b).borderRadius), w: b.getBoundingClientRect().width, h: b.getBoundingClientRect().height, elegida: b.getAttribute('data-elegida'), marca: Boolean(b.querySelector('[data-dia-marca]')), texto: b.textContent.trim() }))
    const rueda = d.querySelector('[role="listbox"]')
    const opciones = Array.from(d.querySelectorAll('[role="option"]')).map((o) => o.textContent.trim())
    const seis = Array.from(d.querySelectorAll('button')).filter((b) => /^(10:00|12:00|15:00|17:00|19:00|21:00)$/.test((b.textContent || '').trim()) && b.className.includes('h-12')).length
    return { titulo: d.querySelector('#add-reservation-heading').textContent, n: dias.length, radios, rueda: Boolean(rueda), opciones, seis, texto: d.innerText.replace(/\\s+/g, ' ') }
  `)
  debe(Boolean(hoja), 'ap5', 'la hoja está abierta')
  if (hoja) {
    debe(hoja.n >= 2, 'ap7', `los días van en cuadrados (${hoja.n} en la hoja)`)
    debe(hoja.radios.every((c) => c.rad > 0 && c.rad <= 18 && c.h >= 56 && c.w >= 70), 'ap7', `cada día es un cuadrado de esquinas suaves, no una pastilla (${JSON.stringify(hoja.radios[0])})`)
    debe(hoja.radios.filter((c) => c.elegida === '1').length === 1 && hoja.radios.filter((c) => c.marca).length === 1, 'ap7', 'un solo día elegido, con su ✓ dorado')
    // antes → ahora → decisión de Eric (10S9b, 1-nov): antes la hora de la hoja «Añadir» se ponía sola (rueda siempre abierta) → ahora la casilla sale con un ejemplo en gris, la hora no cuenta hasta elegirla (se abre la hoja de la hora y el ✓ guarda lo que se ve).
    debe(!hoja.rueda, 'ap5', 'la hora del Free Tour es una casilla (la rueda está en su hoja, no abierta en la pantalla)')
    debe(hoja.seis === 0, 'ap5', 'ya no están los seis botones fijos de horas')
    await app.captura(jpg('01_free_tour_hoja'))
  }
  // El día elegido, el mismo donde está el Free Tour; la hora, 21:00.
  // antes → ahora → decisión de Eric (10S9b, 1-nov): antes la hora de la hoja «Añadir» se ponía sola (rueda siempre abierta) → ahora la casilla sale con un ejemplo en gris, la hora no cuenta hasta elegirla (se abre la hoja de la hora y el ✓ guarda lo que se ve).
  const opcionesHoja = await ev(`return Array.from(document.querySelectorAll('[data-hora-boton]')).map((x) => x.getAttribute('data-hora-boton'))`)
  debe(FREE_TOUR_HORAS.every((h) => opcionesHoja.includes(h.hora)) && opcionesHoja.length === FREE_TOUR_HORAS.length, 'ap5', `la hoja del Free Tour enseña solo las horas reales de freeTourHoras.js (${opcionesHoja.join(', ')})`)
  await ev(`document.querySelector('[data-hora-boton="${HORA_NOCHE}"]')?.click(); return true`)
  await app.esp(800)
  await app.esp(1500)
  const llamadasAntes = await ev("return performance.getEntriesByType('resource').filter((e) => e.name.includes('/api/reservation-plan')).length")
  const listo = await ev(`return (() => { const d = document.querySelector('#add-reservation-heading')?.closest('[role="dialog"]'); const g = d?.querySelector('[data-guardar-reserva]'); return { activo: Boolean(g) && !g.disabled, dia: Array.from(d.querySelectorAll('[data-dia-cuadrado][data-elegida="1"]')).map((b) => b.textContent.trim()) } })()`)
  debe(listo.activo, 'ap5', `el botón de guardar está activo con ${HORA_NOCHE} (día ${listo.dia.join(',')})`)
  await app.captura(jpg('02_free_tour_21'))
  await ev(`(async () => { const g = document.querySelector('#add-reservation-heading')?.closest('[role="dialog"]')?.querySelector('[data-guardar-reserva]'); g?.click(); await new Promise((r) => setTimeout(r, 1500)); return true })()`)
  await app.esp(2000)
  const mensaje = await ev("return { dialogo: Boolean(document.querySelector('#move-day-heading')), texto: /vamos a mover el día|Hemos puesto el día/.test(document.body.innerText), hojaAbierta: Boolean(document.querySelector('#add-reservation-heading')) }")
  debe(!mensaje.dialogo && !mensaje.texto, 'ap5', `no sale el mensaje de «mover el día» (${JSON.stringify(mensaje)})`)
  debe(!mensaje.hojaAbierta, 'ap5', 'la hoja se cierra al guardar (sin pasos intermedios)')
  const llamadasDespues = await ev("return performance.getEntriesByType('resource').filter((e) => e.name.includes('/api/reservation-plan')).length")
  debe(llamadasDespues === llamadasAntes && llamadasAntes === 0, 'ap5', `con el Free Tour ni se pide el plan de reservas al servidor (${llamadasAntes} → ${llamadasDespues})`)
  const despues = await ev(`
    const r = route(); const d = r.days.find((x) => x.id === ${JSON.stringify(montado.dayId)})
    const s = d.stops.find((x) => x.isFreeTour)
    const res = st().reservations.find((x) => x.refId === 'Free Tour')
    ${DIA_EN_PAGINA}
    return { horas: deDia(d).map((x) => x.time), ultima: deDia(d).at(-1)?.name, tour: s.name, orden: d.stops.map((x) => x.name), idx: d.stops.indexOf(s), franja: s.franja ?? null, time: s.time, reservedId: s.reservedId ?? null, res: res ? { time: res.time, dateIso: res.dateIso } : null, dias: JSON.stringify(r.days.map((x) => ({ id: x.id, n: x.dayNumber, c: x.curatedId ?? null, stops: x.stops.map((y) => y.name) }))) }
  `)
  debe(despues.res?.time === HORA_NOCHE && despues.time === HORA_NOCHE && despues.reservedId, 'ap5', `la parada lleva la hora nueva y la marca de la reserva (${JSON.stringify(despues.res)}, ${despues.time})`)
  const faltan = antes.orden.filter((n) => !despues.orden.includes(n))
  const otros = (dias) => JSON.stringify(JSON.parse(dias).filter((x) => x.id !== montado.dayId))
  debe(enOrden(despues.horas), 'ap5', `el día se lee por orden de hora (${despues.horas.join(' ')})`)
  debe(despues.ultima === despues.tour, 'ap5', `a las ${HORA_NOCHE} el tour es lo último del día (${despues.ultima})`)
  debe(faltan.every((n) => CUBRE.includes(n) || / \(noche\)$| de noche$/.test(n)), 'ap5', `del día solo sale lo que el tour enseña y, de noche, la nocturna (faltan: ${faltan.join(', ') || 'nada'})`)
  debe(otros(despues.dias) === otros(antes.dias), 'ap5', 'ningún otro día cambia')

  // Cambiar la hora (la hoja sale con la reserva puesta): 15:00, misma regla.
  await ev("st().setMode('bookings'); setTimeout(() => { for (const f of document.querySelectorAll('[data-flecha-bloque=\"cerrada\"]')) f.closest('[data-cabecera-bloque]')?.click() }, 600); return true")
  await app.esp(1500)
  // antes → ahora → decisión de Eric (10S9b, 1-nov): antes el texto «Cambiar» de la tarjeta reservada → ahora el lápiz de arriba de la tarjeta (10S8/10S9, `data-lapiz="entrada-arriba"`).
  const abrirCambiar = `(() => { const bloque = document.querySelector('[data-blk="entradas"]'); if (bloque && bloque.children.length < 2) bloque.firstElementChild?.click(); const b = Array.from(document.querySelectorAll('[data-blk="entradas"] [data-lapiz="entrada-arriba"], [data-blk="entradas"] button')).find((x) => (x.getAttribute('data-lapiz') === 'entrada-arriba' || /^Cambiar$/.test((x.textContent || '').trim())) && /Free Tour/.test(x.closest('[data-tarjeta-por-reservar],[data-tarjeta-reservada],[class*="min-h-"],[data-entrada-billete]')?.textContent || '')); if (!b) return false; b.click(); return true })()`
  let cambiar = false
  for (let i = 0; i < 20 && !cambiar; i++) {
    cambiar = await ev(`return ${abrirCambiar}`)
    if (!cambiar) await app.esp(500)
  }
  debe(cambiar, 'ap5', 'con la reserva puesta, «Cambiar» abre la hoja del Free Tour')
  if (cambiar) {
    await app.esp(1500)
    await ev(`document.querySelector('[data-hora-boton="${HORA_TARDE}"]')?.click(); return true`)
    await app.esp(800)
    await app.esp(1000)
    await ev(`(async () => { const g = document.querySelector('#add-reservation-heading')?.closest('[role="dialog"]')?.querySelector('[data-guardar-reserva]'); g?.click(); await new Promise((r) => setTimeout(r, 1500)); return true })()`)
    await app.esp(2000)
    const m2 = await ev("return { dialogo: Boolean(document.querySelector('#move-day-heading')), texto: /vamos a mover el día|Hemos puesto el día/.test(document.body.innerText) }")
    debe(!m2.dialogo && !m2.texto, 'ap5', 'cambiar la hora tampoco saca el mensaje de mover días')
    const d2 = await ev(`
      const r = route(); const d = r.days.find((x) => x.id === ${JSON.stringify(montado.dayId)}); const s = d.stops.find((x) => x.isFreeTour)
      ${DIA_EN_PAGINA}
      return { horas: deDia(d).map((x) => x.time), tarde: deDia(d).filter((x) => x.franja === 'tarde' && x.time < '12:00').length, orden: d.stops.map((x) => x.name), time: s.time, franja: s.franja ?? null, dias: JSON.stringify(r.days.map((x) => ({ id: x.id, n: x.dayNumber, c: x.curatedId ?? null, stops: x.stops.map((y) => y.name) }))) }
    `)
    debe(d2.time === HORA_TARDE && enOrden(d2.horas) && d2.tarde === 0 && despues.orden.every((n) => d2.orden.includes(n)) && otros(d2.dias) === otros(antes.dias), 'ap5', `cambiar la hora a las ${HORA_TARDE}: el día se ordena, no se pierde nada y ningún otro día cambia (${d2.time}; ${d2.horas.join(' ')})`)
  }

  // Una entrada reservada a las 21:00 en su mismo día: el día se ordena alrededor (V100e) y no se toca ningún otro (10N10: no se mueven días).
  const ent = await ev(`
    const r = route(); const d = r.days.find((x) => !x.isReturnLeg && x.stops.filter((s) => !s.isArrival && !s.isFreeTour && !s.isNightExperience && !s.passThrough).length >= 3 && B.dateOfDay(r, x) && x.id !== ${JSON.stringify(montado.dayId)})
    if (!d) return null
    const s = d.stops.find((x) => !x.isArrival && !x.isFreeTour && !x.isNightExperience && !x.passThrough)
    const orden = d.stops.map((x) => x.name)
    const diasAntes = JSON.stringify(r.days.map((x) => ({ id: x.id, c: x.curatedId ?? null, stops: x.stops.map((y) => y.name) })))
    st().addReservation({ id: 'res-10s3-entrada', kind: 'entrada', refId: s.name, name: s.name, placeNames: [s.name], dateIso: B.dateOfDay(r, d), dayNumber: null, time: '21:00' })
    await new Promise((x) => setTimeout(x, 2500))
    const r2 = route(); const d2 = r2.days.find((x) => x.id === d.id); const s2 = d2.stops.find((x) => x.name === s.name)
    ${DIA_EN_PAGINA}
    const otros = (dias) => JSON.stringify(dias.filter((x) => x.id !== d.id))
    return { dayId: d.id, stop: s.name, stopId: s.id, faltan: orden.filter((n) => !d2.stops.some((y) => y.name === n)), horas: deDia(d2).map((x) => x.time), ultima: deDia(d2).at(-1)?.name, time: s2.time, diasIgual: otros(r2.days.map((x) => ({ id: x.id, c: x.curatedId ?? null, stops: x.stops.map((y) => y.name) }))) === otros(JSON.parse(diasAntes)) }
  `)
  debe(Boolean(ent), 'ap5', 'hay un día con paradas para probar una entrada')
  if (ent) {
    debe(ent.faltan.length === 0 && ent.diasIgual && ent.time === '21:00' && enOrden(ent.horas) && ent.ultima === ent.stop, 'ap5', `una entrada a las 21:00 en su día: pasa al final, por orden de hora, sin perder nada ni tocar otros días (${JSON.stringify(ent)})`)
  }

  // (P2a) La línea gris del pase bajo una parada reservada (10S3 ap6) ya no existe: desde la V68 la franja la decide la hora de la parada, y una reserva ya no cae en una franja que no es la suya. Ver DECISIONES_P2a.
} catch (e) {
  fallos.push({ regla: 'error', texto: String(e?.stack ?? e) })
  console.log('ERROR', e)
} finally {
  try {
    app?.cerrar()
  } catch {
    /* ya cerrada */
  }
}

console.log(`\n${comprobaciones} comprobaciones, ${fallos.length} fallos`)
for (const f of fallos) console.log(` - [${f.regla}] ${f.texto}`)
process.exit(fallos.length ? 1 : 0)

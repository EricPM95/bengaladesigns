// (V105d) La ventana del pase ya no sale sola (franja en el día), las 3 páginas sin avance solo y sin sonido, sin «día completo» en DÍAS y más aire sobre Mañana/Tarde/Noche.
//   Un solo Chrome, con el Vite y la API ya encendidos (APP_URL, API_URL). Roma (a pie) y Lanzarote (en coche). Capturas a 390 px.
//   node scripts/destino/pruebaV105d.mjs
import fs from 'node:fs'
import { abrirViaje, R } from './_montajeV84.mjs'

let comprobaciones = 0
const fallos = []
const debe = (ok, que) => {
  comprobaciones++
  if (!ok) {
    fallos.push(que)
    console.log('FALLA:', que)
  }
}
const CAP = 'docs/dias/V105d_capturas'
fs.mkdirSync(CAP, { recursive: true })

// ── 1. El código. ──
const leer = (f) => fs.readFileSync(f, 'utf8')
debe(!/sonar\(/.test(leer('src/components/pase/VentanaDelPase.tsx')), 'la ventana del pase no suena')
debe(!/TEXTO_DIA_COMPLETO/.test(leer('src/components/route/TarjetaDeDia.tsx')), 'DÍAS no pinta «día completo»')
debe(/id: 'ventana_pase'/.test(leer('src/lib/sonidos/estudio.ts')), 'el estudio conserva su tarjeta')

const ruta = (version) => `/?cuentas=off&logros=on&logrosDemo=1&apertura=0&hoy2=on&version=${version}`
let app = null
const ev = (cuerpo) => app.a.evaluar(`(async () => { const S = ${R}; const B = await import('/src/lib/bookings.ts'); const V = await import('/src/lib/ventanaDelPase.ts'); const C = await import('/src/lib/colocarEnSuHora.ts'); const W = await import('/src/lib/ventanaConReorganizar.ts'); const route = () => S.getState().route; ${cuerpo} })()`)
const foto = (nombre) => app.a.captura(`${CAP}/${nombre}.jpg`, 82)
const esp = (ms) => app.a.esp(ms)

const franja = () => app.a.evaluar(`(() => { const f = document.querySelector('[data-franja-del-pase]'); if (!f) return null; const panel = f.closest('[data-day-id]'); const cab = panel.querySelector('[data-cabecera-del-dia]').getBoundingClientRect(); const primera = panel.querySelector('[data-period-header]'); const r = f.getBoundingClientRect(); const como = f.querySelector('[data-ver-como] span').getBoundingClientRect(); return { texto: f.innerText.replace(/\\s+/g, ' '), bajoCabecera: r.top - cab.bottom, antesDeManana: primera ? primera.getBoundingClientRect().top - r.bottom : null, comoALaVista: como.width > 0 && como.right <= r.right, alto: r.height } })()`)
const ventana = () => app.a.evaluar(`(() => { const d = document.querySelector('[data-ventana-del-pase]'); if (!d) return null; const zona = d.querySelector('[data-paginas-del-pase]'); const dorados = [...d.querySelectorAll('button')].filter((b) => getComputedStyle(b).backgroundImage.includes('gradient')); return { pagina: d.getAttribute('data-ventana-del-pase'), texto: d.innerText.replace(/\\s+/g, ' '), sobra: zona.scrollHeight - zona.clientHeight, dorados: dorados.length, puntos: d.querySelectorAll('[data-punto-de-pagina]').length, atras: Boolean(d.querySelector('[data-flecha-volver]')), cruz: Boolean(d.querySelector('[data-cruz-de-hoja]')) } })()`)
const deslizar = async (dx) => {
  const c = await app.a.evaluar(`(() => { const r = document.querySelector('[data-paginas-del-pase]').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + 40 } })()`)
  const punto = (x) => [{ x, y: c.y }]
  await app.a.cdp('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: punto(c.x) })
  for (let i = 1; i <= 4; i++) await app.a.cdp('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: punto(c.x + (dx * i) / 4) })
  await app.a.cdp('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await esp(500)
}
const pulsar = async (selector) => {
  const ok = await app.a.evaluar(`(() => { const b = document.querySelector(${JSON.stringify(selector)}); if (!b) return false; b.click(); return true })()`)
  await esp(500)
  return ok
}
const verElDia = async (dayId) => {
  await ev(`S.getState().setMode('days'); S.getState().setActiveDayId('${dayId}'); return true`)
  await esp(1800)
}
const alDia = () => app.a.evaluar("(() => { const d = document.querySelector('[data-cabecera-del-dia=\"abierta\"]'); d?.closest('[data-day-id]').scrollIntoView({ block: 'start' }); return true })()")
/** El hueco encima de cada cabecera de franja del día abierto (desde lo último que hay encima). */
const huecos = () => app.a.evaluar(`(() => { const panel = document.querySelector('[data-cabecera-del-dia="abierta"]').closest('[data-day-id]'); const todo = [...panel.querySelectorAll('[data-cabecera-del-dia], [data-franja-del-pase], [data-period-header], [data-stop-id], [data-billete], [data-linea-de-salida], button[aria-label="Mover la comida"], button[aria-label="Mover la cena"]')]; return [...panel.querySelectorAll('[data-period-header]')].map((h) => { const t = h.getBoundingClientRect().top; const encima = Math.max(...todo.filter((n) => n !== h && !n.contains(h) && !h.contains(n)).map((n) => n.getBoundingClientRect().bottom).filter((b) => b <= t + 1)); return { franja: h.getAttribute('data-period-header'), hueco: Math.round(t - encima) } }) })()`)

/** Busca en el viaje una entrada que ahorre 10 minutos o más con el pase. */
const buscarCaso = (lanza) =>
  ev(`
    const r = route()
    for (const d of r.days.filter((x) => !x.isReturnLeg && x.dayType !== 'excursion' && B.dateOfDay(r, x))) {
      for (const s of d.stops.filter((x) => !x.isArrival && !x.isNightExperience && !x.passThrough && !x.isFreeTour && x.visitMode !== 'fuera')) {
        if (${!lanza} && !/Coliseo|Museos Vaticanos|Galería Borghese/.test(s.name)) continue
        for (const hora of ['12:00', '16:00', '17:00', '11:00', '10:00']) {
          const res = { id: 'x', kind: 'entrada', refId: s.name, name: s.name, placeNames: [s.name], dateIso: B.dateOfDay(r, d), dayNumber: d.dayNumber, time: hora }
          // V114c: la franja usa la cuenta de [Reorganizar] (ventanaConReorganizar), no otra: sin cambio de Reorganizar no hay franja.
          const despues = C.colocarEnSuHora(r, res, d)
          S.setState({ route: despues, reservations: [res] })
          const datos = await W.ventanaConReorganizar(despues, res)
          if (!datos) { const Q = await import('/src/lib/reorganizarDia.ts'); const cs = await Q.diasQueCambian([d.id]); window.__diag = window.__diag || { n: 0, con: 0, ej: null }; window.__diag.n++; if (cs.length) { window.__diag.con++; if (!window.__diag.ej) window.__diag.ej = s.name + ' ' + hora + (cs[0].reconstruido ? ' reconstruido' : '') } }
          S.setState({ route: r, reservations: [] })
          if (datos) return { dayId: d.id, dayNumber: d.dayNumber, nombre: s.name, hora, fecha: res.dateIso, min: datos.gananciaMin }
        }
      }
    }
    return null`)
const reservar = (c, id) =>
  ev(`S.getState().addReservation({ id: '${id}', kind: 'entrada', refId: ${JSON.stringify(c.nombre)}, name: ${JSON.stringify(c.nombre)}, placeNames: [${JSON.stringify(c.nombre)}], dateIso: '${c.fecha}', dayNumber: ${c.dayNumber}, time: '${c.hora}' }); return true`)
const reponer = () => ev('S.setState({ route: JSON.parse(window.__antes), reservations: [] }); return true')

try {
  for (const [lanza, destino] of [[false, 'Roma'], [true, 'Lanzarote']]) {
    const et = destino.toLowerCase()
    app = await abrirViaje(lanza, { rutaApp: ruta('gratis') })
    await ev("window.localStorage.removeItem('jutrip:aviso-del-pase'); const mas = (iso) => new Date(Date.parse(iso + 'T12:00:00Z') + 119 * 86400000).toISOString().slice(0, 10); const rr = route(); if (rr.answers.dateRange.start < new Date().toISOString().slice(0, 10)) S.setState({ route: { ...rr, answers: { ...rr.answers, dateRange: { ...rr.answers.dateRange, start: mas(rr.answers.dateRange.start), end: mas(rr.answers.dateRange.end) } } } }); window.__antes = JSON.stringify(route()); return true")
    const c = await buscarCaso(lanza)
    if (!c) console.log('DIAG', await ev('return JSON.stringify(window.__diag ?? null)'))
    // (V130r) En coche Reorganizar casi no ahorra paseos: en Lanzarote «Ver cómo» puede no salir nunca, y está bien.
    if (!c && lanza) { app.a.cerrar(); app = null; continue }
    debe(Boolean(c), `${destino}: hay una entrada con la que el pase ahorra 10 min o más`)
    if (!c) {
      app.a.cerrar()
      app = null
      continue
    }
    await verElDia(c.dayId)
    debe(!(await franja()), `${destino}: sin reserva no hay franja`)
    await reservar(c, 'res-d')
    // (V123c) Sin [Deshacer] el aviso dura 3 s: se mira antes.
    await esp(1200)
    // (V129e §5) Ya no sale «Hemos colocado tu entrada» ni su [Deshacer].
    debe(await app.a.evaluar("!/colocad/i.test(document.body.innerText)"), `${destino}: sin el aviso de «colocado» (V129e)`)
    await esp(2300)
    debe(!(await ventana()), `${destino}: al guardar, las 3 páginas NO se abren solas`)
    await alDia()
    await esp(500)
    let f = await franja()
    const minutos = c.min < 60 ? `${c.min} min` : `${Math.floor(c.min / 60)} h ${String(c.min % 60).padStart(2, '0')}`
    debe(Boolean(f) && f.texto.includes(`Puedes ahorrarte ${minutos} este día · Ver cómo ›`), `${destino}: la franja con los minutos de verdad (${f?.texto})`)
    debe(Boolean(f) && !/pase/i.test(f.texto), `${destino}: la franja no nombra el pase`)
    // (V111d, Design U) La franja ya no va bajo la cabecera: va PEGADA debajo de la parada de la entrada (la mira pruebaV111d); aquí solo que se ve entera.
    debe(Boolean(f) && f.comoALaVista, `${destino}: «Ver cómo» entero (${JSON.stringify(f)})`)
    await foto(`${et}_1_franja`)
    const h = await huecos()
    debe(h.length > 0 && h[0].hueco >= 24 && h.slice(1).every((x) => x.hueco >= 50), `${destino}: aire encima de cada franja del día (${JSON.stringify(h)})`)

    // Las 3 páginas.
    const antes = await ev('return JSON.stringify(route())')
    await pulsar('[data-ver-como]')
    await esp(1200)
    let v = await ventana()
    debe(v?.pagina === '1' && v.texto.includes('Así está tu día') && v.texto.includes(c.hora), `${destino}: «Ver cómo» abre la página 1 (${v?.texto})`)
    debe(v?.puntos === 3 && v.cruz && !v.atras && v.dorados === 1 && v.sobra <= 1, `${destino}: página 1 con 3 puntos, cruz, sin flecha, un dorado y sin bajar (${JSON.stringify(v)})`)
    await foto(`${et}_2_pagina1`)
    await esp(6500)
    debe((await ventana())?.pagina === '1', `${destino}: no pasa sola`)
    await app.a.cdp('Emulation.setTouchEmulationEnabled', { enabled: true })
    await deslizar(-160)
    v = await ventana()
    debe(v?.pagina === '2' && v.atras && v.sobra <= 1 && /−\d+/.test(v.texto), `${destino}: deslizando se pasa a la 2, con flecha atrás (${JSON.stringify({ ...v, texto: undefined })})`)
    await esp(2000)
    await foto(`${et}_3_pagina2`)
    await deslizar(160)
    debe((await ventana())?.pagina === '1', `${destino}: deslizando al revés se vuelve a la 1`)
    await deslizar(-160)
    await deslizar(-160)
    v = await ventana()
    debe(v?.pagina === '3' && v.texto.includes('Y no solo hoy') && v.sobra <= 1, `${destino}: la 3 (${v?.texto})`)
    await foto(`${et}_4_pagina3`)
    await deslizar(-160)
    debe((await ventana())?.pagina === '3', `${destino}: en la 3 no hay más`)
    await pulsar('[data-flecha-volver]')
    debe((await ventana())?.pagina === '2', `${destino}: la flecha vuelve atrás`)
    await pulsar('[data-punto-de-pagina="3"]')
    debe((await ventana())?.pagina === '3', `${destino}: los puntos llevan a su página`)
    await app.a.cdp('Emulation.setTouchEmulationEnabled', { enabled: false })
    await pulsar('[data-ventana-del-pase] [data-cruz-de-hoja]')
    debe(!(await ventana()), `${destino}: la cruz cierra las 3 páginas`)
    debe(Boolean(await franja()), `${destino}: la franja se queda hasta su cruz`)
    debe((await ev('return JSON.stringify(route())')) === antes, `${destino}: ver las páginas no cambia el día`)

    // Deshacer la esconde; otra reserva la vuelve a poner; la cruz la quita para todo el viaje.
    await reponer()
    await esp(700)
    debe(!(await franja()), `${destino}: sin la reserva no hay franja`)
    await reservar(c, 'res-d2')
    await esp(900)
    debe(Boolean(await franja()), `${destino}: deshecha la primera, la siguiente reserva la pone`)
    await pulsar('[data-quitar-franja]')
    debe(!(await franja()), `${destino}: la cruz la quita`)
    await reponer()
    await esp(500)
    await reservar(c, 'res-d3')
    await esp(900)
    debe(!(await franja()), `${destino}: quitada, no vuelve en este viaje`)

    // Sin «día completo» en DÍAS, ni con un día lleno; y sin consejos de madrugar.
    await ev(`const r = structuredClone(route()); const d = r.days.find((x) => x.id === '${c.dayId}'); for (const s of d.stops) s.durationMinutes = 240; d.dayNotice = 'Hoy toca madrugar un poco: merece la pena empezar a las 08:00. Hoy la comida es más corta para que te dé tiempo a ver el Foro.'; S.setState({ route: r }); return true`)
    await esp(900)
    const texto = await app.a.evaluar('document.body.innerText')
    debe(!/día completo|madrug|empezamos a las/i.test(texto), `${destino}: DÍAS sin «día completo» ni consejos de madrugar`)
    debe(texto.includes('Hoy la comida es más corta'), `${destino}: lo demás del aviso del día se queda`)
    app.a.cerrar()
    app = null

    // Con pase: nada de franja.
    app = await abrirViaje(lanza, { rutaApp: ruta('completa') })
    await ev("window.localStorage.removeItem('jutrip:aviso-del-pase'); return true")
    await verElDia(await ev(`return route().days.find((x) => x.dayNumber === ${c.dayNumber}).id`))
    const c2 = await ev(`const r = route(); const d = r.days.find((x) => x.dayNumber === ${c.dayNumber}); return { fecha: B.dateOfDay(r, d) }`)
    await reservar({ ...c, fecha: c2.fecha }, 'res-pase')
    await esp(3500)
    debe(!(await franja()) && !(await ventana()), `${destino} con pase: ni franja ni ventana`)
    await alDia()
    await esp(400)
    await foto(`${et}_5_con_pase`)
    app.a.cerrar()
    app = null
  }

  // Móvil de 360 px (la franja entera) y cobro apagado (Roma).
  app = await abrirViaje(false, { rutaApp: ruta('gratis') })
  await ev("window.localStorage.removeItem('jutrip:aviso-del-pase'); window.__antes = JSON.stringify(route()); return true")
  await ev("const mas = (iso) => new Date(Date.parse(iso + 'T12:00:00Z') + 119 * 86400000).toISOString().slice(0, 10); const rr = route(); if (rr.answers.dateRange.start < new Date().toISOString().slice(0, 10)) S.setState({ route: { ...rr, answers: { ...rr.answers, dateRange: { start: mas(rr.answers.dateRange.start), end: mas(rr.answers.dateRange.end) } } } }); window.__antes = JSON.stringify(route()); return true")
  await esp(1500)
  const c = await buscarCaso(false)
  await app.a.cdp('Emulation.setDeviceMetricsOverride', { width: 360, height: 640, deviceScaleFactor: 1, mobile: true })
  await ev("window.localStorage.setItem('trazo:pase:cobro', '0'); return true")
  await verElDia(c.dayId)
  await reservar(c, 'res-off')
  await esp(3000)
  debe(!(await franja()), 'cobro apagado: sin franja')
  await ev("window.localStorage.removeItem('trazo:pase:cobro'); return true")
  await reponer()
  await esp(500)
  await reservar(c, 'res-360')
  await esp(1500)
  await alDia()
  await esp(500)
  const f = await franja()
  debe(Boolean(f) && f.comoALaVista && /Ver cómo/.test(f.texto), `360 px: «Ver cómo» entero (${JSON.stringify(f)})`)
  await foto('roma_6_franja_360')
  await pulsar('[data-ver-como]')
  await esp(1200)
  debe((await ventana())?.sobra <= 1, `360x640: la página 1 cabe sin bajar (${(await ventana())?.sobra})`)
  await foto('roma_7_pagina1_360x640')
  await pulsar('[data-punto-de-pagina="2"]')
  await esp(2000)
  debe((await ventana())?.sobra <= 1, `360x640: la página 2 cabe sin bajar (${(await ventana())?.sobra})`)
  await foto('roma_8_pagina2_360x640')
} catch (e) {
  debe(false, `navegador: ${e?.stack ?? e}`)
} finally {
  try {
    app?.a.cerrar()
  } catch {
    /* ya cerrada */
  }
}

console.log(`\n${comprobaciones} comprobaciones, ${fallos.length} fallos`)
for (const f of fallos) console.log(' -', f)
process.exit(fallos.length ? 1 : 0)

// V109a «Arreglos del repaso»: 1 barra de «Viaje eliminado» tapa el menú también en el Perfil · 2 «+ Otro viaje a …» · 3 EXPLORAR sin hueco · 4 lunita en las paradas de noche · 5 aviso de añadir con nombre y [Deshacer] (5 s)
//  · 6 la pastilla de RESERVAS no se sale. Roma y Lanzarote.
//   APP_URL=http://localhost:5173 node scripts/destino/pruebaV109a.mjs [codigo|perfil|roma|roma-a-mano|lanza|lanza-a-mano]   (sin argumento: todo, un navegador detrás de otro)
//   CAPTURAS=1 deja las capturas a 390 px en docs/dias/V109a_capturas/. Sin Supabase real. Un solo navegador cada vez, que se cierra.
import fs from 'node:fs'
import { abrir, R } from './_montajeV76_b.mjs'
import { abrirConViajes, abrirPerfil } from './_ayuda10F.mjs'

const QUE = process.argv[2] ?? 'todo'
const CAPTURAS = process.env.CAPTURAS === '1'
const DIR = 'docs/dias/V109a_capturas'
if (CAPTURAS) fs.mkdirSync(DIR, { recursive: true })
const fallos = []
let n = 0
const debe = (cond, regla, texto) => {
  n++
  console.log(cond ? '  ok' : '  MAL', regla, String(texto).slice(0, 320))
  if (!cond) fallos.push({ regla, texto })
}
const leer = (p) => fs.readFileSync(p, 'utf8')

function parteCodigo() {
  console.log('1. Código (sin navegador)')
  const css = leer('src/index.css')
  debe(/data-aviso-abajo\][^{]*:not\(:has\(nav\[aria-label='Barra del viaje'\]\)\)/.test(css), 'p1-css', 'las pantallas enteras con menú no se acortan por el aviso de abajo')
  const t = leer('src/components/primeraVez/TarjetaDeDestino.tsx')
  debe(/data-otro-viaje/.test(t) && /\+ Otro viaje a \{destino\.nombre\}/.test(t) && /Tienes \{suyos\.length\} viajes a \{destino\.nombre\}/.test(t), 'p2-texto', 'la tarjeta del destino lleva el enlace y la frase de varios viajes')
  const ex = leer('src/components/route/ExplorePanel.tsx')
  debe(!/<EspacioParaElLapiz/.test(ex), 'p3-sin-hueco', 'la cuadrícula de EXPLORAR no lleva hueco al final')
  const mk = leer('src/lib/routeMapMarkers.ts')
  debe(/night: esParadaDeNoche\(stop\)/.test(mk), 'p4-pines', 'los pines de DÍAS llevan la marca de noche')
  const u = leer('src/components/route/freeDay/UndoToast.tsx') + leer('src/components/route/freeDay/AddToTripScreen.tsx')
  debe(/plazoMs: 5000/.test(u) && /En el hueco que mejor encaja en tu ruta/.test(u), 'p5-aviso', 'el aviso de añadir desde EXPLORAR dura 5 s y lleva su segunda línea')
  debe(!/Añadido \$\{alDia\(actual, target\.dayNumber\)\} ✓/.test(u), 'p5-sin-viejo', 'ya no sale «Añadido al … ✓»')
  const rs = leer('src/components/route/reservas/ResumenViaje.tsx')
  debe(/data-ficha-nombre/.test(rs) && /: 1\)/.test(rs) && /truncate/.test(rs), 'p6-pastilla', 'la rejilla de fichas baja a 1 columna y corta con «…»')
}

async function partePerfil() {
  console.log('2. Perfil: «Viaje eliminado» tapa el menú; «+ Otro viaje a …»')
  const { app, ids } = await abrirConViajes()
  try {
    await abrirPerfil(app)
    const ev = (e) => app.evaluar(e)
    // 2: la tarjeta del destino con un viaje
    const r2 = await ev(`(async () => {
      const m = await import('/src/lib/primeraVez.ts'); const b = await import('/src/lib/bolaDelMundo.ts')
      const est = b.useBola.getState().porDestino
      return JSON.stringify({ claves: Object.keys(est), est })
    })()`)
    console.log('   bola:', r2.slice(0, 300))
    const claves = JSON.parse(r2).claves
    if (claves.length) {
      await ev(`(async () => { (await import('/src/lib/primeraVez.ts')).usePrimeraVezUi.getState().abrirTarjeta(${JSON.stringify(claves[0])}); return true })()`)
      await app.esp(1200)
      const t = await ev("(() => { const e = document.querySelector('[data-tarjeta-destino]'); return e ? JSON.stringify({ otro: e.querySelector('[data-otro-viaje]')?.textContent?.trim() ?? null, tienes: e.querySelector('[data-tienes-viajes]')?.textContent?.trim() ?? null, abrir: Boolean(e.querySelector('[data-abrir-mi-viaje]')), dorados: [...e.querySelectorAll('button')].filter((b) => /linear-gradient/.test(b.style.backgroundImage || b.style.background)).length }) : null })()")
      console.log('   tarjeta:', t)
      const o = JSON.parse(t ?? 'null')
      debe(o && o.abrir && /^\+ Otro viaje a /.test(o.otro ?? ''), 'p2-enlace', `con un viaje: [Abrir mi viaje] y debajo «${o?.otro}»`)
      debe(o && o.tienes === null, 'p2-uno', 'con un solo viaje no sale «Tienes N viajes»')
      if (CAPTURAS) await app.captura(`${DIR}/p2_otro_viaje.jpg`)
      // con 2 viajes
      await ev(`(async () => { const b = await import('/src/lib/bolaDelMundo.ts'); const s = b.useBola.getState(); const c = ${JSON.stringify(claves[0])}; const v = s.viajes.find((x) => x.id === s.porDestino[c].viaje?.id); s.poner({ porDestino: { ...s.porDestino, [c]: { ...s.porDestino[c], viajes: 2, proximos: [{ id: v.id, cuando: '1 – 4 feb' }, { id: v.id + '-b', cuando: '13 – 16 mar' }] } }, viajes: [...s.viajes, { ...v, id: v.id + '-b' }], abrirViaje: s.abrirViaje }); return true })()`)
      await app.esp(500)
      const t2 = JSON.parse((await ev("(() => { const e = document.querySelector('[data-tarjeta-destino]'); return JSON.stringify({ otro: e?.querySelector('[data-otro-viaje]')?.textContent ?? null, tienes: e?.querySelector('[data-tienes-viajes]')?.textContent?.trim() ?? null }) })()")))
      debe(/^\+ Otro viaje$/.test((t2.otro ?? '').trim()) && /^Tienes 2 viajes a /.test(t2.tienes ?? ''), 'p2-varios', `(V116a) con 2 viajes: «${t2.tienes}» y [+ Otro viaje]`)
      if (CAPTURAS) await app.captura(`${DIR}/p2_tienes_2_viajes.jpg`)
      await ev(`(async () => { (await import('/src/lib/primeraVez.ts')).usePrimeraVezUi.getState().abrirTarjeta(null); return true })()`)
      await app.esp(400)
    } else debe(false, 'p2-bola', 'la bola del mundo no tiene ningún destino con viaje')
    // 1: borrar un viaje en el Perfil
    await ev("(() => { document.querySelector('[data-editar-viajes]')?.click(); return true })()")
    await app.esp(500)
    await ev(`(() => { document.querySelector('[data-eliminar-viaje="${ids.hecho}"]')?.click(); return true })()`)
    await app.esp(800)
    await ev("(() => { document.querySelector('[data-confirmar-eliminar]')?.click(); return true })()")
    await app.esp(1200)
    const m = JSON.parse(await ev(`(() => {
      const navs = [...document.querySelectorAll('nav[aria-label="Barra del viaje"]')].map((n) => { const b = n.getBoundingClientRect(); return { t: Math.round(b.top), h: Math.round(b.height) } })
      const a = document.querySelector('[data-aviso-viaje-eliminado]'); const b = a && a.getBoundingClientRect()
      return JSON.stringify({ navs, aviso: b && { t: Math.round(b.top), h: Math.round(b.height) }, alto: innerHeight, linea: Boolean(a?.querySelector('[data-aviso-linea]')) })
    })()`))
    console.log('   medidas:', JSON.stringify(m))
    // (V113y §1, Eric) Borrar con éxito ya NO enseña «Viaje eliminado» ni [Deshacer]: el viaje desaparece y ya está (el aviso solo sale si falla). La medida «el aviso tapa el menú» ya no existe.
    const queda = await ev(`Boolean(document.querySelector('[data-eliminar-viaje="${ids.hecho}"]'))`)
    debe(!m.aviso && !queda, 'p1-sin-aviso', `borrado con éxito: sin aviso y el viaje ya no está (aviso ${JSON.stringify(m.aviso)}, sigue ${queda})`)
    debe(m.navs.length > 0, 'p1-menu', 'el menú del Perfil sigue ahí')
    if (CAPTURAS) await app.captura(`${DIR}/p1_viaje_eliminado_en_el_perfil.jpg`)
  } finally {
    await app.cerrar()
  }
}

async function parteDestino(lanza, aMano) {
  const NOM = `${lanza ? 'lanza' : 'roma'}${aMano ? '-a-mano' : ''}`
  console.log(`3. En la app · ${NOM}`)
  const x = await abrir(lanza)
  const { a, ev, montar } = x
  try {
    if (aMano) {
      // «La hago yo»: se quita lo que el motor puso en los días (la página en blanco) y se comprueba lo mismo.
      await ev(`(async () => { window.__aMano = true; return true })()`)
    }
    await montar({ modo: 'explore' })
    if (aMano) await ev(`${R}.setState((q) => ({ route: { ...q.route, days: q.route.days.map((z) => ({ ...z, dayType: 'manual' })) } }))`)
    await a.evaluar("sessionStorage.setItem('trazo:logrosDemo','1'); true")
    const modo = (m) => ev(`${R}.getState().setMode('${m}')`)
    // 3: sin hueco en EXPLORAR
    await modo('days'); await a.esp(1500); await modo('explore'); await a.esp(2500)
    for (let i = 0; i < 20 && !(await ev("Boolean(document.querySelector('nav[aria-label=\"Barra del viaje\"]'))")); i++) await a.esp(500)
    const e = JSON.parse(await ev(`(() => {
      const nav = document.querySelector('nav[aria-label="Barra del viaje"]'); const nb = Math.round(nav.getBoundingClientRect().top)
      const g = document.querySelector('[data-explorar-categorias]'); if (!g) return JSON.stringify({ sinGrid: true })
      let p = g.parentElement; while (p && !/(auto|scroll)/.test(getComputedStyle(p).overflowY)) p = p.parentElement
      p.scrollTop = 99999
      const ult = [...g.children].pop().getBoundingClientRect().bottom
      return JSON.stringify({ hueco: Boolean(document.querySelector('[data-espacio-lapiz]')), scrollH: p.scrollHeight, clientH: p.clientHeight, ult: Math.round(ult), nb })
    })()`))
    console.log('   explorar:', JSON.stringify(e))
    debe(!e.sinGrid && !e.hueco, 'p3-explorar', 'EXPLORAR sin hueco al final')
    debe(!e.sinGrid && e.nb - e.ult >= 16, 'p3-margen', `la última tarjeta acaba ${e.nb - e.ult} px encima del menú (con margen normal, sin pasarse)`)
    debe(e.scrollH <= e.clientH + 1 || e.nb - e.ult <= 40, 'p3-cabe', 'si todo cabe no se mueve; si no, acaba justo tras la última tarjeta')
    if (CAPTURAS) await a.captura(`${DIR}/p3_explorar_${NOM}.jpg`)
    // 3: DÍAS y RESERVAS, el hueco es el que hace falta (la pestaña no tapa la última fila)
    for (const m of ['days', 'bookings']) {
      await modo(m); await a.esp(2200)
      const h = JSON.parse(await ev(`(() => {
        const el = document.querySelector('[data-espacio-lapiz]'); if (!el) return JSON.stringify({ sin: true })
        let p = el.parentElement; while (p && !/(auto|scroll)/.test(getComputedStyle(p).overflowY)) p = p.parentElement
        const fin = p.getBoundingClientRect().bottom
        const pest = [...document.querySelectorAll('[data-flotante]')].map((b) => b.getBoundingClientRect().top).filter((t) => t > 0)
        return JSON.stringify({ alto: Math.round(el.getBoundingClientRect().height), fin: Math.round(fin), pestanaArriba: Math.round(Math.min(...pest, 9999)) })
      })()`))
      console.log(`   hueco ${m}:`, JSON.stringify(h))
      debe(h.sin || h.alto <= 215, `p3-${m}`, `${m}: el hueco del final es el justo (${h.alto} px; antes 247)`)
      if (CAPTURAS && m === 'bookings') await a.captura(`${DIR}/p3_reservas_${NOM}.jpg`)
    }
    // 6: pastillas de RESERVAS
    await modo('bookings'); await a.esp(2000)
    // se añade una excursión de nombre largo para forzar el caso
    const p = JSON.parse(await ev(`(() => {
      const rej = document.querySelector('[data-fichas-rejilla]'); if (!rej) return JSON.stringify({ sin: true })
      const rb = rej.getBoundingClientRect()
      const fichas = [...rej.querySelectorAll('[data-ficha]')].map((f) => { const b = f.getBoundingClientRect(); const c = f.querySelector('[data-ficha-contenido]').getBoundingClientRect(); return { n: f.textContent.trim(), fuera: b.right > rb.right + 0.5 || b.left < rb.left - 0.5, contenidoFuera: c.right > b.right + 0.5, cols: rej.getAttribute('data-fichas-columnas') } })
      return JSON.stringify({ fichas, cols: rej.getAttribute('data-fichas-columnas') })
    })()`))
    console.log('   fichas:', JSON.stringify(p).slice(0, 400))
    debe(!p.sin && p.fichas.every((f) => !f.fuera && !f.contenidoFuera), 'p6-dentro', `ninguna de las ${p.fichas?.length} pastillas se sale de su caja (${p.cols} columnas)`)
    // forzando nombres largos
    await ev(`(() => { const rej = document.querySelector('[data-fichas-rejilla]'); const f = rej.querySelectorAll('[data-ficha]'); const nom = f[f.length - 1].querySelector('[data-ficha-nombre]'); nom.textContent = 'Excursión a Pompeya y Sorrento con comida incluida y mucho más'; rej.style.width = '300px'; return true })()`)
    await a.esp(300)
    await ev("(() => { document.querySelector('[data-fichas-rejilla]').style.width = ''; return true })()")
    await a.esp(700)
    const p2 = JSON.parse(await ev(`(() => {
      const rej = document.querySelector('[data-fichas-rejilla]'); const rb = rej.getBoundingClientRect()
      return JSON.stringify({ cols: rej.getAttribute('data-fichas-columnas'), fuera: [...rej.querySelectorAll('[data-ficha]')].some((f) => f.getBoundingClientRect().right > rb.right + 0.5) })
    })()`))
    debe(!p2.fuera && p2.cols === '1', 'p6-largo', `con un nombre larguísimo la pastilla tampoco se sale (${p2.cols} columnas)`)
    if (CAPTURAS) await a.captura(`${DIR}/p6_pastillas_${NOM}.jpg`)
    // 5: aviso al añadir desde EXPLORAR
    await modo('explore'); await a.esp(800)
    const t5 = JSON.parse(await ev(`(async () => {
      const st = ${R}; const s0 = st.getState(); const r0 = s0.route
      const dia = r0.days.find((d) => !d.isReturnLeg && d.stops.length > 0 && !d.isArrival) ?? r0.days[1]
      const modelo = r0.days.flatMap((d) => d.stops).find((s) => s.coordinates) 
      const nueva = { ...modelo, id: 'v109a-nueva', name: ${JSON.stringify(lanza ? 'Mirador del Río' : 'Fontana di Trevi')}, addedByUser: true }
      const antes = dia.stops.length
      st.setState({ route: { ...r0, days: r0.days.map((d) => (d.id === dia.id ? { ...d, stops: [...d.stops, nueva] } : d)) } })
      const m = await import('/src/components/route/freeDay/AddToTripScreen.tsx')
      m.confirmAddedStaying({ dayId: dia.id, stopId: 'v109a-nueva', nombre: nueva.name, previous: r0 })
      window.__v109a = { dia: dia.id, antes }
      return JSON.stringify({ antes })
    })()`))
    await a.esp(500)
    const av = JSON.parse(await ev(`(() => { const a = document.querySelector('[data-aviso-sobre-barra]'); if (!a) return JSON.stringify({ sin: true }); const ps = [...a.querySelectorAll('p')].map((p) => p.textContent.trim()); return JSON.stringify({ ps, deshacer: [...a.querySelectorAll('button')].map((b) => b.textContent.trim()), linea: a.querySelector('[data-aviso-linea]')?.style.animation ?? null }) })()`))
    console.log('   aviso:', JSON.stringify(av))
    debe(!av.sin && av.ps[0] && / · /.test(av.ps[0]) && !/✓/.test(av.ps[0]) && av.ps[1] === 'En el hueco que mejor encaja en tu ruta', 'p5-lineas', `dos líneas: «${av.ps?.[0]}» y «${av.ps?.[1]}»`)
    debe(!av.sin && av.deshacer.includes('Deshacer'), 'p5-deshacer', 'lleva [Deshacer]')
    debe(!av.sin && /5000ms/.test(av.linea ?? ''), 'p5-5s', `la línea dorada cuenta 5 s (${av.linea})`)
    if (CAPTURAS) await a.captura(`${DIR}/p5_aviso_${NOM}.jpg`)
    // El plazo, medido desde que sale un aviso nuevo (la captura de arriba tarda).
    await a.esp(5600)
    await ev(`(async () => { const m = await import('/src/components/route/freeDay/AddToTripScreen.tsx'); m.confirmAddedStaying({ dayId: window.__v109a.dia, stopId: 'v109a-nueva', nombre: 'Plazo', previous: undefined }); return true })()`)
    const t0 = Date.now()
    await a.esp(Math.max(0, 4300 - (Date.now() - t0)))
    debe(await ev("Boolean(document.querySelector('[data-aviso-sobre-barra]'))"), 'p5-a-los-4', 'a los 4,3 s el aviso sigue (dura 5, no 4)')
    await a.esp(Math.max(0, 5800 - (Date.now() - t0)))
    debe(!(await ev("Boolean(document.querySelector('[data-aviso-sobre-barra]'))")), 'p5-a-los-5', 'a los 5,8 s ya se ha ido')
    // [Deshacer]
    await ev(`(async () => { const m = await import('/src/components/route/freeDay/AddToTripScreen.tsx'); const st = ${R}; const r = st.getState().route; m.confirmAddedStaying({ dayId: window.__v109a.dia, stopId: 'v109a-nueva', nombre: 'Prueba', previous: ${JSON.stringify(null)} ?? undefined }); return true })()`)
    await a.esp(400)
    await ev("(() => { [...document.querySelectorAll('[data-aviso-sobre-barra] button')].find((b) => /Deshacer/.test(b.textContent))?.click(); return true })()")
    await a.esp(500)
    const desp = await ev(`${R}.getState().route.days.find((d) => d.id === window.__v109a.dia).stops.length`)
    debe(desp === t5.antes, 'p5-quita', `[Deshacer] quita la parada y deja el día como estaba (${t5.antes} paradas)`)
    // 4: la lunita
    await ev(`(async () => {
      const st = ${R}; const r0 = st.getState().route
      const dia = r0.days.find((d) => !d.isReturnLeg && d.stops.filter((s) => s.coordinates).length > 2)
      const idx = 1
      window.__yaNoche = dia.stops.filter((s) => s.isNightExperience || s.isNightView).length + (dia.stops[idx].isNightExperience || dia.stops[idx].isNightView ? 0 : 1)
      const stops = dia.stops.map((s, i) => (i === idx ? { ...s, isNightExperience: true } : s))
      st.setState({ route: { ...r0, days: r0.days.map((d) => (d.id === dia.id ? { ...d, stops } : d)) } })
      st.getState().setActiveDayId(dia.id); st.getState().setMode('days'); window.__noche = stops[idx].id
      return true })()`)
    await a.esp(2500)
    const mk = JSON.parse(await ev(`(async () => {
      const m = await import('/src/lib/routeMapMarkers.ts'); const r = ${R}.getState().route; const dia = r.days.find((d) => d.stops.some((s) => s.id === window.__noche))
      const ms = m.buildSingleDayMarkers(dia, 0); const todos = m.buildCombinedDaysMarkers(r.days, dia.id)
      return JSON.stringify({ marcada: window.__noche, esperadas: window.__yaNoche, noche: ms.filter((x) => x.night).map((x) => x.id), otros: ms.filter((x) => !x.night).length, combinados: todos.filter((x) => x.night).length })
    })()`))
    debe(mk.noche.includes(mk.marcada) && mk.noche.length === mk.esperadas && mk.otros >= 1, 'p4-datos', `solo las paradas de noche llevan la marca (${JSON.stringify(mk)})`)
    // el mapa general de DÍAS (todos los días): sin día abierto
    await ev(`${R}.getState().setActiveDayId(null)`)
    for (let i = 0; i < 24 && !(await ev("document.querySelectorAll('[data-pin-id]').length > 0")); i++) await a.esp(500)
    await a.esp(1500)
    const pins = JSON.parse(await ev(`(() => { const ps = [...document.querySelectorAll('[data-pin-id]')].filter((p) => p.offsetParent); const l = ps.filter((p) => p.querySelector('[data-pin-luna]')); const n = l.find((p) => p.getAttribute('data-pin-id') === window.__noche) ?? l[0]; const rn = n && n.firstElementChild.getBoundingClientRect(); const rl = n && n.querySelector('[data-pin-luna]').getBoundingClientRect(); const sin = ps.filter((p) => !p.querySelector('[data-pin-luna]')); return JSON.stringify({ pines: ps.length, conLuna: l.length, sinLuna: sin.length, contieneLaMarcada: l.some((p) => p.getAttribute('data-pin-id') === window.__noche), numeroVisible: Boolean(n && n.firstElementChild.childNodes[0]?.textContent?.trim()), arribaDerecha: n ? (rl.left + rl.width / 2 > rn.left + rn.width / 2 && rl.top + rl.height / 2 < rn.top + rn.height / 2) : null, fondoLuna: n ? getComputedStyle(n.querySelector('[data-pin-luna]')).backgroundColor : null }) })()`))
    console.log('   mapa:', JSON.stringify(pins))
    debe(pins.pines > 0 && pins.conLuna >= 1 && pins.sinLuna >= 1 && pins.contieneLaMarcada && pins.arribaDerecha === true && pins.numeroVisible, 'p4-luna', `los pines de noche llevan su lunita arriba a la derecha y su número; los demás no (${pins.conLuna} con luna de ${pins.pines})`)
    if (CAPTURAS) await a.captura(`${DIR}/p4_mapa_noche_${NOM}.jpg`)
  } finally {
    await x.a.cerrar()
  }
}

if (QUE === 'todo' || QUE === 'codigo') parteCodigo()
if (QUE === 'todo' || QUE === 'perfil') await partePerfil()
if (QUE === 'todo' || QUE === 'roma') await parteDestino(false, false)
if (QUE === 'todo' || QUE === 'roma-a-mano') await parteDestino(false, true)
if (QUE === 'todo' || QUE === 'lanza') await parteDestino(true, false)
if (QUE === 'todo' || QUE === 'lanza-a-mano') await parteDestino(true, true)
console.log(`\n${n} comprobaciones · ${fallos.length} fallos`)
for (const f of fallos) console.log(`✗ [${f.regla}] ${f.texto}`)
process.exit(fallos.length ? 1 : 0)

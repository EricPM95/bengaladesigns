// V102c · las capturas «antes» y «después» en docs/dias/V102c_capturas/ (390 y 360 px). Un Chrome; sin Supabase.
//   node scripts/destino/_v102c_capturas.mjs antes|despues [roma|lanza|origen]
import { abrirViaje, R } from './_montajeV84.mjs'
import { abrirApp } from './_enLaApp.mjs'

const CUANDO = process.argv[2] ?? 'despues'
const SOLO = process.argv[3] ?? ''
const DIR = 'docs/dias/V102c_capturas'
const LARGOS = {
  roma: ['San Pietro in Montorio y Tempietto de Bramante', 'Basílica de Santa Cecilia in Trastevere'],
  lanza: ['Ciudad Estratificada (Rofera de Teseguite)', 'Mirador del Bosquecillo (Risco de Famara)'],
}
const va = (p) => !SOLO || SOLO === p

const ancho = (a, w) => a.cdp('Emulation.setDeviceMetricsOverride', { width: w, height: 844, deviceScaleFactor: 1, mobile: true })
const cerrarPerfil = (a) => a.evaluar("(async () => { const e = performance.getEntriesByType('resource').map((r) => r.name).find((n) => n.includes('/src/store/usePerfilUi.ts')); (await import(e ?? '/src/store/usePerfilUi.ts')).usePerfilUi.getState().cerrar(); return true })()")

for (const que of ['roma', 'lanza']) {
  if (!va(que)) continue
  const { a, ev, montar, dia, despejar } = await abrirViaje(que === 'lanza')
  const foto = (n) => a.captura(`${DIR}/${CUANDO}_${que}_${n}.jpg`, 75)
  try {
    await montar({ iso: dia(1), min: 8 * 60 })
    await cerrarPerfil(a)
    const dias = await ev(`${R}.getState().route.days.map((d) => ({ id: d.id, n: d.dayNumber, paradas: d.stops.map((s) => s.name) }))`)
    const vaticano = dias.find((d) => d.paradas.some((p) => /Museos Vaticanos/.test(p)))
    const elDia = que === 'roma' ? vaticano : dias[1]
    await ev(`(() => 1)()`)
    await a.evaluar(`(async () => { const s = ${R}; const r = structuredClone(s.getState().route); const d = r.days.find((x) => x.id === ${JSON.stringify(elDia.id)}); const largos = ${JSON.stringify(LARGOS[que])}; let n = 0; for (const p of d.stops) { if (n >= largos.length) break; if (p.isArrival || p.isBreak || p.isZoneWalk || p.isFreeWalk || p.passThrough || p.isNightExperience || p.isNightView || /Museos Vaticanos/.test(p.name)) continue; p.name = largos[n++] } s.setState({ route: r }); s.getState().setMode('days'); s.getState().setActiveDayId(null); return true })()`)
    await despejar(2)
    // «antes_simulado»: la lista de días con el tamaño de antes (18 px), que es lo único que cambia en esa tarjeta.
    if (CUANDO === 'antes_simulado') await a.evaluar("(() => { const s = document.createElement('style'); s.textContent = '[data-titulo-del-dia]{font-size:18px !important}'; document.head.appendChild(s); return true })()")
    for (const w of [390, 360]) {
      await ancho(a, w)
      await a.evaluar(`(async () => { ${R}.getState().setActiveDayId(null); return true })()`)
      await a.esp(1800)
      await a.evaluar("(() => { document.querySelector('[data-day-id]')?.scrollIntoView({ block: 'start' }); return true })()")
      await a.esp(900)
      await foto(`dias_lista_${w}`)
      if (process.env.SOLO_LISTAS) continue
      await a.evaluar(`(async () => { ${R}.getState().setActiveDayId(${JSON.stringify(elDia.id)}); return true })()`)
      await a.esp(3000)
      for (const [i, nombre] of LARGOS[que].entries()) {
        await a.evaluar(`(() => { const e = Array.from(document.querySelectorAll('span')).find((x) => x.textContent === ${JSON.stringify(nombre)}); e?.scrollIntoView({ block: 'center' }); return Boolean(e) })()`)
        await a.esp(1200)
        await foto(`dia_abierto_${w}_${i + 1}`)
      }
    }
    await ancho(a, 390)
    if (que === 'roma') {
      // La foto de los Museos Vaticanos: DÍAS, ficha y HOY.
      await a.evaluar(`(() => { const e = Array.from(document.querySelectorAll('span')).find((x) => /^Museos Vaticanos/.test(x.textContent || '') && x.className.includes('font-display')); e?.scrollIntoView({ block: 'center' }); return true })()`)
      await a.esp(2000)
      await foto('vaticanos_dias')
      await a.evaluar(`(() => { const e = Array.from(document.querySelectorAll('span')).find((x) => /^Museos Vaticanos/.test(x.textContent || '') && x.className.includes('font-display')); e?.closest('button')?.click(); return true })()`)
      await a.esp(3500)
      await foto('vaticanos_ficha')
      await a.evaluar(`(() => { document.querySelector('[role=dialog] [aria-label=Cerrar]')?.click(); return true })()`)
      await a.esp(1500)
    }
    // El menú «···» de un día con ruta.
    await a.evaluar(`(async () => { ${R}.getState().setMode('days'); ${R}.getState().setActiveDayId(null); return true })()`)
    await a.esp(1500)
    await a.evaluar(`(() => { document.querySelector('[data-day-id=${JSON.stringify(elDia.id)}] [aria-label="Más opciones del día"]')?.click(); return true })()`)
    await a.esp(1200)
    await foto('menu_del_dia')
    await a.evaluar("(() => { document.querySelector('[role=dialog] [aria-label=Cerrar]')?.click(); return true })()")
    await a.esp(1000)
    if (que === 'roma') {
      await montar({ iso: dia(vaticano.n), min: 9 * 60 })
      await cerrarPerfil(a)
      await a.esp(2500)
      await foto('vaticanos_hoy')
      // La ventana de Navidad con la pestaña.
      await a.evaluar(`(async () => { const s = ${R}; s.getState().setMode('days'); s.setState({ route: { ...s.getState().route, seasonNote: { season: 'navidad', title: 'Navidad en Roma', text: 'Luces, mercadillos y belenes.' }, seasonNoteDismissed: false } }); return true })()`)
      await a.esp(2500)
      await foto('navidad')
    }
  } finally {
    a.cerrar()
  }
}

if (va('origen')) {
  const a = await abrirApp(process.env.APP_URL ?? 'http://localhost:5173', { ruta: '/?cuentas=off&apertura=0', ancho: 390, alto: 844 })
  try {
    for (let i = 0; i < 200 && !(await a.evaluar("Boolean(document.querySelector('[data-pin=\"Roma\"]'))").catch(() => false)); i++) await a.esp(500)
    await a.evaluar("document.querySelector('[data-pin=\"Roma\"]').click()")
    await a.escribir('[data-campo-origen]', 'Barcelona')
    await a.hasta("Boolean(document.querySelector('[data-origen-opcion]'))")
    await a.evaluar("document.querySelector('[data-origen-opcion]').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }))")
    await a.esp(6000)
    for (const w of [390, 360]) {
      await ancho(a, w)
      await a.esp(2500)
      await a.captura(`${DIR}/${CUANDO}_origen_destino_${w}.jpg`, 75)
    }
  } finally {
    a.cerrar()
  }
}
process.exit(0)

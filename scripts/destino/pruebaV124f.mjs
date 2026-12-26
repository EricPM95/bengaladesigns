// (V124f) Mis viajes y el álbum: el «+» de la tarjeta, lo que sale al momento, el borde dorado de [Abrir el viaje], las fotos dentro de sus casillas y «Tus recuerdos» antes del viaje. Sin Supabase.
// (Cuándo se cierra un día en el mapa lo vigila `pruebaV120a`.)
//   APP_URL=http://localhost:5199 node scripts/destino/pruebaV124f.mjs           → Chrome: Roma y Lanzarote, nuestra ruta y «la hago yo», 390 y 360
//   APP_URL=http://localhost:5199 node scripts/destino/pruebaV124f.mjs safari    → el álbum en WebKit (el motor del iPhone)
//   CAPTURAS=<carpeta> deja capturas.
let fallos = 0
let hechas = 0
const debe = (ok, que) => {
  hechas++
  if (!ok) fallos++
  console.log(`  ${ok ? 'bien' : 'MAL '} ${String(que).slice(0, 360)}`)
}
const CAPTURAS = process.env.CAPTURAS
const SAFARI = process.argv[2] === 'safari'
const { preparar, ponerViajes, abrirPerfil } = await import('./_v83_preparar.mjs')

/** Fotos muy altas (como las del móvil en vertical): las que se salían. */
const FOTOS = (n) => `Array.from({ length: ${n} }, (_, i) => { const u = 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="600" height="2600"><rect width="600" height="2600" fill="hsl(' + i * 55 + ',50%,55%)"/></svg>'); return { id: 'f' + i, tripId: 'x', dayId: 'd', dayNumber: 1, stopName: null, storagePath: 'p' + i, url: u, urlMin: u, createdAt: '2026-01-0' + (i + 1) } })`

async function pantallas(P, motor, ancho, destino, aMano) {
  const { ev, esperar, app } = P
  const NOM = `${motor}_${destino.toLowerCase()}_${aMano ? 'mano' : 'ruta'}_${ancho}`
  console.log(` ${NOM}`)
  const captura = async (n) => CAPTURAS && P.captura && (await P.captura(`${CAPTURAS}/${NOM}_${n}.jpg`))
  const clic = (sel) => ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return false; e.click(); return true })()`)
  const cerrarTodo = () => ev("Promise.all([__imp('/src/store/usePerfilUi.ts'), __imp('/src/components/logros/pantallas/useLogrosPantallas.ts')]).then(([p, l]) => { p.usePerfilUi.getState().cerrar(); l.useLogrosPantallas.getState().cerrarTodo(); return true })")
  const poner = async (id, inicio, fotos) => {
    await cerrarTodo()
    await ev("__imp('/src/store/useRouteStore.ts').then((m) => { m.useRouteStore.setState({ route: window.__rutaBase }); return true })")
    await ev(`(() => { Object.keys(localStorage).filter((k) => k.startsWith('trazo:fotos:cuenta:')).forEach((k) => localStorage.removeItem(k)); window.__fotosPrueba = { '${id}': ${fotos} }; window.__ultimasFotosPrueba = { '${id}': ['data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciLz4='] }; window.__listaDeFotosDePrueba = ${FOTOS(fotos)}; return true })()`)
    await ponerViajes(P, [[id, 'Barcelona', Array(4).fill(destino), inicio, 3]])
    if (aMano) await ev("__imp('/src/store/useSyncStore.ts').then((m) => { const s = m.useSyncStore.getState(); s.setSavedTrips(s.savedTrips.map((t) => ({ ...t, route: { ...t.route, planMode: 'manual', days: t.route.days.map((d) => ({ ...d, dayType: 'manual' })) } }))); return true })")
    await ev("__imp('/src/store/useRouteStore.ts').then((m) => { m.useRouteStore.setState({ route: null }); return true })")
    await abrirPerfil(P)
  }
  const abrirPagina = async (id) => {
    await clic(`[data-tarjeta-de-viaje="${id}"] [data-viaje-del-perfil]`)
    await esperar("Boolean(document.querySelector('[data-viaje-guardado] [data-pagina-del-viaje] [data-tus-dias]'))", 40, 100)
  }
  const bloques = async () => JSON.parse(await ev(`JSON.stringify((() => { const p = document.querySelector('[data-viaje-guardado] [data-pagina-del-viaje]'); const q = (s) => p.querySelector(s); const r = (e) => e?.getBoundingClientRect(); const a = r(q('[data-bloque-album]')); const m = r(q('[data-bloque-mapa]')); const cas = [...p.querySelectorAll('[data-casilla-del-album]')]; return { aqui: Boolean(q('[data-aqui-iran-las-fotos]')), casillas: cas.length, fotos: p.querySelectorAll('[data-casilla-del-album] img').length, cuantas: q('[data-cuantas-fotos]')?.innerText ?? null, album: a ? Math.round(a.height) : null, mapa: m ? Math.round(m.height) : null, dentro: cas.every((c) => { const x = r(c); const i = c.querySelector('img'); const y = i ? r(i) : x; return x.bottom <= a.bottom + 0.5 && x.right <= a.right + 0.5 && y.bottom <= x.bottom + 0.5 && y.top >= x.top - 0.5 && y.right <= x.right + 0.5 }), pie: (() => { const c = q('[data-cuantas-fotos]'); if (!c || !cas.length) return true; return r(c).top >= Math.max(...cas.map((x) => r(x).bottom)) - 0.5 })() } })())`))

  // 1. La tarjeta: siempre que hay círculo de foto, lleva su «+» (también antes del viaje).
  await poner('v-antes', 3, 1)
  await esperar("Boolean(document.querySelector('[data-tarjeta-de-viaje] [data-album-foto]'))", 40, 300)
  let t = JSON.parse(await ev("JSON.stringify((() => { const c = document.querySelector('[data-tarjeta-de-viaje=\"v-antes\"]'); return { circulo: Boolean(c.querySelector('[data-album-del-viaje]')), mas: Boolean(c.querySelector('[data-mas-del-album]')) } })())"))
  debe(t.circulo && t.mas, `antes del viaje con una foto: círculo con su «+» (${JSON.stringify(t)})`)
  await captura('tarjeta')

  // 2. Antes del viaje, sin fotos conocidas: «Aquí irán…» sale sin esperar a la lista de fotos.
  await poner('v-antes', 3, 0)
  await ev("window.__listaDeFotosDePrueba = new Promise((r) => { window.__soltarFotos = r }); window.__fotosPrueba = undefined; localStorage.removeItem('trazo:fotos:cuenta:v-antes'); true")
  await abrirPagina('v-antes')
  let b = await bloques()
  debe(b.aqui && !b.casillas, `«Aquí irán…» sale con la página, sin esperar (${JSON.stringify(b)})`)
  await ev('window.__soltarFotos([]); true')
  await app.esp(600)
  debe((await bloques()).aqui, 'y al llegar la lista sigue siendo el mismo bloque')

  // 3. Con fotos conocidas: el álbum sale con sus huecos y su número; al llegar solo se rellenan.
  await poner('v-despues', -20, 6)
  await ev("window.__listaDeFotosDePrueba = new Promise((r) => { window.__soltarFotos = r }); localStorage.setItem('trazo:fotos:cuenta:v-despues', '6'); true")
  await abrirPagina('v-despues')
  b = await bloques()
  debe(!b.aqui && b.casillas > 0 && b.fotos === 0 && b.cuantas === '6 fotos', `el álbum, con sus huecos, antes de llegar las fotos (${JSON.stringify(b)})`)
  const huecos = b
  await ev(`window.__soltarFotos(${FOTOS(6)}); true`)
  await app.esp(900)
  b = await bloques()
  debe(b.fotos === huecos.casillas && b.casillas === huecos.casillas && b.album === huecos.album, `al llegar no cambia de forma (${huecos.album} → ${b.album} px)`)

  // 4. Las fotos, dentro de sus casillas; «Álbum» y «En el mapa» igual de altos, con 1, 2, 3 y 6.
  for (const n of [1, 2, 3, 6]) {
    await poner('v-despues', -20, n)
    await abrirPagina('v-despues')
    await esperar(`document.querySelectorAll('[data-viaje-guardado] [data-casilla-del-album] img').length === ${Math.min(n, 4)}`, 30, 200)
    await app.esp(1200)
    b = await bloques()
    debe(b.dentro && b.pie && b.casillas === Math.min(n, 4) && b.mapa !== null && Math.abs(b.album - b.mapa) <= 1, `${n} foto(s): dentro, y álbum ${b.album} = mapa ${b.mapa} (${JSON.stringify(b)})`)
    await captura(`album_${n}`)
  }

  // 5. [Abrir el viaje] azul noche, con borde dorado.
  await poner('v-durante', -1, 0)
  await abrirPagina('v-durante')
  const borde = JSON.parse(await ev("JSON.stringify((() => { const s = getComputedStyle(document.querySelector('[data-viaje-guardado] [data-abrir-el-viaje]')); return [s.borderTopWidth, s.borderTopStyle, s.borderTopColor, s.backgroundColor] })())"))
  debe(borde[1] === 'solid' && parseFloat(borde[0]) >= 0.5, `borde de [Abrir el viaje]: ${borde.join(' ')}`)
  await captura('abrir_el_viaje')
  await cerrarTodo()
}

if (SAFARI) {
  const { abrirEnSafari } = await import('./_webkit.mjs')
  console.log('En WebKit')
  for (const ancho of [390, 360]) {
    const s = await abrirEnSafari({ ancho, alto: ancho === 390 ? 844 : 740 })
    const P = { ev: s.ev, esperar: s.esperar, app: { esp: s.esp }, captura: (f) => s.pagina.screenshot({ path: f }) }
    try {
      await s.esp(1500)
      await s.ev("__imp('/src/store/usePerfilUi.ts').then((m) => { m.usePerfilUi.getState().cerrar(); return true })")
      await s.ev("__imp('/src/store/useRouteStore.ts').then((m) => { m.useRouteStore.getState().setDevSimulatedTodayIso(null); window.__rutaBase = m.useRouteStore.getState().route; return true })")
      await pantallas(P, 'safari', ancho, ancho === 390 ? 'Roma' : 'Lanzarote', ancho === 360)
    } finally {
      await s.cerrar()
    }
  }
} else {
  console.log('A. Mis viajes y la página del viaje (Chrome)')
  for (const ancho of [390, 360]) {
    const P = await preparar({ ancho, alto: ancho === 390 ? 844 : 740 })
    P.captura = (f) => P.app.captura(f, 80)
    try {
      await P.ev("__imp('/src/store/useRouteStore.ts').then((m) => { m.useRouteStore.getState().setDevSimulatedTodayIso(null); window.__rutaBase = m.useRouteStore.getState().route; return true })")
      for (const destino of ['Roma', 'Lanzarote']) for (const aMano of [false, true]) await pantallas(P, 'chrome', ancho, destino, aMano)
    } finally {
      P.app.cerrar()
    }
  }

  console.log('B. «Tus recuerdos» antes del viaje')
  const { abrirViaje, R } = await import('./_montajeV84.mjs')
  for (const lanza of [false, true]) {
    for (const aMano of [false, true]) {
      const [ancho, alto] = aMano ? [360, 740] : [390, 844]
      const NOM = `${lanza ? 'lanzarote' : 'roma'}_${aMano ? 'mano' : 'ruta'}_${ancho}`
      console.log(` ${NOM}`)
      const { a, ev, dia } = await abrirViaje(lanza, { ancho, alto })
      const js = (e) => a.evaluar(e)
      const ficha = async (iso) => {
        const nombre = await ev(`(async () => {
          const st = ${R}; const r = JSON.parse(window.__base)
          if (${aMano}) { r.planMode = 'manual'; r.days = r.days.map((d) => ({ ...d, dayType: 'manual' })) }
          st.getState().setDevSimulatedTodayIso('${iso}')
          st.setState({ route: r, screen: 'route' })
          const d = r.days.find((x) => x.dayNumber === 2)
          st.getState().setActiveDayId(d.id); st.getState().setMode('days')
          return d.stops.find((s) => !s.isBreak && !s.isArrival && !s.isFreeTime && !s.isFreeWalk && !s.isZoneWalk && !s.passThrough && !s.isNightExperience && !s.isNightView).name })()`)
        await a.esp(1800)
        await js(`(() => { const n = ${JSON.stringify(nombre)}; const t = [...document.querySelectorAll('span.font-display')].find((x) => (x.textContent || '').trim() === n); t?.scrollIntoView({ block: 'center' }); t?.click(); return Boolean(t) })()`)
        for (let i = 0; i < 40 && !(await js("Boolean(document.querySelector('[data-ficha-panel] [data-tus-recuerdos]'))")); i++) await a.esp(400)
      }
      const bloque = async () => JSON.parse(await js("JSON.stringify((() => { const q = document.querySelector('[data-ficha-panel] [data-tus-recuerdos]'); if (!q) return null; const b = q.querySelector('[data-recuerdos-abrir]'); return { linea: q.querySelector('[data-recuerdos-linea]').innerText, boton: b.innerText.trim(), apagado: b.getAttribute('aria-disabled') === 'true', fondo: getComputedStyle(b).backgroundImage, desde: q.querySelector('[data-recuerdos-desde]')?.innerText ?? null } })())"))
      try {
        await ficha(dia(-2))
        let b = await bloque()
        debe(b && b.apagado && b.fondo === 'none' && b.desde === null && b.linea === 'Guarda tus fotos desde el primer día del viaje. Las verás también en tu álbum.' && b.boton === 'Añadir', `antes: apagado, en gris (${JSON.stringify(b)})`)
        await js("(() => { document.querySelector('[data-ficha-panel] [data-recuerdos-abrir]').click(); return true })()")
        await a.esp(500)
        b = await bloque()
        debe(/^Podrás añadirlas desde el \d{1,2} \p{L}+\.?$/u.test(b.desde ?? '') && !(await js("Boolean(document.querySelector('[data-recuerdos-cuenta]'))")), `al tocar: «${b.desde}», sin abrir la hoja`)
        if (CAPTURAS) {
          await js("(() => { document.querySelector('[data-ficha-panel] [data-tus-recuerdos]').scrollIntoView({ block: 'center' }); return true })()")
          await a.esp(500)
          await a.captura(`${CAPTURAS}/${NOM}_recuerdos_antes.jpg`, 80)
        }
        await ficha(dia(1))
        b = await bloque()
        debe(b && !b.apagado && b.fondo.includes('gradient') && b.linea === 'Guarda tus fotos. Las verás también en tu álbum.', `desde el primer día, como antes (${b?.boton})`)
      } finally {
        a.cerrar()
      }
    }
  }
}
console.log(`\nPrueba V124f${SAFARI ? ' (WebKit)' : ''}: ${hechas} comprobaciones, ${fallos} fallos`)
process.exit(fallos ? 1 : 0)

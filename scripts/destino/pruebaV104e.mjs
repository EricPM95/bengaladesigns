// V104e · LOS «ME GUSTA» (listas con corazón, corazón en HOY, «¿Qué te ha parecido…?» la última) Y LA PESTAÑA OSCURA PLEGABLE.
//   APP_URL=http://localhost:5173 node scripts/destino/_conCola.mjs node scripts/destino/pruebaV104e.mjs [pura|listas|hoy|pestana|lanza]      (sin argumento: todas)
// Con CAPTURAS=1 deja las capturas del repaso en docs/dias/V104e_capturas/ (390 px).
// No toca el Supabase de producción (cuentas=off, Supabase bloqueado). Un Chrome cada vez, cerrado al acabar.
import fs from 'node:fs'
import { pathToFileURL } from 'node:url'
import { abrirV80, montar, R } from './_v80_a_comun.mjs'

const QUE = process.argv[2] ?? 'todo'
const va = (p) => QUE === 'todo' || QUE === p
const CAPTURAS = process.env.CAPTURAS === '1'
const DIR = 'docs/dias/V104e_capturas'
const fallos = []
let comprobaciones = 0
const debe = (cond, regla, texto) => {
  comprobaciones++
  console.log(cond ? '  ok' : '  MAL', regla, String(texto).slice(0, 300))
  if (!cond) fallos.push({ regla, texto })
}
const leer = (f) => fs.readFileSync(f, 'utf8')
const sinCom = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1')

/* ═══ 1. Sin navegador ═══ */
async function partePura() {
  console.log('1. El código, los textos y la notificación (sin navegador)')
  // P1: el corazón de las listas y «Buscar más en Google Maps».
  const pieza = leer('src/components/ui/CorazonDeLista.tsx')
  debe(/useMeGusta/.test(pieza) && /cifra = enCatalogo && total > 0 \? total : null/.test(pieza) && !/numeroDeRecomendaciones|MIN_RECOMENDACIONES/.test(sinCom(pieza)), 'p1-siempre-con-numero', 'el número sale SIEMPRE (no desde 20); con 0, el corazón vacío sin número')
  debe(/BOTON_CLARO/.test(pieza) && /Buscar más en Google Maps/.test(pieza) && /data-lista-linea/.test(pieza), 'p1-buscar-mas', '«Buscar más en Google Maps ›»: tras una línea fina, botón claro')
  for (const [f, n] of [['src/components/descanso/BloqueDescanso.tsx', 'Cafés y heladerías'], ['src/components/route/hoy/v2/ComerAhora.tsx', 'Comer cerca de ti'], ['src/components/route/hoy/v2/IdeasDeNoche.tsx', 'Ideas para esta noche'], ['src/components/route/hoy/CercaDeTiFila.tsx', 'Comer cerca']]) {
    debe(/CorazonDeLista/.test(leer(f)), 'p1-corazon-en-lista', `${n} (${f})`)
  }
  for (const f of ['src/components/descanso/BloqueDescanso.tsx', 'src/components/route/hoy/v2/ComerAhora.tsx', 'src/components/route/hoy/CercaDeTiFila.tsx']) debe(/BuscarMasEnGoogleMaps/.test(leer(f)), 'p1-google-al-final', f)
  // V36: ninguna consulta nueva a Supabase en lo que se ha tocado.
  for (const f of ['src/components/ui/CorazonDeLista.tsx', 'src/components/route/hoy/v2/TarjetaMeGusta.tsx', 'src/lib/meGustaDesdeAviso.ts', 'src/lib/opinionDeHoy.ts', 'src/components/flotantes/PestanaFlotante.tsx', 'src/components/flotantes/flotantes.ts']) {
    debe(!/supabase\.from|\.rpc\(|supabase\.channel|fetch\(/.test(sinCom(leer(f))), 'v36-sin-consultas-nuevas', f)
  }
  debe(/CADA CUÁNTO|Consultas a Supabase: ninguna nueva/.test(leer('src/components/ui/CorazonDeLista.tsx')), 'v36-comentado', 'el corazón de las listas dice cuántas consultas hace (ninguna nueva)')

  // P2: textos.
  const textos = leer('src/lib/textosCompanero.ts')
  const guia = leer('docs/GUIA_DEL_COMPANERO.md')
  debe(/ayuda: 'Tu corazón ayuda a otros viajeros a elegir'/.test(textos) && !/Toca el corazón si te ha gustado/.test(sinCom(textos) + sinCom(leer('src/components/route/hoy/v2/TarjetaMeGusta.tsx'))), 'p2-una-linea', 'solo la línea gris «Tu corazón ayuda a otros viajeros a elegir»')
  debe(!/¡Apuntado!/.test(sinCom(textos) + sinCom(leer('src/components/route/hoy/v2/TarjetaMeGusta.tsx'))) && !/SE_VA_EN_MS|3500/.test(leer('src/components/route/hoy/v2/TarjetaMeGusta.tsx')), 'p2-sin-apuntado', 'fuera «¡Apuntado!» y los 3,5 s')
  debe(/Tu corazón ayuda a otros viajeros a elegir/.test(guia) && /unos \*\*10 minutos después de \[He terminado\]\*\*/.test(guia) && /pasados 30 minutos, ya no sale/.test(guia) && /❤ Me ha gustado/.test(guia) && !/Al dar «me gusta»: «¡Apuntado!/.test(guia), 'p2-guia', 'docs/GUIA_DEL_COMPANERO.md §3.11 al día')
  const tarj = leer('src/components/route/hoy/v2/TarjetaMeGusta.tsx')
  debe(/hayAlgoEncima/.test(tarj) && /ocupado/.test(tarj) && /enOtraParada/.test(tarj), 'p2-espera', 'espera si hay algo encima, algo más saliendo o ya está en otra parada')
  debe(/BotonMeGusta/.test(leer('src/components/route/hoy/v2/ParadaHoy.tsx')) && /BotonMeGusta/.test(leer('src/components/route/hoy/v2/ComerAhora.tsx')) && /useMeGusta\(destino, nombre\)/.test(leer('src/components/route/hoy/v2/ParadaHoy.tsx')), 'p2-mismo-usemegusta', 'el corazón de la parada y de las comidas usa el mismo useMeGusta')

  // P2: la notificación (texto, botón, service worker).
  const n = await import(pathToFileURL(`${process.cwd()}/shared/avisos/textosDeNotificaciones.js`).href)
  const av = n.avisoDeMeGusta(false, { sitio: 'el Coliseo', destino: 'Roma', nombre: 'Coliseo' })
  debe(av.titulo === '¿Qué te ha parecido el Coliseo?' && av.cuerpo === 'Tu corazón ayuda a otros viajeros a elegir.' && av.cuerpo.length <= n.MAX_LETRAS, 'p2-noti-texto', `${av.titulo} · ${av.cuerpo}`)
  debe(av.acciones?.[0]?.action === 'megusta' && av.acciones[0].title === '❤ Me ha gustado' && av.megusta?.destino === 'Roma' && av.megusta?.sitio === 'Coliseo', 'p2-noti-boton', JSON.stringify(av.acciones))
  const comida = n.avisoDeMeGusta(true, { sitio: 'Nonna Betta', destino: 'Roma', nombre: 'Nonna Betta', restaurante: true })
  debe(comida.titulo === '¿Qué tal en Nonna Betta?' && n.avisoDeMeGusta(true, { sitio: 'los Jameos', destino: 'Lanzarote', nombre: 'Jameos del Agua', plural: true }).titulo === '¿Qué os han parecido los Jameos?', 'p2-noti-comida-y-grupo', `${comida.titulo}`)
  const sw = leer('public/sw.js')
  debe(/evento\.action === 'megusta'/.test(sw) && /trazo-megusta/.test(sw) && /actions: datos\.acciones/.test(sw) && /visibilityState === 'visible'/.test(sw) && /c !== CAJITA_DE_ME_GUSTA/.test(sw), 'p2-sw', 'el service worker: botón «Me ha gustado» sin abrir la app, solo con la app cerrada, y su cajita no se borra al renovar')
  debe(/aplicarMeGustaPendientes/.test(leer('src/components/avisos/AvisosHost.tsx')) && /alternar\(destino, clave\)/.test(leer('src/lib/meGustaDesdeAviso.ts')), 'p2-recoge', 'la app recoge los «me gusta» de la cajita al abrirse')
  const envio = leer('server/sinEnvios.js')
  // (V106e §9) La ruta POST /api/avisos-viaje/me-gusta SÍ se apuntó a propósito en RUTAS_DE_ENVIO (en desarrollo no envía nada): lo que vale ahora es que esté apuntada y que sea la única de «me gusta».
  debe((envio.match(/me-gusta/g) ?? []).length === 1 && /'\/api\/avisos-viaje\/me-gusta'/.test(envio), 'p2-sin-ruta-nueva', 'la única ruta de «me gusta» en RUTAS_DE_ENVIO es la de la V106e (avisos-viaje/me-gusta, apuntada)')

  // P3: la pestaña plegable.
  const pes = leer('src/components/flotantes/PestanaFlotante.tsx')
  const flo = leer('src/components/flotantes/flotantes.ts')
  debe(/data-pestana-plegar/.test(pes) && /M9 6l6 6-6 6/.test(pes) && /data-pestana-lengueta/.test(pes) && /M15 6l-6 6 6 6/.test(pes), 'p3-flechitas', '«›» para plegar, «‹» en la lengüeta')
  debe(/trazo:pestana:plegada/.test(flo) && /vigilarElScrollParaPlegar/.test(flo) && /ENTRADA_RECIENTE_MS/.test(flo), 'p3-estado', 'guardado en el móvil y vigila el scroll')
  debe(!/onPointerDown/.test(sinCom(flo)) && (sinCom(pes).match(/onPointerDown=/g) ?? []).length === 2, 'p3-android-sin-pointerdown-en-botones', 'solo el contenedor y la lengüeta miran el puntero; ningún botón lleva un onPointerDown propio')
  debe(/ANCHO_DE_TOQUE = 52/.test(pes) && /touchAction: 'pan-y'/.test(pes), 'p3-android-zona-segura', 'la zona de toque de la lengüeta se extiende hacia dentro (52 px)')
  debe(/prefers-reduced-motion: reduce/.test(pes) && /transition: sinMovimiento \? 'none'|const transicion = sinMovimiento \? 'none'/.test(pes) && /animation: brillo && !sinMovimiento/.test(pes) && /@keyframes lengueta-brillo/.test(leer('src/index.css')), 'p3-reducir-movimiento', 'con «reducir movimiento», sin transiciones ni brillo animado')
  debe(/\[data-pestana-lengueta\]/.test(leer('src/index.css')), 'p3-capas', 'las pantallas de logros esconden también la lengüeta')
}

/* ═══ Ayudas de navegador ═══ */
const SECO = { probability: Array(24).fill(0), precipitation: Array(24).fill(0), cloud: Array(24).fill(10), gust: Array(24).fill(10), temp: Array(24).fill(24) }
const paradasDe = (v, n) => v.ev(`(async () => { const K = await import('/src/lib/stopKind.ts'); const r = ${R}.getState().route; const d = r.days.find((x) => x.dayNumber === ${n}); return K.numberedStopsOf(d).map((s) => ({ id: s.id, n: s.name, t: s.time, lat: s.coordinates?.lat, lng: s.coordinates?.lng })) })()`)
const diaDe = (v, nombre) => v.ev(`${R}.getState().route.days.find((d) => d.stops.some((s) => s.name === ${JSON.stringify(nombre)}))?.dayNumber ?? null`)
const siguienteEs = (v, n, nombre) =>
  v.a.evaluar(`(async () => { const st = ${R}; const r = JSON.parse(JSON.stringify(st.getState().route)); const d = r.days.find((x) => x.dayNumber === ${n}); const i = d.stops.findIndex((s) => s.name === ${JSON.stringify(nombre)}); d.stops = d.stops.map((s, k) => ({ ...s, saltada: false, checkedInAt: k < i ? '2026-10-19T08:00:00Z' : null })); st.setState({ route: r }); return true })()`)
const limpiar = async (a) => {
  await a.evaluar(`(async () => { ${R}.getState().setMode('explore'); return true })()`)
  await a.esp(600)
  await a.evaluar("(() => { Object.keys(localStorage).filter((k) => /^trazo:(companero|buenos|frases|ganchos|historia|opinion|calor|mensaje|aviso|megusta|pestana)/.test(k)).forEach((k) => localStorage.removeItem(k)); delete window.__adelantoOpinionMs; return true })()")
}
const foto = async (a, nombre, sel = null) => {
  if (!CAPTURAS) return
  fs.mkdirSync(DIR, { recursive: true })
  await a.evaluar("(async () => { (await import('/src/store/useAvisoDeAbajo.ts')).useAvisoDeAbajo.getState().vaciar(); return true })()")
  if (sel) await a.evaluar(`(() => { document.querySelector(${JSON.stringify(sel)})?.scrollIntoView({ block: 'center' }); return true })()`)
  await a.esp(1000)
  await a.captura(`${DIR}/${nombre}.jpg`, 82)
}
const cierraJuego = async (a) => {
  await a.esp(3500)
  await a.evaluar("(() => { document.querySelector('[data-juego-boton=cerrar]')?.click(); return true })()")
  await a.esp(700)
}
/** Cierra lo que salga encima (una maravilla, gemas, «Tus logros»…) como haría el viajero: así la pregunta ya no tiene nada delante. */
const despejar = async (a) => {
  for (let i = 0; i < 10; i++) {
    const hubo = await a.evaluar("(() => { const d = document.querySelector('[role=dialog][aria-modal=true]'); if (!d) return false; const t = (x) => (x.textContent || '').trim(); const b = [...d.querySelectorAll('button')].find((x) => /^(Saltar|Seguir|Cerrar|Entendido|Vale|Dejarlo como está)$/.test(t(x)) || x.getAttribute('aria-label') === 'Cerrar'); if (!b) return false; b.click(); return true })()")
    if (!hubo) break
    await a.esp(900)
  }
}
/** Cuántas peticiones a Supabase (o a la tabla de «me gusta») ha hecho la página hasta ahora. */
const peticionesASupabase = (a) => a.evaluar("performance.getEntriesByType('resource').filter((e) => /supabase|place_likes|rest\\/v1/.test(e.name)).length")

/* ═══ 2. Las listas con corazón (Roma) ═══ */
async function parteListas() {
  console.log('2. Listas con corazón en Roma (iPhone 390x844)')
  const v = await abrirV80('roma', { logros: 'on', demo: true })
  const { a, ev, hay, clic, texto } = v
  try {
    await a.evaluar(`window.__hoy1Tiempo = ${JSON.stringify(SECO)}; true`)
    await ev(`${R}.getState().setDevSimulatedTodayIso('2026-09-01')`)
    // «Cerca de ti › Comer» (HOY, con pase).
    const n = await diaDe(v, 'Coliseo')
    await limpiar(a)
    await siguienteEs(v, n, 'Coliseo')
    await montar(v, { dia: n, min: 8 * 60 + 30 })
    await a.esp(2500)
    const antes = await peticionesASupabase(a)
    // Un «me gusta» dado de antemano a uno de los sitios: la lista lo enseña con su número y el corazón relleno.
    await a.evaluar("document.querySelector('[data-cerca-de-ti]')?.scrollIntoView({ block: 'center' })")
    debe(await clic('[data-cerca-boton=comer]'), 'cerca-abre', 'abre «Comer cerca»')
    await a.esp(2500)
    const filas = await ev("document.querySelectorAll('[data-cerca-hoja=comer] [data-cerca-fila]').length")
    const corazones = await ev("document.querySelectorAll('[data-cerca-hoja=comer] [data-corazon-lista]').length")
    debe(filas > 0 && corazones === filas, 'cerca-corazon-en-cada-fila', `${corazones} corazones en ${filas} filas`)
    const info = await ev("[...document.querySelectorAll('[data-cerca-hoja=comer] [data-corazon-lista]')].map((e) => ({ n: Number(e.getAttribute('data-corazon-numero')), cifra: e.querySelector('[data-corazon-cifra]')?.textContent ?? null }))")
    debe(info.every((x) => (x.n === 0 ? x.cifra === null : x.cifra != null && x.cifra.replace(/\./g, '') === String(x.n))), 'cerca-numero-siempre', JSON.stringify(info))
    // Un «me gusta» dado a la primera fila: el corazón se llena y sale su número (1), aunque no llegue a 20.
    const primero = await ev("document.querySelector('[data-cerca-hoja=comer] [data-cerca-fila]').getAttribute('data-cerca-fila').replace(/-\\d+$/, '')")
    await ev(`(async () => { const m = await import('/src/store/useMeGustaStore.ts'); await m.useMeGustaStore.getState().alternar('Roma', ${JSON.stringify(primero)}); return true })()`)
    await a.esp(500)
    const uno = await ev("(() => { const e = document.querySelector('[data-cerca-hoja=comer] [data-corazon-lista]'); return { n: e.getAttribute('data-corazon-numero'), cifra: e.querySelector('[data-corazon-cifra]')?.textContent, marcado: e.getAttribute('data-corazon-marcado') } })()")
    debe(uno.n === '1' && uno.cifra === '1' && uno.marcado === '1', 'cerca-con-1-sale-el-numero', JSON.stringify(uno) + ' (' + primero + ')')
    debe(await hay('[data-cerca-hoja=comer] [data-buscar-mas-maps]') && /Buscar más en Google Maps/.test(await texto('[data-buscar-mas-maps]')), 'cerca-google', '«Buscar más en Google Maps ›» al final')
    const href = await ev("document.querySelector('[data-buscar-mas-maps]').getAttribute('href')")
    debe(/google\.com\/maps\/search/.test(href), 'cerca-google-enlace', href)
    await foto(a, 'roma_comer_cerca_corazones', '[data-cerca-hoja=comer]')
    await clic('[data-cerca-hoja=comer] button[aria-label=Cerrar]')
    await a.esp(500)

    // «Comer cerca de ti» (la hoja de la comida de HOY, desde [Cambiar plan] › «Quiero comer ahora»).
    const coliseo = (await paradasDe(v, n)).find((s) => s.n === 'Coliseo')
    await limpiar(a)
    await siguienteEs(v, n, 'Coliseo')
    await montar(v, { dia: n, min: 12 * 60 + 50, pos: null })
    await a.esp(3500)
    await a.evaluar("(() => { document.querySelector('[data-juego-boton=cerrar]')?.click(); return true })()")
    await a.esp(700)
    const hayCambiar = await clic('[data-hoy-cambiar-plan]')
    await a.esp(700)
    const hayComer = await clic('[data-cambiar-opcion="comer"]')
    await a.esp(2800)
    if (!hayCambiar || !hayComer) console.log('   (depuración: cambiar plan', hayCambiar, 'comer', hayComer, '·', (await ev('document.body.innerText')).replace(/\s+/g, ' ').slice(0, 400), ')')
    if (await hay('[data-comer-hoja="lista"]')) {
      const filas2 = await ev("document.querySelectorAll('[data-comer-fila]').length")
      const cor2 = await ev("document.querySelectorAll('[data-comer-fila] [data-corazon-lista]').length")
      debe(filas2 > 0 && filas2 === cor2, 'comer-corazon-en-cada-fila', `${cor2} corazones en ${filas2} filas`)
      debe(await hay('[data-comer-hoja="lista"] [data-buscar-mas-maps]'), 'comer-google', '«Buscar más en Google Maps ›»')
      const orden = await ev("[...document.querySelectorAll('[data-comer-minutos]')].map((e) => parseInt(e.textContent, 10))")
      debe(orden.every((x, i) => i === 0 || x >= orden[i - 1]), 'comer-por-cercania', orden.join(','))
      const dorados = await ev("document.querySelectorAll('[data-comer-ir-aqui]').length")
      console.log('   («Elegir» en cada fila, como antes:', dorados, ')')
      await foto(a, 'roma_comer_cerca_de_ti', '[data-comer-hoja="lista"]')
      await ev("(() => { document.querySelector('[data-hoja-cerrar]')?.click(); return true })()")
    } else debe(false, 'comer-abre', 'no se pudo abrir «Comer cerca de ti» desde [Cambiar plan]')
    await a.esp(500)

    // «Cafés y heladerías» (DÍAS › descanso › [Ir]).
    await ev(`(async () => { const { paradaDeDescanso } = await import('/src/lib/descanso.ts'); const r = structuredClone(${R}.getState().route); const d = r.days.find((x) => x.dayNumber === 3); const s = paradaDeDescanso({ tipo: 'cafe', minutos: 30, desde: d.stops[0].coordinates }); s.time = '10:35'; d.stops.splice(1, 0, s); ${R}.setState({ route: r, accommodationSelections: {} }); return true })()`)
    await ev(`${R}.getState().setActiveDayId(null)`)
    await ev(`${R}.getState().setMode('days')`)
    await a.esp(700)
    await ev(`${R}.getState().setActiveDayId(${R}.getState().route.days.find((d) => d.dayNumber === 3).id)`)
    await a.esp(3000)
    await a.evaluar("document.querySelector('[data-bloque-descanso]')?.scrollIntoView({ block: 'center' })")
    await a.esp(400)
    await clic('[data-bloque-descanso] [data-descanso-ir]')
    await a.esp(2800)
    const cafes = await ev("document.querySelectorAll('[data-hoja-opciones=cafes-cerca] [data-opcion-hoja=cafe-cerca]').length")
    const cc = await ev("document.querySelectorAll('[data-hoja-opciones=cafes-cerca] [data-corazon-lista]').length")
    debe(cafes > 0 && cc === cafes, 'cafes-corazon-en-cada-fila', `${cc} corazones en ${cafes} filas`)
    debe(await hay('[data-hoja-opciones=cafes-cerca] [data-buscar-mas-maps="cafes-mapa"]') && await hay('[data-hoja-opciones=cafes-cerca] [data-lista-linea]'), 'cafes-google-tras-linea', '«Buscar más en Google Maps ›» tras una línea fina')
    debe((await ev("document.querySelectorAll('[data-hoja-opciones=cafes-cerca] [data-buscar-mas-maps] svg, [data-hoja-opciones=cafes-cerca] [data-buscar-mas-maps] [data-opcion-icono]').length")) === 0, 'cafes-google-sin-circulo-dorado', 'sin círculo dorado')
    const ordenC = await ev("[...document.querySelectorAll('[data-hoja-opciones=cafes-cerca] [data-opcion-linea]')].map((e) => parseInt((e.textContent.match(/a (\\d+) min/) ?? [])[1], 10)).filter((x) => !Number.isNaN(x))")
    debe(ordenC.every((x, i) => i === 0 || x >= ordenC[i - 1]), 'cafes-por-cercania', ordenC.join(','))
    const solo = await ev("document.querySelectorAll('[data-hoja-opciones=cafes-cerca] [data-opcion-hoja]:not([data-opcion-hoja=cafe-cerca])').length")
    debe(solo === 0, 'cafes-sin-tarjeta-de-mapa', `no hay una tarjeta más de mapa (${solo})`)
    await foto(a, 'roma_cafes_y_heladerias')
    await ev("(() => { document.querySelector('[data-hoja-opciones=cafes-cerca] [data-hoja-cerrar]')?.click(); return true })()")
    await a.esp(400)

    // «Ideas para esta noche»: el día con todo visto, a las 19:00 y con el GPS en la última parada.
    const dn = await diaDe(v, 'Fontana di Trevi') ?? n
    const paradas = await paradasDe(v, dn)
    const ultima = paradas[paradas.length - 1]
    await limpiar(a)
    await ev(`(async () => { const st = ${R}; const r = JSON.parse(JSON.stringify(st.getState().route)); const d = r.days.find((x) => x.dayNumber === ${dn}); d.stops = d.stops.map((s) => ({ ...s, saltada: false, checkedInAt: '2026-10-19T08:00:00Z' })); st.setState({ route: r, reservations: [] }); return true })()`)
    await montar(v, { dia: dn, min: 19 * 60, pos: { lat: ultima.lat, lng: ultima.lng } })
    await a.esp(2500)
    if (await hay('[data-hoy-ideas-noche]')) {
      await clic('[data-hoy-ideas-noche]')
      await a.esp(2500)
      const fi = await ev("document.querySelectorAll('[data-noche-fila]').length")
      const ci = await ev("document.querySelectorAll('[data-noche-hoja] [data-corazon-lista]').length")
      debe(fi > 0 && ci >= fi, 'noche-corazon-en-cada-fila', `${ci} corazones en ${fi} filas`)
      await foto(a, 'roma_ideas_para_esta_noche')
    } else debe(false, 'noche-abre', 'no sale el botón «Ideas para esta noche» a las 19:00 con el día acabado')
    // V36: nada nuevo a Supabase por abrir las listas.
    const despues = await peticionesASupabase(a)
    debe(despues === antes, 'v36-listas-sin-peticiones', `peticiones a Supabase antes ${antes} · después ${despues}`)
  } finally {
    await v.cerrar()
  }
}

/* ═══ 3. El corazón en HOY y la pregunta que sale la última ═══ */
async function parteHoy(destino) {
  const lanza = destino === 'lanza'
  console.log(`3. El corazón en HOY y «¿Qué te ha parecido…?» (${lanza ? 'Lanzarote, en coche' : 'Roma'}, iPhone 390x844)`)
  const v = await abrirV80(destino, { logros: 'on', demo: true })
  const { a, ev, hay, clic, texto } = v
  try {
    await a.evaluar(`window.__hoy1Tiempo = ${JSON.stringify(SECO)}; true`)
    const sitio = lanza ? 'Cueva de los Verdes' : 'Coliseo'
    const n = await diaDe(v, sitio)
    if (!n) { debe(false, 'hay-dia', `no hay un día con ${sitio}`); return }
    const p = (await paradasDe(v, n)).find((s) => s.n === sitio)
    const cerca = { lat: p.lat + 0.0002, lng: p.lng }
    const ahoraGusta = () => ev(`(async () => { const m = await import('/src/store/useMeGustaStore.ts'); const c = m.useMeGustaStore.getState().cuentas[${JSON.stringify(lanza ? 'lanzarote' : 'roma')}]; return Boolean(c?.mios.includes(${JSON.stringify(sitio)})) })()`)

    // A. Antes de llegar: sin corazón. Al llegar: corazón vacío.
    await limpiar(a)
    await siguienteEs(v, n, sitio)
    await montar(v, { dia: n, min: 11 * 60, pos: null })
    await a.esp(2500)
    debe(!(await hay('[data-hoy-icono=me-gusta]')), 'p2-antes-de-llegar-sin-corazon', 'sin llegar, no sale el corazón')
    await limpiar(a)
    await siguienteEs(v, n, sitio)
    await montar(v, { dia: n, min: 11 * 60, pos: cerca })
    await a.esp(3500)
    await a.evaluar("(() => { document.querySelector('[data-juego-boton=cerrar]')?.click(); return true })()")
    await a.esp(700)
    const antesSupa = await peticionesASupabase(a)
    debe(await hay('[data-hoy-icono=me-gusta]'), 'p2-corazon-al-llegar', 'ya está allí: sale el corazón en la fila de iconos')
    const orden = await ev("[...document.querySelectorAll('[data-hoy-siguiente] [data-hoy-icono]')].map((b) => b.getAttribute('data-hoy-icono')).join(',')")
    debe(/me-gusta,haz-tu-foto$/.test(orden) && /^que-vas-a-ver/.test(orden), 'p2-en-la-fila', `fila de iconos: ${orden}`)
    debe((await ev("document.querySelector('[data-hoy-icono=me-gusta]').getAttribute('aria-pressed')")) === 'false' && !(await ahoraGusta()), 'p2-vacio', 'empieza vacío')
    await despejar(a)
    await foto(a, `${destino}_p2_corazon_vacio`, '[data-hoy-icono=me-gusta]')
    await clic('[data-hoy-icono=me-gusta]')
    await a.esp(200)
    debe((await ev("document.querySelector('[data-hoy-icono=me-gusta]').getAttribute('aria-pressed')")) === 'true' && (await ahoraGusta()) && (await ev("document.querySelector('[data-hoy-icono=me-gusta] svg').getAttribute('fill')")) === 'currentColor', 'p2-lleno-al-tocar', 'rojo y lleno (y es el mismo «me gusta» de la cuenta)')
    debe((await ev("getComputedStyle(document.querySelector('[data-hoy-icono=me-gusta]')).color")) === 'rgb(194, 50, 90)', 'p2-rojo', await ev("getComputedStyle(document.querySelector('[data-hoy-icono=me-gusta]')).color"))
    await despejar(a)
    await foto(a, `${destino}_p2_corazon_lleno`, '[data-hoy-icono=me-gusta]')
    await clic('[data-hoy-icono=me-gusta]')
    await a.esp(200)
    debe((await ev("document.querySelector('[data-hoy-icono=me-gusta]').getAttribute('aria-pressed')")) === 'false' && !(await ahoraGusta()), 'p2-se-quita', 'otro toque lo quita')

    // B. Con el corazón ya lleno, la pregunta no sale.
    await clic('[data-hoy-icono=me-gusta]')
    await a.esp(300)
    await clic('[data-hoy-he-terminado]')
    await a.esp(1500)
    await ev("(() => { window.__adelantoOpinionMs = 11 * 60000; window.dispatchEvent(new Event('trazo:opinion-cambia')); return true })()")
    await a.esp(1500)
    debe(!(await hay('[data-hoy-gusta]')) && (await ahoraGusta()), 'p2-lleno-no-pregunta', 'con el corazón lleno, la pregunta no sale')

    // C. Sin corazón: no sale al terminar; sale a los 10 min; ya no a los 30.
    if (await ahoraGusta()) await ev(`(async () => { const m = await import('/src/store/useMeGustaStore.ts'); await m.useMeGustaStore.getState().alternar(${JSON.stringify(lanza ? 'Lanzarote' : 'Roma')}, ${JSON.stringify(sitio)}); return true })()`)
    await a.esp(300)
    await limpiar(a)
    await siguienteEs(v, n, sitio)
    await montar(v, { dia: n, min: 11 * 60, pos: cerca })
    await a.esp(3500)
    await a.evaluar("(() => { document.querySelector('[data-juego-boton=cerrar]')?.click(); return true })()")
    await a.esp(700)
    await clic('[data-hoy-he-terminado]')
    await a.esp(3000)
    await despejar(a)
    const abrirZona = () => a.evaluar("(() => { if (!document.querySelector('[data-hoy-avisos-desplegados]')) document.querySelector('[data-hoy-aviso-mas]')?.click(); return true })()")
    await abrirZona()
    await a.esp(600)
    debe(!(await hay('[data-hoy-gusta]')), 'p2-no-al-momento', 'justo después de [He terminado] la pregunta NO sale')
    await ev("(() => { window.__adelantoOpinionMs = 9 * 60000; window.dispatchEvent(new Event('trazo:opinion-cambia')); return true })()")
    await a.esp(800)
    debe(!(await hay('[data-hoy-gusta]')), 'p2-a-los-9-no', 'a los 9 minutos, todavía no')
    await despejar(a)
    await ev("(() => { window.__adelantoOpinionMs = 10.5 * 60000; window.dispatchEvent(new Event('trazo:opinion-cambia')); return true })()")
    await a.esp(1200)
    await abrirZona()
    await a.esp(700)
    const g = await texto('[data-hoy-gusta]')
    if (!g) console.log('   (depuración: diálogos', await ev("[...document.querySelectorAll('[role=dialog][aria-modal=true]')].map((d) => d.className.slice(0, 40) + ' ' + d.innerText.slice(0, 60).replace(/\\s+/g, ' ')).join(' || ')"), '· siguiente', await ev("document.querySelector('[data-hoy-siguiente]')?.getAttribute('data-hoy-estado') + ' ' + (document.querySelector('[data-hoy-siguiente]')?.innerText ?? '').slice(0, 50).replace(/\\s+/g, ' ')"), '· estado', await ev(`(async () => { const o = await import('/src/lib/opinionDeHoy.ts'); const s = await import('/src/lib/sugerenciasCompanero.ts'); const st = ${R}.getState(); const p = o.opinionPendiente(st.route.id, st.dev_simulated_today_iso); return JSON.stringify({ sug: s.sugerenciasDelCompanero(), hoy: st.dev_simulated_today_iso, p, ahora: o.ahoraDeOpinion(), v: p && o.ventanaDeOpinion(p), vista: p && o.opinionYaVista(st.route.id, p.nombre, st.dev_simulated_today_iso), op: o.opinionDeHoy(st.route.id, st.dev_simulated_today_iso) }) })()`), '· pendiente', await ev("JSON.stringify(Object.entries(localStorage).filter(([k]) => k.startsWith('trazo:opinion')))"), ')')
    debe((await hay(`[data-hoy-gusta][data-sitio="${sitio}"]`)) && (await hay('[data-gusta-corazon]')), 'p2-a-los-10-si', g || 'no sale a los 10 min')
    debe(/Tu corazón ayuda a otros viajeros a elegir/.test(g) && !/Toca el corazón/.test(g) && !/Apuntado/.test(g), 'p2-una-linea-gris', g)
    await despejar(a)
    await foto(a, `${destino}_p2_pregunta`, '[data-hoy-gusta]')
    await clic('[data-gusta-corazon]')
    await a.esp(120)
    const lleno = await ev("document.querySelector('[data-hoy-gusta]')?.getAttribute('data-hoy-gusta')")
    debe(lleno === 'apuntado' && (await ahoraGusta()), 'p2-late-y-se-llena', `al tocar: ${lleno}`)
    await a.esp(900)
    debe(!(await hay('[data-hoy-gusta]')), 'p2-se-va-al-momento', 'la tarjeta se va en menos de un segundo (sin «¡Apuntado!» ni 3,5 s)')
    debe(!/Apuntado/.test(await ev('document.body.innerText')), 'p2-sin-apuntado', 'no aparece «¡Apuntado!»')

    // D. Pasados 30 minutos, ya no sale.
    if (await ahoraGusta()) await ev(`(async () => { const m = await import('/src/store/useMeGustaStore.ts'); await m.useMeGustaStore.getState().alternar(${JSON.stringify(lanza ? 'Lanzarote' : 'Roma')}, ${JSON.stringify(sitio)}); return true })()`)
    await limpiar(a)
    await siguienteEs(v, n, sitio)
    await montar(v, { dia: n, min: 11 * 60, pos: cerca })
    await a.esp(3500)
    await a.evaluar("(() => { document.querySelector('[data-juego-boton=cerrar]')?.click(); return true })()")
    await a.esp(700)
    await clic('[data-hoy-he-terminado]')
    await a.esp(1500)
    await ev("(() => { window.__adelantoOpinionMs = 31 * 60000; window.dispatchEvent(new Event('trazo:opinion-cambia')); return true })()")
    await a.esp(1500)
    await abrirZona()
    debe(!(await hay('[data-hoy-gusta]')), 'p2-a-los-30-no', 'pasados 30 minutos, ya no sale')

    // E. El tope de 3 al día.
    await limpiar(a)
    await siguienteEs(v, n, sitio)
    await montar(v, { dia: n, min: 11 * 60, pos: cerca })
    await a.evaluar(`(async () => { const st = ${R}.getState(); localStorage.setItem('trazo:opinion:preguntadas:' + st.route.id, JSON.stringify(['a','b','c'].map((x) => ({ nombre: x, fecha: st.dev_simulated_today_iso })))); return true })()`)
    await a.esp(3500)
    await a.evaluar("(() => { document.querySelector('[data-juego-boton=cerrar]')?.click(); return true })()")
    await a.esp(700)
    await clic('[data-hoy-he-terminado]')
    await a.esp(1200)
    await ev("(() => { window.__adelantoOpinionMs = 11 * 60000; window.dispatchEvent(new Event('trazo:opinion-cambia')); return true })()")
    await a.esp(1500)
    await abrirZona()
    debe(!(await hay('[data-hoy-gusta]')), 'p2-tope-tres', 'la cuarta pregunta del día no sale')

    // F. La comida: el corazón junto a [He terminado] (solo si el día tiene una comida con restaurante y el GPS allí; si no, se dice).
    const comida = await ev(`(async () => { const d = ${R}.getState().route.days.find((x) => x.dayNumber === ${n}); const m = d.meals.find((x) => x.chosenRestaurant || x.recommendedRestaurant); return m ? { t: m.time, r: (m.chosenRestaurant ?? m.recommendedRestaurant).name } : null })()`)
    debe(/BotonMeGusta destino=\{route\.destination\} nombre=\{sitio\.name\}/.test(leer('src/components/route/hoy/v2/ComerAhora.tsx')), 'p2-comida-codigo', comida ? `comida con ${comida.r}` : 'el día no trae restaurante recomendado: se comprueba en el código')
    // V36
    const despues = await peticionesASupabase(a)
    debe(despues === antesSupa, 'v36-hoy-sin-peticiones', `peticiones a Supabase antes ${antesSupa} · después ${despues}`)
  } finally {
    await v.cerrar()
  }
}

/* ═══ 4. La pestaña plegable ═══ */
async function partePestana() {
  console.log('4. La pestaña oscura plegable (Roma, iPhone 390x844)')
  const v = await abrirV80('roma', { logros: 'on', demo: true })
  const { a, ev, hay, clic } = v
  const estado = () => ev("document.querySelector('[data-pestana-flotante]')?.getAttribute('data-pestana-estado') ?? null")
  const caja = (sel) => ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return null; const r = e.getBoundingClientRect(); return { l: Math.round(r.left), r: Math.round(r.right), t: Math.round(r.top), b: Math.round(r.bottom), w: Math.round(r.width), h: Math.round(r.height), vis: getComputedStyle(e).visibility } })()`)
  // Un scroll «del dedo»: primero un movimiento de rueda (para que cuente) y luego el desplazamiento.
  const desplazar = async (dy) => {
    await a.evaluar(`(() => {
      window.dispatchEvent(new WheelEvent('wheel', { deltaY: ${dy}, bubbles: true }))
      const cands = [document.scrollingElement, ...document.querySelectorAll('*')].filter((e) => e && e.scrollHeight > e.clientHeight + 200 && (e === document.scrollingElement || /auto|scroll/.test(getComputedStyle(e).overflowY)))
      cands.sort((x, y) => (y.scrollHeight - y.clientHeight) - (x.scrollHeight - x.clientHeight))
      const e = cands[0]; if (!e) return false
      e.scrollTop = Math.max(0, e.scrollTop + ${dy}); return true })()`)
    await a.esp(500)
  }
  const aSuelo = () => a.evaluar("(() => { const cands = [document.scrollingElement, ...document.querySelectorAll('*')].filter((e) => e && e.scrollHeight > e.clientHeight + 200 && (e === document.scrollingElement || /auto|scroll/.test(getComputedStyle(e).overflowY))); cands.forEach((e) => { e.scrollTop = 0 }); return true })()")
  try {
    await ev(`${R}.getState().setDevSimulatedTodayIso('2026-09-01')`)
    await limpiar(a)
    await ev(`${R}.getState().setActiveDayId(${R}.getState().route.days[0].id)`) // con un día abierto la lista se desliza (con todos plegados cabe entera)
    await ev(`${R}.getState().setMode('days')`)
    await a.esp(1500)
    for (let i = 0; i < 20 && !(await hay('[data-pestana-flotante]')); i++) await a.esp(400)
    // C5: abierta, con la flechita «›» abajo, dentro de la pestaña.
    debe((await estado()) === 'abierta' && (await hay('[data-pestana-flotante] [data-pestana-plegar]')), 'c5-abierta', 'abierta, con la flechita de plegar')
    const pest = await caja('[data-pestana-flotante]')
    const fl = await caja('[data-pestana-plegar]')
    debe(fl && pest && fl.b <= pest.b && fl.t > pest.t + 100 && fl.l >= pest.l && fl.r <= pest.r, 'c5-flechita-abajo-dentro', JSON.stringify([fl, pest]))
    debe(pest && pest.r === 390 && pest.w === 54, 'c5-lo-demas-igual', 'pegada al borde derecho, 54 px de ancho como siempre')
    await foto(a, 'pestana_c5_abierta')

    // Plegar con la flechita (C6): la lengüeta fina con «‹» y tres puntitos.
    await clic('[data-pestana-plegar]')
    await a.esp(500)
    const len = await caja('[data-pestana-lengueta-visible]')
    debe((await estado()) === 'plegada' && len && len.r === 390 && len.w === 20 && len.h >= 60 && len.vis === 'visible', 'c6-lengueta', JSON.stringify(len))
    debe((await caja('[data-pestana-flotante]')).vis === 'hidden' && (await ev("document.querySelectorAll('[data-pestana-lengueta-visible] i').length")) === 3, 'c6-puntitos-y-oculta', 'tres puntitos; la pestaña queda oculta')
    debe(!(await hay('[data-pestana-punto-dorado="1"]')), 'c6-sin-punto-dorado', 'sin Reorganizar ni lápiz, los puntitos son iguales')
    await foto(a, 'pestana_c6_plegada')
    debe(await ev("localStorage.getItem('trazo:pestana:plegada')") === '1', 'c6-guardada-en-el-movil', 'se guarda en el móvil')
    // Se queda plegada: al subir el scroll no vuelve, y al cambiar de pantalla tampoco.
    await desplazar(400)
    await desplazar(-400)
    await a.esp(2200)
    debe((await estado()) === 'plegada', 'c6-se-queda-al-subir', 'plegada por el viajero: subir no la abre')
    for (const modo of ['explore', 'bookings', 'route', 'today']) {
      await ev(`${R}.getState().setMode(${JSON.stringify(modo)})`)
      await a.esp(1300)
      debe((await estado()) === 'plegada', `c6-se-queda-en-${modo}`, `en ${modo} sigue plegada`)
    }
    await ev(`${R}.getState().setMode('days')`)
    await a.esp(1000)
    // Tocar la lengüeta la abre.
    await clic('[data-pestana-lengueta]')
    await a.esp(500)
    debe((await estado()) === 'abierta' && (await caja('[data-pestana-flotante]')).vis === 'visible' && (await ev("localStorage.getItem('trazo:pestana:plegada')")) === null, 'c6-tocar-abre', 'tocar la lengüeta la abre y se borra lo guardado')

    // Plegada de nuevo y deslizar a la izquierda la abre (con eventos de puntero como los del dedo).
    await clic('[data-pestana-plegar]')
    await a.esp(500)
    await a.evaluar(`(() => { const e = document.querySelector('[data-pestana-lengueta]'); const r = e.getBoundingClientRect(); const x0 = r.right - 30, y = r.top + 30
      const ev = (t, x) => e.dispatchEvent(new PointerEvent(t, { bubbles: true, pointerId: 7, pointerType: 'touch', isPrimary: true, clientX: x, clientY: y }))
      ev('pointerdown', x0); ev('pointermove', x0 - 8); ev('pointermove', x0 - 30); ev('pointerup', x0 - 30); return true })()`)
    await a.esp(500)
    debe((await estado()) === 'abierta', 'c6-deslizar-abre', 'deslizar la lengüeta a la izquierda la abre')
    // Android: la zona de toque empieza MÁS DENTRO del borde que la franja del gesto de volver (24 px) y la lengüeta no es un botón de la pestaña.
    await clic('[data-pestana-plegar]')
    await a.esp(400)
    const toque = await caja('[data-pestana-lengueta]')
    debe(toque && toque.w >= 48 && 390 - toque.l >= 48, 'android-zona-segura', `zona de toque ${toque?.w} px de ancho (empieza a ${390 - (toque?.l ?? 0)} px del borde)`)
    // Un toque de verdad empieza con el dedo abajo (eso borra el «deslizamiento» anterior).
    await a.evaluar("(() => { const e = document.querySelector('[data-pestana-lengueta]'); e.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 8, pointerType: 'touch', isPrimary: true, clientX: 370, clientY: 650 })); e.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 8, pointerType: 'touch', isPrimary: true, clientX: 370, clientY: 650 })); return true })()")
    await clic('[data-pestana-lengueta]')
    await a.esp(400)

    // Scroll: al bajar con el dedo se pliega sola; al subir vuelve a salir.
    await aSuelo()
    await a.esp(800)
    console.log('   (estado antes del scroll:', await estado(), 'guardado', await ev("localStorage.getItem('trazo:pestana:plegada')"), ')')
    debe((await estado()) === 'abierta', 'scroll-parte-abierta', 'arriba del todo, abierta')
    await desplazar(120)
    await desplazar(160)
    await desplazar(160)
    debe((await estado()) === 'plegada', 'scroll-bajar-pliega', 'al bajar con el dedo se pliega sola')
    debe(await ev("localStorage.getItem('trazo:pestana:plegada')") === null, 'scroll-no-guarda', 'plegarse sola NO se guarda en el móvil')
    await desplazar(-60)
    await desplazar(-60)
    debe((await estado()) === 'abierta', 'scroll-subir-abre', 'al subir vuelve a salir')
    // Un scroll que no viene del dedo (la app mueve la pantalla sola) no la pliega.
    await a.esp(2200)
    await a.evaluar("(() => { const cands = [document.scrollingElement, ...document.querySelectorAll('*')].filter((e) => e && e.scrollHeight > e.clientHeight + 200 && (e === document.scrollingElement || /auto|scroll/.test(getComputedStyle(e).overflowY))); cands.sort((x, y) => (y.scrollHeight - y.clientHeight) - (x.scrollHeight - x.clientHeight)); cands[0].scrollTop += 300; return true })()")
    await a.esp(2300)
    const sola = await estado()
    debe(sola === 'abierta', 'scroll-de-la-app-no-pliega', `un desplazamiento que no es del dedo no la pliega (${sola})`)
    await aSuelo()
    await a.esp(500)

    // C7 y C8: plegada con «Reorganizar» o el lápiz: puntito dorado y brillo; al abrirla, el botón abajo; nunca los dos.
    await ev(`(async () => { const Z = await import('/src/store/useReorganizarStore.ts'); Z.useReorganizarStore.setState({ dias: [{ dayId: ${R}.getState().route.days[0].id }] }); return true })()`)
    for (let i = 0; i < 20 && !(await hay('[data-boton-reorganizar]')); i++) await a.esp(300)
    await a.esp(600)
    debe((await estado()) === 'abierta', 'c8-abierta-con-reorganizar', 'con Reorganizar esperando, la pestaña sigue abierta si no se ha plegado')
    await foto(a, 'pestana_c8_abierta_con_reorganizar')
    await clic('[data-pestana-plegar]')
    await a.esp(500)
    debe((await hay('[data-pestana-lengueta][data-pestana-brillo="1"]')) && (await hay('[data-pestana-punto-dorado="1"]')), 'c7-punto-dorado-y-brillo', 'plegada con Reorganizar: puntito dorado y brillo suave')
    debe((await ev("getComputedStyle(document.querySelector('[data-pestana-lengueta-visible]')).animationName")) === 'lengueta-brillo', 'c7-brillo-animado', 'el brillo late suave')
    await foto(a, 'pestana_c7_plegada_con_reorganizar')
    await clic('[data-pestana-lengueta]')
    await a.esp(600)
    const botones = (await ev("document.querySelector('[data-pestana-flotante]').getAttribute('data-pestana-botones')")).split(',')
    debe(botones[botones.length - 1] === 'reorganizar' && !botones.includes('propuesta'), 'c7-abajo-al-abrir', `al abrirla, Reorganizar abajo como siempre y nunca los dos (${botones.join(',')})`)
    await clic('[data-pestana-plegar]')
    await a.esp(400)
    // Con «reducir movimiento», sin animaciones: ni el brillo ni el deslizamiento.
    await a.cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
    await ev("(() => { document.querySelector('[data-pestana-flotante]'); return true })()")
    await ev(`(async () => { const Z = await import('/src/store/useReorganizarStore.ts'); Z.useReorganizarStore.setState({ dias: [] }); return true })()`)
    await a.esp(300)
    await ev(`(async () => { const Z = await import('/src/store/useReorganizarStore.ts'); Z.useReorganizarStore.setState({ dias: [{ dayId: ${R}.getState().route.days[0].id }] }); return true })()`)
    await a.esp(1200)
    const quieto = await ev("(() => { const l = document.querySelector('[data-pestana-lengueta-visible]'); const p = document.querySelector('[data-pestana-flotante]'); return { brillo: getComputedStyle(l).animationName, trans: getComputedStyle(p).transitionProperty } })()")
    debe(quieto.brillo === 'none' && quieto.trans === 'none', 'reducir-movimiento', `sin movimiento: brillo ${quieto.brillo}, transición ${quieto.trans}`)
    await a.cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] })
    await ev(`(async () => { const Z = await import('/src/store/useReorganizarStore.ts'); Z.useReorganizarStore.setState({ dias: [] }); return true })()`)
    await a.esp(400)
    await ev("(() => { localStorage.removeItem('trazo:pestana:plegada'); return true })()")
  } finally {
    await v.cerrar()
  }
}

try {
  if (va('pura')) await partePura()
  if (va('listas')) await parteListas()
  if (va('hoy')) await parteHoy('roma')
  if (va('lanza')) await parteHoy('lanza')
  if (va('pestana')) await partePestana()
} catch (e) {
  console.error(e)
  fallos.push({ regla: 'excepcion', texto: String(e?.stack ?? e) })
}
if (CAPTURAS) fs.mkdirSync(DIR, { recursive: true })
console.log(`\npruebaV104e${QUE === 'todo' ? '' : ` (${QUE})`}: ${comprobaciones} comprobaciones, ${fallos.length} fallos`)
for (const f of fallos) console.log('  -', f.regla, String(f.texto).slice(0, 600))
process.exit(fallos.length ? 1 : 0)

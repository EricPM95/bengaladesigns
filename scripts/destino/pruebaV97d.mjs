// V97d · MI PARTE (puntos 1, 5 y 6 de docs/dias/PROMPT_V97d_PANTALLAS_Y_CARGA.md; la pantalla de carga, Reservas y HOY después los comprueba `pruebaV97d_carga.mjs`):
//   1. Resumen del viaje SIN nada ganado = VL7c (Design «La vuelta en HOY»); con algo ganado = como antes (VL7a/VL7b). Un caso en Lanzarote. Un solo dorado. 390 px y escritorio.
//   5. «Todos mis logros» y «Mi colección»: el círculo de TODAS las piezas mide lo mismo (el de «Las cuatro estaciones»); las tarjetas, de la misma altura.
//   6. Viaje acabado: abrir el resumen nunca saca «Todavía no hay nada que enseñar» (datos sin llegar o carga fallida = pantalla de carga y reintento); pulsar Ruta varias veces no lo abre más de una vez.
//   APP_URL=http://localhost:5199 node scripts/destino/pruebaV97d.mjs        (CAPTURAS=1 guarda las capturas en docs/dias/V97d_capturas/)
// Ninguna llamada a producción: todas usan la demo de logros (`logrosDemo=1`); la 6 la pone «sin cobertura» (`__demo.sinCobertura(true)`: el servidor no contesta y la carga FALLA).
import fs from 'node:fs'
import { abrirApp } from './_enLaApp.mjs'

let comprobaciones = 0
const fallos = []
const debe = (cond, regla, texto) => {
  comprobaciones++
  if (!cond) {
    fallos.push({ regla, texto })
    console.log(`  FALLO [${regla}] ${texto}`)
  }
}
const leer = (f) => fs.readFileSync(f, 'utf8')
const APP = process.env.APP_URL ?? 'http://localhost:5199'
const CAP = process.env.CAPTURAS ? 'docs/dias/V97d_capturas' : null
if (CAP) fs.mkdirSync(CAP, { recursive: true })
const CIRCULO = Number(/export const CIRCULO_IGUAL = ([0-9.]+)/.exec(fs.readFileSync('src/components/logros/dibujos/Chapa.tsx', 'utf8'))?.[1]) // (V97e) el círculo de las listas
const RUTA = '/?cuentas=off&logros=on&logrosDemo=1&version=pago&apertura=0'

/* ───────── 0. El código ───────── */
console.log('0. El código')
{
  const viaje = leer('src/components/logros/momentos/ResumenViaje.tsx')
  const cuerpo = leer('src/components/logros/momentos/CuerpoDeResumen.tsx')
  const cierre = leer('src/lib/cierreDelViaje.ts')
  const chapa = leer('src/components/logros/dibujos/Chapa.tsx')
  const datos = leer('src/components/logros/momentos/datosDelResumenViaje.ts')
  debe(!/['"`]Todavía no hay nada que enseñar/.test(viaje), 'sin-texto-de-nada', 'ResumenViaje ya no dice «Todavía no hay nada que enseñar» por datos que no han llegado')
  debe(/PantallaDeCarga/.test(viaje) && /useEsperaLarga/.test(viaje), 'usa-la-carga', 'ResumenViaje usa la pantalla de carga común (tras ~0,5 s)')
  debe(/viajeSinNadaGanado/.test(viaje) && /ResumenSinLogros/.test(cuerpo) && /data-resumen-sin-logros/.test(cuerpo), 'vl7c-en-la-pieza', 'VL7c vive en CuerpoDeResumen (pieza única) y ResumenViaje decide cuándo con `viajeSinNadaGanado`')
  debe(/enMarcha/.test(cierre) && /tenerListosLosDatos/.test(cierre), 'una-vez-con-datos', 'el resumen que sale solo espera a los datos y no se abre dos veces a la vez')
  debe(/CIRCULO_IGUAL/.test(chapa), 'circulo-igual', '`CIRCULO_IGUAL` en Chapa.tsx')
  debe(/Consulta: GET \/api\/logros\/estado/.test(cierre), 'v36-comentario', 'la consulta nueva dice cada cuánto y cuánto baja (V36)')
  debe(/export function viajeSinNadaGanado/.test(datos), 'funcion-pura', '`viajeSinNadaGanado` es una función pura exportada')
}

/* ───────── helpers de pantalla ───────── */
const esperar = async (a, js, n = 60, ms = 300) => {
  for (let i = 0; i < n; i++) {
    if (await a.evaluar(js).catch(() => false)) return true
    await a.esp(ms)
  }
  return false
}
const J = (a) => async (js) => JSON.parse(await a.evaluar(js))
const LISTO = "typeof window.__momentos === 'object'"
/** Pone el estado de ejemplo y abre el resumen del viaje. `sinGanar`: nada ganado; `destino`: 'roma' | 'lanzarote'. */
const abrirResumen = (a, { sinGanar, destino = 'roma', tripId = 'prueba-v97d' }) =>
  a.evaluar(`import('/src/components/logros/momentos/api.ts').then(async (api) => {
    window.__momentos.datos(true, 'wow')
    const d = api.datosDePrueba
    if (${sinGanar}) d.resumen = { ...d.resumen, ganado: [], por_categoria: {} }
    if ('${destino}' === 'lanzarote') d.estado = { ...d.estado, destino: 'lanzarote', ciudad: 'Lanzarote', sellos: [{ ...d.estado.sellos[0], id: 'lanzarote', grado: null }] }
    else if (${sinGanar}) d.estado = { ...d.estado, sellos: d.estado.sellos.map((s, i) => (i === 0 ? { ...s, grado: null } : s)) }
    const sync = await import('/src/store/useSyncStore.ts')
    sync.useSyncStore.setState({ activeTripId: '${tripId}' })
    const u = await import('/src/components/logros/momentos/useMomentosUI.ts')
    u.useMomentosUI.getState().abrirResumenViaje()
    return true
  })`)
const cerrarTodo = async (a) => {
  await a.evaluar('window.__momentos.cerrar(); true')
  await a.esp(400)
}
/** Cuántas tarjetas de `sel` tienen alguna forma dibujada (con relleno o trazo, visible) fuera de sus lados. */
const formasFuera = (sel) =>
  `[...document.querySelectorAll('${sel}')].filter((t) => { const r = t.getBoundingClientRect(); return [...t.querySelectorAll('[data-chapa-igual] path,[data-chapa-igual] circle,[data-chapa-igual] ellipse,[data-chapa-igual] rect,[data-chapa-igual] polygon')].some((e) => { const cs = getComputedStyle(e); if (cs.display === 'none' || parseFloat(cs.opacity) < 0.3) return false; const f = e.getAttribute('fill') ?? cs.fill; const st = e.getAttribute('stroke') ?? cs.stroke; if ((f === 'none' || f === 'rgba(0, 0, 0, 0)') && (!st || st === 'none')) return false; const q = e.getBoundingClientRect(); return q.width > 1 && q.width < 400 && (q.left < r.left - 1 || q.right > r.right + 1) }) }).length`

const FOTO = (a) =>
  J(a)(
    "JSON.stringify({ vl7c: !!document.querySelector('[data-resumen-sin-logros]'), filas: document.querySelectorAll('[data-fila-resumen]').length, medalla: document.querySelector('[data-resumen-frase-medalla]')?.textContent ?? '', titulo: document.querySelector('[data-resumen-titulo]')?.textContent ?? '', ojo: document.querySelector('[data-resumen-ojo]')?.textContent ?? '', aviso: document.querySelector('[data-resumen-aviso-ubicacion]')?.textContent ?? '', secretos: document.querySelector('[data-resumen-secretos]')?.textContent ?? '', foto: document.querySelector('[data-foto-del-resumen]')?.getAttribute('data-foto-del-resumen') ?? null, botones: [...document.querySelectorAll('[data-resumen-pie] button')].map((b) => b.textContent.trim()), oros: [...document.querySelectorAll('[role=dialog] button')].filter((b) => /243, 226, 176/.test(getComputedStyle(b).backgroundImage)).length, granate: [...document.querySelectorAll('[role=dialog] button')].filter((b) => /106, 26, 44/.test(getComputedStyle(b).backgroundImage)).length, cruz: !!document.querySelector('[role=dialog] [data-cruz-de-hoja]'), desborda: (() => { const h = document.querySelector('[data-resumen-hoja]'); return h ? h.scrollWidth > h.clientWidth + 1 : null })(), texto: document.body.innerText.includes('Todavía no hay nada que enseñar') })",
  )

/* ───────── 1. VL7c, a 390 px ───────── */
console.log('1. El resumen del viaje sin nada ganado (390 px)')
{
  const a = await abrirApp(APP, { ruta: RUTA, ancho: 390, alto: 844 })
  try {
    debe(await esperar(a, LISTO, 240, 500), 'listo', 'la app de pruebas arranca')
    // Con algo ganado: como antes (VL7a/VL7b).
    await abrirResumen(a, { sinGanar: false })
    await a.esp(3500)
    let r = await FOTO(a)
    debe(!r.vl7c && /Roma, ya es tuya/.test(r.titulo), '1-con-logros-como-antes', `(V110c) con logros ganados sale el resumen con su título «Roma, ya es tuya» (no VL7c): filas ${r.filas}, VL7c ${r.vl7c}`)
    debe(r.oros <= 1, '1-con-logros-un-dorado', `un solo botón dorado (${r.oros})`)
    if (CAP) await a.captura(`${CAP}/prueba_con_logros_390.jpg`)
    await cerrarTodo(a)

    // Sin nada ganado: VL7c.
    await abrirResumen(a, { sinGanar: true })
    await a.esp(3500)
    r = await FOTO(a)
    debe(r.vl7c && r.filas === 0, '1-vl7c', `sin nada ganado sale VL7c, sin filas (${r.vl7c}, filas ${r.filas})`)
    debe(r.foto === '1', '1-foto-arriba', 'la foto del destino arriba')
    debe(/^Resumen de tu viaje a Roma$/.test(r.titulo) && /TU VIAJE A ROMA/i.test(r.ojo), '1-titulo', `título y «TU VIAJE A ROMA»: «${r.titulo}» / «${r.ojo}»`)
    debe(r.medalla === 'Tu medalla de Roma te espera en tu próximo viaje.', '1-medalla-esperando', `«${r.medalla}»`)
    debe(r.aviso.includes('Los logros se ganan estando allí: activa la ubicación o haz una foto en cada sitio.'), '1-aviso-ubicacion', 'la línea de «Los logros se ganan estando allí…»')
    debe(/aún esconde/.test(r.secretos), '1-frase-final', `la frase final: «${r.secretos}»`)
    // Sin viaje activo real en la demo no sale [Ver mi pasaporte] si no hay `tripId`: aquí hay (se pone), así que salen los dos.
    debe(r.botones.includes('Compartir mi viaje') && r.botones.includes('Ver mi pasaporte') && r.botones.length === 2, '1-dos-botones', `los dos botones: ${r.botones.join(' | ')}`)
    debe(r.oros === 1 && r.granate === 1, '1-un-dorado', `un solo dorado (${r.oros}) y el pasaporte en granate (${r.granate})`)
    debe(r.cruz && r.desborda === false && !r.texto, '1-cruz-sin-desborde', `cruz arriba, nada se sale del ancho, sin «nada que enseñar» (cruz ${r.cruz}, desborda ${r.desborda})`)
    debe(!/Te quedan? \d+ para/.test(await a.evaluar('document.body.innerText')), '1-sin-te-queda', 'no sale «Te queda N para el bronce» (era el avance de la medalla)')
    // Sin huecos: lo de en medio se reparte y los botones llegan abajo.
    const h = await J(a)(
      "JSON.stringify((() => { const hoja = document.querySelector('[data-resumen-hoja]'); const b = [...document.querySelectorAll('[data-resumen-pie] button')].pop().getBoundingClientRect(); const medalla = document.querySelector('[data-resumen-medalla]').getBoundingClientRect(); const aviso = document.querySelector('[data-resumen-aviso-ubicacion]').getBoundingClientRect(); return { finBotones: Math.round(b.bottom), alto: innerHeight, huecoMedallaAviso: Math.round(aviso.top - medalla.bottom), scroll: hoja.scrollHeight - hoja.clientHeight } })())",
    )
    debe(h.finBotones >= h.alto - 100 && h.huecoMedallaAviso <= 260, '1-sin-huecos', `los botones llegan abajo (${h.finBotones}/${h.alto}) y entre la medalla y el aviso hay ${h.huecoMedallaAviso} px`)
    if (CAP) await a.captura(`${CAP}/prueba_vl7c_390.jpg`)
    await cerrarTodo(a)

    // En Lanzarote.
    await abrirResumen(a, { sinGanar: true, destino: 'lanzarote' })
    await a.esp(3500)
    r = await FOTO(a)
    debe(r.vl7c && /Lanzarote/.test(r.titulo) && r.medalla === 'Tu medalla de Lanzarote te espera en tu próximo viaje.', '1-lanzarote', `en Lanzarote: «${r.titulo}» / «${r.medalla}»`)
    debe(r.oros === 1 && r.foto === '1', '1-lanzarote-dorado-y-foto', `un dorado (${r.oros}) y su foto (${r.foto})`)
    if (CAP) await a.captura(`${CAP}/prueba_vl7c_lanzarote_390.jpg`)
    await cerrarTodo(a)
  } finally {
    await a.cerrar()
  }
}

/* ───────── 1b. VL7c, en escritorio ───────── */
console.log('1b. VL7c en escritorio (1280 px)')
{
  const a = await abrirApp(APP, { ruta: RUTA, ancho: 1280, alto: 800 })
  try {
    await esperar(a, LISTO, 240, 500)
    await abrirResumen(a, { sinGanar: true })
    await a.esp(3500)
    const r = await FOTO(a)
    debe(r.vl7c && r.desborda === false && r.oros === 1, '1b-escritorio', `VL7c en escritorio sin desbordes y con un dorado (${r.vl7c}, ${r.desborda}, ${r.oros})`)
    const ancho = await a.evaluar("Math.round(document.querySelector('[data-resumen-hoja]').getBoundingClientRect().width)")
    debe(ancho <= 520, '1b-ancho', `la hoja no pasa de 520 px (${ancho})`)
    if (CAP) await a.captura(`${CAP}/prueba_vl7c_escritorio.jpg`)
  } finally {
    await a.cerrar()
  }
}

/* ───────── 5. Las piezas, del mismo tamaño ───────── */
console.log('5. «Mi colección» y «Todos mis logros»: el círculo de cada pieza mide lo mismo')
{
  const a = await abrirApp(APP, { ruta: RUTA, ancho: 390, alto: 844 })
  const AP = "import('/src/components/logros/pantallas/useLogrosPantallas.ts')"
  try {
    await esperar(a, LISTO, 240, 500)
    await a.evaluar(`${AP}.then((m) => { m.useLogrosPantallas.getState().abrir({ t: 'mi_coleccion', grupo: 'tiempo' }); return true })`)
    await esperar(a, "document.querySelectorAll('[data-chapa-igual]').length > 6", 60, 300)
    await a.esp(4000) // las piezas se «revelan» y se miden varias veces (hasta 3,2 s)
    const piezas = await J(a)("JSON.stringify([...document.querySelectorAll('[data-chapa-igual]')].map((c) => ({ logro: c.parentElement.getAttribute('data-chapa-logro'), circulo: Number(c.dataset.circulo ?? c.dataset.llenadoFijo ?? 0), caja: Math.round(c.getBoundingClientRect().width) })))")
    debe(piezas.length >= 8, '5-hay-piezas', `${piezas.length} piezas en «Mi colección»`)
    const sinMedir = piezas.filter((p) => !p.circulo)
    debe(sinMedir.length === 0, '5-todas-medidas', `todas tienen su círculo medido (sin medir: ${sinMedir.map((p) => p.logro).join(', ')})`)
    const cs = piezas.filter((p) => p.circulo).map((p) => p.circulo)
    debe(cs.length > 0 && Math.max(...cs) - Math.min(...cs) < 0.01, '5-circulo-igual', `el círculo de las piezas de «Mi colección» mide lo mismo: ${Math.min(...cs)}–${Math.max(...cs)} de su caja`)
    debe(new Set(piezas.map((p) => p.caja)).size === 1, '5-cajas-iguales', `las cajas miden lo mismo (${[...new Set(piezas.map((p) => p.caja))].join(', ')})`)
    // Las cuatro estaciones es la referencia: su círculo es el de siempre (0,8365 de la caja).
    const cuatro = piezas.find((p) => p.logro === 'cuatro_estaciones')
    debe(cuatro && Math.abs(cuatro.circulo - CIRCULO) < 0.01, '5-referencia', `«Las cuatro estaciones» (la referencia) mantiene su círculo: ${cuatro?.circulo}`)
    // Tarjetas de la misma altura (aunque el nombre ocupe dos líneas) en cada página.
    const alturas = await J(a)("JSON.stringify([...document.querySelectorAll('[data-pagina-de-coleccion]')].map((p) => [...new Set([...p.querySelectorAll('[data-hueco-de-coleccion]')].map((h) => Math.round(h.getBoundingClientRect().height)))]))")
    debe(alturas.every((x) => x.length === 1) && new Set(alturas.flat()).size === 1, '5-tarjetas-misma-altura', `todas las tarjetas de «Mi colección» miden lo mismo (${JSON.stringify(alturas)})`)
    const dosLineas = await a.evaluar("[...document.querySelectorAll('[data-nombre-de-hueco]')].some((n) => n.getBoundingClientRect().height > 24)")
    debe(dosLineas, '5-hay-nombre-de-dos-lineas', 'hay al menos un nombre de dos líneas (la comprobación de altura vale)')
    const salen = await a.evaluar(formasFuera('[data-hueco-de-coleccion]'))
    debe(salen === 0, '5-nada-se-sale', `ninguna pieza se sale de su tarjeta (${salen})`)
    if (CAP) await a.captura(`${CAP}/prueba_mi_coleccion_390.jpg`)
    await a.evaluar(`${AP}.then((m) => { m.useLogrosPantallas.getState().cerrarTodo(); return true })`)
    await a.esp(500)

    // «Todos mis logros»: las filas por grupo.
    await a.evaluar(`${AP}.then((m) => { m.useLogrosPantallas.getState().abrir({ t: 'todos' }); return true })`)
    await a.esp(3000)
    await a.evaluar("[...document.querySelectorAll('button')].find((b) => /Todos mis logros/.test(b.textContent))?.click(); true")
    await esperar(a, "document.querySelectorAll('[data-tarjeta-de-viajero]').length > 3", 60, 300)
    await a.esp(4500)
    const todos = await J(a)("JSON.stringify([...document.querySelectorAll('[data-tarjeta-de-viajero] [data-chapa-igual]')].map((c) => ({ logro: c.parentElement.getAttribute('data-chapa-logro'), circulo: Number(c.dataset.circulo ?? c.dataset.llenadoFijo ?? 0) })))")
    const ct = todos.filter((p) => p.circulo).map((p) => p.circulo)
    debe(todos.length >= 8 && ct.length === todos.length && Math.max(...ct) - Math.min(...ct) < 0.01, '5-todos-circulo-igual', `en «Todos mis logros» el círculo de ${todos.length} piezas mide lo mismo: ${Math.min(...ct)}–${Math.max(...ct)}`)
    const altT = await a.evaluar("JSON.stringify([...new Set([...document.querySelectorAll('[data-tarjeta-de-viajero]')].map((t) => Math.round(t.getBoundingClientRect().height)))])")
    debe(JSON.parse(altT).length === 1, '5-todos-misma-altura', `las tarjetas de «Todos mis logros» miden lo mismo: ${altT}`)
    const sale = await a.evaluar(formasFuera('[data-tarjeta-de-viajero]'))
    debe(sale === 0, '5-todos-nada-se-sale', `ninguna pieza se sale de su tarjeta en «Todos mis logros» (${sale})`)
    if (CAP) await a.captura(`${CAP}/prueba_todos_390.jpg`)
  } finally {
    await a.cerrar()
  }
}

/* ───────── 6. El resumen sin datos y el viaje acabado (con la demo «sin cobertura»: la carga FALLA) ───────── */
console.log('6. Sin datos del servidor (la carga falla): el resumen nunca dice «no hay nada»')
{
  const a = await abrirApp(APP, { ruta: RUTA, ancho: 390, alto: 844 })
  try {
    await esperar(a, LISTO, 240, 500)
    /* 6a. El resumen con la carga fallida: nunca «Todavía no hay nada» */
    await a.evaluar('window.__demo.sinCobertura(true); true')
    await a.evaluar(`import('/src/components/logros/momentos/api.ts').then(async (api) => {
      api.datosDePrueba.estado = null; api.datosDePrueba.resumen = null
      const sync = await import('/src/store/useSyncStore.ts'); sync.useSyncStore.setState({ activeTripId: 'prueba-v97d-sin-datos' })
      const u = await import('/src/components/logros/momentos/useMomentosUI.ts'); u.useMomentosUI.getState().abrirResumenViaje(); return true })`)
    // Cada ~0,25 s, mirando: nunca el texto viejo; la pantalla de carga solo pasado ~0,5 s; al final, el aviso con [Reintentar].
    let vioElTexto = false
    let cargaTemprana = false
    let cargaVista = false
    let reintentarVisto = false
    for (let i = 0; i < 80 && !reintentarVisto; i++) {
      const s = await J(a)("JSON.stringify({ texto: document.body.innerText.includes('Todavía no hay nada que enseñar'), carga: !!document.querySelector('[data-pantalla-de-carga]'), reintentar: !!document.querySelector('[data-reintentar-resumen]') })")
      if (s.texto) vioElTexto = true
      if (s.carga) {
        cargaVista = true
        if (i === 0) cargaTemprana = true
      }
      if (s.reintentar) reintentarVisto = true
      await a.esp(250)
    }
    debe(!vioElTexto, '6-nunca-nada-que-ensenar', 'sin datos (o con la carga fallida) nunca sale «Todavía no hay nada que enseñar»')
    debe(cargaVista, '6-pantalla-de-carga', 'mientras espera sale la pantalla de carga común')
    debe(!cargaTemprana, '6-carga-solo-tras-medio-segundo', 'la pantalla de carga no sale en el primer instante (solo si la espera pasa de ~0,5 s)')
    debe(reintentarVisto, '6-reintentar', 'tras los intentos fallidos sale «No se ha podido cargar tu resumen» con [Reintentar]')
    if (CAP) await a.captura(`${CAP}/prueba_resumen_sin_conexion_390.jpg`)
    // Vuelve la cobertura y se pulsa [Reintentar]: el resumen sale con sus datos.
    await a.evaluar("window.__demo.sinCobertura(false); document.querySelector('[data-reintentar-resumen]')?.click(); true")
    debe(await esperar(a, "!document.querySelector('[data-reintentar-resumen]') && !!document.querySelector('[data-resumen-titulo]')", 30, 300), '6-reintentar-vuelve-a-cargar', '[Reintentar] con cobertura otra vez enseña el resumen')
    debe(await a.evaluar("!document.body.innerText.includes('Todavía no hay nada')"), '6-reintentar-sin-texto-viejo', 'y sin el texto viejo')
    await cerrarTodo(a)

    /* 6b. Viaje acabado: pulsar Ruta varias veces */
    await a.evaluar('window.__demo.sinCobertura(true); true')
    await a.evaluar('window.__rutaPrueba().then(() => true)')
    await esperar(a, "import('/src/store/useRouteStore.ts').then((m) => Boolean(m.useRouteStore.getState().route))", 120, 1000)
    const idRuta = await a.evaluar("import('/src/store/useRouteStore.ts').then((m) => m.useRouteStore.getState().route?.id ?? null)")
    debe(Boolean(idRuta), '6b-ruta-creada', 'el viaje de pruebas existe')
    await a.evaluar(`(async () => {
      for (const k of Object.keys(localStorage)) if (/resumen-salio|viaje-cerrado|vuelta:/.test(k)) localStorage.removeItem(k)
      const api = await import('/src/components/logros/momentos/api.ts'); api.datosDePrueba.estado = null; api.datosDePrueba.resumen = null
      const ui = await import('/src/components/logros/momentos/useMomentosUI.ts')
      window.__v97dAperturas = 0
      ui.useMomentosUI.subscribe((s, p) => { if (s.resumenViaje && !p.resumenViaje) window.__v97dAperturas++ })
      const sync = await import('/src/store/useSyncStore.ts'); sync.useSyncStore.setState({ activeTripId: ${JSON.stringify(idRuta)} })
      const st = await import('/src/store/useRouteStore.ts')
      st.useRouteStore.setState({ dev_simulated_today_iso: '2026-11-30' }) // el viaje (17–20 oct) ya ha acabado
      st.useRouteStore.getState().setMode('today')
      return true })()`)
    let vioTexto = false
    for (let i = 0; i < 40; i++) {
      if (await a.evaluar("document.body.innerText.includes('Todavía no hay nada que enseñar')")) vioTexto = true
      await a.esp(250)
    }
    // Pulsar Ruta, Hoy, Ruta, Días, Ruta… varias veces.
    for (const modo of ['route', 'today', 'route', 'days', 'route', 'today', 'route']) {
      await a.evaluar(`import('/src/store/useRouteStore.ts').then((m) => { m.useRouteStore.getState().setMode('${modo}'); return true })`)
      for (let i = 0; i < 6; i++) {
        if (await a.evaluar("document.body.innerText.includes('Todavía no hay nada que enseñar')")) vioTexto = true
        await a.esp(250)
      }
    }
    const aperturas = await a.evaluar('window.__v97dAperturas')
    debe(!vioTexto, '6b-nunca-vacio', 'con el viaje acabado, ni al abrirse solo ni al pulsar Ruta sale «Todavía no hay nada que enseñar»')
    debe(aperturas <= 1, '6b-una-vez', `el resumen sale solo UNA vez por viaje, no más al pulsar Ruta (salió ${aperturas})`)
    await a.evaluar('window.__momentos.cerrar(); true')
  } finally {
    await a.cerrar()
  }
}

console.log(`\n${comprobaciones} comprobaciones · ${fallos.length} fallos`)
if (fallos.length) {
  for (const f of fallos) console.log(`✗ [${f.regla}] ${f.texto}`)
  process.exit(1)
}

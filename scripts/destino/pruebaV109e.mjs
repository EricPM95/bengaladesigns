// V109e «Más arreglos del repaso»: 1 «Tu vuelo» sin [Buscar vuelo] · 2 ficha › Entradas con la entrada reservada: debajo vuelven las de siempre («Otras formas de visitarlo»)
// · 3 el icono gris con candado abre el pase a la primera (sin abrir la tarjeta) · 4 editar sin mover (precio, localizador…) no lleva a DÍAS ni enseña la barra de «colocado»
// · 5 la cartera al editar un precio: UN número con la diferencia · 6 segundo alojamiento: noches libres por defecto (o de la mitad al final) y [Ajustar].
// Roma y Lanzarote; «nuestra ruta» y «la hago yo»; con y sin pase.
//   APP_URL=http://localhost:5173 node scripts/destino/pruebaV109e.mjs [codigo|roma|roma-a-mano|lanza|lanza-a-mano]   (sin argumento: todo, un navegador detrás de otro)
//   CAPTURAS=1 deja las capturas a 390 px en docs/dias/V109e_capturas/. Sin Supabase real. Un solo navegador cada vez, que se cierra.
import fs from 'node:fs'
import { abrir, R } from './_montajeV76_b.mjs'

const QUE = process.argv[2] ?? 'todo'
const CAPTURAS = process.env.CAPTURAS === '1'
const DIR = 'docs/dias/V109e_capturas'
if (CAPTURAS) fs.mkdirSync(DIR, { recursive: true })
const fallos = []
let n = 0
const debe = (cond, regla, texto) => {
  n++
  console.log(cond ? '  ok' : '  MAL', regla, String(texto).slice(0, 360))
  if (!cond) fallos.push({ regla, texto })
}
const leer = (p) => fs.readFileSync(p, 'utf8')

function parteCodigo() {
  console.log('1. Código (sin navegador)')
  debe(!/buscar=/.test(leer('src/components/route/reservas/FlujoDelBillete.tsx')), 'p1-sin-buscar', '«Tu vuelo» ya no pasa [Buscar vuelo] a la puerta')
  const s = leer('src/components/route/reservas/StopReservation.tsx')
  debe(/Otras formas de visitarlo/.test(s) && !/!reservation && data\.entradas\.map/.test(s), 'p2-otras-formas', 'con la entrada reservada, las de siempre salen debajo con su título')
  const i = leer('src/components/route/reservas/BotonesDeReserva.tsx')
  debe(!/return abrirAvisoPase/.test(i) && /sin candado/.test(i), 'p3-icono-sin-candado', '(V129f) el icono gris del documento no lleva candado ni abre el pase')
  const st = leer('src/store/useRouteStore.ts')
  debe(/sinMoverla/.test(st), 'p4-sin-mover', 'el almacén distingue editar sin mover el día ni la hora')
  debe(/reserva-\$\{r\.kind\}:\$\{r\.refId\}/.test(leer('src/lib/precioVuela.ts')), 'p5-clave-estable', 'la cartera compara por sitio, no por el id de la reserva')
  const l = leer('src/lib/alojamientosDelViaje.ts')
  debe(/ajustesDeNoches/.test(l) && /Math\.floor\(n \/ 2\)/.test(l), 'p6-lib', 'las noches por defecto y [Ajustar] viven en alojamientosDelViaje')
}

async function parteDestino(lanza, aMano) {
  const NOM = `${lanza ? 'lanza' : 'roma'}${aMano ? '-a-mano' : ''}`
  console.log(`2. En la app · ${NOM}`)
  const x = await abrir(lanza)
  const { a, ev, clicSel, montar } = x
  const hay = (s) => ev(`Boolean(document.querySelector(${JSON.stringify(s)}))`)
  const texto = (s) => ev(`(document.querySelector(${JSON.stringify(s)})?.innerText ?? '').replace(/\\s+/g, ' ').trim()`)
  const todos = (s) => ev(`JSON.stringify([...document.querySelectorAll(${JSON.stringify(s)})].map((e) => e.innerText.replace(/\\s+/g, ' ').trim()))`).then((j) => JSON.parse(j))
  const foto = async (nombre) => {
    if (CAPTURAS) await a.captura(`${DIR}/${NOM}_${nombre}.jpg`)
  }
  const pase = (p) => ev(`(sessionStorage.setItem('trazo:version', ${JSON.stringify(p)}), true)`)
  const nombreSitio = lanza ? 'Timanfaya' : 'Coliseo'
  const REF = lanza ? 'Montañas del Fuego (Timanfaya)' : 'Coliseo, Foro y Palatino'
  const LUG = lanza ? ['Montañas del Fuego (Timanfaya)'] : ['Coliseo', 'Foro Romano y Palatino']
  const reserva = (extra = '') => `{ id: 'res-v109e', kind: 'entrada', refId: ${JSON.stringify(REF)}, name: ${JSON.stringify(REF)}, placeNames: ${JSON.stringify(LUG)}, dateIso: bk.dateOfDay(r, d), dayNumber: null, time: '09:00', precio: { amount: 400, currency: 'EUR' }, paraQuien: null ${extra} }`
  const preparar = (reservar = true) =>
    ev(`(async () => {
      const st = ${R}
      const r = st.getState().route
      const re = new RegExp(${JSON.stringify(nombreSitio)}, 'i')
      const d = r.days.find((q) => !q.isReturnLeg && q.stops?.some((p) => re.test(p.name) && !/noche/i.test(p.name)))
      ${aMano ? "st.setState((q) => ({ route: { ...q.route, days: q.route.days.map((z) => ({ ...z, dayType: 'manual' })) } }))" : ''}
      const bk = await import('/src/lib/bookings.ts')
      st.setState({ reservations: [] })
      if (${reservar}) st.getState().addReservation(${reserva()}, null, null)
      return true })()`)
  try {
    await montar({ modo: 'bookings', alojamiento: false })
    if (aMano) await ev(`${R}.setState((q) => ({ route: { ...q.route, days: q.route.days.map((z) => ({ ...z, dayType: 'manual' })) } }))`)

    // ------------------------------------------------------------ 2 ficha › Entradas con la entrada reservada
    await montar({})
    await pase('completa')
    await preparar(true)
    await ev(`(async () => { const s = ${R}.getState(); const re = new RegExp(${JSON.stringify(nombreSitio)}, 'i'); const d = s.route.days.find((q) => !q.isReturnLeg && q.stops?.some((p) => re.test(p.name) && !/noche/i.test(p.name))); s.setActiveDayId(d.id); s.setMode('days'); return true })()`)
    await a.esp(2500)
    const titulo = lanza ? 'Montañas del Fuego' : 'Coliseo'
    await ev(`(async () => { const t = Array.from(document.querySelectorAll('span.font-display')).find((x) => x.textContent === ${JSON.stringify(titulo)} || x.textContent.startsWith(${JSON.stringify(titulo)})); t?.click(); return true })()`)
    for (let i = 0; i < 40 && !(await hay('[data-ficha-panel] [data-ficha-cuerpo]')); i++) await a.esp(500)
    await a.esp(1500)
    for (let i = 0; i < 6 && !(await hay('[data-ficha-seccion="tu-entrada"], [data-otras-formas]')); i++) {
      await ev(`(async () => { const b = [...document.querySelectorAll('[data-ficha-pestanas] button')].find((x) => x.textContent.trim().startsWith('Entradas')); b?.click(); return Boolean(b) })()`)
      await a.esp(1800)
    }
    const f = JSON.parse(await ev(`(() => {
      const p = document.querySelector('[data-ficha-panel]'); const verde = p?.querySelector('[data-ficha-seccion="tu-entrada"]'); const ot = p?.querySelector('[data-otras-formas]'); const c = p?.querySelectorAll('[data-entrada-ficha]') ?? []
      return JSON.stringify({ verde: Boolean(verde), titulo: ot?.innerText.trim() ?? null, tarjetas: c.length, despues: verde && ot ? verde.getBoundingClientRect().top < ot.getBoundingClientRect().top : null, primeraDespues: ot && c[0] ? ot.getBoundingClientRect().top < c[0].getBoundingClientRect().top : null })
    })()`))
    debe(f.verde && f.titulo === 'Otras formas de visitarlo' && f.tarjetas > 0 && f.despues && f.primeraDespues, `${NOM}-p2-ficha`, JSON.stringify(f))
    await foto('p2_ficha_entradas_reservada')
    await clicSel('[data-flecha-volver="ficha"]')
    await a.esp(700)

    // ------------------------------------------------------------ 3 el icono con candado, a la primera
    await pase('gratis')
    await preparar(true)
    await ev(`(${R}.getState().setMode('bookings'), true)`)
    await a.esp(600)
    await ev(`(await import('/src/store/useReservasFocusStore.ts')).useReservasFocusStore.getState().pedir('entradas') ?? true`)
    await a.esp(1800)
    // La tarjeta plegada: sin sus datos a la vista.
    await ev("(() => { const t = document.querySelector('[data-blk=\"entradas\"] [data-tarjeta-crema]'); if (t && t.querySelector('[data-seccion-datos]')) t.querySelector('[data-reserva-flecha]')?.click(); return true })()")
    await a.esp(700)
    const abiertaAntes = await ev("Boolean(document.querySelector('[data-blk=\"entradas\"] [data-tarjeta-crema] [data-seccion-datos]'))")
    const icono = await hay('[data-blk="entradas"] [data-icono-documento="falta"]')
    debe(icono, `${NOM}-p3-icono-gris`, 'hay un icono gris del documento en la tarjeta de la entrada')
    await foto('p3_tarjeta_plegada_con_candado')
    // (V129f) Sin candado: el icono gris añade el papel (abre el archivo o la hoja de añadir), con y sin pase.
    await ev("(() => { window.__archivos = 0; const o = HTMLInputElement.prototype.click; if (!window.__clicDeArchivo) { window.__clicDeArchivo = o; HTMLInputElement.prototype.click = function () { if (this.type === 'file') { window.__archivos++; return }; return o.call(this) } } return true })()")
    await ev("(() => { document.querySelector('[data-blk=\"entradas\"] [data-icono-documento=\"falta\"]')?.click(); return true })()")
    await a.esp(900)
    const pasePagina = await ev("[...document.querySelectorAll('[role=dialog]')].some((d) => /Todo lo que incluye|Lo que incluye/i.test(d.innerText))")
    const anade = await ev("window.__archivos > 0 || Boolean(document.querySelector('[data-hoja-anadir-documento]'))")
    const abiertaDespues = await ev("Boolean(document.querySelector('[data-blk=\"entradas\"] [data-tarjeta-crema] [data-seccion-datos]'))")
    debe(!pasePagina && anade, `${NOM}-p3-primer-toque`, `el primer toque no saca el pase (${pasePagina}) y va a añadir el papel (${anade}); tarjeta ${abiertaAntes} → ${abiertaDespues}`)
    await foto('p3_pase_a_la_primera')
    await ev("(() => { document.querySelector('[data-hoja-cerrar], [aria-label=Cerrar]')?.click(); return true })()")
    await a.esp(700)

    // ------------------------------------------------------------ 4 editar sin mover
    await pase('gratis')
    await preparar(true)
    await ev(`(${R}.getState().setMode('bookings'), true)`)
    await a.esp(800)
    await ev("(async () => { (await import('/src/store/useAddFlowStore.ts')).useAddFlowStore.setState({ toast: null, focusStopId: null }); return true })()")
    const editar = (campos) => ev(`(async () => {
      const st = ${R}; const r = st.getState().route; const bk = await import('/src/lib/bookings.ts')
      const re = new RegExp(${JSON.stringify(nombreSitio)}, 'i'); const d = r.days.find((q) => !q.isReturnLeg && q.stops?.some((p) => re.test(p.name) && !/noche/i.test(p.name)))
      const actual = st.getState().reservations.find((q) => q.id === 'res-v109e' || q.refId === ${JSON.stringify(REF)})
      st.getState().addReservation({ ...actual, id: 'res-' + Date.now(), ${campos} }, null, null)
      await new Promise((ok) => setTimeout(ok, 1200))
      const f = (await import('/src/store/useAddFlowStore.ts')).useAddFlowStore.getState()
      return JSON.stringify({ modo: st.getState().mode, toast: f.toast?.message ?? null, foco: f.focusStopId ?? null })
    })()`).then((j) => JSON.parse(j))
    const e1 = await editar("precio: { amount: 450, currency: 'EUR' }, locator: 'ABC123'")
    debe(e1.modo === 'bookings' && !e1.toast && !e1.foco, `${NOM}-p4-precio-no-mueve`, `cambiar precio y localizador: me quedo en ${e1.modo}, aviso ${e1.toast}, foco ${e1.foco}`)
    const e2 = await editar("time: '10:30'")
    // (V129e §5) Desde RESERVAS ya no se salta a DÍAS ni sale «… colocado», tampoco al cambiar la hora: se queda, con la hora nueva.
    const horaNueva = await ev(`${R}.getState().reservations.some((q) => q.time === '10:30')`)
    debe(e2.modo === 'bookings' && !/colocad/i.test(e2.toast ?? '') && horaNueva, `${NOM}-p4-hora-guardada`, `cambiar la hora: me quedo en ${e2.modo}, aviso ${e2.toast}, hora guardada ${horaNueva}`)
    await foto('p4_cambio_de_hora_si_lleva')

    // ------------------------------------------------------------ 5 la cartera: un solo número
    await pase('completa')
    await preparar(true)
    await ev(`(${R}.getState().setMode('days'), true)`)
    await a.esp(1800)
    const numeros = () => ev("JSON.stringify([...document.querySelectorAll('[data-precio-vuela]')].map((e) => e.innerText.replace(/\\s+/g, ' ').trim()))").then((j) => JSON.parse(j))
    const editarPrecio = (importe) => ev(`(async () => {
      const st = ${R}; const actual = st.getState().reservations.find((q) => q.refId === ${JSON.stringify(REF)})
      st.getState().addReservation({ ...actual, id: 'res-' + Date.now() + Math.random().toString(36).slice(2, 5), precio: { amount: ${importe}, currency: 'EUR' } }, null, null); return true })()`)
    await a.esp(1500)
    await editarPrecio(500)
    let vistos = []
    for (let i = 0; i < 8; i++) {
      await a.esp(120)
      vistos = [...new Set([...vistos, ...(await numeros())])]
    }
    debe(vistos.length === 1 && /^\+100 €$/.test(vistos[0]), `${NOM}-p5-sube`, `de 400 a 500: ${JSON.stringify(vistos)} (uno solo, «+100 €»)`)
    await foto('p5_cartera_mas_100')
    await a.esp(1800)
    await editarPrecio(450)
    vistos = []
    for (let i = 0; i < 8; i++) {
      await a.esp(120)
      vistos = [...new Set([...vistos, ...(await numeros())])]
    }
    debe(vistos.length === 1 && /^−50 €$/.test(vistos[0]), `${NOM}-p5-baja`, `de 500 a 450: ${JSON.stringify(vistos)} (uno solo, «−50 €»)`)
    await a.esp(1800)
    await editarPrecio(450)
    vistos = []
    for (let i = 0; i < 6; i++) {
      await a.esp(120)
      vistos = [...new Set([...vistos, ...(await numeros())])]
    }
    debe(vistos.length === 0, `${NOM}-p5-igual`, `con el mismo precio no sale nada: ${JSON.stringify(vistos)}`)

    // ------------------------------------------------------------ 6 segundo alojamiento
    const g = JSON.parse(await ev(`(async () => {
      const r = ${R}.getState().route; const rango = r.answers.dateRange
      const m = await import('/src/lib/dateRange.ts'); const t = await import('/src/lib/tuAlojamiento.ts')
      const seg = t.estanciasDelViaje(r)[0]
      return JSON.stringify({ start: rango.start, end: rango.end, seg: seg.segmentDayId, noches: (await import('/src/lib/reservaAlojamiento.ts')).nochesEntre(rango.start, rango.end) })
    })()`))
    const hotel = (nombre, extra = {}) => ({ name: nombre, precio: null, ...extra })
    const poner = (sel) => ev(`(async () => { ${R}.setState((q) => ({ accommodationSelections: ${JSON.stringify(sel)}, route: { ...q.route, accommodationAddress: 'Via Cavour 12', accommodationPoint: null } })); return true })()`)
    for (const p of ['gratis', 'completa']) {
      const P = p === 'gratis' ? 'sin pase' : 'con pase'
      await pase(p)
      // Con el 1.º cubriendo todo el viaje, el hotel nuevo propone de la mitad al final.
      await poner({ [g.seg]: hotel('Hotel Roma') })
      const prop = JSON.parse(await ev(`(async () => {
        const L = await import('/src/lib/alojamientosDelViaje.ts'); const s = ${R}.getState()
        const lista = L.alojamientosDelViaje(s.route, s.accommodationSelections)
        return JSON.stringify(L.fechasParaUnoNuevo(s.route, lista))
      })()`))
      const mitad = Math.floor(g.noches / 2)
      const esperadaEntrada = JSON.parse(await ev(`(async () => JSON.stringify((await import('/src/lib/dateRange.ts')).addDaysToIso(${JSON.stringify(g.start)}, ${mitad})))()`))
      debe(prop && prop.entrada === esperadaEntrada && prop.salida === g.end, `${NOM}-${P}-p6-mitad-al-final`, `sin noches libres propone ${prop?.entrada} → ${prop?.salida} (mitad: ${esperadaEntrada})`)
      // Con noches libres propone esas.
      await poner({ [g.seg]: hotel('Hotel Roma', { estancia: { entrada: g.start, salida: esperadaEntrada } }) })
      const prop2 = JSON.parse(await ev(`(async () => { const L = await import('/src/lib/alojamientosDelViaje.ts'); const s = ${R}.getState(); return JSON.stringify(L.fechasParaUnoNuevo(s.route, L.alojamientosDelViaje(s.route, s.accommodationSelections))) })()`))
      debe(prop2 && prop2.entrada === esperadaEntrada && prop2.salida === g.end, `${NOM}-${P}-p6-noches-libres`, `con noches libres propone ${prop2?.entrada} → ${prop2?.salida}`)
      // Dos hoteles que se pisan: aviso con [Revisar] y [Ajustar].
      await poner({ [g.seg]: hotel('Hotel Roma'), 'extra:b': hotel('Hotel Termini', { estancia: { entrada: esperadaEntrada, salida: g.end } }) })
      await ev(`(async () => { ${R}.getState().setMode('explore'); return true })()`)
      await a.esp(500)
      await ev(`(async () => { ${R}.getState().setMode('bookings'); return true })()`)
      await a.esp(1800)
      await ev("(async () => { (await import('/src/store/useReservasFocusStore.ts')).useReservasFocusStore.getState().pedir('aloj'); return true })()")
      await a.esp(1500)
      const botones = await todos('[data-alojamiento-aviso="dobles"] button')
      debe(botones.length === 2 && botones[0] === 'Revisar' && botones[1] === 'Ajustar', `${NOM}-${P}-p6-botones`, JSON.stringify(botones))
      await foto(`p6_aviso_ajustar_${p}`)
      await ev("(async () => { (await import('/src/store/useAddFlowStore.ts')).useAddFlowStore.setState({ toast: null }); return true })()")
      await ev("(() => { document.querySelector('[data-alojamiento-aviso-boton=\"Ajustar\"]')?.click(); return true })()")
      await a.esp(900)
      const r6 = JSON.parse(await ev(`(async () => {
        const s = ${R}.getState(); const f = (await import('/src/store/useAddFlowStore.ts')).useAddFlowStore.getState()
        return JSON.stringify({ a: s.accommodationSelections[${JSON.stringify(g.seg)}]?.estancia ?? null, b: s.accommodationSelections['extra:b']?.estancia ?? null, toast: f.toast?.message ?? null, antes: f.toast?.previousBookings?.accommodationSelections?.[${JSON.stringify(g.seg)}]?.estancia ?? null })
      })()`))
      debe(r6.a && r6.a.salida === esperadaEntrada && r6.b?.entrada === esperadaEntrada && r6.b?.salida === g.end, `${NOM}-${P}-p6-ajusta`, `el 1.º acaba cuando empieza el 2.º: ${JSON.stringify(r6.a)} / ${JSON.stringify(r6.b)}`)
      debe(r6.toast === 'Alojamientos ajustados' && r6.antes === null, `${NOM}-${P}-p6-deshacer`, `aviso «${r6.toast}» con [Deshacer] que devuelve las noches de antes (${JSON.stringify(r6.antes)})`)
      debe(!(await hay('[data-alojamiento-aviso="dobles"]')), `${NOM}-${P}-p6-sin-aviso`, 'tras ajustar ya no sale «Tienes dos alojamientos»')
      await foto(`p6_ajustado_${p}`)
    }
  } finally {
    await x.a.cerrar()
  }
}

if (QUE === 'todo' || QUE === 'codigo') parteCodigo()
if (QUE === 'todo' || QUE === 'roma') await parteDestino(false, false)
if (QUE === 'todo' || QUE === 'roma-a-mano') await parteDestino(false, true)
if (QUE === 'todo' || QUE === 'lanza') await parteDestino(true, false)
if (QUE === 'todo' || QUE === 'lanza-a-mano') await parteDestino(true, true)
console.log(`\n${n} comprobaciones · ${fallos.length} fallos`)
for (const f of fallos) console.log(`✗ [${f.regla}] ${f.texto}`)
process.exit(fallos.length ? 1 : 0)

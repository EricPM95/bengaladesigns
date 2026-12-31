// V106c «Añadir otra reserva: coche, trenes y otras». Roma y Lanzarote, con la ruta que hacemos nosotros y con «la hago yo» (ruta a mano).
//   APP_URL=http://localhost:5173 API_URL=http://localhost:8787 node scripts/destino/_conCola.mjs node scripts/destino/pruebaV106c.mjs [pura|roma|lanza]      (sin argumento: todo)
//   CAPTURAS=1 deja las capturas a 390 px en docs/dias/V106c_capturas/. Sin Supabase real. Un solo Chrome cada vez.
import fs from 'node:fs'
import { abrir } from './_montajeV76_b.mjs'

const QUE = process.argv[2] ?? 'todo'
const CAPTURAS = process.env.CAPTURAS === '1'
const DIR = 'docs/dias/V106c_capturas'
if (CAPTURAS) fs.mkdirSync(DIR, { recursive: true })
const fallos = []
let n = 0
const debe = (cond, regla, texto) => {
  n++
  console.log(cond ? '  ok' : '  MAL', regla, String(texto).slice(0, 300))
  if (!cond) fallos.push({ regla, texto })
}
const leer = (p) => fs.readFileSync(p, 'utf8')
const R = "(await import('/src/store/useRouteStore.ts')).useRouteStore"
const VERDE = 'rgb(242, 248, 243)'

function partePura() {
  console.log('1. Código (sin navegador)')
  const reservas = 'src/components/route/reservas/'
  const anadir = leer(reservas + 'AnadirReserva.tsx')
  debe(/reserva=\{null\}/.test(anadir) && !/onQuitar/.test(anadir.replace(/\/\*[\s\S]*?\*\//g, '')) && /anadirCoche/.test(anadir), 'siempre-nueva', 'la hoja de «+ Añadir otra reserva › Coche» va vacía, sin «Quitar» y añade uno nuevo')
  const store = leer('src/store/useRouteStore.ts')
  debe(/otrosCoches: GeneralBooking\[\]/.test(store) && /anadirCoche:/.test(store) && /quitarCocheEn:/.test(store), 'varios-coches', 'el almacén guarda varios coches (otrosCoches, sin migración: va dentro de las reservas del viaje)')
  debe(/otrosCoches/.test(leer('src/lib/tripPersistence.ts')) && /otrosCoches/.test(leer('src/lib/reservasPorDefecto.ts')) && /otrosCoches/.test(leer('src/components/sync/TripSync.tsx')), 'guardado', 'se guarda y se lee con el viaje; un viaje de antes (sin la lista) se lee como un solo coche')
  debe(/guardarYLlevarAlDia/.test(leer(reservas + 'HojaReservaExtra.tsx')) && /guardarYLlevarAlDia/.test(anadir), 'llevar-a-dias', 'tren, bus, ferry, otra y coche llevan a DÍAS al guardar')
  debe(!/supabase/i.test(leer('src/lib/sitioDeLaReserva.ts')) && !/fetch\(/.test(leer('src/lib/sitioDeLaReserva.ts')), 'sin-geocodificar', 'el sitio escrito solo se busca en nuestra lista (sin IA ni geocodificación)')
  debe(fs.readdirSync('supabase/migrations').every((f) => !/V106c|coches/i.test(f)), 'sin-migracion', 'no hace falta ninguna migración')
}

async function parteDestino(lanza, aMano) {
  const NOM = `${lanza ? 'lanza' : 'roma'}${aMano ? '_a_mano' : ''}`
  console.log(`2. En la app · ${NOM}`)
  const x = await abrir(lanza)
  const { a, ev, clicSel, poner, montar, hora, IDA, VUELTA } = x
  const hay = (s) => ev(`Boolean(document.querySelector(${JSON.stringify(s)}))`)
  const t = (s) => ev(`(document.querySelector(${JSON.stringify(s)})?.innerText ?? '').replace(/\\s+/g, ' ').trim()`)
  const cuenta = (s) => ev(`document.querySelectorAll(${JSON.stringify(s)}).length`)
  const foto = async (nombre, sel, bloque = 'center') => {
    if (!CAPTURAS) return
    if (sel) await a.evaluar(`(() => { document.querySelector(${JSON.stringify(sel)})?.scrollIntoView({ block: '${bloque}' }); return true })()`)
    await a.esp(900)
    await a.captura(`${DIR}/${NOM}_${nombre}.png`)
  }
  const estado = () => ev(`(async () => { const s = ${R}.getState(); return { primero: s.rentalVehicleBooking?.provider ?? null, otros: s.otrosCoches.map((c) => c.provider), modo: s.mode, dia: s.activeDayId } })()`)
  const pedir = async (bloque) => {
    await ev(`(await import('/src/store/useReservasFocusStore.ts')).useReservasFocusStore.getState().pedir('${bloque}') ?? true`)
    await a.esp(1500)
  }
  const sitio = lanza ? 'Aeropuerto de Lanzarote' : 'Aeropuerto de Ciampino'
  const primero = { id: 'coche-a', provider: 'Hertz', coche: 'Fiat 500', startDate: IDA, endDate: VUELTA, horaRecogida: '10:00', horaDevolucion: '17:00', lugarRecogida: sitio, lugarDevolucion: sitio, precio: { amount: 120, currency: 'EUR' }, codigo: 'AB12' }
  try {
    await montar({ coche: primero })
    if (aMano) await ev(`(${R}.setState((s) => ({ route: { ...s.route, planMode: 'manual' } })), true)`)
    await ev("(await import('/src/store/useSinPasePrueba.ts')).useSinPasePrueba.getState().poner(true) ?? true")

    /* ── 2. El coche guardado sale en RESERVAS ── */
    await pedir('coche')
    if (lanza) {
      debe(await hay('[data-bloque-coche]'), `${NOM}·bloque-coche`, 'Lanzarote: su bloque «Coche», como ahora')
      await a.esp(500)
      debe((await cuenta('[data-coche-tarjeta]')) === 1, `${NOM}·una-fila`, 'una tarjeta del coche (V113f)')
      await foto('01_bloque_coche_1', '[data-bloque-coche]', 'start')
    } else {
      const bloque = await hay('[data-blk="coche"] [data-cabecera-coche-alquiler]')
      debe(bloque, `${NOM}·bloque-coche`, 'Roma: sale su bloque «Coche de alquiler» (antes no salía en ningún sitio)')
      if (bloque && !(await hay('[data-coche-tarjeta]'))) await clicSel('[data-cabecera-coche-alquiler]')
      await a.esp(700)
      const tarjeta = await ev("(() => { const c = document.querySelector('[data-coche-tarjeta]'); return c ? { estado: c.querySelector('[data-reserva-plegable]')?.getAttribute('data-reserva-plegable'), fondo: getComputedStyle(c).backgroundColor, linea: (c.querySelector('[data-reserva-linea]')?.innerText ?? '').trim(), nombre: (c.querySelector('[data-coche-nombre]')?.innerText ?? '').trim() } : null })()")
      debe(tarjeta && tarjeta.estado === 'cerrada' && /10:00/.test(tarjeta.linea), `${NOM}·tarjeta-cerrada`, JSON.stringify(tarjeta))
      await foto('01_bloque_coche_1', '[data-blk="coche"]', 'start')
    }

    /* ── 1. «+ Añadir otra reserva › Coche» crea SIEMPRE uno nuevo ── */
    await ev("(await import('/src/store/useAnadirReservaStore.ts')).useAnadirReservaStore.getState().abrirMenu() ?? true")
    await a.esp(1100)
    await clicSel('[data-casilla-anadir="coche"]')
    await a.esp(1100)
    const hoja = await ev("(() => ({ titulo: document.querySelector('#hoja-reserva-coche')?.innerText ?? null, quitar: Boolean(document.querySelector('[data-reserva-coche-quitar]')), compania: document.querySelector('[data-reserva-coche-campo=\"lugarRecogida\"]')?.value ?? null }))()")
    debe(hoja.titulo && !hoja.quitar && hoja.compania === '', `${NOM}·hoja-nueva-vacia`, `con un coche ya guardado, la hoja sale vacía y sin «Quitar la reserva»: ${JSON.stringify(hoja)}`)
    await foto('02_hoja_coche_nuevo', null)
    // V114d: «Compañía» vive en el plegable «Más datos» de la hoja (pieza común).
    await clicSel('[data-mas-datos-de="coche"] [data-mas-datos-boton]')
    await a.esp(300)
    await poner('[data-mas-datos-campo="compania"]', 'Sixt')
    await poner('[data-reserva-coche-campo="lugarDevolucion"]', sitio)
    await hora('[data-reserva-coche-hora="horaRecogida"] [data-campo-de-hora]')
    await hora('[data-reserva-coche-hora="horaDevolucion"] [data-campo-de-hora]')
    await poner('[data-reserva-coche-campo="lugarRecogida"]', sitio)
    await a.esp(300)
    await clicSel('[data-reserva-coche-guardar]')
    await a.esp(2200)
    const e1 = await estado()
    debe(e1.primero === 'Hertz' && e1.otros.length === 1 && e1.otros[0] === 'Sixt', `${NOM}·dos-coches`, `el primero se queda y el nuevo va aparte: ${JSON.stringify(e1)}`)

    /* ── 3. (V129e §5) Desde RESERVAS se guarda y se queda en RESERVAS, sin aviso de «colocado» ── */
    debe(e1.modo === 'bookings', `${NOM}·se-queda-en-reservas`, `modo ${e1.modo}, día ${e1.dia}`)
    const aviso = await ev("(() => [...document.querySelectorAll('p, span')].map((e) => e.textContent.trim()).find((s) => /colocad/i.test(s)) ?? null)()")
    debe(aviso === null, `${NOM}·sin-aviso-colocado`, JSON.stringify(aviso))
    if (!lanza) {
      // (V129e §5) Ya no se salta a DÍAS al guardar: se abre aquí el día de recogida.
      await ev(`(async () => { const s = ${R}.getState(); const r = s.route; const n = Math.round((Date.parse('${IDA}T12:00:00Z') - Date.parse(r.answers.dateRange.start + 'T12:00:00Z')) / 86400000); s.setMode('days'); s.setActiveDayId(r.days[n].id); return true })()`)
      await a.esp(1800)
      const marca = await ev("(() => ({ n: document.querySelectorAll('[data-coche-evento=\"recoge\"]').length, marcada: Boolean(document.querySelector('[data-parada-marcada]')) }))()")
      debe(marca.n === 2, `${NOM}·dias-recoge-2`, `el día de recogida enseña «Recoges el coche» de los dos coches (${marca.n})`)
      await foto('03_dias_recoge_y_aviso', '[data-coche-evento="recoge"]')
    } else await foto('03_dias_aviso', null)
    // (V123c) Añadir no lleva [Deshacer]: el coche nuevo se quita como con su papelera.
    await ev(`(${R}.getState().quitarCocheEn(1), true)`)
    await a.esp(900)
    const e2 = await estado()
    debe(e2.primero === 'Hertz' && e2.otros.length === 0, `${NOM}·quitar`, `la papelera quita el coche nuevo: ${JSON.stringify(e2)}`)
    // Se vuelve a añadir (ya sin la hoja) con un precio, para ver los dos en RESERVAS y en el presupuesto.
    await ev(`(${R}.getState().anadirCoche({ provider: 'Sixt', coche: 'VW Polo', startDate: '${IDA}', endDate: '${VUELTA}', horaRecogida: '12:00', horaDevolucion: '19:00', lugarRecogida: '${sitio}', lugarDevolucion: '${sitio}', precio: { amount: 80, currency: 'EUR' }, codigo: null }), true)`)

    /* ── 2. Dos coches en RESERVAS ── */
    await ev(`(${R}.getState().setMode('bookings'), true)`)
    await a.esp(1200)
    await pedir('coche')
    if (lanza) {
      await a.esp(500)
      debe((await cuenta('[data-coche-tarjeta]')) === 2, `${NOM}·dos-filas`, 'Lanzarote: las dos reservas en su bloque, cada una con su tarjeta, su lápiz y su papelera')
      await foto('04_bloque_coche_2', '[data-bloque-coche]', 'start')
    } else {
      if (!(await hay('[data-coche-tarjeta]'))) await clicSel('[data-cabecera-coche-alquiler]')
      await a.esp(600)
      const fondos = await ev("[...document.querySelectorAll('[data-coche-tarjeta]')].map((c) => getComputedStyle(c).backgroundColor)")
      debe(fondos.length === 2, `${NOM}·dos-tarjetas`, `Roma: dos tarjetas del coche (V113f: como la del alojamiento) (${fondos.length})`)
      await clicSel('[data-coche-tarjeta="2"] [data-reserva-flecha]')
      await a.esp(500)
      const abierta = await t('[data-coche-tarjeta="2"] [data-reserva-abierta]')
      // V113v: las horas van en la tarjeta (bajo las fechas), la lista no las repite; V113p: sin el rótulo «Tu reserva».
      const tarjeta2 = await t('[data-coche-tarjeta="2"]')
      debe(/DEVOLUCIÓN/i.test(abierta) && /RECOGIDA/i.test(abierta) && /Añade tu reserva/i.test(abierta) && /12:00/.test(tarjeta2), `${NOM}·abierta`, abierta)
      await foto('04_bloque_coche_2', '[data-blk="coche"]', 'start')
    }

    /* ── 5. El precio cuenta en el presupuesto ── */
    const pres = await ev(`(async () => { const p = await import('/src/lib/precioVuela.ts'); const m = await import('/src/lib/presupuesto.ts'); const s = ${R}.getState(); const r = m.construirPresupuesto(p.entradaDeEstado(s, true, 'EUR')); const txt = JSON.stringify(r); return { ids: [...txt.matchAll(/"id":"(coche[^"]*)"/g)].map((q) => q[1]), n120: /"amount":120/.test(txt), n80: /"amount":80/.test(txt) } })()`)
    debe(pres.ids.includes('coche') && pres.ids.some((x) => x.startsWith('coche:')) /* V113z: clave coche:<id> */ && pres.n120 && pres.n80, `${NOM}·presupuesto`, JSON.stringify(pres))

    /* ── 2. DÍAS: recogida y devolución en un destino sin coche ── */
    const dias = await ev(`(async () => { const r = ${R}.getState().route; const d = (iso) => { const ini = r.answers.dateRange.start; const n = Math.round((Date.parse(iso + 'T12:00:00Z') - Date.parse(ini + 'T12:00:00Z')) / 86400000); return r.days[n]?.id ?? null }; return { ida: d('${IDA}'), vuelta: d('${VUELTA}'), medio: r.days[1].id } })()`)
    const abrirDia = async (id) => {
      await ev(`(${R}.getState().setActiveDayId(null), ${R}.getState().setMode('days'), true)`)
      await a.esp(900)
      await ev(`(${R}.getState().setActiveDayId(${JSON.stringify(id)}), true)`)
      await a.esp(2600)
    }
    if (aMano) {
      // «La hago yo»: el día de recogida sin paradas (página en blanco).
      await ev(`(${R}.setState((s) => ({ route: { ...s.route, days: s.route.days.map((d) => (d.id === ${JSON.stringify(dias.medio)} ? { ...d, stops: [], dayType: 'manual' } : d)) } })), true)`)
    }
    await abrirDia(dias.ida)
    if (!lanza) {
      const recoge = await ev("[...document.querySelectorAll('[data-coche-evento=\"recoge\"] [data-coche-evento-titulo]')].map((e) => e.innerText.replace(/\\s+/g, ' ').trim())")
      debe(recoge.includes(`Recoges el coche · ${sitio} · 10:00`) && recoge.includes(`Recoges el coche · ${sitio} · 12:00`), `${NOM}·dias-recoges`, JSON.stringify(recoge))
      await foto('05_dias_recogida', '[data-coche-evento="recoge"]')
      const ruta = await ev(`(async () => ${R}.getState().route.days.every((d) => !d.coche?.activo))()`)
      debe(ruta, `${NOM}·la-ruta-no-pasa-a-coche`, 'ningún día pasa a ir en coche')
      if (dias.vuelta) {
        await abrirDia(dias.vuelta)
        const devuelve = await ev("[...document.querySelectorAll('[data-coche-evento=\"devuelve\"] [data-coche-evento-titulo]')].map((e) => e.innerText.replace(/\\s+/g, ' ').trim())")
        debe(devuelve.includes(`Devuelves el coche · ${sitio} · antes de las 17:00`), `${NOM}·dias-devuelves`, JSON.stringify(devuelve))
        await foto('06_dias_devolucion', '[data-coche-evento="devuelve"]')
      }
    } else {
      debe((await cuenta('[data-coche-evento="recoge"]')) === 1, `${NOM}·dias-solo-los-de-mas`, 'Lanzarote: el primer coche sigue en la llegada y la vuelta; solo sale la recogida del segundo')
      await foto('05_dias_recogida_segundo', '[data-coche-evento="recoge"]')
    }

    /* ── 3 y 4. Un tren: a DÍAS y los trayectos de antes y de después ── */
    // Con un día de varias paradas: el tren entre la 2.ª y la 3.ª.
    if (!aMano) {
      const info = await ev(`(async () => { const r = ${R}.getState().route; const d = r.days.find((q) => !q.isReturnLeg && q.dayNumber > 1 && q.stops.filter((s) => !s.isBreak && !s.isFreeTime && s.coordinates && (s.coordinates.lat || s.coordinates.lng)).length >= 3); if (!d) return null; const v = d.stops.filter((s) => !s.isBreak && !s.isFreeTime); return { id: d.id, n: d.dayNumber, hora: v[2].time, prev: v[1].name, sig: v[2].name } })()`)
      debe(Boolean(info), `${NOM}·dia-con-paradas`, JSON.stringify(info))
      if (info) {
        const iso = await ev(`(async () => { const r = ${R}.getState().route; const d = new Date(r.answers.dateRange.start + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + ${info.n} - 1); return d.toISOString().slice(0, 10) })()`)
        const tren = (id, origen, destino) => `{ id: '${id}', kind: 'tren', refId: '${id}', name: 'Tren a ${destino}', placeNames: [], dateIso: '${iso}', dayNumber: null, time: '${info.hora}', returnTime: null, origen: '${origen}', destinoDeViaje: '${destino}', noMueve: true }`
        // a) sitios que NO están en nuestra lista: solo «+ Añadir», sin minutos ni km
        await ev(`(${R}.setState((s) => ({ reservations: [${tren('res-t1', 'Aeropuerto', 'Florencia SMN')}] })), true)`)
        await abrirDia(info.id)
        const huecos = () => ev("[...document.querySelectorAll('[data-hueco-de-reserva]')].map((h) => h.innerText.replace(/\\s+/g, ' ').trim())")
        const h1 = await huecos()
        debe(h1.length >= 1 && h1.every((s) => s === '+ Añadir') && !(await t('[data-hueco-de-reserva]')).match(/min|km/), `${NOM}·huecos-solo-anadir`, `huecos alrededor del tren (sitios que no están en nuestra lista): ${JSON.stringify(h1)}`)
        const tarjetaTren = await hay('[data-hoy-reserva-extra="tren"]')
        debe(tarjetaTren, `${NOM}·tren-en-su-sitio`, 'el tren sale en su día, a su hora')
        await foto('07_dias_tren_solo_anadir', '[data-hoy-reserva-extra="tren"]')
        // b) sitios de NUESTRA lista: «Termini» (sale) y «Aeropuerto de Ciampino» (llega): se calcula el trayecto
        if (!lanza) {
          await ev(`(${R}.setState((s) => ({ reservations: [${tren('res-t2', 'Termini', 'Aeropuerto de Ciampino')}] })), true)`)
          await abrirDia(info.id)
          await a.esp(2500)
          const h2 = await huecos()
          debe(h2.length >= 1 && h2.some((s) => /\d+ min/.test(s)), `${NOM}·huecos-con-trayecto`, `«Termini» y «Ciampino» sí están en nuestra lista: ${JSON.stringify(h2)}`)
          await ev(`(${R}.setState((s) => ({ reservations: [${tren('res-t3', 'Aeropuerto', 'Termini')}] })), true)`)
          await abrirDia(info.id)
          await a.esp(1500)
          const h3 = await huecos()
          debe(h3.some((s) => s === '+ Añadir') && h3.some((s) => /\d+ min/.test(s)) , `${NOM}·aeropuerto-solo-no`, `«Aeropuerto» a secas no (solo «+ Añadir» delante) y «Termini» sí (detrás): ${JSON.stringify(h3)}`)
          await foto('08_dias_tren_con_trayecto', '[data-hoy-reserva-extra="tren"]')
        }
        // c) guardar un tren con la hoja: a DÍAS, con «Tren colocado a las 8:30» (V123c: sin [Deshacer])
        await ev(`(${R}.setState((s) => ({ reservations: [] })), ${R}.getState().setMode('bookings'), true)`)
        await a.esp(900)
        await ev("(await import('/src/store/useAnadirReservaStore.ts')).useAnadirReservaStore.getState().abrirFormulario('tren') ?? true")
        await a.esp(1300)
        await poner('[data-extra-campo="origen"]', 'Roma Termini')
        await poner('[data-extra-campo="destino"]', 'Florencia SMN')
        await clicSel(`[data-dia-cuadrado="${info.id}"]`)
        await a.esp(300)
        await x.hora('[data-extra-hora] [data-campo-de-hora]')
        await foto('09_hoja_tren', null)
        await clicSel('[data-guardar-extra="tren"]')
        await a.esp(1200)
        await ev("(() => { [...document.querySelectorAll('button')].find((b) => /^Guardarla igualmente/.test(b.textContent.trim()))?.click(); return true })()")
        await a.esp(900) // (V123c) sin [Deshacer] el aviso dura 3 s
        const e3 = await estado()
        const av2 = await ev("(() => ({ aviso: [...document.querySelectorAll('p, span')].map((e) => e.textContent.trim()).find((s) => /colocad/i.test(s)) ?? null }))()")
        await ev(`(${R}.getState().setMode('days'), ${R}.getState().setActiveDayId('${info.id}'), true)`)
        await a.esp(1800)
        const hayTren = await ev("Boolean(document.querySelector('[data-hoy-reserva-extra=\"tren\"]'))")
        debe(e3.modo === 'bookings' && av2.aviso === null && hayTren, `${NOM}·tren-en-su-dia`, `${JSON.stringify(e3)} ${JSON.stringify(av2)} tren ${hayTren}`)
        await foto('10_dias_tren_colocado', null)
      }
    } else {
      // La ruta a mano: el tren en un día sin paradas, con su aviso y a su hora; sin trayectos alrededor.
      await ev(`(${R}.getState().setMode('bookings'), true)`)
      await a.esp(800)
      await ev("(await import('/src/store/useAnadirReservaStore.ts')).useAnadirReservaStore.getState().abrirFormulario('tren') ?? true")
      await a.esp(1300)
      await poner('[data-extra-campo="origen"]', 'Roma Termini')
      await poner('[data-extra-campo="destino"]', 'Florencia SMN')
      await clicSel(`[data-dia-cuadrado="${dias.medio}"]`)
      await a.esp(300)
      await x.hora('[data-extra-hora] [data-campo-de-hora]')
        await clicSel('[data-guardar-extra="tren"]')
      await a.esp(1200)
      await ev("(() => { [...document.querySelectorAll('button')].find((b) => /^Guardarla igualmente/.test(b.textContent.trim()))?.click(); return true })()")
      await a.esp(900) // (V123c) sin [Deshacer] el aviso dura 3 s
      const e3 = await estado()
      const av2 = await ev("(() => ({ aviso: [...document.querySelectorAll('p, span')].map((e) => e.textContent.trim()).find((s) => /colocad/i.test(s)) ?? null }))()")
      await ev(`(${R}.getState().setMode('days'), ${R}.getState().setActiveDayId('${dias.medio}'), true)`)
      await a.esp(1800)
      const hayTren = await ev("Boolean(document.querySelector('[data-hoy-reserva-extra=\"tren\"]'))")
      debe(e3.modo === 'bookings' && av2.aviso === null && hayTren, `${NOM}·tren-en-su-dia`, `${JSON.stringify(e3)} ${JSON.stringify(av2)} tren ${hayTren}`)
      await foto('10_dias_tren_colocado', null)
    }
  } finally {
    await a.cerrar()
  }
}

if (QUE === 'todo' || QUE === 'pura') partePura()
if (QUE === 'todo' || QUE === 'roma') {
  await parteDestino(false, false)
  await parteDestino(false, true)
}
if (QUE === 'todo' || QUE === 'lanza') {
  await parteDestino(true, false)
  await parteDestino(true, true)
}
console.log(`\npruebaV106c: ${n - fallos.length}/${n} comprobaciones, ${fallos.length} fallos`)
for (const f of fallos) console.log(' -', f.regla, String(f.texto).slice(0, 240))
process.exit(fallos.length ? 1 : 0)

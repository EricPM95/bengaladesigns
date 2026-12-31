// V113d: los billetes — la fila de abajo a la mitad, «Datos del …» en todos, el alojamiento con su línea de puntos y como mucho 4 lunas, la entrada de la ficha = el billete de RESERVAS (cerrado, fila fina) y el nombre corto.
//   APP_URL=http://localhost:5173 node scripts/destino/pruebaV113d.mjs [codigo|roma|roma-a-mano|lanza|lanza-a-mano]
//   CAPTURAS=1 deja capturas a 390 y 360 px en docs/dias/V113d_capturas/. Sin Supabase real. Un solo navegador cada vez, que se cierra.
import { quitada } from './_quitadas.mjs'
import fs from 'node:fs'
import { abrir, R, B, QR_NEGRO } from './_montajeV76_b.mjs'

const QUE = process.argv[2] ?? 'todo'
const CAPTURAS = process.env.CAPTURAS === '1'
const DIR = 'docs/dias/V113d_capturas'
if (CAPTURAS) fs.mkdirSync(DIR, { recursive: true })
const fallos = []
let n = 0
const debe = (cond, regla, texto) => {
  if (quitada(import.meta.url, regla, texto)) return
  n++
  console.log(cond ? '  ok' : '  MAL', regla, String(texto).slice(0, 300))
  if (!cond) fallos.push({ regla, texto })
}
const leer = (p) => fs.readFileSync(p, 'utf8')

function parteCodigo() {
  console.log('1. Código')
  const b = leer('src/components/route/reservas/BilleteMarmol.tsx')
  debe(/py-1\.5 text-left/.test(b) && /h-6 w-6/.test(b), 'fila-mitad', 'la fila que se despliega es fina (py-1.5, flecha de 24 px)')
  const p = leer('src/components/route/reservas/ReservaPlegable.tsx')
  debe(/Math\.min\(noches, 4\)/.test(p) && /noches - 4/.test(p), 'cuatro-lunas', 'como mucho 4 lunas y «+N»')
  debe(/FilaQueDespliega/.test(p.split('if (lunas)')[1] ?? '') && /LINEA_PUNTOS/.test(p.split('if (lunas)')[1] ?? ''), 'aloj-fila', 'el alojamiento usa la misma fila con la línea de puntos')
  debe(/Datos del alojamiento/.test(leer('src/components/route/reservas/AlojamientoReservas.tsx')), 'aloj-texto', '«Datos del alojamiento»')
  debe(/Datos de la entrada/.test(leer('src/components/route/reservas/EntradaConBillete.tsx')), 'entrada-texto', '«Datos de la entrada»')
  const c = leer('src/components/route/reservas/CajasEntrada.tsx')
  debe(/ReservaPlegable/.test(c) && !/data-tu-entrada-muesca/.test(c), 'ficha-es-billete', 'la entrada de la ficha usa la pieza del billete (sin su propia muesca)')
  debe(/comoTitulo/.test(leer('src/components/route/reservas/EntradasYFreeTour.tsx')), 'nombre-corto', 'el billete de RESERVAS usa el nombre corto')
}

async function parteDestino(lanza, aMano, pases) {
  const NOM = `${lanza ? 'lanza' : 'roma'}${aMano ? '-a-mano' : ''}`
  console.log(`2. En la app · ${NOM}`)
  const x = await abrir(lanza)
  const { a, ev, montar, clicSel } = x
  const hay = (s) => ev(`Boolean(document.querySelector(${JSON.stringify(s)}))`)
  const cuantos = (s) => ev(`document.querySelectorAll(${JSON.stringify(s)}).length`)
  const texto = (s) => ev(`(document.querySelector(${JSON.stringify(s)})?.innerText ?? '').replace(/\\s+/g, ' ').trim()`)
  const alto = (s) => ev(`Math.round(document.querySelector(${JSON.stringify(s)})?.getBoundingClientRect().height ?? -1)`)
  const foto = async (nombre, ancho = 390) => {
    if (!CAPTURAS) return
    if (ancho !== 390) await a.cdp('Emulation.setDeviceMetricsOverride', { width: ancho, height: 760, deviceScaleFactor: 1, mobile: true })
    await a.esp(500)
    await a.captura(`${DIR}/${NOM}_${nombre}${ancho !== 390 ? `_${ancho}` : ''}.jpg`)
    if (ancho !== 390) await a.cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true })
  }
  const pedir = async (bloque) => {
    await ev(`(${R}.getState().setMode('bookings'), true)`)
    await a.esp(500)
    await ev(`(await import('/src/store/useReservasFocusStore.ts')).useReservasFocusStore.getState().pedir('${bloque}') ?? true`)
    await a.esp(1600)
  }
  const cerrarHoja = async () => {
    await ev("(() => { [...document.querySelectorAll('[role=dialog] [data-cruz-de-hoja]')].pop()?.click(); return true })()")
    await a.esp(900)
  }
  const pulsar = async (sel) => {
    await ev(`(() => { document.querySelector(${JSON.stringify(sel)})?.click(); return true })()`)
    await a.esp(700)
  }
  const nombreSitio = lanza ? 'Timanfaya' : 'Coliseo'
  const REF = lanza ? 'Montañas del Fuego (Timanfaya)' : 'Coliseo, Foro y Palatino'
  const LUG = lanza ? ['Montañas del Fuego (Timanfaya)'] : ['Coliseo', 'Foro Romano y Palatino']
  const aMano_ = async () => {
    if (aMano) await ev(`${R}.setState((q) => ({ route: { ...q.route, days: q.route.days.map((z) => ({ ...z, dayType: 'manual' })) } }))`)
  }
  const ponerEntrada = (conQr) =>
    ev(`(async () => {
      const st = ${R}
      const r = st.getState().route
      const re = new RegExp(${JSON.stringify(nombreSitio)}, 'i')
      const d = r.days.find((q) => !q.isReturnLeg && q.stops?.some((p) => re.test(p.name) && !/noche/i.test(p.name)))
      const bk = await import('/src/lib/bookings.ts')
      st.setState({ reservations: [] })
      st.getState().addReservation({ id: 'res-v113d', kind: 'entrada', refId: ${JSON.stringify(REF)}, name: ${JSON.stringify(REF)}, placeNames: ${JSON.stringify(LUG)}, dateIso: bk.dateOfDay(r, d), dayNumber: null, time: '09:00', precio: { amount: 25, currency: 'EUR' }, paraQuien: null }, null, null)
      const tid = (await import('/src/store/useSyncStore.ts')).useSyncStore.getState().activeTripId ?? null
      if (${conQr ? 'true' : 'false'}) (${B}).getState().ponerEntrada(tid, ${JSON.stringify(REF)}, { personas: null, localizador: 'ABC123', codigo: { texto: 'M1', formato: 'qr', imagen: null, dibujo: ${JSON.stringify(QR_NEGRO)} }, dueno: null })
      return true })()`)
  const nochesDe = (n) =>
    ev(`(async () => { const st = ${R}; const r = st.getState().route; const m = await import('/src/lib/dateRange.ts'); const t = await import('/src/lib/tuAlojamiento.ts'); const seg = t.estanciasDelViaje(r)[0]
      const ini = r.answers.dateRange.start; const fin = m.addDaysToIso(ini, ${n})
      st.setState((q) => ({ route: { ...q.route, answers: { ...q.route.answers, dateRange: { ...q.route.answers.dateRange, end: fin } } }, accommodationSelections: { [seg.segmentDayId]: { name: 'Hotel A', precio: null, estancia: { entrada: ini, salida: fin } } } }))
      return true })()`)
  try {
    for (const pase of pases) {
      const P = pase === 'gratis' ? 'sin-pase' : 'con-pase'
      const version = () => ev(`(sessionStorage.setItem('trazo:version', ${JSON.stringify(pase)}), true)`)
      // ── A. Vuelo: la fila mide la mitad
      await montar({ modo: 'bookings' })
      await aMano_()
      await version()
      await pedir('llegada')
      await cerrarHoja()
      const V = '[data-billete-marmol="vuelo-arrival"]'
      const hv = await alto(`${V} [data-fila-despliega]`)
      debe(hv > 0 && hv <= 38, `${NOM}-${P}-vuelo-fila-fina`, `la fila del vuelo mide ${hv} px (antes 56)`)
      debe(/^Datos del vuelo$/.test(await texto(`${V} [data-billete-abajo]`)), `${NOM}-${P}-vuelo-texto`, await texto(`${V} [data-billete-abajo]`))
      await foto(`${P}_vuelo`)
      await foto(`${P}_vuelo`, 360)
      // ── B. Alojamiento: 3 y 8 noches
      for (const nn of [3, 8]) {
        await montar({ modo: 'bookings' })
        await aMano_()
        await version()
        await nochesDe(nn)
        await pedir('aloj')
        const lunas = await cuantos('[data-lunas] svg')
        const mas = await texto('[data-lunas-mas]')
        const esperadas = Math.min(nn, 4)
        debe(lunas === esperadas, `${NOM}-${P}-aloj-${nn}-lunas`, `${nn} noches = ${lunas} lunas (esperadas ${esperadas})`)
        debe(nn > 4 ? mas === `+${nn - 4}` : mas === '', `${NOM}-${P}-aloj-${nn}-mas`, `«+N»: «${mas}»`)
        debe(/Datos del alojamiento/.test(await texto('[data-alojamiento-fila]')) && !/Dirección, horarios/.test(await texto('[data-tarjeta-crema="aloj"]')), `${NOM}-${P}-aloj-${nn}-texto`, await texto('[data-alojamiento-fila]'))
        debe(await hay('[data-alojamiento-fila] [aria-hidden="true"]'), `${NOM}-${P}-aloj-${nn}-linea`, 'lleva la línea de puntos encima de la fila')
        const ha = await alto('[data-alojamiento-fila] [data-fila-despliega]')
        debe(ha > 0 && ha <= 38, `${NOM}-${P}-aloj-${nn}-fila-fina`, `la fila mide ${ha} px`)
        await foto(`${P}_alojamiento_${nn}_noches`)
        if (nn === 3) await foto(`${P}_alojamiento_${nn}_noches`, 360)
        await pulsar('[data-alojamiento-fila] [data-fila-despliega]')
        debe(await hay('[data-reserva-abierta="aloj"]'), `${NOM}-${P}-aloj-${nn}-abre`, 'tocar la fila abre el alojamiento')
      }
      // ── C. Entrada en RESERVAS y en la ficha
      for (const conQr of [false, true]) {
        const Q = conQr ? 'con-qr' : 'sin-qr'
        await montar({ modo: 'bookings' })
        await aMano_()
        await version()
        await ponerEntrada(conQr)
        await a.esp(1500)
        await pedir('entradas')
        const EB = '[data-billete-marmol="entrada"]'
        const fila = await texto(`${EB} [data-fila-despliega]`)
        debe(fila === 'Datos de la entrada' || (conQr && /^(✓ )?Tu entrada · /.test(fila)), `${NOM}-${P}-entrada-${Q}-texto`, `«${fila}» (V113p: con el documento subido la fila dice «✓ Tu entrada · …»)`)
        const he = await alto(`${EB} [data-fila-despliega]`)
        debe(he > 0 && he <= 38, `${NOM}-${P}-entrada-${Q}-fila-fina`, `la fila mide ${he} px`)
        const nom = await texto(`${EB} [data-entrada-nombre]`)
        debe(lanza ? nom === 'Timanfaya' : nom === 'Coliseo', `${NOM}-${P}-entrada-${Q}-nombre-corto`, `el billete dice «${nom}»`)
        await foto(`${P}_entrada_${Q}_reservas`)
        // la ficha del sitio, pestaña Entradas
        const titulo = lanza ? 'Timanfaya' : 'Coliseo'
        await ev(`(async () => { const s = ${R}.getState(); const re = new RegExp(${JSON.stringify(nombreSitio)}, 'i'); const d = s.route.days.find((q) => !q.isReturnLeg && q.stops?.some((p) => re.test(p.name) && !/noche/i.test(p.name))); s.setActiveDayId(d.id); s.setMode('days'); return true })()`)
        await a.esp(2500)
        await ev(`(async () => { const t = Array.from(document.querySelectorAll('span.font-display')).find((e) => e.textContent.startsWith(${JSON.stringify(lanza ? 'Montañas del Fuego' : 'Coliseo')}) || e.textContent === ${JSON.stringify(titulo)}); t?.click(); return true })()`)
        let abierta = false
        for (let i = 0; i < 40 && !abierta; i++) {
          await a.esp(500)
          abierta = await hay('[data-ficha-panel] [data-ficha-cuerpo]')
        }
        debe(abierta, `${NOM}-${P}-ficha-${Q}-abre`, 'la ficha se abre')
        await ev(`(async () => { const b = [...document.querySelectorAll('[data-ficha-pestanas] button')].find((e) => e.textContent.startsWith('Entradas')); b?.click(); return Boolean(b) })()`)
        await a.esp(2200)
        const F = '[data-ficha-panel] [data-ficha-seccion="tu-entrada"]'
        debe(await hay(`${F} [data-billete-marmol]`), `${NOM}-${P}-ficha-${Q}-es-billete`, 'la entrada de la ficha es el billete de RESERVAS')
        debe(!(await hay(`${F} [data-seccion-datos]`)), `${NOM}-${P}-ficha-${Q}-cerrada`, 'sale CERRADA')
        debe((await texto(`${F} [data-fila-despliega]`)) === 'Datos de la entrada', `${NOM}-${P}-ficha-${Q}-fila`, await texto(`${F} [data-fila-despliega]`))
        const hf = await alto(`${F} [data-fila-despliega]`)
        debe(hf > 0 && hf <= 38, `${NOM}-${P}-ficha-${Q}-fila-fina`, `la fila mide ${hf} px`)
        const nf = await texto(`${F} [data-tu-nombre]`)
        debe(lanza ? nf === 'Timanfaya' : nf === 'Coliseo', `${NOM}-${P}-ficha-${Q}-nombre`, `la ficha dice «${nf}»`)
        debe((await cuantos('[data-ficha-panel] [data-entrada-ficha]')) > 0 && /Otras formas de visitarlo/.test(await texto('[data-ficha-panel] [data-otras-formas]')), `${NOM}-${P}-ficha-${Q}-otras`, 'debajo, «Otras formas de visitarlo»')
        await foto(`${P}_ficha_${Q}_cerrada`)
        // El icono del documento de arriba funciona con la entrada CERRADA (sin QR: la hoja de subir o el aviso del pase; con QR: el código en grande).
        await pulsar(`${F} [data-icono-documento]`)
        debe((await hay('[role=dialog]')) || (await hay('[data-billete-pantalla-completa]')), `${NOM}-${P}-ficha-${Q}-icono-cerrada`, 'el icono del documento abre algo con el billete cerrado')
        await ev("(() => { [...document.querySelectorAll('[role=dialog] [data-cruz-de-hoja]')].pop()?.click(); document.querySelector('[data-billete-cerrar]')?.click(); return true })()")
        await a.esp(700)
        await pulsar(`${F} [data-fila-despliega]`)
        debe(await hay(`${F} [data-datos-ficha]`), `${NOM}-${P}-ficha-${Q}-abre-datos`, 'abierta: los datos de la entrada')
        // (V113p, como RESERVAS) Con un solo documento no hay bloque oscuro ni [Ampliar]: lo abre el QR dorado de arriba.
        if (conQr) debe(!(await hay(`${F} [data-bloque-codigo]`)) && (await hay(`${F} [data-icono-documento="si"]`)), `${NOM}-${P}-ficha-${Q}-codigo`, 'con QR: el QR dorado arriba y sin bloque del código')
        else debe(await hay(`${F} [data-ver-entrada] button`), `${NOM}-${P}-ficha-${Q}-boton`, 'sin QR: [Añade tu entrada]')
        await foto(`${P}_ficha_${Q}_abierta`)
        await foto(`${P}_ficha_${Q}_cerrada`, 360)
        await clicSel('[data-flecha-volver="ficha"]')
        await a.esp(500)
      }
    }
  } finally {
    a.cerrar()
  }
}

if (QUE === 'todo' || QUE === 'codigo') parteCodigo()
if (QUE === 'todo' || QUE === 'roma') await parteDestino(false, false, ['gratis', 'completa'])
if (QUE === 'todo' || QUE === 'roma-a-mano') await parteDestino(false, true, ['completa'])
if (QUE === 'todo' || QUE === 'lanza') await parteDestino(true, false, ['gratis', 'completa'])
if (QUE === 'todo' || QUE === 'lanza-a-mano') await parteDestino(true, true, ['completa'])
console.log(`\npruebaV113d: ${n} comprobaciones · ${fallos.length} fallos`)
for (const f of fallos) console.log(' -', f.regla, f.texto)
process.exit(fallos.length ? 1 : 0)

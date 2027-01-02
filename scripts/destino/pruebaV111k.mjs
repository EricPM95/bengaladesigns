// V111k: el billete como en Design. Mordiscos = HUECOS recortados con máscara (no bolas), el billete se ve CERRADO y se abre con su fila («Datos del vuelo», «Datos de la entrada»),
// cerrado acaba justo tras la fila, abierto un solo título, ancho en DÍAS = el de las paradas, ciudades cortas en una línea. Roma y Lanzarote; «nuestra ruta» y «la hago yo»; con y sin pase.
//   APP_URL=http://localhost:5173 node scripts/destino/pruebaV111k.mjs [codigo|roma|roma-a-mano|lanza|lanza-a-mano]
//   CAPTURAS=1 deja capturas a 390 px (y a 360 px, el iPhone pequeño) en docs/dias/V111k_capturas/. Sin Supabase real. Un solo navegador cada vez, que se cierra.
import fs from 'node:fs'
import { abrir, R, B, QR_NEGRO } from './_montajeV76_b.mjs'

const QUE = process.argv[2] ?? 'todo'
const CAPTURAS = process.env.CAPTURAS === '1'
const DIR = 'docs/dias/V111k_capturas'
if (CAPTURAS) fs.mkdirSync(DIR, { recursive: true })
const fallos = []
const debe = (cond, regla, texto) => {
  console.log(cond ? '  ok' : '  MAL', regla, String(texto).slice(0, 300))
  if (!cond) fallos.push({ regla, texto })
}
const leer = (p) => fs.readFileSync(p, 'utf8')

function parteCodigo() {
  console.log('1. Código')
  const b = leer('src/components/route/reservas/BilleteMarmol.tsx')
  debe(/maskImage/.test(b) && /radial-gradient/.test(b) && /maskComposite/.test(b), 'mascara', 'el billete se recorta con máscara (huecos de verdad)')
  debe(!/MORDISCO/.test(b) && !/rounded-full/.test(b.split('export function FilaQueDespliega')[0]), 'sin-bolas', 'ya no hay círculos de color puestos encima del borde')
  debe(/accion/.test(b) && /py-1\.5 text-left/.test(b), 'fila-fina', 'la fila que se despliega es fina y admite el lápiz de los datos')
  const t = leer('src/components/route/reservas/TarjetaBillete.tsx')
  debe(/useState\(false\)/.test(t) && /Datos del \$\{palabraDatos\}|Datos del \{palabraDatos\}/.test(t), 'vuelo-cerrado', 'el vuelo directo empieza cerrado con su fila «Datos del vuelo»')
  const d = leer('src/components/route/dayDetail/DayDetailPanel.tsx')
  debe(/data-billete-ancho-dias/.test(d) && /ANCHO_DE_LAS_PARADAS/.test(d), 'ancho-dias', 'el billete de DÍAS usa el ancho de las paradas')
  debe(/ladoCortoDeBillete/.test(t) && /ladoCortoDeBillete/.test(leer('src/components/route/reservas/TarjetaVueloConEscalas.tsx')), 'ciudades-cortas', 'los dos billetes de vuelo usan las ciudades cortas')
}

async function parteDestino(lanza, aMano, pases) {
  const NOM = `${lanza ? 'lanza' : 'roma'}${aMano ? '-a-mano' : ''}`
  console.log(`2. En la app · ${NOM}`)
  const x = await abrir(lanza)
  const { a, ev, montar, abrirLlegadaYVuelta } = x
  const hay = (s) => ev(`Boolean(document.querySelector(${JSON.stringify(s)}))`)
  const cuantos = (s) => ev(`document.querySelectorAll(${JSON.stringify(s)}).length`)
  const texto = (s) => ev(`(document.querySelector(${JSON.stringify(s)})?.innerText ?? '').replace(/\\s+/g, ' ').trim()`)
  const foto = async (nombre, ancho = 390) => {
    if (!CAPTURAS) return
    if (ancho !== 390) await a.cdp('Emulation.setDeviceMetricsOverride', { width: ancho, height: 760, deviceScaleFactor: 1, mobile: true })
    await a.esp(500)
    await a.captura(`${DIR}/${NOM}_${nombre}${ancho !== 390 ? `_${ancho}` : ''}.jpg`)
    if (ancho !== 390) await a.cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true })
  }
  const pedir = async (bloque) => {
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
  /** Lo que se mira en cada billete: máscara con huecos, ninguna bola, y cuánto mide lo de debajo de la línea de puntos. */
  const forma = (sel) =>
    ev(`(() => {
      const b = document.querySelector(${JSON.stringify(sel)}); if (!b) return null
      const arriba = b.querySelector('[data-billete-arriba]'); const pie = b.querySelector('[data-billete-pie-pieza]')
      const m = (e) => { if (!e) return ''; const c = getComputedStyle(e); return c.maskImage && c.maskImage !== 'none' ? c.maskImage : (c.webkitMaskImage && c.webkitMaskImage !== 'none' ? c.webkitMaskImage : '') }
      const huecos = (m(arriba).match(/radial-gradient/g) ?? []).length + (m(pie).match(/radial-gradient/g) ?? []).length
      const bolas = [...b.querySelectorAll('span')].filter((e) => { const r = e.getBoundingClientRect(); return Math.round(r.width) === 18 && Math.round(r.height) === 18 && getComputedStyle(e).borderRadius.includes('9999') }).length
      const fila = b.querySelector('[data-fila-despliega]')
      return { huecos, bolas, alto: Math.round(b.getBoundingClientRect().height), ancho: Math.round(b.getBoundingClientRect().width), pie: pie ? Math.round(pie.getBoundingClientRect().height) : 0, filaBajo: fila ? Math.round(fila.getBoundingClientRect().bottom) : null, billeteBajo: Math.round(b.getBoundingClientRect().bottom) }
    })()`)
  const nombreSitio = lanza ? 'Timanfaya' : 'Coliseo'
  const REF = lanza ? 'Montañas del Fuego (Timanfaya)' : 'Coliseo, Foro y Palatino'
  const ponerEntrada = (conQr) =>
    ev(`(async () => {
      const st = ${R}
      const r = st.getState().route
      ${aMano ? "st.setState((q) => ({ route: { ...q.route, days: q.route.days.map((z) => ({ ...z, dayType: 'manual' })) } }))" : ''}
      const re = new RegExp(${JSON.stringify(nombreSitio)}, 'i')
      const d = r.days.find((q) => !q.isReturnLeg && q.stops?.some((p) => re.test(p.name) && !/noche/i.test(p.name)))
      const bk = await import('/src/lib/bookings.ts')
      const res = { id: 'res-v111k', kind: 'entrada', refId: ${JSON.stringify(REF)}, name: ${JSON.stringify(REF)}, placeNames: [${JSON.stringify(REF)}], dateIso: bk.dateOfDay(r, d), dayNumber: null, time: '09:00', precio: { amount: 25, currency: 'EUR' }, paraQuien: null }
      st.getState().addReservation(res, null, null)
      if (${conQr ? 'true' : 'false'}) {
        const tid = (await import('/src/store/useSyncStore.ts')).useSyncStore.getState().activeTripId
        ;(${B}).getState().ponerEntrada(tid ?? null, ${JSON.stringify(REF)}, { personas: null, localizador: 'ABC123', codigo: { texto: 'M1', formato: 'qr', imagen: null, dibujo: ${JSON.stringify(QR_NEGRO)} }, dueno: null })
      }
      return true })()`)
  const E1 = { compania: 'Vueling', codigo: 'VY 6100', salida: '06:40', llegada: '08:25', de: 'Barcelona (El Prat)', a: 'Florencia (FLR)' }
  const ESCALA = { arrivalEscalas: [E1], arrivalOtroPunto: 'Florencia (FLR)', arrivalOtraHora: '10:35', arrivalFlightTime: '12:20', arrivalCodigo: 'AZ 2011', arrivalCompania: 'ITA' }
  const SIN_VUELTA = { departureFlightTime: null, departureCodigo: null, departureCompania: null, departureOtraHora: null, departureOtroPunto: null, departureEscalas: null }
  const aMano_ = async () => {
    if (aMano) await ev(`${R}.setState((q) => ({ route: { ...q.route, days: q.route.days.map((z) => ({ ...z, dayType: 'manual' })) } }))`)
  }
  try {
    for (const pase of pases) {
      const P = pase === 'gratis' ? 'sin-pase' : 'con-pase'
      const version = () => ev(`(sessionStorage.setItem('trazo:version', ${JSON.stringify(pase)}), true)`)
      // ── A. Vuelo directo en RESERVAS
      await montar({ modo: 'bookings' })
      await aMano_()
      await version()
      await pedir('llegada')
      await cerrarHoja()
      await a.esp(600)
      const V = '[data-billete-marmol="vuelo-arrival"]'
      let f = await forma(V)
      debe(f && f.huecos >= 4 && f.bolas === 0, `${NOM}-${P}-vuelo-huecos`, `huecos recortados con máscara (${f?.huecos}) y ninguna bola (${f?.bolas})`)
      debe(!(await hay(`${V} [data-billete-datos]`)) && !(await hay(`${V} [data-billete-anadir]`)), `${NOM}-${P}-vuelo-cerrado`, 'por defecto, cerrado: sin datos ni botón de la tarjeta')
      const cerr = await texto(`${V} [data-billete-abajo]`)
      debe(/^Datos del vuelo$/.test(cerr), `${NOM}-${P}-vuelo-fila`, `la fila dice «${cerr}»`)
      debe(f.filaBajo != null && f.billeteBajo - f.filaBajo <= 3, `${NOM}-${P}-vuelo-sin-hueco`, `cerrado acaba tras la fila (${f.billeteBajo - f.filaBajo} px)`)
      const tray = await ev(`(() => { const t = document.querySelector('${V} [data-billete-trayecto]'); if (!t) return null; return { texto: t.textContent, alto: Math.round(t.getBoundingClientRect().height) } })()`)
      debe(tray && !/\(/.test(tray.texto) && tray.alto <= 18, `${NOM}-${P}-ciudades-cortas`, `trayecto «${tray?.texto}» en una línea (${tray?.alto} px)`)
      debe(/[A-Z]{3}/.test(tray?.texto ?? '') && !/·|Roma|Barcelona/.test(tray?.texto ?? '') && (lanza || /FCO/.test(tray?.texto ?? '')), `${NOM}-${P}-solo-codigos`, `(V136b) en avión, solo los códigos: «${tray?.texto}»`)
      await foto(`${P}_vuelo_cerrado`)
      await foto(`${P}_vuelo_cerrado`, 360)
      await pulsar(`${V} [data-fila-despliega]`)
      const ab = await texto(V)
      debe((await hay(`${V} [data-billete-datos]`)) && ((ab.match(/datos del vuelo/gi) ?? []).length === 1 || ((ab.match(/datos del vuelo/gi) ?? []).length === 0 && /tarjeta de embarque|tu billete/i.test(ab))), `${NOM}-${P}-vuelo-un-titulo`, `abierto, «Datos del vuelo» sale ${(ab.match(/datos del vuelo/gi) ?? []).length} vez`)
      debe(/DATOS DEL VUELO|TU BILLETE|TARJETA DE EMBARQUE|TU RESERVA/i.test(await texto(`${V} [data-fila-despliega]`)), `${NOM}-${P}-vuelo-titulo-es-la-fila`, 'la fila pasa a ser el título')
      debe(await hay(`${V} [data-billete-anadir]`), `${NOM}-${P}-vuelo-abierto-tarjeta`, 'abierto sale [+ Añade tu tarjeta de embarque]')
      await foto(`${P}_vuelo_abierto`)
      await foto(`${P}_vuelo_abierto`, 360)
      await pulsar(`${V} [data-fila-despliega]`)
      debe(!(await hay(`${V} [data-billete-datos]`)), `${NOM}-${P}-vuelo-vuelve-a-cerrar`, 'tocar la fila otra vez lo cierra')
      // El QR gris abre el billete en vez de tocar el de otra tarjeta
      // (V129f) El QR gris va directo a elegir el archivo, con y sin pase.
      await ev("(() => { window.__archivos = 0; const o = HTMLInputElement.prototype.click; if (!window.__clicDeArchivo) { window.__clicDeArchivo = o; HTMLInputElement.prototype.click = function () { if (this.type === 'file') { window.__archivos++; return }; return o.call(this) } } return true })()")
      await pulsar(`${V} [data-icono-documento="falta"]`)
      const abreAlgo = (await hay(`${V} [data-billete-datos-fila][aria-expanded=true], ${V} [data-fila-despliega][aria-expanded=true]`)) || (await hay('[role=dialog]')) || (await ev('window.__archivos > 0'))
      debe(abreAlgo, `${NOM}-${P}-qr-gris`, 'el QR gris va a elegir el archivo o abre su billete, y no toca el de otra tarjeta')
      await cerrarHoja()
      // ── B. Con escala
      await montar({ modo: 'bookings', ruta: ESCALA })
      await aMano_()
      await version()
      await pedir('llegada')
      await cerrarHoja()
      const VE = '[data-billete-marmol="vuelo-arrival"]'
      f = await forma(VE)
      debe(f && f.huecos >= 4 && f.bolas === 0, `${NOM}-${P}-escala-huecos`, `huecos ${f?.huecos}, bolas ${f?.bolas}`)
      debe(/Escala en Florencia/.test(await texto(`${VE} [data-escala-dato]`)) && !(await hay(`${VE} [data-vuelo-tramos]`)), `${NOM}-${P}-escala-cerrada`, 'cerrado: solo la fila de la escala')
      debe(f.billeteBajo - f.filaBajo <= 3, `${NOM}-${P}-escala-sin-hueco`, `cerrado acaba tras la fila (${f.billeteBajo - f.filaBajo} px)`)
      const trE = await ev(`(() => { const t = document.querySelector('${VE} [data-billete-trayecto]'); return t ? { texto: t.textContent, alto: Math.round(t.getBoundingClientRect().height) } : null })()`)
      debe(trE && !/\(/.test(trE.texto) && trE.alto <= 18, `${NOM}-${P}-escala-ciudades`, `«${trE?.texto}» ${trE?.alto} px`)
      await foto(`${P}_escala_cerrada`)
      await pulsar(`${VE} [data-fila-despliega]`)
      debe(await hay(`${VE} [data-vuelo-tramos]`), `${NOM}-${P}-escala-abre`, 'abierto: cada vuelo con su tarjeta')
      await foto(`${P}_escala_abierta`)
      // ── C. Sin vuelta
      await montar({ modo: 'bookings', ruta: SIN_VUELTA })
      await aMano_()
      await version()
      await pedir('llegada')
      await cerrarHoja()
      f = await forma('[data-billete-marmol="vuelo-departure-falta"]')
      debe(f && f.huecos >= 1 && f.bolas === 0, `${NOM}-${P}-falta-vuelta-hueco`, `huecos ${f?.huecos}, bolas ${f?.bolas}`)
      await foto(`${P}_falta_vuelta`)
      // ── D. Entrada sin QR y con QR
      for (const conQr of [false, true]) {
        const Q = conQr ? 'con-qr' : 'sin-qr'
        await montar({ modo: 'bookings' })
        await aMano_()
        await version()
        await ponerEntrada(conQr)
        await a.esp(2500)
        await ev(`${R}.getState().setMode('explore')`)
        await a.esp(400)
        await ev(`${R}.getState().setMode('bookings')`)
        await a.esp(1800)
        await pedir('entradas')
        const E = '[data-reserva-plegable] '
        const EB = '[data-billete-marmol="entrada"]'
        f = await forma(EB)
        debe(f && f.huecos >= 4 && f.bolas === 0, `${NOM}-${P}-entrada-${Q}-huecos`, `huecos ${f?.huecos}, bolas ${f?.bolas}`)
        debe(f && f.billeteBajo - f.filaBajo <= 3, `${NOM}-${P}-entrada-${Q}-cerrada-fina`, `cerrada acaba tras la fila (${f ? f.billeteBajo - f.filaBajo : '?'} px)`)
        debe(f && f.pie <= 50, `${NOM}-${P}-entrada-${Q}-pie-fino`, `lo de debajo de la línea mide ${f?.pie} px`)
        debe(/Datos de la entrada|Tu entrada ·/.test(await texto(`${EB} [data-fila-despliega]`)), `${NOM}-${P}-entrada-${Q}-fila`, await texto(`${EB} [data-fila-despliega]`))
        await foto(`${P}_entrada_${Q}_cerrada`)
        await foto(`${P}_entrada_${Q}_cerrada`, 360)
        await pulsar(`${EB} [data-fila-despliega]`)
        const t = await texto(EB)
        debe((t.match(/DATOS DE LA ENTRADA/gi) ?? []).length === 1 || (conQr && (t.match(/DATOS DE LA ENTRADA/gi) ?? []).length === 0 && /TU ENTRADA/i.test(t)), `${NOM}-${P}-entrada-${Q}-un-titulo`, `«DATOS DE LA ENTRADA» sale ${(t.match(/DATOS DE LA ENTRADA/gi) ?? []).length} vez`)
        debe(await hay(`${E} [data-seccion-datos]`), `${NOM}-${P}-entrada-${Q}-datos`, 'abierta: los datos van dentro del mismo billete')
        // (V113p, V113y §0: cambio querido) Con el documento subido, abierta lleva las CAJAS GRANDES y la lista fina; el código solo se ve con el QR de arriba (sin bloque de código ni [Ampliar]).
        if (conQr) debe((await hay(`${EB} [data-cajas-grandes]`)) || (await hay(`${EB} [data-lista-fina]`)) || (await hay(`${EB} [data-fila-con-documento]`)), `${NOM}-${P}-entrada-con-qr-codigo`, 'con QR sale la lista fina / las cajas grandes (V113p)')
        else debe(await hay(`${EB} [data-boton-anadir-entrada], ${EB} [data-anadir-doc]`), `${NOM}-${P}-entrada-sin-qr-boton`, 'sin QR sale el botón de subirla')
        await foto(`${P}_entrada_${Q}_abierta`)
        await foto(`${P}_entrada_${Q}_abierta`, 360)
        await pulsar(`${EB} [data-fila-despliega]`)
        debe(!(await hay(`${EB} [data-seccion-datos]`)), `${NOM}-${P}-entrada-${Q}-vuelve-a-cerrar`, 'se vuelve a cerrar')
      }
      // ── E. DÍAS: el billete mide lo que las paradas (a 390 y a 440 px)
      await montar({ modo: 'bookings' })
      await aMano_()
      await version()
      await ev(`${R}.getState().setMode('days')`)
      await a.esp(1500)
      const d0 = await ev(`${R}.getState().route.days[0].id`)
      await ev(`${R}.getState().setActiveDayId(${JSON.stringify(d0)})`)
      await a.esp(3000)
      for (const ancho of [390, 440]) {
        await a.cdp('Emulation.setDeviceMetricsOverride', { width: ancho, height: ancho === 390 ? 844 : 956, deviceScaleFactor: 1, mobile: true })
        await a.esp(900)
        const w = await ev(`(() => { const b = document.querySelector('[data-billete-ancho-dias] [data-billete-marmol]'); const p = document.querySelector('[data-stop-id],[data-parada]'); if (!b || !p) return null; const r1 = b.getBoundingClientRect(); const r2 = p.getBoundingClientRect(); return { billete: [Math.round(r1.left), Math.round(r1.right)], parada: [Math.round(r2.left), Math.round(r2.right)] } })()`)
        debe(w && Math.abs(w.billete[0] - w.parada[0]) <= 1 && Math.abs(w.billete[1] - w.parada[1]) <= 1, `${NOM}-${P}-dias-ancho-${ancho}`, `billete ${w?.billete} · parada ${w?.parada}`)
        if (ancho === 390) {
          f = await forma('[data-billete-ancho-dias] [data-billete-marmol]')
          debe(f && f.huecos >= 4 && f.bolas === 0, `${NOM}-${P}-dias-huecos`, `huecos ${f?.huecos}, bolas ${f?.bolas}`)
        }
        await a.evaluar("(() => { document.querySelector('[data-billete-ancho-dias]')?.scrollIntoView({ block: 'center' }); return true })()")
        await foto(`${P}_dias_billete`, ancho === 390 ? 390 : 440)
      }
      await a.cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true })
      // ── F. HOY: el día de la vuelta, el billete de vuelta con sus huecos y a lo ancho de la columna
      await montar({ modo: 'today', dia: 'vuelta', min: 10 * 60 })
      await version()
      await a.esp(1500)
      const h = pase !== 'completa' ? null : await ev(`(() => { const b = document.querySelector('[data-billete]'); if (!b) return null; const r = b.getBoundingClientRect(); const p = b.parentElement.getBoundingClientRect(); return { ancho: Math.round(r.width), padre: Math.round(p.width) } })()`)
      if (h) {
        f = await forma('[data-billete] [data-billete-marmol]')
        debe(f && f.huecos >= 4 && f.bolas === 0 && h.ancho >= h.padre - 1, `${NOM}-${P}-hoy-billete`, `huecos ${f?.huecos}, bolas ${f?.bolas}, ancho ${h.ancho}/${h.padre}`)
        await foto(`${P}_hoy_billete`)
      } else console.log('  (sin billete de vuelo en HOY con este montaje: se mira en DÍAS)')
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
console.log(fallos.length ? `\nFALLOS: ${fallos.length}` : '\n0 fallos')
for (const f of fallos) console.log(' -', f.regla, f.texto)
process.exit(fallos.length ? 1 : 0)

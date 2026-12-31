// V110b «Alojamiento»: 1 ficha «Tu alojamiento» (sin [Buscar alojamiento], «+ Otro hotel» A1-A3, línea naranja de noches sin hotel, asteriscos, zona con candado por defecto)
// · 2 RESERVAS › Alojamiento (tarjeta sin el cuadro de la cama, aviso con [+ Añadir] y «Buscar alojamiento») · 3 el mapa con el teclado (WebKit, aparte: `webkit`).
// Roma y Lanzarote; «nuestra ruta» y «la hago yo»; con y sin pase.
//   APP_URL=http://localhost:5173 node scripts/destino/pruebaV110b.mjs [codigo|roma|roma-a-mano|lanza|lanza-a-mano|webkit]   (sin argumento: todo menos webkit)
//   CAPTURAS=1 deja las capturas a 390 px en docs/dias/V110b_capturas/. Sin Supabase real. Un solo navegador cada vez, que se cierra.
import fs from 'node:fs'
import { abrir, R } from './_montajeV76_b.mjs'

const QUE = process.argv[2] ?? 'todo'
const CAPTURAS = process.env.CAPTURAS === '1'
const DIR = 'docs/dias/V110b_capturas'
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
  const h = leer('src/components/route/alojamiento/HojaTuAlojamiento.tsx')
  debe(!/Buscar alojamiento/.test(h.replace(/\/\*[\s\S]*?\*\//g, '')) && !/data-alojamiento-buscar/.test(h), 'p1-sin-buscar', 'la ficha ya no lleva [Buscar alojamiento]')
  debe(/data-alojamiento-otro-hotel/.test(h) && /Este hotel ya cubre todo tu viaje\. Cambia la salida al día que te mudas y el siguiente empezará ese día\./.test(h), 'p1-otro-hotel', '«+ Otro hotel» y el texto de A3')
  const l = leer('src/lib/alojamientosDelViaje.ts')
  debe(/se quedan\} sin hotel\. Toca \+ Otro hotel para completar el viaje|sin hotel\. Toca \+ Otro hotel para completar el viaje/.test(l), 'p1-texto-a2', 'el texto de A2')
  debe(/usePaseParaLaZona/.test(h) && /estadoDelPaseParaLaZona/.test(leer('src/lib/pago.ts')), 'p1-candado-por-defecto', 'la zona sale con candado hasta saber si hay pase')
  for (const f of ['HojaDelVuelo', 'HojaReservaExtra', 'ReservaDelCoche', 'AddReservationSheet']) debe(/Asterisco/.test(leer(`src/components/route/reservas/${f}.tsx`)) && !/<Opcional|· opcional/.test(leer(`src/components/route/reservas/${f}.tsx`).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')), `p1-marcas-${f}`, `${f} lleva * y (V119b) ya no dice «· opcional»`)
  debe(/sinMiniatura/.test(leer('src/components/route/reservas/AlojamientoReservas.tsx')), 'p2-sin-cuadro', 'la tarjeta del hotel va sin el cuadro de la cama')
  debe(/data-alojamiento-aviso-buscar/.test(leer('src/components/route/reservas/AlojamientoReservas.tsx')), 'p2-buscar-en-aviso', 'el aviso de noches lleva «Buscar alojamiento»')
  const pu = leer('src/components/route/reservas/LlegadaYVuelta.tsx')
  debe(/vaEnAvion && !sinNinguno && <BuscarVuelos/.test(pu) && /<BuscarVuelos route=\{route\} \/>/.test(pu), 'p2-vuelta-se-busca', 'con solo la ida guardada se sigue pudiendo buscar la vuelta')
}

async function parteDestino(lanza, aMano) {
  const NOM = `${lanza ? 'lanza' : 'roma'}${aMano ? '-a-mano' : ''}`
  console.log(`2. En la app · ${NOM}`)
  const x = await abrir(lanza)
  const { a, ev, montar } = x
  const hay = (s) => ev(`Boolean(document.querySelector(${JSON.stringify(s)}))`)
  const texto = (s) => ev(`(document.querySelector(${JSON.stringify(s)})?.innerText ?? '').replace(/\\s+/g, ' ').trim()`)
  const foto = async (nombre) => {
    if (CAPTURAS) await a.captura(`${DIR}/${NOM}_${nombre}.jpg`)
  }
  const pase = (p) => ev(`(sessionStorage.setItem('trazo:version', ${JSON.stringify(p)}), true)`)
  try {
    await montar({ modo: 'bookings', alojamiento: false })
    if (aMano) await ev(`${R}.setState((q) => ({ route: { ...q.route, days: q.route.days.map((z) => ({ ...z, dayType: 'manual' })) } }))`)
    const g = JSON.parse(await ev(`(async () => {
      const r = ${R}.getState().route; const rango = r.answers.dateRange
      const t = await import('/src/lib/tuAlojamiento.ts'); const seg = t.estanciasDelViaje(r)[0]
      const d = await import('/src/lib/dateRange.ts'); const N = (await import('/src/lib/reservaAlojamiento.ts')).nochesEntre(rango.start, rango.end)
      return JSON.stringify({ start: rango.start, end: rango.end, seg: seg.segmentDayId, noches: N, mid: d.addDaysToIso(rango.start, Math.floor(N / 2)) })
    })()`))
    const poner = (sel) => ev(`(async () => { ${R}.setState({ accommodationSelections: ${JSON.stringify(sel)} }); return true })()`)
    const abrirFicha = (clave, nuevo) => ev(`(async () => { (await import('/src/store/useAlojamientoUi.ts')).useAlojamientoUi.getState().abrirTuAlojamiento(${JSON.stringify(clave)}, ${JSON.stringify(nuevo ?? null)}); return true })()`)
    const cerrarFicha = () => ev(`(async () => { (await import('/src/store/useAlojamientoUi.ts')).useAlojamientoUi.getState().cerrarHoja(); return true })()`)
    const estadoUi = () => ev(`(async () => JSON.stringify((await import('/src/store/useAlojamientoUi.ts')).useAlojamientoUi.getState().hoja))()`).then((j) => JSON.parse(j))
    const dia = (iso) => Number(iso.slice(8, 10))
    const faltan = []
    for (let i = Math.floor(g.noches / 2); i < g.noches; i++) faltan.push(dia(g.mid) + (i - Math.floor(g.noches / 2)))
    const textoA2 = `${faltan.length === 1 ? 'La noche del' : 'Las noches del'} ${faltan.length <= 1 ? faltan[0] : `${faltan.slice(0, -1).join(', ')} y ${faltan[faltan.length - 1]}`} ${faltan.length === 1 ? 'se queda' : 'se quedan'} sin hotel. Toca + Otro hotel para completar el viaje`

    for (const p of ['gratis', 'completa']) {
      const P = p === 'gratis' ? 'sin pase' : 'con pase'
      await pase(p)
      // ------------------------------------------------ A1: ficha normal
      await poner({ [g.seg]: { name: 'Hotel Roma', precio: null } })
      await abrirFicha(g.seg)
      await a.esp(1200)
      debe(!(await hay('[data-alojamiento-buscar]')), `${NOM}-${P}-a1-sin-buscar`, 'no hay [Buscar alojamiento] dentro de la ficha')
      debe(await hay('[data-alojamiento-otro-hotel]'), `${NOM}-${P}-a1-otro-hotel`, 'hay «+ Otro hotel»')
      debe((await ev("document.querySelectorAll('[data-obligatorio]').length")) >= 2, `${NOM}-${P}-a1-asteriscos`, 'Nombre y Noches llevan *')
      debe((await ev("document.querySelectorAll('[data-opcional]').length")) === 0, `${NOM}-${P}-a1-opcional`, '(V119b) sin «· opcional»')
      if (p === 'gratis') debe(await hay('[data-alojamiento-candado="zona"]'), `${NOM}-${P}-a1-candado`, 'sin pase la zona lleva candado y su bloque del pase')
      else debe(!(await hay('[data-alojamiento-candado="zona"]')), `${NOM}-${P}-a1-sin-candado`, 'con pase la zona no lleva candado')
      await foto(`a1_${p}`)
      // ------------------------------------------------ A3: ya cubre todo
      await ev("(() => { document.querySelector('[data-alojamiento-otro-hotel]')?.click(); return true })()")
      await a.esp(500)
      const a3 = await texto('[data-alojamiento-cubre-todo]')
      debe(a3 === 'Este hotel ya cubre todo tu viaje. Cambia la salida al día que te mudas y el siguiente empezará ese día.', `${NOM}-${P}-a3-texto`, a3)
      debe(await hay('[data-salida-marcada]'), `${NOM}-${P}-a3-salida-dorada`, 'la salida se marca en dorado')
      const ui3 = await estadoUi()
      debe(ui3 && ui3.segmentDayId === g.seg, `${NOM}-${P}-a3-no-abre`, 'no abre otra ficha')
      debe((await ev(`Object.keys(${R}.getState().accommodationSelections).length`)) === 1, `${NOM}-${P}-a3-no-guarda`, 'no guarda nada nuevo')
      await foto(`a3_${p}`)
      await cerrarFicha()
      await a.esp(400)
      // ------------------------------------------------ A2: noches sin hotel
      await poner({ [g.seg]: { name: 'Hotel Roma', precio: null, estancia: { entrada: g.start, salida: g.mid } } })
      await abrirFicha(g.seg)
      await a.esp(1200)
      const a2 = await texto('[data-alojamiento-sin-hotel]')
      debe(a2 === textoA2, `${NOM}-${P}-a2-texto`, `«${a2}» (esperado «${textoA2}»)`)
      await foto(`a2_${p}`)
      await ev("(() => { document.querySelector('[data-alojamiento-otro-hotel]')?.click(); return true })()")
      await a.esp(900)
      const ui2 = await estadoUi()
      debe(ui2 && ui2.segmentDayId?.startsWith('extra:') && ui2.nuevo?.entrada === g.mid && ui2.nuevo?.salida === g.end, `${NOM}-${P}-a2-abre-siguiente`, `se abre la ficha del siguiente con las noches puestas: ${JSON.stringify(ui2)}`)
      const sel = JSON.parse(await ev(`JSON.stringify(${R}.getState().accommodationSelections)`))
      debe(sel[g.seg]?.name === 'Hotel Roma', `${NOM}-${P}-a2-guarda-este`, 'este hotel queda guardado')
      debe(!(await hay('[data-alojamiento-cubre-todo]')) && (await ev("document.querySelectorAll('[role=dialog]').length")) <= 2, `${NOM}-${P}-a2-sin-ventana-extra`, 'sin ventana extra al guardar')
      const nuevoVacio = await ev("document.querySelector('input[data-alojamiento-nombre]')?.value === ''")
      debe(nuevoVacio, `${NOM}-${P}-a2-ficha-nueva-vacia`, 'la ficha del siguiente sale vacía')
      await foto(`b_ficha_siguiente_${p}`)
      // Rellenar el segundo (por el campo) y guardar: dos hoteles que cubren todo.
      await ev(`(() => { const e = document.querySelector('input[data-alojamiento-nombre]'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(e, 'Hotel Termini'); e.dispatchEvent(new Event('input', { bubbles: true })); return true })()`)
      await a.esp(300)
      await ev("(() => { document.querySelector('[data-guardar-alojamiento]')?.click(); return true })()")
      await a.esp(900)
      const sel2 = JSON.parse(await ev(`JSON.stringify(${R}.getState().accommodationSelections)`))
      const extra = Object.entries(sel2).find(([k]) => k.startsWith('extra:'))
      debe(extra && extra[1].name === 'Hotel Termini' && extra[1].estancia?.entrada === g.mid && extra[1].estancia?.salida === g.end, `${NOM}-${P}-dos-hoteles`, `dos hoteles: ${JSON.stringify(extra)}`)
      debe((await estadoUi()) === null, `${NOM}-${P}-dos-hoteles-cierra`, 'al guardar el último se cierra y no sale nada más')
      // ------------------------------------------------ B: RESERVAS
      await poner({ [g.seg]: { name: 'Hotel Roma', precio: null, estancia: { entrada: g.start, salida: g.mid } } })
      await ev(`(${R}.getState().setMode('explore'), true)`)
      await a.esp(400)
      await ev(`(${R}.getState().setMode('bookings'), true)`)
      await a.esp(1800)
      await ev("(async () => { (await import('/src/store/useReservasFocusStore.ts')).useReservasFocusStore.getState().pedir('aloj'); return true })()")
      await a.esp(1500)
      debe(await hay('[data-alojamiento-clave]'), `${NOM}-${P}-b-tarjeta`, 'sale la tarjeta del hotel')
      debe(!(await hay('[data-alojamiento-clave] [data-miniatura-reserva]')), `${NOM}-${P}-b-sin-cama`, 'la tarjeta no lleva el cuadro con la cama')
      debe(/\d+ → \d+ \w+/.test(await texto('[data-alojamiento-franja]')) && /noche/.test(await texto('[data-alojamiento-noches-tarjeta]')), `${NOM}-${P}-b-franja`, `franja «${await texto('[data-alojamiento-franja]')}» y pastilla «${await texto('[data-alojamiento-noches-tarjeta]')}»`)
      // (V112b) Desde la V111b la franja de fechas es solo para lectores de pantalla (sr-only); lo que se ve grande son las fechas del talón y la pastilla de noches.
      const alto = Number(await ev("document.querySelector('[data-alojamiento-noches-tarjeta]')?.getBoundingClientRect().height ?? 0"))
      debe(alto >= 30, `${NOM}-${P}-b-franja-grande`, `alto de la franja ${alto}`)
      const aviso = await texto('[data-alojamiento-aviso="falta"]')
      debe(/Te falta alojamiento/.test(aviso) && /\+ ?Añadir/.test(aviso) && /Buscar alojamiento/.test(aviso), `${NOM}-${P}-b-aviso`, aviso)
      await foto(`b_reservas_${p}`)
      await ev("(() => { document.querySelector('[data-alojamiento-aviso-buscar]')?.click(); return true })()")
      await a.esp(700)
      debe(await ev(`(async () => Boolean((await import('/src/store/useAlojamientoUi.ts')).useAlojamientoUi.getState().mapa))()`), `${NOM}-${P}-b-buscar-abre-mapa`, 'el enlace «Buscar alojamiento» del aviso abre el mapa')
      await ev(`(async () => { (await import('/src/store/useAlojamientoUi.ts')).useAlojamientoUi.getState().cerrarMapa(); return true })()`)
      await a.esp(300)
      await ev("(() => { document.querySelector('[data-alojamiento-aviso-boton=\"Añadir\"]')?.click(); return true })()")
      await a.esp(700)
      const ui4 = await estadoUi()
      debe(ui4 && ui4.nuevo?.entrada === g.mid, `${NOM}-${P}-b-anadir`, `[+ Añadir] abre la ficha con las noches: ${JSON.stringify(ui4)}`)
      await cerrarFicha()
      await a.esp(300)
    }
    // ------------------------------------------------ asteriscos en las fichas de añadir a mano
    await pase('completa')
    await ev(`(${R}.getState().setMode('bookings'), true)`)
    await a.esp(800)
    for (const tipo of ['tren', 'ferry', 'otra']) {
      await ev(`(async () => (await import('/src/store/useAnadirReservaStore.ts')).useAnadirReservaStore.getState().abrirFormulario(${JSON.stringify(tipo)}))()`)
      await a.esp(1500)
      const ast = await ev("document.querySelectorAll('[data-hoja-reserva-extra] [data-obligatorio]').length")
      const opc = await ev("document.querySelectorAll('[data-hoja-reserva-extra] [data-opcional]').length")
      debe(ast >= 3 && opc === 0, `${NOM}-asteriscos-${tipo}`, `${tipo}: ${ast} obligatorios con *, ${opc} «opcional»`)
      await foto(`asteriscos_${tipo}`)
      await ev(`(async () => { (await import('/src/store/useAnadirReservaStore.ts')).useAnadirReservaStore.getState().cerrar(); return true })()`)
      await a.esp(500)
    }
  } finally {
    await x.a.cerrar()
  }
}

async function parteWebkit() {
  console.log('3. El mapa con el teclado · WebKit 390×844')
  const { abrirEnSafari } = await import('./_webkit.mjs')
  const w = await abrirEnSafari({ ruta: '/?cuentas=off&logros=off&apertura=0&version=pago' })
  const R2 = "__imp('/src/store/useRouteStore.ts').then((m) => m.useRouteStore)"
  try {
    await w.ev(`(async () => { const st = await ${R2}; const t = await __imp('/src/lib/tuAlojamiento.ts'); const r = st.getState().route; const seg = t.estanciasDelViaje(r)[0]; st.setState({ screen: 'route', accommodationSelections: {} }); st.getState().setMode('bookings'); const u = await __imp('/src/store/useAlojamientoUi.ts'); u.useAlojamientoUi.getState().abrirTuAlojamiento(seg.segmentDayId, null); return true })()`)
    await w.esp(2500)
    await w.ev("(() => { document.querySelector('[data-alojamiento-poner-en-mapa]')?.click(); return true })()")
    await w.esp(2500)
    const abierto = await w.ev("Boolean(document.querySelector('[data-mapa-alojamiento], [data-alojamiento-mapa]')) || [...document.querySelectorAll('[role=dialog]')].some((d) => /Mi alojamiento está aquí/.test(d.innerText))")
    debe(abierto, 'webkit-mapa-abierto', 'el mapa «¿Dónde te alojas?» se abre')
    // El campo de búsqueda con el foco (teclado abierto en el iPhone real: se reduce el alto visible).
    const r = await w.ev(`(async () => {
      const i = document.querySelector('[role=dialog] input[type=search], [role=dialog] input[type=text], [role=dialog] input:not([type])')
      i?.focus()
      const dlg = [...document.querySelectorAll('[role=dialog]')].pop()
      const b = dlg?.getBoundingClientRect()
      const dorado = document.querySelector('[data-guardar-alojamiento]')
      const cubierto = dorado ? getComputedStyle(dorado).visibility === 'hidden' : false
      return JSON.stringify({ hayCampo: Boolean(i), dlg: b ? { t: b.top, h: b.height } : null, vv: window.visualViewport ? { h: window.visualViewport.height } : null, alto: window.innerHeight, cubierto })
    })()`)
    const j = JSON.parse(r)
    debe(j.hayCampo && j.dlg && j.dlg.t <= 1 && j.dlg.h >= j.alto - 2 && j.cubierto, 'webkit-mapa-tapa-todo', `el mapa tapa la pantalla entera y el botón dorado de la ficha queda escondido: ${r}`)
    if (CAPTURAS) await w.pagina.screenshot({ path: `${DIR}/webkit_mapa_teclado.jpg`, type: 'jpeg', quality: 80 })
  } finally {
    await w.cerrar()
  }
}

if (QUE === 'todo' || QUE === 'codigo') parteCodigo()
if (QUE === 'todo' || QUE === 'roma') await parteDestino(false, false)
if (QUE === 'todo' || QUE === 'roma-a-mano') await parteDestino(false, true)
if (QUE === 'todo' || QUE === 'lanza') await parteDestino(true, false)
if (QUE === 'todo' || QUE === 'lanza-a-mano') await parteDestino(true, true)
if (QUE === 'webkit') await parteWebkit()
console.log(`\n${n} comprobaciones · ${fallos.length} fallos`)
for (const f of fallos) console.log(`✗ [${f.regla}] ${f.texto}`)
process.exit(fallos.length ? 1 : 0)

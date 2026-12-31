// V109b «Varios alojamientos»: 1 la dirección gratis («Cómo llegar» sin candado, la zona sigue con pase, la tarjeta del pase solo dentro de «Añadir a mano», con su texto nuevo) · 2 varios alojamientos
// (noches, estado del bloque, avisos, DÍAS con cada hotel encima de su primer día, «Cómo llegar» de cada uno) · 3 las fechas cortas «21 → 24 dic» (nunca cortadas con «…»). Roma y Lanzarote; «nuestra ruta» y «la hago yo»; con y sin pase.
//   APP_URL=http://localhost:5173 node scripts/destino/pruebaV109b.mjs [codigo|roma|roma-a-mano|lanza|lanza-a-mano]   (sin argumento: todo, un navegador detrás de otro)
//   CAPTURAS=1 deja las capturas a 390 px en docs/dias/V109b_capturas/. Sin Supabase real. Un solo navegador cada vez, que se cierra.
import { quitada } from './_quitadas.mjs'
import fs from 'node:fs'
import { abrir, R } from './_montajeV76_b.mjs'

const QUE = process.argv[2] ?? 'todo'
const CAPTURAS = process.env.CAPTURAS === '1'
const DIR = 'docs/dias/V109b_capturas'
if (CAPTURAS) fs.mkdirSync(DIR, { recursive: true })
const fallos = []
let n = 0
const debe = (cond, regla, texto) => {
  if (quitada(import.meta.url, regla, texto)) return
  n++
  console.log(cond ? '  ok' : '  MAL', regla, String(texto).slice(0, 360))
  if (!cond) fallos.push({ regla, texto })
}
const leer = (p) => fs.readFileSync(p, 'utf8')

function parteCodigo() {
  console.log('1. Código (sin navegador)')
  const texto = leer('src/lib/avisoPaseTextos.ts')
  debe(/Con el \{pase\}, organizamos tus días desde donde duermes: la llegada, la vuelta y cada mañana\./.test(texto), 'p1-texto-pase', 'la tarjeta del pase de Alojamiento lleva la frase nueva')
  debe(!/en un toque, estés donde estés/.test(leer('src/components/route/reservas/AlojamientoReservas.tsx')), 'p1-sin-viejo', 'ya no está «en un toque, estés donde estés» en el bloque')
  const b = leer('src/components/route/alojamiento/BotonComoLlegarAlojamiento.tsx')
  debe(!/Candado/.test(b) && !/usePagoActivo/.test(b), 'p1-sin-candado', '«Cómo llegar a tu alojamiento» ya no lleva candado ni mira el pase')
  const d = leer('src/components/route/dayDetail/AccommodationBlock.tsx')
  debe(!/CandadoRedondo/.test(d) && !/ir-candado/.test(d), 'p1-dias-sin-candado', 'la flecha del bloque de DÍAS no lleva candado')
  const a = leer('src/components/route/reservas/AlojamientoReservas.tsx')
  debe(!/TarjetaOscuraDelPase/.test(a), 'p1-bloque-sin-tarjeta', 'el bloque de RESERVAS ya no pinta la tarjeta oscura al abrirse')
  debe(/TEXTO_TARJETA_PASE_ALOJAMIENTO/.test(leer('src/components/route/alojamiento/HojaTuAlojamiento.tsx')), 'p1-hoja-tarjeta', 'la tarjeta oscura se queda dentro de la hoja «Añadir a mano»')
  const lib = leer('src/lib/alojamientosDelViaje.ts')
  debe(/fechasCortas/.test(lib) && /extra:/.test(lib), 'p2-lib', 'la cuenta de noches y los hoteles «extra:» viven en una sola pieza')
}

async function parteDestino(lanza, aMano) {
  const NOM = `${lanza ? 'lanza' : 'roma'}${aMano ? '-a-mano' : ''}`
  console.log(`2. En la app · ${NOM}`)
  const x = await abrir(lanza)
  const { a, ev, montar } = x
  const hay = (s) => ev(`Boolean(document.querySelector(${JSON.stringify(s)}))`)
  const texto = (s) => ev(`(document.querySelector(${JSON.stringify(s)})?.innerText ?? '').replace(/\\s+/g, ' ').trim()`)
  const todos = (s) => ev(`JSON.stringify([...document.querySelectorAll(${JSON.stringify(s)})].map((e) => e.innerText.replace(/\\s+/g, ' ').trim()))`).then((j) => JSON.parse(j))
  const foto = async (nombre) => {
    if (CAPTURAS) await a.captura(`${DIR}/${NOM}_${nombre}.jpg`)
  }
  try {
    await montar({ modo: 'bookings', alojamiento: false })
    if (aMano) await ev(`${R}.setState((q) => ({ route: { ...q.route, days: q.route.days.map((z) => ({ ...z, dayType: 'manual' })) } }))`)
    // Las fechas del viaje y los días que se usan: del primer día a la salida; el hotel A duerme las 2 primeras noches y el B el resto.
    const f = JSON.parse(await ev(`(async () => {
      const r = ${R}.getState().route; const rango = r.answers.dateRange
      const m = await import('/src/lib/dateRange.ts'); const t = await import('/src/lib/tuAlojamiento.ts')
      const seg = t.estanciasDelViaje(r)[0]
      return JSON.stringify({ start: rango.start, end: rango.end, a2: m.addDaysToIso(rango.start, 2), a1: m.addDaysToIso(rango.start, 1), seg: seg.segmentDayId, fuera: m.addDaysToIso(rango.end, 2) })
    })()`))
    const poner = (sel, dir = 'Via Cavour 12') =>
      ev(`(async () => { const st = ${R}; st.setState((q) => ({ accommodationSelections: ${JSON.stringify(sel)}, route: { ...q.route, accommodationAddress: ${JSON.stringify(dir)}, accommodationPoint: null } })); return true })()`)
    const preparar = async (pase) => {
      await ev(`(sessionStorage.setItem('trazo:version', ${JSON.stringify(pase)}), true)`)
    }
    const abrirReservas = async (bloqueAbierto = true) => {
      await ev(`(async () => { const s = ${R}.getState(); s.setMode('explore'); return true })()`)
      await a.esp(500)
      await ev(`(async () => { ${R}.getState().setMode('bookings'); return true })()`)
      await a.esp(1800)
      if (bloqueAbierto) {
        await ev("(async () => { const f = (await import('/src/store/useReservasFocusStore.ts')).useReservasFocusStore.getState(); f.pedir('aloj'); return true })()")
        await a.esp(1500)
      }
    }
    const abrirDias = async () => {
      await ev(`(async () => { const s = ${R}.getState(); s.setActiveDayId(null); s.setMode('days'); return true })()`)
      await a.esp(2600)
    }
    const cerrarHojas = async () => {
      for (let i = 0; i < 3 && (await hay('[role=dialog][aria-modal=true]')); i++) {
        await ev("(() => { const b = document.querySelector('[data-hoja-cerrar]'); if (b) { b.click(); return true } const f = document.querySelector('[role=dialog][aria-modal=true] .trazo-notice-backdrop'); f?.click(); return true })()")
        await a.esp(600)
      }
    }
    const hotel = (nombre, extra = {}) => ({ name: nombre, precio: null, ...extra })

    for (const pase of ['gratis', 'completa']) {
      const P = pase === 'gratis' ? 'sin pase' : 'con pase'
      await preparar(pase)
      // ------------------------------------------------------------ 1 hotel (viaje de siempre)
      await poner({ [f.seg]: hotel('Hotel Quirinale') })
      await abrirReservas()
      const est1 = await texto('[data-cabecera-clara="alojamiento"] [data-estado-bloque]').catch(() => '')
      const cab1 = await texto('[data-aloj-cabecera]')
      debe(/Listo/.test(cab1), `${NOM}-${P}-1hotel-listo`, `un hotel que cubre todo el viaje: «${cab1}»`)
      void est1
      const franja1 = await texto('[data-alojamiento-franja]')
      const noches1 = await texto('[data-alojamiento-noches-tarjeta]')
      debe(/^\d{1,2} → \d{1,2} [a-zñ]{3,4}$/.test(franja1) && !/…|\.\.\./.test(franja1), `${NOM}-${P}-fechas-cortas`, `la franja dice «${franja1}» (formato corto, sin «…»)`)
      debe(/^\d+ noches?$/.test(noches1), `${NOM}-${P}-pastilla-noches`, `la pastilla dice «${noches1}»`)
      debe(!(await hay('[data-tarjeta-pase="alojamiento-tarjeta"]')), `${NOM}-${P}-sin-tarjeta-pase-en-el-bloque`, 'el bloque abierto ya no pinta la tarjeta azul noche del pase')
      debe(!(await hay('[data-alojamiento-aviso]')), `${NOM}-${P}-1hotel-sin-avisos`, 'con un hotel que cubre todo no sale ninguna franja naranja')
      await foto(`reservas_1hotel_${pase}`)
      // La hoja «Tu alojamiento» (lápiz): «Noches», la dirección sin candado, la zona con pase.
      await ev("(() => { document.querySelector('[data-lapiz=\"aloj-arriba\"], [data-lapiz-reserva=\"aloj-arriba\"]')?.click(); return true })()")
      await a.esp(1300)
      if (!(await hay('[data-guardar-alojamiento]'))) {
        await ev("(async () => { (await import('/src/store/useAlojamientoUi.ts')).useAlojamientoUi.getState().abrirTuAlojamiento(" + JSON.stringify(f.seg) + "); return true })()")
        await a.esp(1300)
      }
      debe(await hay('[data-alojamiento-noches]'), `${NOM}-${P}-hoja-noches`, 'la hoja lleva el campo «Noches»')
      debe(await hay('[data-alojamiento-noches-campo="entrada"]') && (await hay('[data-alojamiento-noches-campo="salida"]')), `${NOM}-${P}-hoja-dos-cajas`, 'con las dos cajas Entrada y Salida')
      const pastilla = await texto('[data-alojamiento-noches-pastilla]')
      debe(/^\d+ NOCHES?$/.test(pastilla), `${NOM}-${P}-hoja-pastilla`, `la pastilla de la hoja dice «${pastilla}»`)
      debe(await hay('[data-alojamiento-poner-en-mapa], [data-alojamiento-punto-bloque]'), `${NOM}-${P}-hoja-mapa`, 'el mapa «Pon tu alojamiento» sale con o sin pase')
      debe(!(await hay('[data-alojamiento-candado="direccion"]')), `${NOM}-${P}-hoja-sin-candado-direccion`, 'la dirección no lleva candado')
      if (pase === 'gratis') {
        debe(await hay('[data-alojamiento-candado="zona"]'), `${NOM}-${P}-hoja-zona-candado`, 'sin pase, la zona sigue con su candado')
        const t = await texto('[data-tarjeta-pase="alojamiento-hoja"]')
        debe(/Con el Pase (Roma|Lanzarote), organizamos tus días desde donde duermes: la llegada, la vuelta y cada mañana\./.test(t), `${NOM}-${P}-hoja-tarjeta`, t)
        debe(t.includes(lanza ? 'Pase Lanzarote' : 'Pase Roma'), `${NOM}-${P}-nombre-del-pase`, `lleva «${lanza ? 'Pase Lanzarote' : 'Pase Roma'}»`)
        debe(!/estés donde estés/.test(t), `${NOM}-${P}-sin-viejo`, 'sin «en un toque, estés donde estés»')
      } else {
        debe(await hay('[data-zona-desplegable]'), `${NOM}-${P}-hoja-zona`, 'con pase, la zona se elige')
      }
      await foto(`hoja_alojamiento_${pase}`)
      await cerrarHojas()
      // DÍAS: «Cómo llegar» sin candado
      await abrirDias()
      const ir = await ev("Boolean(document.querySelector('[data-alojamiento-dia=\"ir\"]'))")
      debe(ir, `${NOM}-${P}-dias-como-llegar`, 'el bloque del hotel de DÍAS lleva la flecha de «Cómo llegar»')
      debe(!(await hay('[data-alojamiento-dia="ir-candado"]')), `${NOM}-${P}-dias-sin-candado`, 'y sin candado')
      const href = await ev("document.querySelector('[data-alojamiento-dia=\"ir\"]')?.getAttribute('href') ?? ''")
      debe(/google\.com\/maps\/dir/.test(href) && /Cavour/.test(decodeURIComponent(href)), `${NOM}-${P}-dias-enlace`, href)
      debe((await todos('[data-alojamiento-dia-bloque]')).length === 1, `${NOM}-${P}-dias-un-bloque`, 'con un hotel hay un solo bloque de hotel en DÍAS')
      debe(!(await hay('[data-alojamiento-noches-linea]')), `${NOM}-${P}-dias-sin-noches-con-uno`, 'con un solo hotel no se repiten las noches en DÍAS')
      await ev("(() => { document.querySelector('[data-bloques-del-viaje]')?.scrollIntoView({ block: 'center' }); return true })()")
      await a.esp(500)
      await foto(`dias_1hotel_${pase}`)

      // ------------------------------------------------------------ 2 hoteles seguidos
      await poner({
        [f.seg]: hotel('Hotel Roma', { estancia: { entrada: f.start, salida: f.a2 } }),
        'extra:b': hotel('Hotel Termini', { estancia: { entrada: f.a2, salida: f.end }, lugar: { lat: 41.9, lng: 12.5, direccion: 'Via Giolitti 36' } }),
      })
      await abrirReservas()
      const cab2 = await texto('[data-aloj-cabecera]')
      debe(/Listo/.test(cab2), `${NOM}-${P}-2hoteles-listo`, `dos hoteles que cubren todas las noches: «${cab2}»`)
      const tarj = await ev(`document.querySelectorAll('[data-tarjeta-crema="aloj"]').length`)
      debe(tarj === 2, `${NOM}-${P}-2hoteles-tarjetas`, `${tarj} tarjetas, cada hotel la suya`)
      const fr = await todos('[data-alojamiento-franja]')
      debe(fr.length === 2 && fr.every((t) => /→/.test(t) && !/…/.test(t)), `${NOM}-${P}-2hoteles-franjas`, JSON.stringify(fr))
      const nn = await todos('[data-alojamiento-noches-tarjeta]')
      debe(nn[0] === '2 noches', `${NOM}-${P}-2hoteles-noches`, JSON.stringify(nn))
      debe(!(await hay('[data-alojamiento-aviso]')), `${NOM}-${P}-2hoteles-sin-avisos`, 'sin avisos')
      await foto(`reservas_2hoteles_${pase}`)
      // abrir la segunda tarjeta: «Cómo llegar» con su dirección
      await ev("(() => { document.querySelectorAll('[data-reserva-flecha=\"aloj\"]')[1]?.click(); return true })()")
      await a.esp(500)
      const hrefB = await ev("(() => { const t = document.querySelectorAll('[data-tarjeta-crema=\"aloj\"]')[1]; return t?.querySelector('[data-como-llegar-alojamiento]')?.getAttribute('href') ?? '' })()")
      debe(/Giolitti/.test(decodeURIComponent(hrefB)) || /41\.9/.test(hrefB), `${NOM}-${P}-2hoteles-como-llegar-b`, `el segundo hotel lleva su propio «Cómo llegar»: ${hrefB}`)
      // DÍAS: el segundo hotel va justo encima del día en que duerme allí
      await abrirDias()
      const orden = JSON.parse(await ev(`(() => {
        const lista = document.querySelector('[data-bloques-del-viaje]')?.parentElement; if (!lista) return JSON.stringify({ sin: true })
        const hijos = [...lista.children].map((e) => e.hasAttribute('data-bloques-del-viaje') ? 'B:' + [...e.querySelectorAll('[data-alojamiento-nombre]')].map((n) => n.textContent.trim()).join('+') : 'D')
        return JSON.stringify({ hijos })
      })()`))
      console.log('   orden DÍAS:', JSON.stringify(orden))
      const idxB = orden.hijos?.findIndex((h) => /Termini/.test(h)) ?? -1
      const idxA = orden.hijos?.findIndex((h) => /Hotel Roma/.test(h)) ?? -1
      debe(idxA === 0 && idxB > 1, `${NOM}-${P}-dias-orden`, `el primer hotel arriba del todo y el segundo en la lista, más abajo (A=${idxA}, B=${idxB})`)
      debe(orden.hijos && orden.hijos.slice(0, idxB).filter((h) => h === 'D').length === 2, `${NOM}-${P}-dias-encima-del-dia`, 'el segundo hotel va tras los 2 días que se duerme en el primero (encima del día 3)')
      const lineas = await todos('[data-alojamiento-noches-linea]')
      debe(lineas.length === 2 && lineas.every((t) => /→/.test(t) && /noche/.test(t)), `${NOM}-${P}-dias-noches`, JSON.stringify(lineas))
      debe((await todos('[data-alojamiento-dia="ir"]')).length === 2, `${NOM}-${P}-dias-dos-como-llegar`, 'cada hotel con su «Cómo llegar»')
      debe(!/Cambias de hotel/i.test(await ev('document.body.innerText')), `${NOM}-${P}-sin-cambias-de-hotel`, 'sin «Cambias de hotel» en el día')
      await ev("(() => { const b = [...document.querySelectorAll('[data-bloques-del-viaje]')].find((e) => /Termini/.test(e.innerText)); b?.scrollIntoView({ block: 'center' }); return true })()")
      await a.esp(700)
      await foto(`dias_2hoteles_${pase}`)

      // ------------------------------------------------------------ una noche sin hotel
      await poner({ [f.seg]: hotel('Hotel Roma', { estancia: { entrada: f.start, salida: f.a1 } }), 'extra:b': hotel('Hotel Termini', { estancia: { entrada: f.a2, salida: f.end } }) })
      await abrirReservas()
      const cab3 = await texto('[data-aloj-cabecera]')
      debe(/Falta 1 noche/.test(cab3), `${NOM}-${P}-falta-estado`, cab3)
      const av3 = await todos('[data-alojamiento-aviso="falta"]')
      debe(av3.length === 1 && /^Te falta alojamiento la noche del \d+( \+)? Añadir( Buscar alojamiento)?$/.test(av3[0]), `${NOM}-${P}-falta-aviso`, JSON.stringify(av3))
      await foto(`reservas_falta_una_${pase}`)
      await ev("(() => { document.querySelector('[data-alojamiento-aviso-boton=\"Añadir\"]')?.click(); return true })()")
      await a.esp(1300)
      const ent = await texto('[data-alojamiento-noches-campo="entrada"]')
      const sal = await texto('[data-alojamiento-noches-campo="salida"]')
      const nom = await ev("document.querySelector('input[data-alojamiento-nombre]')?.value ?? null")
      debe(nom === '' && /\d/.test(ent) && /\d/.test(sal), `${NOM}-${P}-anadir-ficha-vacia`, `«Añadir» abre una ficha VACÍA (nombre «${nom}») con esas noches: ${ent} → ${sal}`)
      debe(/^1 NOCHE$/.test(await texto('[data-alojamiento-noches-pastilla]')), `${NOM}-${P}-anadir-pastilla`, 'con la pastilla «1 NOCHE»')
      await foto(`hoja_nueva_noche_${pase}`)
      await cerrarHojas()
      // dos noches sin hotel
      await poner({ [f.seg]: hotel('Hotel Roma', { estancia: { entrada: f.start, salida: f.a1 } }) })
      await abrirReservas()
      const cab3b = await texto('[data-aloj-cabecera]')
      const nFalta = (lanza ? 4 : 2)
      debe(new RegExp(`Faltan ${nFalta} noches`).test(cab3b), `${NOM}-${P}-faltan-estado`, cab3b)
      const av3b = await todos('[data-alojamiento-aviso="falta"]')
      debe(av3b.length === 1 && /^Te falta alojamiento las noches del [\d, y]+( \+)? Añadir( Buscar alojamiento)?$/.test(av3b[0]), `${NOM}-${P}-faltan-aviso`, JSON.stringify(av3b))

      // ------------------------------------------------------------ dos hoteles la misma noche
      await poner({ [f.seg]: hotel('Hotel Roma'), 'extra:b': hotel('Hotel Termini', { estancia: { entrada: f.a1, salida: f.a2 } }) })
      await abrirReservas()
      const cab4 = await texto('[data-aloj-cabecera]')
      debe(/Revisa las noches/.test(cab4), `${NOM}-${P}-dobles-estado`, cab4)
      const av4 = await todos('[data-alojamiento-aviso="dobles"]')
      debe(av4.length === 1 && /^Tienes dos alojamientos la noche del \d+ Revisar Ajustar$/.test(av4[0]), `${NOM}-${P}-dobles-aviso`, JSON.stringify(av4))
      await foto(`reservas_dos_la_misma_noche_${pase}`)

      // ------------------------------------------------------------ noches fuera del viaje
      await poner({ [f.seg]: hotel('Hotel Roma', { estancia: { entrada: f.start, salida: f.a2 } }), 'extra:b': hotel('Hotel Termini', { estancia: { entrada: f.a2, salida: f.fuera } }) })
      await abrirReservas()
      const cab5 = await texto('[data-aloj-cabecera]')
      debe(/Revisa las noches/.test(cab5), `${NOM}-${P}-fuera-estado`, cab5)
      const av5 = await todos('[data-alojamiento-aviso="fuera"]')
      debe(av5.length === 1 && /^Hotel Termini tiene noches fuera de tu viaje Revisar$/.test(av5[0]), `${NOM}-${P}-fuera-aviso`, JSON.stringify(av5))
      await ev("(() => { document.querySelector('[data-alojamiento-aviso=\"fuera\"] button')?.click(); return true })()")
      await a.esp(1300)
      debe((await ev("document.querySelector('input[data-alojamiento-nombre]')?.value ?? null")) === 'Hotel Termini', `${NOM}-${P}-fuera-revisar`, '«Revisar» abre el lápiz de ese hotel')
      await cerrarHojas()
      debe((await todos('[data-alojamiento-aviso]')).length <= 2, `${NOM}-${P}-como-mucho-2`, 'como mucho 2 franjas')

      // ------------------------------------------------------------ guardar un segundo hotel desde la ficha vacía
      await poner({ [f.seg]: hotel('Hotel Roma', { estancia: { entrada: f.start, salida: f.a2 } }) })
      await abrirReservas()
      await ev("(async () => { const s = (await import('/src/store/useSubirReservaStore.ts')).useSubirReservaStore.getState(); s.pedirPuerta('alojamiento'); return true })()")
      await a.esp(1500)
      const vacia = await ev("document.querySelector('input[data-alojamiento-nombre]')?.value ?? null")
      debe(vacia === '', `${NOM}-${P}-otra-reserva-ficha-vacia`, '«+ Añadir otra reserva › Alojamiento» con un hotel ya puesto abre una ficha vacía')
      await ev("(() => { const i = document.querySelector('input[data-alojamiento-nombre]'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(i, 'Hotel Nuevo'); i.dispatchEvent(new Event('input', { bubbles: true })); return true })()")
      await a.esp(300)
      await ev("(() => { document.querySelector('[data-guardar-alojamiento]')?.click(); return true })()")
      await a.esp(1200)
      const guardados = JSON.parse(await ev(`JSON.stringify(Object.entries(${R}.getState().accommodationSelections).map(([k, h]) => [k.startsWith('extra:') ? 'extra' : 'primero', h.name, h.estancia ?? null]))`))
      debe(guardados.length === 2 && guardados.some((g) => g[0] === 'extra' && g[1] === 'Hotel Nuevo' && g[2]?.entrada === f.a2 && g[2]?.salida === f.end), `${NOM}-${P}-guardar-extra`, `se guarda como segundo hotel, con las noches que faltaban: ${JSON.stringify(guardados)}`)
      // papelera: quitar el primero deja al segundo como primero
      await ev(`(async () => { const q = await import('/src/lib/quitarAlojamiento.ts'); q.quitarAlojamiento(${JSON.stringify(f.seg)}); return true })()`)
      const tras = JSON.parse(await ev(`JSON.stringify(Object.keys(${R}.getState().accommodationSelections))`))
      debe(tras.length === 1 && tras[0] === f.seg, `${NOM}-${P}-quitar-primero`, `quitar el primero pasa el siguiente a ser el primero (${tras.join(',')})`)
    }

    // ------------------------------------------------------------ viajes de antes y la presupuesto
    await poner({ [f.seg]: hotel('Hotel Viejo', { reserva: { direccion: null, entrada: f.start, salida: f.end, noches: null, horaEntrada: null, horaSalida: null, telefono: null, localizador: null } }) })
    await abrirReservas()
    debe(/Listo/.test(await texto('[data-aloj-cabecera]')), `${NOM}-viaje-viejo`, 'un viaje de antes (un hotel con las fechas de su reserva) sigue «Listo», sin migración')
    const pr = await ev(`(async () => { const m = await import('/src/lib/presupuesto.ts'); const s = ${R}.getState(); const sel = { ...s.accommodationSelections, 'extra:z': { name: 'Otro', precio: { amount: 100, currency: 'EUR' } } }; try { const p = m.construirPresupuesto({ route: s.route, reservations: [], accommodationSelections: sel, transportBookings: {}, insuranceBooking: null, rentalVehicleBooking: null, otrosCoches: [], esimPrecios: {}, moneda: 'EUR', cambio: null, pago: true }); return JSON.stringify(JSON.stringify(p).includes('aloj-extra:z')) } catch (e) { return JSON.stringify('error ' + e.message) } })()`)
    debe(pr === 'true', `${NOM}-presupuesto`, `el precio de un segundo hotel entra en el presupuesto (${pr})`)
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

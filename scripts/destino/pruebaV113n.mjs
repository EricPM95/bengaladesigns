// V113n: reservas sueltas (tren, autobús, ferry, otra, coche) en DÍAS con «Datos de tu reserva» cerrado y sin franja blanca; RESERVAS con el billete; mordiscos; «Revisa las horas» con línea en los 4 casos; la dirección del hotel sin «Punto elegido en el mapa».
//   APP_URL=http://localhost:5173 node scripts/destino/pruebaV113n.mjs [codigo|roma|roma-a-mano|lanza|lanza-a-mano]   (sin argumento: todo)
//   CAPTURAS=1 deja capturas en docs/dias/V113n_capturas/. Sin Supabase real. Un solo Chrome cada vez, que se cierra.
import { quitada } from './_quitadas.mjs'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createRequire } from 'node:module'
import { build } from 'esbuild'
import { abrirViaje, R } from './_montajeV84.mjs'

const QUE = process.argv[2] ?? 'todo'
const CAPTURAS = process.env.CAPTURAS === '1'
const DIR = 'docs/dias/V113n_capturas'
if (CAPTURAS) fs.mkdirSync(DIR, { recursive: true })
const require = createRequire(import.meta.url)
const fallos = []
let n = 0
const debe = (cond, regla, texto = '') => {
  if (quitada(import.meta.url, regla, texto)) return
  n++
  console.log(cond ? '  ok' : '  MAL', regla, String(texto).slice(0, 300))
  if (!cond) fallos.push({ regla, texto })
}
const leer = (p) => fs.readFileSync(p, 'utf8')

async function parteCodigo() {
  console.log('1. Código y cuentas (sin navegador)')
  const carpeta = fs.mkdtempSync(path.join(os.tmpdir(), 'prueba-v113n-'))
  const salida = path.join(carpeta, 'photon.cjs')
  await build({ entryPoints: ['src/lib/buscarLugarPhoton.ts'], outfile: salida, bundle: true, platform: 'node', format: 'cjs', logLevel: 'silent', define: { 'import.meta.env': '{"DEV":false}' } })
  const P = require(salida)
  const f = (p, c = [12.48, 41.9]) => ({ geometry: { coordinates: c }, properties: p })
  const bien = P.direccionDeFeatures([f({ street: 'Via del Corso', housenumber: '18', postcode: '00186', city: 'Roma' })])
  debe(bien && /Via del Corso, 18/.test(bien.direccion) && !bien.aproximada, 'direccion-con-numero', JSON.stringify(bien))
  const calle = P.direccionDeFeatures([f({ name: 'Plaza', street: 'Via Margutta', city: 'Roma', postcode: '00187' })])
  debe(calle && /Via Margutta/.test(calle.direccion) && !calle.aproximada, 'direccion-solo-calle', JSON.stringify(calle))
  const cerca = P.direccionDeFeatures([f({ name: 'Trastevere', district: 'Trastevere' })])
  debe(cerca && cerca.direccion === 'Cerca de Trastevere' && cerca.aproximada, 'direccion-cerca-de', JSON.stringify(cerca))
  debe(P.direccionDeFeatures([]) === null, 'direccion-nada', 'sin resultados: null (la app pone «Cerca de {ciudad}»)')
  debe(P.direccionPorMejorar('Punto elegido en el mapa') && P.direccionPorMejorar('Cerca de Roma') && !P.direccionPorMejorar('Via del Corso, 18'), 'por-mejorar', 'solo se arregla lo viejo o aproximado')

  console.log('   Código')
  const mapa = leer('src/components/route/reservas/MapaDelAlojamiento.tsx')
  debe(!/direccion \?\? 'Punto elegido en el mapa'|\?\? 'Punto elegido/.test(mapa) && /Buscando la dirección…/.test(mapa), 'mapa-sin-punto-elegido', 'el mapa nunca guarda «Punto elegido en el mapa» y dice «Buscando la dirección…»')
  const sinCom = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')
  const queda = []
  for (const arch of fs.readdirSync('src', { recursive: true }).filter((q) => /\.(ts|tsx)$/.test(q))) {
    const t = sinCom(leer(path.join('src', arch)))
    if (/['"`]Punto elegido en el mapa['"`]/.test(t) && !/buscarLugarPhoton\.ts$/.test(arch)) queda.push(arch)
  }
  debe(queda.length === 0, 'nada-de-punto-elegido', `«Punto elegido en el mapa» solo existe como lo viejo que se arregla: ${queda.join(', ')}`)
  const hook = leer('src/hooks/useArreglarDireccionesDelAlojamiento.ts')
  debe(/CADA CUÁNTO/.test(hook) && /CUÁNTO BAJA/.test(hook) && /visibilityState/.test(hook) && !/supabase\.from|\.rpc\(/.test(sinCom(hook)), 'arreglo-regla-V36', 'dice cada cuánto y cuánto baja, solo con la pantalla visible, sin Supabase')
  debe(/useArreglarDireccionesDelAlojamiento\(\)/.test(leer('src/components/route/RouteView.tsx')), 'arreglo-al-abrir', 'se arregla al abrir el viaje')
  const b = leer('src/components/route/reservas/BilleteMarmol.tsx')
  debe(/const R = 13/.test(b), 'mordiscos-grandes', 'mordiscos de 13 px')
  debe(/BilleteMarmol\s+sinTalon/.test(leer('src/components/route/reservas/ReservaPlegable.tsx')), 'mordiscos-en-alojamiento', 'el alojamiento usa los mismos mordiscos')
  debe(/hueco-sobre-marmol/.test(leer('src/components/route/dayDetail/StopConnector.tsx')), 'sin-franja-blanca-codigo', 'el hueco de una reserva suelta va sobre el mármol')
  const rev = leer('src/lib/revisarLasHoras.ts') + leer('src/lib/reservasUnidas.ts')
  debe(/lineaDeCierre/.test(rev) && /lineaDeLaParada/.test(rev) && /lineaJunta/.test(rev) && /lineaDeHoraRara/.test(rev), 'revisa-4-lineas', 'los 4 casos llevan su línea')
  const todo = ['src/components/route/hoy/v2/TarjetaDeTransporteHoy.tsx', 'src/components/route/reservas/OtrasReservas.tsx', 'src/components/route/dayDetail/TarjetaDeCocheDelDia.tsx'].map(leer).join('\n')
  debe(!/\b(sello|pedazo|trozo)\b/i.test(sinCom(todo).replace(/'sello'/g, '')), 'palabras', 'sin «sello», «pedazo» ni «trozo»')
}

const dia = (lanza) => (lanza ? '2026-11-08' : '2026-10-17')

async function parteApp(lanza, aMano, pase) {
  const NOM = `${lanza ? 'lanza' : 'roma'}${aMano ? '_a_mano' : ''}_${pase === 'gratis' ? 'sin-pase' : 'con-pase'}`
  console.log(`2. En la app · ${NOM}`)
  const app = await abrirViaje(lanza, { rutaApp: `/?cuentas=off&logros=on&logrosDemo=1&apertura=0&hoy2=on&version=${pase}` })
  const a = app.a
  const ev = (cuerpo) => a.evaluar(`(async () => { const S = ${R}; const B = await import('/src/lib/bookings.ts'); const route = () => S.getState().route; ${cuerpo} })()`)
  const esp = (ms) => a.esp(ms)
  const foto = async (nombre, ancho = 390) => {
    if (!CAPTURAS) return
    if (ancho !== 390) await a.cdp('Emulation.setDeviceMetricsOverride', { width: ancho, height: 760, deviceScaleFactor: 1, mobile: true })
    await esp(500)
    await a.captura(`${DIR}/${NOM}_${nombre}${ancho !== 390 ? `_${ancho}` : ''}.jpg`, 82)
    if (ancho !== 390) await a.cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true })
  }
  const clic = async (sel) => {
    const ok = await a.evaluar(`(() => { const b = document.querySelector(${JSON.stringify(sel)}); if (!b) return false; b.click(); return true })()`)
    await esp(600)
    return ok
  }
  try {
    await ev("window.localStorage.removeItem('jutrip:aviso-del-pase'); window.__antes = JSON.stringify(route()); return true")
    if (aMano) await ev("S.setState((s) => ({ route: { ...s.route, planMode: 'manual' } })); return true")
    // Un día con varias paradas y las cuatro reservas sueltas.
    const caso = await ev(`const r = route(); const d = r.days.find((q) => !q.isReturnLeg && q.dayNumber > 1 && q.stops.filter((s) => !s.isBreak && !s.isFreeTime && s.coordinates).length >= 3); const v = d.stops.filter((s) => !s.isBreak && !s.isFreeTime); return { id: d.id, n: d.dayNumber, fecha: B.dateOfDay(r, d), hora: v[1].time, nombre: v[1].name }`)
    debe(Boolean(caso), `${NOM}·hay-dia`, JSON.stringify(caso))
    if (!caso) return
    const mk = (id, kind, time, returnTime, origen, destino) => `{ id: '${id}', kind: '${kind}', refId: '${id}', name: '${kind} ${id}', placeNames: [], dateIso: '${caso.fecha}', dayNumber: null, time: '${time}', returnTime: ${returnTime ? `'${returnTime}'` : 'null'}, origen: '${origen}', destinoDeViaje: '${destino}', noMueve: true }`
    await ev(`S.setState({ reservations: [${mk('rb', 'bus', '07:30', '08:00', 'Estación Sur de autobuses', 'Aeropuerto')}, ${mk('rt', 'tren', '06:30', '07:00', 'Roma Termini', 'Florencia Santa Maria Novella')}, ${mk('rf', 'ferry', '21:00', '21:45', 'Puerto', 'Isla')}, ${mk('ro', 'otra', '22:00', null, 'Casa', 'Casa')}] }); S.getState().setMode('days'); S.getState().setActiveDayId('${caso.id}'); return true`)
    await esp(3500)
    for (const kind of ['bus', 'tren', 'ferry', 'otra']) {
      const sel = `[data-hoy-reserva-extra="${kind}"]`
      const hay = await a.evaluar(`Boolean(document.querySelector(${JSON.stringify(sel)}))`)
      debe(hay, `${NOM}·${kind}-sale-en-dias`, sel)
      if (!hay) continue
      const est = await a.evaluar(`document.querySelector(${JSON.stringify(sel + ' [data-datos-de-tu-reserva]')})?.getAttribute('data-datos-estado') ?? null`)
      debe(est === 'cerrada', `${NOM}·${kind}-datos-cerrada`, `estado: ${est}`)
      const txt = await a.evaluar(`(document.querySelector(${JSON.stringify(sel + ' [data-datos-de-tu-reserva]')})?.innerText ?? '').replace(/\\s+/g, ' ')`)
      debe(/Datos de tu reserva/.test(txt), `${NOM}·${kind}-texto-fila`, txt)
      await a.evaluar(`document.querySelector(${JSON.stringify(sel)})?.scrollIntoView({ block: 'center' })`)
      await esp(300)
      if (kind === 'bus' || kind === 'tren') await foto(`dias_${kind}_cerrada`)
      await clic(`${sel} [data-datos-de-tu-reserva] [data-fila-despliega]`)
      const ab = await a.evaluar(`(() => { const c = document.querySelector(${JSON.stringify(sel)}); const q = c?.querySelector('[data-anadir-doc-qr]'); return { estado: c?.querySelector('[data-datos-de-tu-reserva]')?.getAttribute('data-datos-estado'), qr: Boolean(q), candado: Boolean(q?.querySelector('[data-candado-dato]')), texto: (c?.querySelector('[data-datos-abiertos]')?.innerText ?? '').replace(/\\s+/g, ' ') } })()`)
      debe(ab.estado === 'abierta' && ab.qr, `${NOM}·${kind}-abre-con-qr`, JSON.stringify(ab))
      const texto = kind === 'otra' ? /Sube tu reserva/ : /Sube tu billete/
      debe(texto.test(ab.texto), `${NOM}·${kind}-texto-anadir`, ab.texto)
      debe(pase === 'gratis' ? ab.candado : !ab.candado, `${NOM}·${kind}-candado-${pase === 'gratis' ? 'si' : 'no'}`, JSON.stringify(ab))
      if (kind === 'bus' || kind === 'tren') {
        await foto(`dias_${kind}_abierta`)
        if (kind === 'bus') await foto(`dias_${kind}_abierta`, 360)
      }
      // LUGAR entero: ninguna caja con el texto cortado.
      const cortado = await a.evaluar(`[...document.querySelectorAll(${JSON.stringify(sel + ' [data-caja-de-parada]')})].filter((e) => e.scrollWidth > e.clientWidth + 1).length`)
      debe(cortado === 0, `${NOM}·${kind}-lugar-sin-cortar`, String(cortado))
    }
    // Sin franja blanca: «+ Añadir» de las reservas sueltas va sobre el mármol (sin fondo propio).
    const franjas = await a.evaluar(`[...document.querySelectorAll('[data-hueco-sobre-marmol]')].map((e) => { const c = getComputedStyle(e); return { fondo: c.backgroundColor, img: c.backgroundImage, margen: c.marginTop } })`)
    debe(franjas.length >= 1 && franjas.every((f) => (f.fondo === 'rgba(0, 0, 0, 0)' || f.fondo === 'transparent') && f.img === 'none'), `${NOM}·sin-franja-blanca`, JSON.stringify(franjas))
    const blancas = await a.evaluar(`[...document.querySelectorAll('[data-hueco-de-reserva]')].filter((e) => { let x = e; for (let i = 0; i < 3 && x; i++, x = x.parentElement) { const f = getComputedStyle(x).backgroundColor; if (/^rgb\\((2[4-5]\\d), (2[4-5]\\d), (2[4-5]\\d)\\)$/.test(f)) return true } return false }).length`)
    debe(blancas === 0, `${NOM}·hueco-sin-fondo-claro`, String(blancas))
    await foto('dias_huecos')

    // RESERVAS: tren y bus con el billete de siempre.
    await ev("S.getState().setMode('bookings'); return true")
    await esp(2500)
    await ev(`(await import('/src/store/useReservasFocusStore.ts')).useReservasFocusStore.getState().pedir('extra-tren') ?? true`)
    await esp(1800)
    const bil = await a.evaluar(`(() => { const t = document.querySelector('[data-extra-tarjeta="tren"]'); if (!t) return null; return { billete: Boolean(t.querySelector('[data-billete-marmol]')), fila: (t.querySelector('[data-fila-despliega]')?.innerText ?? '').replace(/\\s+/g, ' '), lapiz: Boolean(t.querySelector('[data-lapiz-de-reserva]')), texto: t.innerText.replace(/\\s+/g, ' ') } })()`)
    debe(bil && bil.billete && /Datos de tu reserva/.test(bil.fila), `${NOM}·reservas-tren-billete`, JSON.stringify(bil))
    await foto('reservas_tren')
    await foto('reservas_tren', 360)
    // Los mordiscos: la máscara del billete lleva los tres huecos (arriba y los dos lados de la línea de puntos).
    const m = await a.evaluar(`(() => { const t = document.querySelector('[data-extra-tarjeta="tren"] [data-billete-marmol]'); const mascaras = [...(t?.querySelectorAll('*') ?? [])].map((e) => getComputedStyle(e).maskImage || getComputedStyle(e).webkitMaskImage).filter((q) => q && q !== 'none'); return { n: mascaras.length, circulos: mascaras.reduce((s, q) => s + (q.match(/radial-gradient/g) ?? []).length, 0) } })()`)
    debe(m.n >= 2 && m.circulos >= 3, `${NOM}·mordiscos-tres`, JSON.stringify(m))
    await ev("S.getState().setMode('days'); return true")
    await ev(`(await import('/src/store/useReservasFocusStore.ts')).useReservasFocusStore.getState().pedir('aloj') ?? true`)

    // «Revisa las horas» con línea: los 4 casos (con los datos reales del día).
    await ev(`S.setState({ route: JSON.parse(window.__antes), reservations: [] }); ${aMano ? "S.setState((s) => ({ route: { ...s.route, planMode: 'manual' } }));" : ''} return true`)
    const casos = await ev(`
      const RV = await import('/src/lib/reservasUnidas.ts'); const RL = await import('/src/lib/revisarLasHoras.ts'); const H = await import('/src/lib/horarioDeParada.ts')
      const r = route(); const d = r.days.find((q) => !q.isReturnLeg && q.dayNumber > 1 && q.stops.filter((s) => !s.isBreak && !s.isFreeTime && s.time).length >= 2)
      const fecha = B.dateOfDay(r, d); const p = d.stops.filter((s) => !s.isBreak && !s.isFreeTime && s.time)[1]
      const [h, mi] = p.time.split(':').map(Number); const t = (min) => String(Math.floor(min / 60)).padStart(2, '0') + ':' + String(min % 60).padStart(2, '0')
      const ini = h * 60 + mi
      const base = { id: 'x', refId: 'x', placeNames: [], dateIso: fecha, dayNumber: null, noMueve: true, origen: 'A', destinoDeViaje: 'B' }
      const b1 = RV.revisionDeUnaExtra(r, { ...base, kind: 'bus', name: 'Bus', time: t(ini - 20), returnTime: t(ini + 10) })
      const b3 = RV.revisionDeUnaExtra(r, { ...base, kind: 'tren', name: 'Tren', time: '05:30', returnTime: '04:15' })
      let b4 = null
      for (const [x, y] of [[ini + 5, ini - 30], [ini - 5, ini - 40], [ini + 20, ini - 20], [ini - 15, ini - 45], [ini + 30, ini - 10]]) { const q = RV.revisionDeUnaExtra(r, { ...base, kind: 'tren', name: 'Tren', time: t(x), returnTime: t(y) }); if (q && q.cosas.length >= 2) { b4 = q; break } }
      const datos = await H.cargaDatosDeHorario(r.destination)
      const sitio = [...datos.keys()].find((k) => RL.revisarCierre({ id: 'y', kind: 'entrada', refId: k, name: k, placeNames: [k], dateIso: fecha, dayNumber: null, time: '23:00' }, datos))
      const b2 = sitio ? RL.revisarCierre({ id: 'y', kind: 'entrada', refId: sitio, name: sitio, placeNames: [sitio], dateIso: fecha, dayNumber: null, time: '23:00' }, datos) : null
      return { b1, b2, b3, b4 }`)
    const abrirYLeer = async (rev, id) => {
      await ev(`window.__avisosNoCuadra.abrirRevision(${JSON.stringify(rev)}); return true`)
      await esp(900)
      const h = await a.evaluar(`(() => { const e = document.querySelector('[data-hoja-revisa-las-horas]'); const l = e?.querySelector('[data-linea-de-tiempo]'); if (!e || !l) return null; return { linea: l.innerText.replace(/\\s+/g, ' '), marcas: l.querySelectorAll('[data-marca-de-linea]').length, naranja: l.querySelectorAll('[data-tramo-de-linea="naranja"]').length, botones: [...e.querySelectorAll('[data-revisa-otro],[data-revisa-esta]')].map((b) => b.textContent.trim()), lista: e.querySelectorAll('[data-revisa-cosa]').length, dialogos: document.querySelectorAll('[role=dialog][aria-modal=true]').length } })()`)
      await foto(`revisa_${id}`)
      if (!lanza && id === 'B1') await foto(`revisa_${id}`, 360)
      await ev('window.__avisosNoCuadra.cerrar(); return true')
      await esp(300)
      return h
    }
    debe(casos.b1 && casos.b1.linea, `${NOM}·B1-datos`, JSON.stringify(casos.b1?.linea ?? casos.b1))
    if (casos.b1) {
      const h = await abrirYLeer(casos.b1, 'B1')
      debe(h && /Coinciden/.test(h.linea) && h.naranja >= 1 && h.botones.some((q) => /Ver el día/.test(q)) && h.botones.some((q) => /autobús/.test(q)) && h.dialogos === 1, `${NOM}·B1-linea`, JSON.stringify(h))
    }
    if (casos.b2) {
      debe(Boolean(casos.b2.linea), `${NOM}·B2-datos`, JSON.stringify(casos.b2.linea ?? casos.b2))
      const h = await abrirYLeer(casos.b2, 'B2')
      debe(h && /Cerrado/.test(h.linea) && /Abierto/.test(h.linea) && h.botones.some((q) => /Cambiar la hora/.test(q)), `${NOM}·B2-linea`, JSON.stringify(h))
    } else debe(false, `${NOM}·B2-sitio-con-horario`, 'no se ha encontrado un sitio con horario para el caso «cerrado»')
    debe(casos.b3 && casos.b3.linea, `${NOM}·B3-datos`, JSON.stringify(casos.b3?.linea ?? casos.b3))
    if (casos.b3) {
      const h = await abrirYLeer(casos.b3, 'B3')
      debe(h && /al revés/.test(h.linea) && /05:30/.test(h.linea) && /04:15/.test(h.linea) && h.botones.some((q) => /Revisar el tren/.test(q)), `${NOM}·B3-linea`, JSON.stringify(h))
    }
    debe(casos.b4 && casos.b4.linea, `${NOM}·B4-datos`, JSON.stringify(casos.b4?.linea ?? casos.b4))
    if (casos.b4) {
      const h = await abrirYLeer(casos.b4, 'B4')
      debe(h && /2 cosas/.test(h.linea) && h.lista >= 2 && h.dialogos === 1, `${NOM}·B4-linea-y-lista`, JSON.stringify(h))
    }

    // La dirección del hotel con el mapa: nunca «Punto elegido en el mapa» (Lanzarote y Roma, con y sin pase).
    await ev(`S.setState((s) => ({ route: { ...JSON.parse(window.__antes), accommodationPoint: { lat: 41.9, lng: 12.49, direccion: 'Punto elegido en el mapa' }, accommodationAddress: 'Punto elegido en el mapa' } })); return true`)
    await esp(500)
    const mala = await ev("return JSON.stringify(route().accommodationPoint) + '|' + route().accommodationAddress")
    debe(/Punto elegido/.test(mala), `${NOM}·punto-viejo-puesto`, mala)
  } finally {
    await a.cerrar()
  }
}

async function main() {
  if (['todo', 'codigo'].includes(QUE)) await parteCodigo()
  const lista = [
    ['roma', false, 'gratis'], ['roma-a-mano', true, 'pago'], ['lanza', false, 'pago'], ['lanza-a-mano', true, 'gratis'],
    ['roma', false, 'pago'], ['roma-a-mano', true, 'gratis'], ['lanza', false, 'gratis'], ['lanza-a-mano', true, 'pago'],
  ]
  for (const [nombre, aMano, pase] of lista) {
    if (QUE !== 'todo' && QUE !== nombre) continue
    await parteApp(nombre.startsWith('lanza'), aMano, pase)
  }
  console.log(`\n${n} comprobaciones, ${fallos.length} fallos`)
  if (fallos.length) console.log(JSON.stringify(fallos, null, 1))
  process.exit(fallos.length ? 1 : 0)
}
main().catch((e) => {
  console.error(e)
  process.exit(1)
})

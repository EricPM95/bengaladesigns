// V108e «La hoja que salta con el teclado, el lápiz de DÍAS y el aviso “Coincide con tu visita a…”».
//  1. (WebKit, iPhone 390×844, teclado simulado) con el teclado abierto, deslizar NO mueve la hoja: título y cruz a la vista, [Guardar] pulsable; en el coche, el alojamiento, el vuelo, la entrada, «otra» y el tren/ferry.
//  2. DÍAS: las reservas sueltas (ferry, tren, autobús, «otra», coche) llevan el lápiz de RESERVAS; abre la misma hoja; al guardar otra hora, la tarjeta se recoloca.
//  3. «Coincide con tu visita a…»: una sola cuenta (`reservasQueCoinciden`) para DÍAS (franja naranja) y RESERVAS (línea pequeña); se va sola al cambiar la hora.
//   APP_URL=http://localhost:5173 node scripts/destino/pruebaV108e.mjs [pura|roma|roma-a-mano|lanza|lanza-a-mano|webkit]   (sin argumento: todo, un navegador detrás de otro)
//   CAPTURAS=1 deja las capturas a 390 px en docs/dias/V108e_capturas/. Sin Supabase real. Un solo navegador cada vez, que se cierra.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createRequire } from 'node:module'
import { abrir, R } from './_montajeV76_b.mjs'

const QUE = process.argv[2] ?? 'todo'
const CAPTURAS = process.env.CAPTURAS === '1'
const DIR = 'docs/dias/V108e_capturas'
if (CAPTURAS) fs.mkdirSync(DIR, { recursive: true })
const fallos = []
let n = 0
const debe = (cond, regla, texto) => {
  n++
  console.log(cond ? '  ok' : '  MAL', regla, String(texto).slice(0, 320))
  if (!cond) fallos.push({ regla, texto })
}
const leer = (p) => fs.readFileSync(p, 'utf8')
const esp = (ms) => new Promise((r) => setTimeout(r, ms))

/* ------------------------------------------------------------------ */
function partePuraDeCodigo() {
  console.log('1. Código (sin navegador)')
  const t = leer('src/lib/tecladoDeHojas.ts')
  debe(/setTimeout\(\(\) => \{[\s\S]{0,200}cerrar\(\)/.test(t) && /300/.test(t), 'teclado-sin-saltos', 'la pieza del teclado no cierra al primer instante sin teclado (espera 300 ms)')
  debe(/medir\(true\)/.test(t), 'teclado-scroll', 'deslizar (scroll de la vista) no vuelve a mover el campo con scrollIntoView')
  const css = leer('src/index.css')
  debe(/html\[data-teclado\] body[\s\S]{0,120}overflow: hidden/.test(css), 'teclado-sin-pagina', 'con el teclado abierto la página de detrás no se desliza')
  const dias = leer('src/components/route/dayDetail/DayDetailPanel.tsx')
  debe(/useCoincidencias\(\)/.test(dias) && /EditorDeSueltoEnDias/.test(dias), 'dias-cableado', 'DÍAS usa useCoincidencias y el editor de las sueltas')
  const co = leer('src/components/route/reservas/CoincideConTuVisita.tsx')
  debe(/reservasQueCoinciden/.test(co) && /FranjaCoincideEnDias/.test(co) && /LineaCoincideEnReservas/.test(co), 'una-sola-cuenta', 'DÍAS y RESERVAS usan la misma función')
  debe(!/ENTRADA ·/.test(co) && !/ENTRADA ·/.test(leer('src/lib/reservasQueCoinciden.ts')), 'sin-pastilla', 'sin la pastilla «ENTRADA · 9:15»')
}

/** La cuenta pura, dentro de la página (el código es TypeScript). */
async function parteCuenta(ev) {
  console.log('2. La cuenta de «qué reservas coinciden»')
  const r = await ev(`(async () => {
    const m = await import('/src/lib/reservasQueCoinciden.ts')
    const coliseo = { inicio: 9 * 60 + 15, fin: 10 * 60 + 30 }
    const punto = (h, mi) => ({ inicio: h * 60 + mi, fin: null })
    return {
      cocheDentro: m.sePisan(punto(10, 0), coliseo),
      coche1045: m.sePisan(punto(10, 45), coliseo),
      cocheYFerry: m.sePisan(punto(10, 0), punto(10, 0)),
      distintos: m.sePisan(punto(10, 0), punto(10, 5)),
      alEntrar: m.sePisan(punto(9, 15), coliseo),
      alAcabar: m.sePisan(punto(10, 30), coliseo),
      dosTramos: m.sePisan({ inicio: 600, fin: 660 }, { inicio: 650, fin: 700 }),
      tramosSeguidos: m.sePisan({ inicio: 600, fin: 660 }, { inicio: 660, fin: 700 }),
      texto: m.textoParaDias({ con: { id: 'x', clase: 'entrada', dayId: 'd', inicio: 555, fin: 630, hora: '09:15', etiqueta: 'tu visita al Coliseo', esFreeTour: false } }),
      textoSuelta: m.textoParaDias({ con: { id: 'y', clase: 'suelta', dayId: 'd', inicio: 600, fin: null, hora: '10:00', etiqueta: 'tu ferry', esFreeTour: false } }),
      reservas: m.textoParaReservas({ con: { id: 'x', clase: 'entrada', dayId: 'd', inicio: 555, fin: 630, hora: '09:15', etiqueta: 'tu visita al Coliseo', esFreeTour: false } }),
    }
  })()`)
  debe(r.cocheDentro === true, 'ej-coche-10', 'coche a las 10:00 y Coliseo de 9:15 a 10:30: coinciden')
  debe(r.coche1045 === false, 'ej-coche-1045', 'coche a las 10:45: no coincide')
  debe(r.cocheYFerry === true, 'ej-coche-ferry', 'coche y ferry a la misma hora: coinciden')
  debe(r.distintos === false, 'ej-puntos', 'dos reservas sueltas a horas distintas: no coinciden')
  debe(r.alEntrar === true && r.alAcabar === false, 'ej-bordes', 'a la hora de entrar sí; justo a la hora en que acaba, no')
  debe(r.dosTramos === true && r.tramosSeguidos === false, 'ej-tramos', 'dos tramos que se cruzan sí; uno detrás de otro, no')
  debe(r.texto.titulo === 'Coincide con tu visita al Coliseo' && r.texto.detalle === 'Entras a las 9:15 y acabas hacia las 10:30', 'texto-dias', `${r.texto.titulo} / ${r.texto.detalle}`)
  debe(r.textoSuelta.titulo === 'Coincide con tu ferry · 10:00' && r.textoSuelta.detalle === null, 'texto-dias-sueltas', r.textoSuelta.titulo)
  debe(r.reservas === 'Coincide con tu visita al Coliseo (9:15)', 'texto-reservas', r.reservas)
}

/* ------------------------------------------------------------------ */
async function parteDestino(lanza, aMano) {
  const NOM = `${lanza ? 'lanza' : 'roma'}${aMano ? '-a-mano' : ''}`
  console.log(`3. En la app · ${NOM}`)
  const x = await abrir(lanza)
  const { a, ev, clicSel, montar } = x
  const hay = (s) => ev(`Boolean(document.querySelector(${JSON.stringify(s)}))`)
  const texto = (s) => ev(`(document.querySelector(${JSON.stringify(s)})?.innerText ?? '').replace(/\\s+/g, ' ').trim()`)
  const foto = async (nombre) => {
    if (CAPTURAS) await a.captura(`${DIR}/${NOM}_${nombre}.jpg`)
  }
  try {
    if (!lanza && !aMano) await parteCuenta(ev)
    const nombreSitio = lanza ? 'Timanfaya' : 'Coliseo'
    const REF = lanza ? 'Montañas del Fuego (Timanfaya)' : 'Coliseo, Foro y Palatino'
    const LUG = lanza ? ['Montañas del Fuego (Timanfaya)'] : ['Coliseo', 'Foro Romano y Palatino']
    await montar({ modo: 'bookings', alojamiento: true })
    // El día del sitio, con la entrada a las 9:15 y un ferry a las 10:00.
    const preparar = (pase) =>
      ev(`(async () => {
        sessionStorage.setItem('trazo:version', ${JSON.stringify(pase)})
        const st = ${R}
        const r = st.getState().route
        const re = new RegExp(${JSON.stringify(nombreSitio)}, 'i')
        const d = r.days.find((q) => !q.isReturnLeg && q.stops?.some((p) => re.test(p.name) && !/noche/i.test(p.name)))
        ${aMano ? "st.setState((q) => ({ route: { ...q.route, days: q.route.days.map((z) => ({ ...z, dayType: 'manual' })) } }))" : ''}
        const bk = await import('/src/lib/bookings.ts')
        const iso = bk.dateOfDay(st.getState().route, d)
        window.__dia = { id: d.id, iso }
        st.setState({
          otrosCoches: [], rentalVehicleBooking: null,
          reservations: [
            { id: 'res-entrada', kind: 'entrada', refId: ${JSON.stringify(REF)}, name: ${JSON.stringify(REF)}, placeNames: ${JSON.stringify(LUG)}, dateIso: iso, dayNumber: null, time: '09:15', precio: null, paraQuien: null },
            { id: 'res-ferry', kind: 'ferry', refId: 'res-ferry', name: 'Ferry de prueba', placeNames: [], dateIso: iso, dayNumber: null, time: '10:00', returnTime: '10:45', origen: 'Puerto A', destinoDeViaje: 'Puerto B', compania: 'Naviera', precio: null, paraQuien: null },
          ],
        })
        return true })()`)
    const abrirDias = async () => {
      await ev(`(async () => { const s = ${R}.getState(); s.setActiveDayId(window.__dia.id); s.setMode('days'); return true })()`)
      await a.esp(2600)
    }
    const hoyHoja = () => hay('[role=dialog][aria-modal=true]')
    const cerrarHojas = async () => {
      for (let i = 0; i < 3 && (await hoyHoja()); i++) {
        await ev("(() => { const b = document.querySelector('[data-hoja-cerrar]'); if (b) { b.click(); return true } const f = document.querySelector('[role=dialog][aria-modal=true] .trazo-notice-backdrop'); f?.click(); return true })()")
        await a.esp(600)
      }
    }

    for (const pase of ['gratis', 'completa']) {
      const P = pase === 'gratis' ? 'sin pase' : 'con pase'
      await preparar(pase)
      await abrirDias()
      // ---- DÍAS: la tarjeta suelta con lápiz y el aviso ----
      debe(await hay('[data-hoy-reserva-extra-id="res-ferry"]'), `${NOM}-${P}-tarjeta`, 'DÍAS enseña la tarjeta suelta del ferry (la de siempre: pastilla oscura y título en serif)')
      debe(await hay('[data-hoy-reserva-extra-id="res-ferry"] [data-hoy-insignia]'), `${NOM}-${P}-pastilla`, 'sigue con su pastilla oscura (no la tarjeta nueva de Design)')
      debe(await hay('[data-hoy-reserva-extra-id="res-ferry"] [data-lapiz="dias-ferry"]'), `${NOM}-${P}-lapiz`, 'lleva el lápiz de RESERVAS')
      const franja = await texto('[data-hoy-reserva-extra-id="res-ferry"] [data-coincide-franja]')
      debe(/^Coincide con tu visita (al|a) /.test(franja), `${NOM}-${P}-franja`, franja)
      debe(/Entras a las 9:15 y acabas hacia las \d{1,2}:\d{2}/.test(franja), `${NOM}-${P}-detalle`, franja)
      debe(!/ENTRADA ·/.test(franja), `${NOM}-${P}-sin-pastilla`, 'sin la pastilla «ENTRADA · 9:15»')
      if (pase === 'gratis') {
        await ev("(() => { document.querySelector('[data-hoy-reserva-extra-id=\"res-ferry\"]')?.scrollIntoView({ block: 'center' }); return true })()")
        await a.esp(700)
        await foto('dias_aviso')
      }
      // ---- RESERVAS: la línea pequeña en las dos tarjetas ----
      await ev(`(async () => { ${R}.getState().setMode('bookings'); return true })()`)
      await a.esp(900)
      await ev("(async () => { const f = (await import('/src/store/useReservasFocusStore.ts')).useReservasFocusStore.getState(); f.pedir('extra-ferry'); return true })()")
      await a.esp(1500)
      const lineaFerry = await texto('[data-extra-id="res-ferry"] [data-coincide-linea]')
      debe(/^Coincide con tu visita (al|a) .*\(9:15\)$/.test(lineaFerry), `${NOM}-${P}-reservas-ferry`, lineaFerry)
      if (pase === 'gratis') {
        await ev("(() => { document.querySelector('[data-extra-id=\"res-ferry\"]')?.scrollIntoView({ block: 'center' }); return true })()")
        await a.esp(700)
        await foto('reservas_aviso_ferry')
      }
      await ev("(async () => { const f = (await import('/src/store/useReservasFocusStore.ts')).useReservasFocusStore.getState(); f.pedir('entradas'); return true })()")
      await a.esp(1500)
      const lineaEntrada = await ev("(() => [...document.querySelectorAll('[data-coincide-linea]')].map((e) => e.innerText.replace(/\\s+/g, ' ').trim()).filter((t) => /ferry/.test(t)).join('|'))()")
      debe(/^Coincide con tu ferry \(10:00\)$/.test(lineaEntrada), `${NOM}-${P}-reservas-entrada`, lineaEntrada)
      // ---- Dos sueltas a la misma hora ----
      await ev(`(async () => { const st = ${R}; st.setState((q) => ({ reservations: [...q.reservations, { id: 'res-tren', kind: 'tren', refId: 'res-tren', name: 'Tren de prueba', placeNames: [], dateIso: window.__dia.iso, dayNumber: null, time: '10:00', returnTime: '11:00', origen: 'Estación A', destinoDeViaje: 'Estación B', compania: 'Trenes', precio: null, paraQuien: null }] })); return true })()`)
      await abrirDias()
      const dos = await ev("(() => [...document.querySelectorAll('[data-hoy-reserva-extra-id=\"res-tren\"] [data-coincide-franja]')].map((e) => e.innerText.replace(/\\s+/g, ' ').trim()).join(' | '))()")
      debe(/Coincide con tu ferry · 10:00/.test(dos) && /Coincide con tu visita (al|a) /.test(dos), `${NOM}-${P}-dos-sueltas`, dos)
      await ev(`(async () => { ${R}.setState((q) => ({ reservations: q.reservations.filter((z) => z.id !== 'res-tren') })); return true })()`)
      await a.esp(900)
      debe(!(await hay('[data-hoy-reserva-extra-id="res-tren"]')) && (await hay('[data-hoy-reserva-extra-id="res-ferry"] [data-coincide-franja]')), `${NOM}-${P}-borrar-otra`, 'al borrar el tren desaparece su tarjeta y el ferry sigue avisando solo por la entrada')
      // ---- El lápiz: abre la hoja de editar de RESERVAS; otra hora la recoloca y el aviso se va solo ----
      const orden = () => ev("(() => [...document.querySelectorAll('[data-hoy-reserva-extra-id], [data-stop-id]')].map((e) => e.getAttribute('data-hoy-reserva-extra-id') ?? 'parada').join(','))()")
      const antes = await orden()
      await clicSel('[data-hoy-reserva-extra-id="res-ferry"] [data-lapiz="dias-ferry"]')
      await a.esp(1500)
      debe(await hay('[data-extra-titulo]'), `${NOM}-${P}-hoja`, 'el lápiz abre la hoja de editar el ferry (la de RESERVAS)')
      debe((await ev("(document.querySelector('[data-campo-de-hora=\"extra-ferry-hora\"]')?.innerText ?? '')")).includes('10:00'), `${NOM}-${P}-hoja-con-datos`, 'con la hora guardada (10:00)')
      if (pase === 'gratis') await foto('dias_hoja_editar')
      // Hora nueva: 23:00 (la rueda: horas 23, minutos 00).
      await clicSel('[data-campo-de-hora="extra-ferry-hora"]')
      await a.esp(800)
      await ev("(() => { const o = [...document.querySelectorAll('[data-rueda-columna=\"Horas\"] [role=option]')].find((e) => e.textContent.trim() === '23'); o?.click(); return Boolean(o) })()")
      await a.esp(500)
      await ev("(() => { const o = [...document.querySelectorAll('[data-rueda-columna=\"Minutos\"] [role=option]')].find((e) => e.textContent.trim() === '00'); o?.click(); return Boolean(o) })()")
      await a.esp(500)
      await clicSel('[data-hoja-de-hora-guardar]')
      await a.esp(600)
      await ev("(() => { const b = [...document.querySelectorAll('[role=dialog] button')].find((x) => /^Guardar/.test((x.textContent || '').trim())); b?.click(); return Boolean(b) })()")
      await a.esp(1500)
      await ev("(() => { const b = [...document.querySelectorAll('button')].find((x) => /Guardarla igualmente|Guardar igualmente/.test(x.textContent || '')); b?.click(); return Boolean(b) })()")
      await a.esp(1200)
      const hora = await ev(`(async () => ${R}.getState().reservations.find((z) => z.id === 'res-ferry')?.time)()`)
      debe(hora === '23:00', `${NOM}-${P}-guarda`, `la hora guardada es ${hora}`)
      await cerrarHojas()
      await a.esp(800)
      const despues = await orden()
      debe(despues !== antes && despues.split(',').pop() === 'res-ferry', `${NOM}-${P}-recoloca`, `antes: ${antes} · después: ${despues}`)
      debe(!(await hay('[data-hoy-reserva-extra-id="res-ferry"] [data-coincide-franja]')), `${NOM}-${P}-aviso-se-va`, 'con otra hora el aviso desaparece solo')
      if (pase === 'gratis') {
        await ev("(() => { document.querySelector('[data-hoy-reserva-extra-id=\"res-ferry\"]')?.scrollIntoView({ block: 'center' }); return true })()")
        await a.esp(700)
        await foto('dias_aviso_se_va')
      }
      // Volver a chocar al guardar: se guarda igual y el aviso sale ya en la tarjeta (se pone la hora a mano, como lo hace la hoja).
      await ev(`(async () => { ${R}.setState((q) => ({ reservations: q.reservations.map((z) => (z.id === 'res-ferry' ? { ...z, time: '10:00' } : z)) })); return true })()`)
      await a.esp(900)
      debe(await hay('[data-hoy-reserva-extra-id="res-ferry"] [data-coincide-franja]'), `${NOM}-${P}-vuelve`, 'con la hora que choca, el aviso sale en la tarjeta (nunca se prohíbe)')
      // Un ferry a las 22:00 no coincide con nada.
      await ev(`(async () => { ${R}.setState((q) => ({ reservations: q.reservations.map((z) => (z.id === 'res-ferry' ? { ...z, time: '22:00' } : z)) })); return true })()`)
      await a.esp(900)
      debe(!(await hay('[data-coincide-franja]')) && !(await hay('[data-coincide-linea]')), `${NOM}-${P}-sin-choque`, 'sin choque, ni franja ni línea')
      await ev(`(async () => { ${R}.setState((q) => ({ reservations: q.reservations.map((z) => (z.id === 'res-ferry' ? { ...z, time: '10:00' } : z)) })); return true })()`)
    }

    // ---- Un coche suelto: lápiz, hoja y aviso (en Lanzarote, un coche de MÁS; el primero va en la llegada) ----
    await preparar('completa')
    await ev(`(async () => {
      const g = { id: 'coche-v108e', provider: 'Hertz', coche: 'Fiat 500', startDate: window.__dia.iso, endDate: window.__dia.iso, precio: null, lugarRecogida: 'Aeropuerto', horaRecogida: '10:00', lugarDevolucion: 'Aeropuerto', horaDevolucion: '21:00', codigo: null };
      ${R}.setState(${lanza ? "{ otrosCoches: [g], rentalVehicleBooking: { id: 'coche-principal', provider: 'Cicar', startDate: '2026-11-08', endDate: '2026-11-13', precio: null, horaRecogida: '09:00', horaDevolucion: '17:00' } }" : '{ rentalVehicleBooking: g }'})
      return true })()`)
    await abrirDias()
    const cocheId = lanza ? 'coche-v108e-recoge' : 'coche-v108e-recoge'
    debe(await hay(`[data-coche-evento-id="${cocheId}"]`), `${NOM}-coche-tarjeta`, 'DÍAS enseña «Recoges el coche» a su hora')
    debe(await hay(`[data-coche-evento-id="${cocheId}"] [data-lapiz="dias-coche"]`), `${NOM}-coche-lapiz`, 'con el lápiz de RESERVAS')
    const fCoche = await texto(`[data-coche-evento-id="${cocheId}"] [data-coincide-franja]`)
    debe(/^Coincide con tu visita (al|a) .*Entras a las 9:15/.test(fCoche), `${NOM}-coche-franja`, fCoche)
    await ev(`(() => { document.querySelector('[data-coche-evento-id="${cocheId}"]')?.scrollIntoView({ block: 'center' }); return true })()`)
    await a.esp(600)
    await foto('dias_coche_aviso')
    await clicSel(`[data-coche-evento-id="${cocheId}"] [data-lapiz="dias-coche"]`)
    await a.esp(1500)
    debe(await hay('[data-reserva-coche-campos]'), `${NOM}-coche-hoja`, 'el lápiz abre la hoja de «Tu reserva del coche»')
    await foto('dias_coche_hoja')
    await cerrarHojas()
    // RESERVAS: la línea en la tarjeta del coche
    await ev(`(async () => { ${R}.getState().setMode('bookings'); return true })()`)
    await a.esp(900)
    await ev("(async () => { (await import('/src/store/useReservasFocusStore.ts')).useReservasFocusStore.getState().pedir('coche'); return true })()")
    await a.esp(1800)
    const lc = await ev("(() => [...document.querySelectorAll('[data-coincide-linea]')].map((e) => e.innerText.replace(/\\s+/g, ' ').trim()).join('|'))()")
    debe(/Coincide con tu visita (al|a) .*\(9:15\)/.test(lc), `${NOM}-coche-reservas`, lc)
    await foto('reservas_coche_aviso')
  } finally {
    a.cerrar()
  }
}

/* ------------------------------------------------------------------ */
function cargarPlaywright() {
  const sitios = [process.cwd(), path.join(process.env.LOCALAPPDATA ?? os.homedir(), 'jutrip-pruebas', 'webkit')]
  for (const base of sitios) {
    if (!fs.existsSync(path.join(base, 'node_modules', 'playwright'))) continue
    return createRequire(path.join(base, 'x.js'))('playwright')
  }
  throw new Error('No encuentro Playwright (WebKit).')
}
const TECLADO = Number(process.env.TECLADO ?? 336)
const ANCHO = Number(process.env.ANCHO ?? 390)
const ALTO = Number(process.env.ALTO ?? 844)
const FALSO = `(() => { const t = new EventTarget(); const vv = { width: ${ANCHO}, height: ${ALTO}, offsetTop: 0, offsetLeft: 0, scale: 1, pageTop: 0, pageLeft: 0, addEventListener: t.addEventListener.bind(t), removeEventListener: t.removeEventListener.bind(t), dispatchEvent: t.dispatchEvent.bind(t) }
  Object.defineProperty(window, 'visualViewport', { value: vv, configurable: true })
  window.__vv = { poner(h, top = 0, escala = 1, evento = 'resize') { vv.height = h; vv.offsetTop = top; vv.scale = escala; t.dispatchEvent(new Event(evento)) } } })();`

async function parteWebkit() {
  console.log(`4. WebKit (${ANCHO}×${ALTO}, teclado simulado)`)
  const { webkit, devices } = cargarPlaywright()
  const navegador = await webkit.launch()
  const contexto = await navegador.newContext({ ...devices['iPhone 13'], viewport: { width: ANCHO, height: ALTO } })
  await contexto.route(/supabase\.co/, (r) => r.abort())
  await contexto.addInitScript(FALSO)
  await contexto.addInitScript('window.__sinVentanaDeUbicacion = true')
  const pagina = await contexto.newPage()
  const errores = []
  pagina.on('pageerror', (e) => errores.push(String(e)))
  const ev = (js) => pagina.evaluate(`(async () => (${js}))()`)
  const R2 = "(await import('/src/store/useRouteStore.ts')).useRouteStore"
  const foto = async (nombre) => {
    if (CAPTURAS) await pagina.screenshot({ path: `${DIR}/webkit_${nombre}.png` })
  }
  try {
    await pagina.goto((process.env.APP_URL ?? 'http://localhost:5173') + '/?cuentas=off&logros=off&apertura=0&hoy2=on&version=pago', { timeout: 240000 })
    for (let i = 0; i < 600 && !(await pagina.evaluate("typeof window.__rutaPrueba === 'function'").catch(() => false)); i++) await esp(500)
    await pagina.evaluate('window.__rutaPrueba().then(() => true)')
    for (let i = 0; i < 90 && !(await ev(`${R2}.getState().route ? true : false`).catch(() => false)); i++) await esp(1000)
    await esp(2500)
    for (let i = 0; i < 4; i++) {
      const h = await pagina.evaluate("(() => { const b = Array.from(document.querySelectorAll('button')).find((x) => /^(Siguiente|Entendido|Vale|Cerrar)$/.test((x.textContent || '').trim())); if (!b) return false; b.click(); return true })()")
      if (!h) break
      await esp(600)
    }
    await ev(`(async () => {
      const st = ${R2}
      const r = JSON.parse(JSON.stringify(st.getState().route))
      Object.assign(r, { arrivalFlightTime: '11:15', arrivalCodigo: 'VY 6102', arrivalCompania: 'Vueling', arrivalOtroPunto: 'Barcelona (El Prat)', arrivalOtraHora: '08:35', arrivalPointId: 'fco', departureFlightTime: '19:30', departureCodigo: 'VY 6105', departureCompania: 'Vueling', departureOtroPunto: 'Barcelona (El Prat)', departureOtraHora: '21:45', departurePointId: 'fco' })
      const seg = (await import('/src/lib/tuAlojamiento.ts')).estanciasDelViaje(r)[0]
      const bk = await import('/src/lib/bookings.ts')
      const d = r.days.find((q) => !q.isReturnLeg && q.stops?.some((p) => /Coliseo/i.test(p.name)))
      const iso = bk.dateOfDay(r, d)
      st.setState({ route: r, screen: 'route', accommodationSelections: seg ? { [seg.segmentDayId]: { name: 'Hotel Quirinale', precio: null } } : {},
        rentalVehicleBooking: { id: 'c1', provider: 'Hertz', coche: 'Fiat 500', startDate: iso, endDate: iso, precio: null, lugarRecogida: 'Aeropuerto', horaRecogida: '10:00', lugarDevolucion: 'Aeropuerto', horaDevolucion: '21:00', codigo: null },
        reservations: [{ id: 'res-entrada', kind: 'entrada', refId: 'Coliseo, Foro y Palatino', name: 'Coliseo, Foro y Palatino', placeNames: ['Coliseo', 'Foro Romano y Palatino'], dateIso: iso, dayNumber: null, time: '09:15', precio: null, paraQuien: null }, { id: 'res-ferry', kind: 'ferry', refId: 'res-ferry', name: 'Ferry de prueba', placeNames: [], dateIso: iso, dayNumber: null, time: '12:00', returnTime: '12:45', origen: 'A', destinoDeViaje: 'B', compania: 'N', precio: null, paraQuien: null }, { id: 'res-tren', kind: 'tren', refId: 'res-tren', name: 'Tren de prueba', placeNames: [], dateIso: iso, dayNumber: null, time: '15:00', returnTime: '16:00', origen: 'A', destinoDeViaje: 'B', compania: 'T', precio: null, paraQuien: null }, { id: 'res-otra', kind: 'otra', refId: 'res-otra', name: 'Otra de prueba', placeNames: [], dateIso: iso, dayNumber: null, time: '18:00', lugar: 'Un sitio', precio: null, paraQuien: null }] })
      st.getState().setActiveDayId(null); st.getState().setMode('bookings')
      return true })()`)
    await esp(2500)
    const VISTA = ALTO - TECLADO
    const medidas = () =>
      ev(`(() => { const ds = [...document.querySelectorAll('[role=dialog][aria-modal=true]')]; const dlg = ds[ds.length - 1]; if (!dlg) return null; const p = dlg.lastElementChild; const r = (e) => { if (!e) return null; const b = e.getBoundingClientRect(); return { top: Math.round(b.top), bottom: Math.round(b.bottom), h: Math.round(b.height) } }
        const t = dlg.querySelector('[data-titulo-de-hoja], [data-hoja-opciones-titulo], h1, h2, h3'); const x = dlg.querySelector('[data-hoja-cerrar], [aria-label="Cerrar"]'); const cuerpo = [...dlg.querySelectorAll('*')].find((e) => getComputedStyle(e).overflowY === 'auto' && e.scrollHeight > e.clientHeight)
        const g = [...dlg.querySelectorAll('button')].find((b) => /^Guardar|^Pon la compañía|^Hecho|^Listo/.test((b.textContent || '').trim()))
        return { panel: r(p), titulo: r(t), cruz: r(x), guardar: r(g), teclado: document.documentElement.hasAttribute('data-teclado'), scroll: cuerpo ? cuerpo.scrollTop : null, puedeDeslizar: Boolean(cuerpo) } })()`)
    const sacar = async (selector) => {
      await ev(`(() => { const dlg = [...document.querySelectorAll('[role=dialog][aria-modal=true]')].pop(); const escribe = (x) => x && x.offsetParent && (x.tagName === 'TEXTAREA' || (x.tagName === 'INPUT' && !['checkbox', 'radio', 'file', 'hidden', 'button', 'submit'].includes(x.type))); const e = [...document.querySelectorAll(${JSON.stringify(selector)})].find(escribe) ?? [...(dlg?.querySelectorAll('input, textarea') ?? [])].find(escribe); if (!e) return 'NO:' + (dlg?.outerHTML.slice(0, 600) ?? 'sin dialogo'); e.focus(); return true })()`).then((r) => { if (r !== true) console.log(r) })
      await esp(150)
      await ev(`window.__vv.poner(${VISTA})`)
      await esp(500)
    }
    const quitar = async () => {
      await ev("(() => { document.activeElement?.blur?.(); return true })()")
      await ev(`window.__vv.poner(${ALTO})`)
      await esp(500)
    }
    const cerrar = async () => {
      await quitar()
      for (let i = 0; i < 3; i++) {
        const h = await ev("Boolean(document.querySelector('[role=dialog][aria-modal=true]'))")
        if (!h) break
        await ev("(() => { const b = document.querySelector('[role=dialog][aria-modal=true] [data-hoja-cerrar], [role=dialog][aria-modal=true] [aria-label=\"Cerrar\"]'); b?.click(); return true })()")
        await esp(600)
      }
    }
    const comprobar = (nombre, m, paso, VIS = VISTA) => {
      debe(Boolean(m) && m.teclado, `webkit-${nombre}-teclado-${paso}`, 'la hoja sigue con el teclado puesto (data-teclado)')
      debe(m && m.panel.top >= 0 && m.panel.bottom <= VIS, `webkit-${nombre}-dentro-${paso}`, `la hoja queda en lo que se ve (${m?.panel.top}-${m?.panel.bottom} de ${VIS})`)
      debe(m && m.titulo && m.titulo.top >= 0 && m.titulo.bottom <= VIS && m.titulo.top >= m.panel.top, `webkit-${nombre}-titulo-${paso}`, `el título se ve (${m?.titulo?.top}-${m?.titulo?.bottom})`)
      debe(m && (!m.cruz || (m.cruz.top >= 0 && m.cruz.bottom <= VIS)), `webkit-${nombre}-cruz-${paso}`, `la cruz se ve (${m?.cruz?.top}-${m?.cruz?.bottom})`)
      debe(m && (!m.guardar || m.puedeDeslizar || (m.guardar.bottom <= VIS && m.guardar.top >= m.panel.top)), `webkit-${nombre}-guardar-${paso}`, `[Guardar] se ve y se puede pulsar (${m?.guardar?.top}-${m?.guardar?.bottom})`)
    }
    /** Con el teclado: antes de deslizar, deslizando y con los saltos raros de Safari (la vista visible se mueve, la escala y el alto cambian un instante, el foco pasa por el cuerpo). */
    const caso = async (nombre, abrirHoja, campo) => {
      await abrirHoja()
      await esp(1500)
      const sin = await medidas()
      if (!sin) {
        debe(false, `webkit-${nombre}-abre`, 'la hoja no se abre')
        return
      }
      debe(sin.panel.bottom === ALTO, `webkit-${nombre}-sin-teclado`, `sin teclado la hoja está abajo del todo (${sin.panel.bottom})`)
      await sacar(campo)
      const a1 = await medidas()
      comprobar(nombre, a1, 'antes-de-deslizar')
      debe(a1 && a1.panel.top <= 12 && a1.panel.bottom >= VISTA - 52, `webkit-${nombre}-estirada`, `(V130e) con el teclado la hoja llega casi arriba (${a1?.panel.top}-${a1?.panel.bottom} de ${VISTA}; antes medía ${sin.panel.h})`)
      await foto(`${nombre}_1_antes_de_deslizar`)
      // Deslizar los campos por dentro.
      await ev("(() => { const dlg = [...document.querySelectorAll('[role=dialog][aria-modal=true]')].pop(); const c = [...dlg.querySelectorAll('*')].find((e) => getComputedStyle(e).overflowY === 'auto' && e.scrollHeight > e.clientHeight) ?? dlg.lastElementChild; c.scrollTop = 120; return true })()")
      await esp(300)
      // Lo que hace Safari al deslizar: la vista visible se mueve, la escala baja y sube un instante, el alto bota y el foco pasa por el cuerpo.
      await ev(`window.__vv.poner(${VISTA}, 90, 1, 'scroll')`)
      await ev(`window.__vv.poner(${VISTA}, 90, 1.08, 'resize')`)
      await ev(`window.__vv.poner(${VISTA + 70}, 60, 1, 'resize')`)
      await ev("(() => { const e = document.activeElement; window.__foco = e; e.blur(); return true })()")
      await esp(120)
      const m1 = await medidas()
      comprobar(nombre, m1, 'durante-el-salto', 60 + VISTA + 70)
      await ev(`(() => { window.__foco.focus(); return true })()`)
      await ev(`window.__vv.poner(${VISTA}, 0, 1, 'resize')`)
      await esp(500)
      const m2 = await medidas()
      comprobar(nombre, m2, 'despues-de-deslizar')
      debe(m2 && m2.panel.h === a1.panel.h, `webkit-${nombre}-alto`, `la hoja no cambia de alto (${a1.panel.h} → ${m2?.panel.h})`)
      await foto(`${nombre}_2_despues_de_deslizar`)
      // Al final de los campos, [Guardar] se puede ver y pulsar.
      await ev("(() => { const dlg = [...document.querySelectorAll('[role=dialog][aria-modal=true]')].pop(); const c = [...dlg.querySelectorAll('*')].find((e) => getComputedStyle(e).overflowY === 'auto' && e.scrollHeight > e.clientHeight); if (c) c.scrollTop = c.scrollHeight; return true })()")
      await esp(400)
      const m3 = await medidas()
      debe(m3 && (!m3.guardar || (m3.guardar.bottom <= VISTA && m3.guardar.top >= m3.panel.top)), `webkit-${nombre}-guardar-al-final`, `al final de los campos [Guardar] se ve (${m3?.guardar?.top}-${m3?.guardar?.bottom} de ${VISTA})`)
      await cerrar()
      const f = await medidas()
      debe(f === null || f.panel.bottom === ALTO, `webkit-${nombre}-cierra`, `al cerrar el teclado y la hoja, todo vuelve (${JSON.stringify(f?.panel)} teclado=${f?.teclado} ${await ev("[...document.querySelectorAll('[role=dialog][aria-modal=true]')].pop()?.innerText.slice(0, 120) ?? ''")})`)
    }
    const abrirLapiz = (sel, bloque) => async () => {
      await ev(`(async () => { const s = ${R2}.getState(); s.setMode('bookings'); return true })()`)
      await esp(900)
      await ev(`(async () => { (await import('/src/store/useReservasFocusStore.ts')).useReservasFocusStore.getState().pedir('${bloque}'); return true })()`)
      await esp(1800)
      await ev(`(() => { const b = document.querySelector(${JSON.stringify(sel)}); b?.scrollIntoView({ block: 'center' }); b?.click(); return Boolean(b) })()`)
    }
    // El coche: el lápiz de DÍAS (la misma hoja que RESERVAS).
    await caso(
      'coche',
      async () => {
        await ev(`(async () => { const s = ${R2}.getState(); const d = s.route.days.find((q) => !q.isReturnLeg && q.stops?.some((p) => /Coliseo/i.test(p.name))); s.setActiveDayId(d.id); s.setMode('days'); return true })()`)
        await esp(2600)
        await ev("(() => { const b = document.querySelector('[data-lapiz=\"dias-coche\"]'); b?.scrollIntoView({ block: 'center' }); b?.click(); return Boolean(b) })()")
      },
      '[data-reserva-coche-campos] input',
    )
    // Ferry y «otra»: la hoja de «+ Añadir una reserva».
    for (const tipo of ['ferry', 'tren', 'otra']) {
      await caso(
        tipo === 'otra' ? 'otra-reserva' : tipo,
        async () => {
          await ev(`(async () => { ${R2}.getState().setMode('bookings'); return true })()`)
          await esp(800)
          await ev(`window.__anadirReserva.getState().abrirFormulario('${tipo}', 'res-${tipo}')`)
        },
        '[data-extra-campo="compania"], [data-extra-campo="nombre"], [data-extra-campo] input, [role=dialog] input',
      )
    }
    // Alojamiento: el lápiz de «Tu alojamiento».
    await caso('alojamiento', abrirLapiz('[data-lapiz="aloj-arriba"]', 'aloj'), '[role=dialog] input')
    // La entrada: el lápiz de la tarjeta de la entrada reservada (cambiar el sitio, el día y la hora) y «Añádela» si no hay.
    await caso('entrada', abrirLapiz('[data-lapiz="entrada-arriba"], [data-lapiz="entrada-datos"]', 'entradas'), '[role=dialog] input')
    // El vuelo: la hoja «Tu vuelo» desde «Llegada y vuelta».
    await caso(
      'vuelo',
      async () => {
        await ev(`(async () => { ${R2}.getState().setMode('bookings'); return true })()`)
        await esp(900)
        await ev("(async () => { (await import('/src/store/useReservasFocusStore.ts')).useReservasFocusStore.getState().pedir('llegada'); return true })()")
        await esp(1800)
        await ev("(() => { const b = document.querySelector('[data-cambiar-mitad]'); b?.scrollIntoView({ block: 'center' }); b?.click(); return Boolean(b) })()")
      },
      '[role=dialog] input',
    )
    debe(errores.length === 0, 'webkit-sin-errores', errores.slice(0, 2).join(' | '))
  } finally {
    await navegador.close()
  }
}

/* ------------------------------------------------------------------ */
if (QUE === 'pura' || QUE === 'todo') partePuraDeCodigo()
for (const [clave, lanza, aMano] of [['roma', false, false], ['roma-a-mano', false, true], ['lanza', true, false], ['lanza-a-mano', true, true]]) {
  if (QUE === clave || QUE === 'todo') {
    try {
      await parteDestino(lanza, aMano)
    } catch (e) {
      debe(false, `error-${clave}`, `la prueba se paró: ${String(e?.message ?? e).slice(0, 400)}`)
    }
  }
}
if (QUE === 'webkit' || QUE === 'todo') {
  try {
    await parteWebkit()
  } catch (e) {
    debe(false, 'error-webkit', `la prueba se paró: ${String(e?.message ?? e).slice(0, 400)}`)
  }
}
console.log(`\n${n - fallos.length} bien, ${fallos.length} mal`)
for (const f of fallos) console.log('  MAL', f.regla, '·', String(f.texto).slice(0, 200))
process.exit(fallos.length ? 1 : 0)

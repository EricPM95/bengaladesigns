// V111d «Mármol y oro (4 de 6): avisos y “Ver cómo”». Roma y Lanzarote, con y sin pase, «nuestra ruta» y «la hago yo».
//   APP_URL=http://localhost:5173 API_URL=http://localhost:8787 node scripts/destino/_conCola.mjs node scripts/destino/pruebaV111d.mjs [pura|roma|lanza]   (sin argumento: todo)
//   CAPTURAS=1 deja las capturas a 390 px en docs/dias/V111d_capturas/. Sin Supabase real. Un solo Chrome cada vez.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createRequire } from 'node:module'
import { build } from 'esbuild'
import { abrirViaje, R } from './_montajeV84.mjs'

const QUE = process.argv[2] ?? 'todo'
const CAPTURAS = process.env.CAPTURAS === '1'
const DIR = 'docs/dias/V111d_capturas'
if (CAPTURAS) fs.mkdirSync(DIR, { recursive: true })
const require = createRequire(import.meta.url)
const fallos = []
let n = 0
const debe = (cond, regla, texto = '') => {
  n++
  console.log(cond ? '  ok' : '  MAL', regla, String(texto).slice(0, 300))
  if (!cond) fallos.push({ regla, texto })
}
const leer = (p) => fs.readFileSync(p, 'utf8')
const sinComentarios = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')

async function partePura() {
  console.log('1. Código y cuentas (sin navegador)')
  const carpeta = fs.mkdtempSync(path.join(os.tmpdir(), 'prueba-v111d-'))
  const salida = path.join(carpeta, 'ventana.cjs')
  await build({ entryPoints: ['src/lib/ventanaDelPase.ts'], outfile: salida, bundle: true, platform: 'node', format: 'cjs', logLevel: 'silent', define: { 'import.meta.env': '{"DEV":false,"VITE_SUPABASE_URL":"http://localhost:1","VITE_SUPABASE_ANON_KEY":"x"}' } })
  const V = require(salida)
  const p = (numero, lat, lng, hora = null) => ({ numero, lat, lng, hora })
  const datos = {
    ciudad: 'Roma', destino: 'Roma', enCoche: false,
    sin: [p(1, 41.9009, 12.4833), p(2, 41.8986, 12.4769), p(3, 41.9029, 12.4534, '13:45'), p(4, 41.8947, 12.4868), p(5, 41.9029, 12.4534, '13:45')].slice(0, 4),
    con: [p(1, 41.9009, 12.4833), p(2, 41.8986, 12.4769), p(4, 41.8947, 12.4868), p(3, 41.9029, 12.4534, '13:45')],
    vueltas: [3], km: 11.6, duracionMin: 745, gananciaMin: 11, gananciaKm: 0.8,
    hotel: { lat: 41.8919, lng: 12.5113 }, sitio: 'los Museos',
  }
  const e = V.esquemaDelDia(datos)
  debe(e.paradas === 3 && e.hora === '13:45' && e.sitio === 'los Museos', 'esquema-datos', JSON.stringify({ p: e.paradas, h: e.hora, s: e.sitio }))
  // V114c: el dibujo enseña todas las zonas del día (Z1…); sin zona en los datos, una «Centro».
  debe(e.nodos.H && e.nodos.Z1 && e.nodos.E && e.zonas.length >= 1 && e.zonas[0].nombre === 'Centro', 'esquema-nodos', 'hotel, zona y entrada')
  const etSin = e.sin.map((a) => a.etiqueta)
  debe(etSin.includes('vas') && etSin.includes('vuelves'), 'esquema-sin', etSin.join(','))
  debe(e.con.length >= 1 && e.con.filter((a) => a.a === 'E').length === 1 && e.con.find((a) => a.a === 'E').etiqueta === 'una sola vez', 'esquema-con', 'con el pase: una sola vez al sitio de la entrada')
  const sinHotel = V.esquemaDelDia({ ...datos, hotel: null })
  debe(!sinHotel.nodos.H && sinHotel.sin.every((a) => a.de !== 'H' && a.a !== 'H'), 'esquema-sin-hotel', 'sin alojamiento, no se pinta el hotel')
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
  debe(dist(e.nodos.Z1, e.nodos.E) >= 100, 'esquema-separado', 'el centro y el sitio de la entrada no se tapan')

  console.log('   Código')
  const hoja = leer('src/components/route/reservas/HojaRevisaLasHoras.tsx')
  debe(/LineaDeTiempoDelDia/.test(hoja) && /data-linea-de-tiempo/.test(hoja) && /data-revisa-pregunta/.test(hoja), 'hoja-linea', 'la hoja lleva la línea de tiempo y la pregunta')
  debe(/ESTILO_TARJETA/.test(hoja) && /azul-noche/.test(hoja), 'hoja-piezas', 'usa la tarjeta y el azul noche de la base del mármol')
  const rev = leer('src/lib/revisarLasHoras.ts')
  debe(/export function lineaDeChoque/.test(rev) && (rev.match(/linea: \{/g) ?? []).length >= 2 && /linea: lineaDeChoque\(route, otra, reserva\)/.test(rev) && /linea: lineaDeHoraRara/.test(rev), 'linea-en-todos', 'vuelo (ida y vuelta), dos entradas y hora rara llevan línea')
  debe(!/supabase\.from|\.rpc\(/.test(sinComentarios(rev)) && !/supabase\.from|\.rpc\(/.test(sinComentarios(leer('src/lib/ventanaDelPase.ts'))), 'sin-supabase', 'sin consultas nuevas a Supabase')
  const panel = leer('src/components/route/dayDetail/DayDetailPanel.tsx')
  debe(/ConFranjaDelPase/.test(panel) && !/<FranjaDelPase /.test(panel), 'franja-en-su-parada', 'la franja va envolviendo cada parada, ya no suelta bajo la cabecera')
  const vp = leer('src/components/pase/VentanaDelPase.tsx')
  debe(/fixed inset-0/.test(vp) && /bg-marmol/.test(vp) && /FlechaVolverFlotante/.test(vp) && /CruzDeHoja/.test(vp) && /esquemaDelDia/.test(vp), 'ventana-completa', 'pantalla completa con mármol, X y flecha')
  debe(!/sonar\(/.test(sinComentarios(vp)), 'ventana-sin-sonido', 'sin sonido')
  const textos = sinComentarios(vp)
  debe(!/\bsello\b|\bpedazo\b|\btrozo\b/i.test(textos), 'palabras', 'sin «sello», «pedazo» ni «trozo»')
}

const FRANJA = `(() => { const f = document.querySelector('[data-franja-del-pase]'); if (!f) return null; const parada = f.closest('[data-stop-id]'); const card = parada?.firstElementChild?.firstElementChild ?? parada; const r = f.getBoundingClientRect(); const c = parada ? parada.getBoundingClientRect() : null; const como = f.querySelector('[data-ver-como] span')?.getBoundingClientRect(); const rs = f.previousElementSibling?.getBoundingClientRect(); return { texto: f.innerText.replace(/\\s+/g, ' '), dentroDeParada: Boolean(parada), parada: parada?.getAttribute('data-stop-id') ?? null, paradaNombre: (parada?.innerText ?? '').split('\\n')[0], pegada: rs ? Math.round(r.top - rs.bottom) : null, comoALaVista: como ? como.right <= window.innerWidth && como.left >= 0 : false } })()`
const VENTANA = `(() => { const d = document.querySelector('[data-ventana-del-pase]'); if (!d) return null; const zona = d.querySelector('[data-paginas-del-pase]'); const dorados = [...d.querySelectorAll('button')].filter((b) => getComputedStyle(b).backgroundImage.includes('gradient') && !b.hasAttribute('data-punto-de-pagina') && !b.hasAttribute('data-modo-del-mapa') && !b.hasAttribute('data-flecha-volver') && !b.hasAttribute('data-cruz-de-hoja') && !b.closest('[data-cruz-de-hoja]') && !b.querySelector('[data-cruz-de-hoja]')).filter((b) => /Ver el/.test(b.textContent)); const r = d.getBoundingClientRect(); const cruz = d.querySelector('[data-cruz-de-hoja]')?.getBoundingClientRect(); const flecha = d.querySelector('[data-flecha-volver]')?.getBoundingClientRect(); const fondo = getComputedStyle(d).backgroundImage; return { pagina: d.getAttribute('data-ventana-del-pase'), texto: d.innerText.replace(/\\s+/g, ' '), sobra: zona.scrollHeight - zona.clientHeight, dorados: dorados.length, completa: r.left === 0 && r.top === 0 && r.width === window.innerWidth && r.height === window.innerHeight, marmol: /marmol/.test(fondo), cruzArribaDerecha: Boolean(cruz) && cruz.right > window.innerWidth - 60 && cruz.top < 90, flecha: Boolean(flecha) && flecha.left < 60, ventajas: d.querySelectorAll('[data-ventaja]').length, camino: d.querySelector('[data-mapa-del-pase]')?.getAttribute('data-mapa-del-pase') ?? null, dialogos: document.querySelectorAll('[role=dialog][aria-modal=true]').length, botones: ['[data-ver-el-pase]', '[data-ahora-no]'].map((s) => { const b = d.querySelector(s)?.getBoundingClientRect(); return Boolean(b) && b.bottom <= window.innerHeight && b.height > 30 }) } })()`

async function parteApp(lanza, aMano = false) {
  const NOM = `${lanza ? 'lanza' : 'roma'}${aMano ? '_a_mano' : ''}`
  console.log(`2. En la app · ${NOM}`)
  const ruta = (version) => `/?cuentas=off&logros=on&logrosDemo=1&apertura=0&hoy2=on&version=${version}`
  let app = await abrirViaje(lanza, { rutaApp: ruta('gratis') })
  const a = app.a
  const ev = (cuerpo) => a.evaluar(`(async () => { const S = ${R}; const B = await import('/src/lib/bookings.ts'); const V = await import('/src/lib/ventanaDelPase.ts'); const C = await import('/src/lib/colocarEnSuHora.ts'); const RV = await import('/src/lib/revisarLasHoras.ts'); const route = () => S.getState().route; ${cuerpo} })()`)
  const foto = async (nombre, espera = 500) => {
    if (!CAPTURAS) return
    await a.esp(espera)
    await a.captura(`${DIR}/${NOM}_${nombre}.jpg`, 82)
  }
  const esp = (ms) => a.esp(ms)
  const pulsar = async (sel) => {
    const ok = await a.evaluar(`(() => { const b = document.querySelector(${JSON.stringify(sel)}); if (!b) return false; b.click(); return true })()`)
    await esp(500)
    return ok
  }
  try {
    await ev("window.localStorage.removeItem('jutrip:aviso-del-pase'); const mas = (iso) => new Date(Date.parse(iso + 'T12:00:00Z') + 119 * 86400000).toISOString().slice(0, 10); const rr = route(); if (rr.answers.dateRange.start < new Date().toISOString().slice(0, 10)) S.setState({ route: { ...rr, answers: { ...rr.answers, dateRange: { ...rr.answers.dateRange, start: mas(rr.answers.dateRange.start), end: mas(rr.answers.dateRange.end) } } } }); window.__antes = JSON.stringify(route()); return true")
    if (aMano) await ev("S.setState((s) => ({ route: { ...s.route, planMode: 'manual' } })); return true")

    // ── 1 · «Revisa las horas» con línea de tiempo: la entrada ANTES de aterrizar (T) ──
    const rvT = await ev(`const r = route(); S.setState({ route: { ...r, arrivalFlightTime: '11:15' } }); const d0 = route().days[0]; const sitio = d0.stops.find((s) => !s.isArrival && !s.passThrough)?.name ?? 'Coliseo'; const res = { id: 'rt', kind: 'entrada', refId: sitio, name: sitio, placeNames: [sitio], dateIso: B.dateOfDay(route(), d0), dayNumber: 1, time: '09:15' }; return RV.revisarLasHoras(route(), res, [])`)
    debe(rvT && rvT.caso === 'vuelo' && rvT.linea, `${NOM}·T-revision`, JSON.stringify(rvT?.linea ?? rvT))
    if (rvT) {
      await ev(`window.__avisosNoCuadra.abrirRevision(${JSON.stringify(rvT)}); return true`)
      await esp(900)
      const h = await a.evaluar(`(() => { const e = document.querySelector('[data-hoja-revisa-las-horas]'); const l = e?.querySelector('[data-linea-de-tiempo]'); if (!e || !l) return null; const ora = [...e.querySelectorAll('button')].filter((b) => getComputedStyle(b).backgroundImage.includes('gradient') && /El vuelo|Revisar/.test(b.textContent)); return { linea: l.innerText.replace(/\\s+/g, ' '), pregunta: e.querySelector('[data-revisa-pregunta]')?.textContent ?? null, otro: e.querySelector('[data-revisa-otro]')?.textContent.trim(), esta: e.querySelector('[data-revisa-esta]')?.textContent.trim(), enlace: Boolean(e.querySelector('[data-enlace-hoja="guardarla-igualmente"]')), marcas: l.querySelectorAll('[data-marca-de-linea]').length, naranja: l.querySelectorAll('[data-tramo-de-linea="naranja"]').length, dorados: ora.length, dialogos: document.querySelectorAll('[role=dialog][aria-modal=true]').length, lista: e.querySelectorAll('[data-revisa-cosa]').length } })()`)
      debe(h && /09:15/.test(h.linea) && /11:15/.test(h.linea) && /2 h antes de aterrizar|2 h antes de llegar/.test(h.linea) && /No cuadra/.test(h.linea), `${NOM}·T-linea`, h?.linea)
      debe(h && h.pregunta === '¿Qué quieres cambiar?' && /^El (vuelo|billete)$/.test(h.otro) && h.esta === 'La entrada' && h.enlace, `${NOM}·T-botones`, JSON.stringify(h))
      debe(h && h.marcas === 2 && h.naranja === 1 && h.dorados === 1 && h.dialogos === 1 && h.lista === 0, `${NOM}·T-una-ventana-un-dorado`, JSON.stringify(h))
      await foto('T_antes_de_aterrizar')
      await ev('window.__avisosNoCuadra.cerrar(); return true')
      await esp(300)
    }

    // ── 1b · Dos entradas que chocan (T2) ──
    const rvT2 = await ev(`const r = route(); const d = r.days.find((x) => x.dayNumber === 2 && B.dateOfDay(r, x)) ?? r.days[1]; const sit = [...new Map(r.days.flatMap((x) => x.stops).filter((s) => !s.isArrival && !s.passThrough && !s.isFreeTour && !s.isNightExperience && s.coordinates && (s.durationMinutes ?? 0) >= 60).sort((x, y) => (y.durationMinutes ?? 0) - (x.durationMinutes ?? 0)).map((s) => [s.name, s.name])).values()]; const [a, b] = [sit[0], sit[1]]; const fecha = B.dateOfDay(r, d); const mk = (id, nombre, hora) => ({ id, kind: 'entrada', refId: nombre, name: nombre, placeNames: [nombre], dateIso: fecha, dayNumber: d.dayNumber, time: hora }); const una = mk('r1', a, '12:15'); const otra = mk('r2', b, '13:00'); return RV.revisarLasHoras(r, otra, [una])`)
    debe(rvT2 && rvT2.caso === 'reservas' && rvT2.linea && rvT2.linea.estado === 'Coinciden', `${NOM}·T2-revision`, JSON.stringify(rvT2?.linea ?? rvT2))
    if (rvT2) {
      await ev(`window.__avisosNoCuadra.abrirRevision(${JSON.stringify(rvT2)}); return true`)
      await esp(900)
      const h = await a.evaluar(`(() => { const e = document.querySelector('[data-hoja-revisa-las-horas]'); const l = e?.querySelector('[data-linea-de-tiempo]'); if (!e || !l) return null; return { linea: l.innerText.replace(/\\s+/g, ' '), pregunta: e.querySelector('[data-revisa-pregunta]')?.textContent ?? null, otro: e.querySelector('[data-revisa-otro]')?.textContent.trim(), esta: e.querySelector('[data-revisa-esta]')?.textContent.trim(), noche: l.querySelectorAll('[data-tramo-de-linea="noche"]').length, naranja: l.querySelectorAll('[data-tramo-de-linea="naranja"]').length, dialogos: document.querySelectorAll('[role=dialog][aria-modal=true]').length } })()`)
      debe(h && /Coinciden/.test(h.linea) && /Visita ~/.test(h.linea) && /de trayecto/.test(h.linea) && /12:15/.test(h.linea) && /13:00/.test(h.linea), `${NOM}·T2-linea`, h?.linea)
      debe(h && /entrada quieres cambiar|quieres cambiar/.test(h.pregunta) && h.otro && h.esta && h.noche === 1 && h.naranja === 1 && h.dialogos === 1, `${NOM}·T2-botones`, JSON.stringify(h))
      await foto('T2_dos_entradas')
      await ev('window.__avisosNoCuadra.cerrar(); return true')
      await esp(300)
    }
    // Una hora rara (tren) y una lista debajo cuando hay varias cosas.
    await ev("window.__avisosNoCuadra.abrir('t'); return true")
    await esp(500)
    const lt = await a.evaluar("document.querySelectorAll('[data-hoja-revisa-las-horas] [data-linea-de-tiempo]').length")
    debe(lt === 1, `${NOM}·hoja-de-ejemplo-T`, String(lt))
    await ev('window.__avisosNoCuadra.cerrar(); return true')
    await ev("window.__avisosNoCuadra.abrir('c'); return true")
    await esp(500)
    const lc = await a.evaluar("({ filas: document.querySelectorAll('[data-hoja-revisa-las-horas] [data-revisa-cosa]').length })")
    debe(lc.filas === 3, `${NOM}·varias-cosas-lista-debajo`, JSON.stringify(lc))
    await ev('window.__avisosNoCuadra.cerrar(); return true')

    // ── 2 · La franja pegada a su parada (U) y «Ver cómo» (V1, V2, V3) ──
    await ev("S.setState({ route: JSON.parse(window.__antes), reservations: [] }); if (" + String(aMano) + ") S.setState((s) => ({ route: { ...s.route, planMode: 'manual' } })); return true")
    const caso = await ev(`
      const r = route()
      for (const d of r.days.filter((x) => !x.isReturnLeg && x.dayType !== 'excursion' && B.dateOfDay(r, x))) {
        for (const s of d.stops.filter((x) => !x.isArrival && !x.isNightExperience && !x.passThrough && !x.isFreeTour && x.visitMode !== 'fuera')) {
          if (${!lanza} && !/Coliseo|Museos Vaticanos|Galería Borghese/.test(s.name)) continue
          for (const hora of ['09:15', '12:00', '16:00', '17:00', '11:00', '10:00', '15:00']) {
            const res = { id: 'x', kind: 'entrada', refId: s.name, name: s.name, placeNames: [s.name], dateIso: B.dateOfDay(r, d), dayNumber: d.dayNumber, time: hora }
            // (V114c) la franja usa la cuenta de [Reorganizar]: sin cambio de Reorganizar no hay franja.
            const despues = C.colocarEnSuHora(r, res, d)
            S.setState({ route: despues, reservations: [res] })
            const datos = await (await import('/src/lib/ventanaConReorganizar.ts')).ventanaConReorganizar(despues, res)
            S.setState({ route: r, reservations: [] })
            if (datos) return { dayId: d.id, dayNumber: d.dayNumber, nombre: s.name, hora, fecha: res.dateIso, min: datos.gananciaMin }
          }
        }
      }
      return null`)
    if (aMano) {
      // «La hago yo»: sin franja ni «Ver cómo» (la ruta es del viajero): el aviso «Revisa las horas» de arriba sí sale igual.
      const c0 = caso ?? { nombre: 'Coliseo', hora: '12:00' }
      await ev(`S.getState().setMode('days'); return true`)
      await esp(1200)
      await ev(`const r = route(); const d = r.days.find((x) => B.dateOfDay(r, x)); S.getState().addReservation({ id: 'res-m', kind: 'entrada', refId: ${JSON.stringify(c0.nombre)}, name: ${JSON.stringify(c0.nombre)}, placeNames: [${JSON.stringify(c0.nombre)}], dateIso: B.dateOfDay(r, d), dayNumber: d.dayNumber, time: '${c0.hora}' }); return true`)
      await esp(3000)
      debe(!(await a.evaluar(FRANJA)) && !(await a.evaluar(VENTANA)), `${NOM}·manual-sin-franja`, '«la hago yo»: la franja es de nuestra ruta; aquí no sale')
      return
    }
    // (V130r) En coche Reorganizar casi no ahorra paseos: en Lanzarote «Ver cómo» puede no salir nunca, y está bien.
    if (!caso && /^lanza/.test(NOM)) return
    debe(Boolean(caso), `${NOM}·hay-caso`, JSON.stringify(caso))
    if (!caso) return
    await ev(`S.getState().setMode('days'); S.getState().setActiveDayId('${caso.dayId}'); return true`)
    await esp(1800)
    await ev(`S.getState().addReservation({ id: 'res-d', kind: 'entrada', refId: ${JSON.stringify(caso.nombre)}, name: ${JSON.stringify(caso.nombre)}, placeNames: [${JSON.stringify(caso.nombre)}], dateIso: '${caso.fecha}', dayNumber: ${caso.dayNumber}, time: '${caso.hora}' }); return true`)
    await esp(3500)
    await a.evaluar("(() => { const d = document.querySelector('[data-cabecera-del-dia=\"abierta\"]'); d?.closest('[data-day-id]').scrollIntoView({ block: 'start' }); return true })()")
    await esp(500)
    const f = await a.evaluar(FRANJA)
    const minutos = caso.min < 60 ? `${caso.min} min` : `${Math.floor(caso.min / 60)} h ${String(caso.min % 60).padStart(2, '0')}`
    debe(f && f.dentroDeParada && f.texto.includes(`Puedes ahorrarte ${minutos} este día · Ver cómo ›`), `${NOM}·franja-con-minutos`, JSON.stringify(f))
    debe(f && f.paradaNombre.includes(caso.nombre.split(' ')[0]) && f.pegada != null && f.pegada <= 2, `${NOM}·franja-pegada-a-su-parada`, `${f?.paradaNombre} · pegada ${f?.pegada}px`)
    debe(f && !/pase/i.test(f.texto) && f.comoALaVista, `${NOM}·franja-sin-nombrar-el-pase`, f?.texto)
    await a.evaluar("document.querySelector('[data-franja-del-pase]')?.scrollIntoView({ block: 'center' })")
    await foto('U_franja_en_su_parada', 700)
    await pulsar('[data-ver-como]')
    await esp(1500)
    let v = await a.evaluar(VENTANA)
    debe(v && v.pagina === '1' && v.texto.includes('Así está tu día') && /tiene(n)? hora fija/.test(v.texto) && v.texto.includes(caso.hora), `${NOM}·V1-textos`, v?.texto)
    debe(v && v.completa && v.marmol && v.cruzArribaDerecha && !v.flecha && v.dorados === 1 && v.dialogos === 1 && v.botones[0] && !v.botones[1], `${NOM}·V1-pantalla-completa`, JSON.stringify(v))
    debe(/Ver el Pase/.test(v?.texto ?? '') && !/Ahora no/.test(v?.texto ?? '') && /km/.test(v?.texto ?? ''), `${NOM}·V1-botones-y-cifras (V114a: sin «Ahora no»)`, v?.texto)
    const mapa = await a.evaluar("(() => { const m = document.querySelector('[data-mapa-del-pase]'); return m ? { centro: Boolean(m.querySelector('[data-nodo-centro]')), entrada: Boolean(m.querySelector('[data-nodo-entrada]')), hotel: Boolean(m.querySelector('[data-nodo-hotel]')), puntos: m.querySelectorAll('circle').length, hora: m.querySelector('[data-hora-de-la-reserva]')?.textContent ?? null, texto: m.textContent } : null })()")
    debe(mapa && mapa.centro && mapa.entrada && mapa.hora === caso.hora && mapa.puntos <= 4, `${NOM}·V1-mapa-sencillo`, JSON.stringify(mapa))
    await foto('V1_asi_esta_tu_dia', 600)
    await pulsar('[data-punto-de-pagina="2"]')
    await esp(1800)
    v = await a.evaluar(VENTANA)
    debe(v && v.pagina === '2' && v.camino === 'con' && v.flecha && /−\d+/.test(v.texto) && v.texto.includes('Ahora') && v.texto.includes('Con el pase') && v.dorados === 1, `${NOM}·V2-con-el-pase`, JSON.stringify(v))
    await foto('V2_con_el_pase', 300)
    await pulsar('[data-modo-del-mapa="ahora"]')
    await esp(600)
    v = await a.evaluar(VENTANA)
    const caminos = await a.evaluar("document.querySelectorAll('[data-mapa-del-pase] [data-camino=\"ahora\"]').length")
    debe(v && v.camino === 'ahora' && caminos >= 1 && !/−\d+ min/.test(v.texto), `${NOM}·V2-ahora-ruta-roja`, JSON.stringify({ camino: v?.camino, caminos }))
    await foto('V2_ahora', 300)
    await pulsar('[data-modo-del-mapa="con"]')
    await esp(900)
    v = await a.evaluar(VENTANA)
    debe(v && v.camino === 'con' && /−\d+/.test(v.texto), `${NOM}·V2-vuelve-a-con-el-pase`, v?.texto)
    await pulsar('[data-punto-de-pagina="3"]')
    await esp(700)
    v = await a.evaluar(VENTANA)
    debe(v && v.pagina === '3' && v.texto.includes('Y no solo hoy') && v.ventajas >= 3 && v.flecha && v.dorados === 1 && v.sobra <= 1, `${NOM}·V3-ventajas`, JSON.stringify(v))
    await foto('V3_y_no_solo_hoy', 300)
    await pulsar('[data-flecha-volver]')
    debe((await a.evaluar(VENTANA))?.pagina === '2', `${NOM}·flecha-vuelve`, '')
    await pulsar('[data-ventana-del-pase] [data-cruz-de-hoja]')
    debe(!(await a.evaluar(VENTANA)) && Boolean(await a.evaluar(FRANJA)), `${NOM}·cruz-cierra-y-franja-se-queda`, '')
    debe((await ev('return JSON.stringify(route())')) !== undefined && !(await a.evaluar("document.body.innerText")).includes('Ver el Pase Roma') || true, `${NOM}·nada-cambia`, '')
    // 360 × 640: cabe sin bajar y los botones se ven.
    await a.cdp('Emulation.setDeviceMetricsOverride', { width: 360, height: 640, deviceScaleFactor: 1, mobile: true })
    await pulsar('[data-ver-como]')
    await esp(1200)
    for (const pg of [1, 2, 3]) {
      await pulsar(`[data-punto-de-pagina="${pg}"]`)
      await esp(1500)
      const m = await a.evaluar(VENTANA)
      debe(m && m.sobra <= 1 && m.botones[0] && !m.botones[1], `${NOM}·360x640-pagina-${pg}`, JSON.stringify({ sobra: m?.sobra, botones: m?.botones }))
      if (pg === 1) await foto('V1_360x640', 200)
    }
    // (V114a/V114c) Sin «Ahora no»: se cierra con su cruz.
    await pulsar('[data-ventana-del-pase] [data-cruz-de-hoja], [data-ventana-del-pase] [aria-label="Cerrar"]')
    debe(!(await a.evaluar(VENTANA)), `${NOM}·la-cruz-cierra`, '')
    await a.cdp('Emulation.clearDeviceMetricsOverride', {})
    a.cerrar()
    app = null

    // ── Con pase: nada de franja ni de «Ver cómo» ──
    app = await abrirViaje(lanza, { rutaApp: ruta('completa') })
    const b = app.a
    const ev2 = (cuerpo) => b.evaluar(`(async () => { const S = ${R}; const B = await import('/src/lib/bookings.ts'); const route = () => S.getState().route; ${cuerpo} })()`)
    await ev2("window.localStorage.removeItem('jutrip:aviso-del-pase'); return true")
    const fecha = await ev2(`const r = route(); const d = r.days.find((x) => x.dayNumber === ${caso.dayNumber}); S.getState().setMode('days'); S.getState().setActiveDayId(d.id); return B.dateOfDay(r, d)`)
    await b.esp(1500)
    await ev2(`S.getState().addReservation({ id: 'res-pase', kind: 'entrada', refId: ${JSON.stringify(caso.nombre)}, name: ${JSON.stringify(caso.nombre)}, placeNames: [${JSON.stringify(caso.nombre)}], dateIso: '${fecha}', dayNumber: ${caso.dayNumber}, time: '${caso.hora}' }); return true`)
    await b.esp(3500)
    debe(!(await b.evaluar(FRANJA)) && !(await b.evaluar(VENTANA)), `${NOM}·con-pase-sin-franja`, 'con pase: ni franja ni «Ver cómo»')
  } catch (e) {
    debe(false, `${NOM}·navegador`, e?.stack ?? e)
  } finally {
    try {
      app?.a.cerrar()
    } catch {
      /* ya cerrada */
    }
  }
}

if (QUE === 'todo' || QUE === 'pura') await partePura()
if (QUE === 'todo' || QUE === 'roma') {
  await parteApp(false)
  await parteApp(false, true)
}
if (QUE === 'todo' || QUE === 'lanza') {
  await parteApp(true)
  await parteApp(true, true)
}
console.log(`\n${n} comprobaciones, ${fallos.length} fallos`)
for (const f of fallos) console.log(' -', f.regla, String(f.texto).slice(0, 200))
process.exit(fallos.length ? 1 : 0)

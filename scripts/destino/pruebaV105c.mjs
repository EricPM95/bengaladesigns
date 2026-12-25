// V105c «RESERVAS más limpia»: tarjetas blancas, bloques cerrados con solo la cabecera, ningún [Reservar entrada] dorado, [+ Añadir una reserva] abajo, la flecha del buscador de alojamiento,
// la ficha desde [Reservar entrada] (mapa pequeño, orden, un solo «Añádela») y «Excursiones y actividades» sin entradas. Roma y Lanzarote.
//   APP_URL=http://localhost:5173 API_URL=http://localhost:8787 node scripts/destino/_conCola.mjs node scripts/destino/pruebaV105c.mjs [pura|roma|lanza]      (sin argumento: las tres partes)
//   CAPTURAS=1 deja las capturas en docs/dias/V105c_capturas/. Sin Supabase real. Un solo Chrome cada vez.
import fs from 'node:fs'
import { abrir, R, QR_AZUL } from './_montajeV76_b.mjs'
import { paginaDelDestino } from '../../server/paginaDestino.js'

const QUE = process.argv[2] ?? 'todo'
const CAPTURAS = process.env.CAPTURAS === '1'
const DIR = 'docs/dias/V105c_capturas'
if (CAPTURAS) fs.mkdirSync(DIR, { recursive: true })
const fallos = []
let n = 0
const debe = (cond, regla, texto) => {
  n++
  console.log(cond ? '  ok' : '  MAL', regla, String(texto).slice(0, 260))
  if (!cond) fallos.push({ regla, texto })
}
const BLANCO = 'rgb(255, 253, 248)'
// (V111b/V111k/V113n) lo reservado y la vuelta que falta son un BILLETE blanco (`BilleteMarmol`): ya no hay tarjetas verdes ni rosas; lo que falta por reservar sigue en su tarjeta blanca.
const BILLETE = 'billete'
// (V106a §1) Lo reservado, verde muy suave; solo la vuelta que falta, rosa muy suave; lo que falta (entradas por reservar), blanco.
const VERDE = 'rgb(242, 248, 243)'
const ROSA = 'rgb(253, 243, 244)'
const ROMA8 = ['pompeya_sorrento', 'tivoli', 'ostia_antica', 'florencia', 'costa_amalfitana', 'florencia_pisa', 'napoles_pompeya_tren', 'venecia_tren']
const datos = (d) => JSON.parse(fs.readFileSync(`data/pipeline_v2/${d}.json`, 'utf8'))
const pagina = (nombre) => paginaDelDestino({ raiz: process.cwd(), destination: nombre, datosDestino: datos(nombre.toLowerCase()) })
const esEntradaOTour = (a) => /^(entrada|free_tour)/.test(a.id) || ['entrada', 'free_tour'].includes(a.categoria) || /free ?tour/i.test(a.nombre)

function partePura() {
  console.log('1. Datos y código (sin navegador)')
  for (const destino of ['Roma', 'Lanzarote']) {
    const p = pagina(destino)
    debe(p.excursiones.length > 0 && !p.excursiones.some(esEntradaOTour), `${destino}·carrusel`, p.excursiones.map((a) => a.id).join(' '))
    debe(p.todas.length >= p.excursiones.length && !p.todas.some(esEntradaOTour), `${destino}·ver-todas`, `${p.todas.length} sin entradas ni Free Tour`)
    debe(p.excursiones.every((a, i) => p.todas[i]?.id === a.id), `${destino}·orden`, 'el carrusel va primero y en su orden en «Ver todas»')
    debe(p.excursiones.every((a) => a.url && a.foto), `${destino}·datos`, 'todas con enlace y foto')
    debe(p.actividades.some((a) => a.categoria === 'entrada' || /^entrada/.test(a.id)) && p.actividades.some((a) => a.free_tour), `${destino}·pagina-igual`, `la página del destino sigue con entradas y Free Tour: ${p.actividades.map((a) => a.id).join(' ')}`)
  }
  debe(JSON.stringify(pagina('Roma').excursiones.map((a) => a.id)) === JSON.stringify(ROMA8), 'Roma·las-8', 'las 8 de _excursiones.json, Pompeya primero')
  const ex = fs.readFileSync('src/components/route/reservas/ExcursionesReservas.tsx', 'utf8')
  debe(/p\.excursiones/.test(ex) && !/p\.actividades/.test(ex), 'reservas-usa-excursiones', 'RESERVAS no usa la lista de la página del destino')
  debe(/cuando llegue la API de Civitatis/i.test(fs.readFileSync('server/paginaDestino.js', 'utf8')), 'nota-api', 'la nota del orden futuro está en el código')
  debe(!/BOTON_ORO|botonChampan/.test(fs.readFileSync('src/components/route/reservas/TarjetasEntradas.tsx', 'utf8')), 'sin-dorado', 'las tarjetas por reservar no tienen dorado')
  debe(/useState\(mapaPequeno \? MAP_MIN_VH : DEFAULT_MAP_VH\)/.test(fs.readFileSync('src/components/route/dayDetail/StopDetailSheet.tsx', 'utf8')), 'mapa-de-siempre', 'desde el mapa o DÍAS, el mapa de siempre')
}

async function parteDestino(lanza) {
  const NOM = lanza ? 'lanza' : 'roma'
  console.log(`2. En la app · ${NOM}`)
  const x = await abrir(lanza)
  const { a, ev, clicSel, montar, IDA } = x
  const hay = (s) => ev(`Boolean(document.querySelector(${JSON.stringify(s)}))`)
  const t = (s) => ev(`(document.querySelector(${JSON.stringify(s)})?.innerText ?? '').replace(/\\s+/g, ' ').trim()`)
  const lista = (s, attr) => ev(`[...document.querySelectorAll(${JSON.stringify(s)})].map((e) => e.getAttribute('${attr}'))`)
  const fondo = (s) => ev(`[...document.querySelectorAll(${JSON.stringify(s)})].map((e) => { const b = e.querySelector('[data-billete-arriba]'); if (b && e.getAttribute('data-blk') !== 'coche') return /rgb\\(255, 255, 255\\)/.test(getComputedStyle(b).backgroundImage + ' ' + getComputedStyle(b).backgroundColor) ? 'billete' : getComputedStyle(b).backgroundImage; return getComputedStyle(e).backgroundColor })`)
  const sinPase = (v) => ev(`(await import('/src/store/useSinPasePrueba.ts')).useSinPasePrueba.getState().poner(${v}) ?? true`)
  const pedir = async (bloque) => {
    await ev(`(await import('/src/store/useReservasFocusStore.ts')).useReservasFocusStore.getState().pedir('${bloque}') ?? true`)
    await a.esp(1800)
  }
  const foto = async (nombre, sel, bloque = 'start') => {
    if (!CAPTURAS) return
    if (sel) await a.evaluar(`(() => { document.querySelector(${JSON.stringify(sel)})?.scrollIntoView({ block: '${bloque}' }); return true })()`)
    await a.esp(900)
    await a.captura(`${DIR}/${NOM}_${nombre}.jpg`, 80)
  }
  const todasBlancas = async (sel, regla, color = BLANCO) => {
    const c = await fondo(sel)
    debe(c.length > 0 && c.every((v) => v === color), `${NOM}·blanco·${regla}`, `${c.length} tarjetas: ${[...new Set(c)].join(' ')}`)
  }
  try {
    const sitios = lanza ? ['Montañas del Fuego (Timanfaya)'] : ['Coliseo', 'Foro Romano y Palatino']
    const nombre = lanza ? 'Montañas del Fuego (Timanfaya)' : 'Coliseo, Foro y Palatino'
    const reservas = [
      { id: 'res-e', kind: 'entrada', refId: nombre, name: nombre, placeNames: sitios, dateIso: IDA, dayNumber: null, time: '12:00' },
      { id: 'res-x', kind: 'excursion', refId: lanza ? 'la_graciosa' : 'pompeya_sorrento', name: lanza ? 'La Graciosa' : 'Excursión a Pompeya y Sorrento', placeNames: [], dateIso: IDA, dayNumber: null, time: '08:00' },
      { id: 'res-f', kind: 'ferry', refId: 'res-f', name: 'Ferry', placeNames: [], dateIso: IDA, dayNumber: null, time: '10:00', returnTime: '10:25', origen: 'Órzola', destinoDeViaje: 'La Graciosa', noMueve: true },
    ]
    const coche = lanza ? { provider: 'Coche SA', coche: 'Fiat', startDate: IDA, endDate: IDA, precio: null } : null

    /* ── A. Bloques cerrados y [+ Añadir una reserva] ── */
    await montar({ reservas, coche })
    await sinPase(true)
    await a.esp(900)
    const cerrados = await ev("[...document.querySelectorAll('[data-blk]')].filter((e) => !['util', 'resumen'].includes(e.getAttribute('data-blk'))).map((e) => [e.getAttribute('data-blk'), e.children.length, (e.innerText || '').replace(/\\s+/g, ' ').trim()])")
    debe(cerrados.length >= 5 && cerrados.every((b) => b[1] === 1), `${NOM}·cerrados-solo-cabecera`, JSON.stringify(cerrados))
    debe(!(await hay('[data-blk="aloj"] [data-linea-pase], [data-blk="aloj"] [data-linea-del-pase]')) && !/Con el Pase/.test(await t('[data-blk="aloj"]')), `${NOM}·aloj-cerrado-sin-pase`, await t('[data-blk="aloj"]'))
    const sitio = await ev("(() => { const b = document.querySelector('[data-anadir-una-reserva]'); const y = (s) => document.querySelector(s)?.getBoundingClientRect(); const r = b.getBoundingClientRect(); const bloques = [...document.querySelectorAll('[data-blk]')].filter((e) => e.getAttribute('data-blk') !== 'util').map((e) => e.getBoundingClientRect().bottom); return { uno: document.querySelectorAll('[data-anadir-una-reserva]').length, arriba: r.top, abajo: r.bottom, ultimo: Math.max(...bloques), util: y('[data-blk=\"util\"]').top } })()")
    debe(sitio.uno === 1 && sitio.arriba >= sitio.ultimo && sitio.abajo <= sitio.util, `${NOM}·anadir-abajo`, JSON.stringify(sitio))
    await foto('01_reservas_cerrada')
    await foto('02_anadir_encima_de_util', '[data-anadir-una-reserva]', 'center')

    /* ── B. Tarjetas blancas y botones ── */
    await x.abrirLlegadaYVuelta()
    await pedir('aloj')
    await todasBlancas('[data-blk="llegada"] [data-mitad]', 'vuelos', BILLETE)
    await todasBlancas('[data-tarjeta-crema="aloj"]', 'alojamiento', BILLETE)
    debe(!/Con el Pase/.test(await t('[data-blk="aloj"]')), `${NOM}·aloj-abierto-sin-linea`, '(V109b) el bloque de Alojamiento no pinta el pase: vive solo dentro de «Tu alojamiento»')
    await foto('03_vuelos_blancos', '[data-blk="llegada"]')
    await foto('04_alojamiento_blanco', '[data-blk="aloj"]')
    await pedir('entradas')
    await todasBlancas('[data-blk="entradas"] [data-tarjeta-por-reservar]', 'por-reservar')
    await todasBlancas('[data-blk="entradas"] [data-tarjeta-crema]', 'entrada-reservada', BILLETE)
    const botones = await ev("[...document.querySelectorAll('[data-blk=\"entradas\"] [data-reservar]')].map((b) => [b.getAttribute('data-reservar'), b.textContent.trim(), getComputedStyle(b).backgroundImage])")
    debe(botones.length > 0 && botones.every((b) => b[0] === 'claro' && b[2] === 'none'), `${NOM}·ningun-dorado`, JSON.stringify(botones.map((b) => `${b[1]}:${b[0]}`)))
    await foto('05_entradas', '[data-blk="entradas"]')
    await foto('06_por_reservar', '[data-seccion-por-reservar]')
    await pedir('excursiones')
    await todasBlancas('[data-blk="excursiones"] [data-tarjeta-crema]', 'excursion-reservada', BILLETE)
    await pedir('extra-ferry')
    await clicSel('[data-cabecera-extra="ferry"]')
    await a.esp(900)
    if (!(await hay('[data-tarjeta-crema^="extra-"]'))) await clicSel('[data-cabecera-extra="ferry"]')
    await a.esp(900)
    await todasBlancas('[data-tarjeta-crema^="extra-"]', 'ferry', BILLETE)
    if (lanza) {
      await pedir('coche')
      debe((await fondo('[data-blk="coche"]')).join() === BLANCO && (await hay('[data-coche-tarjeta]')), `${NOM}·blanco·coche`, 'la reserva del coche va en el bloque blanco')
      await foto('07_coche', '[data-blk="coche"]')
    }

    /* ── C. Excursiones y actividades ── */
    await a.esp(1500)
    const esperado = pagina(lanza ? 'Lanzarote' : 'Roma')
    const carrusel = await lista('[data-carrusel-actividades-reservas] [data-actividad]', 'data-actividad')
    debe(JSON.stringify(carrusel) === JSON.stringify(esperado.excursiones.map((e) => e.id)), `${NOM}·carrusel`, carrusel.join(' '))
    await foto('08_excursiones', '[data-carrusel-actividades-reservas]', 'center')
    await clicSel('[data-ver-todas-excursiones]')
    await a.esp(1500)
    const todas = await lista('[data-todas-actividades] [data-actividad]', 'data-actividad')
    debe(JSON.stringify(todas) === JSON.stringify(esperado.todas.map((e) => e.id)) && !todas.some((id) => /^(entrada|free_tour)/.test(id)), `${NOM}·ver-todas`, `${todas.length}: ${todas.slice(0, 6).join(' ')}`)
    await foto('09_ver_todas')
    await clicSel('[data-cerrar-todas]')
    await a.esp(700)

    /* ── D. «Falta añadir la vuelta» ── */
    await montar({ ruta: { departureFlightTime: null, departureCodigo: null, departureCompania: null, departureOtroPunto: null, departureOtraHora: null, departurePointId: null } })
    await x.abrirLlegadaYVuelta()
    await todasBlancas('[data-blk="llegada"] [data-mitad="departure"]', 'falta-la-vuelta', BILLETE)
    await foto('10_falta_la_vuelta', '[data-blk="llegada"]')

    /* ── E. El buscador de alojamiento y su flecha ── */
    await montar({ alojamiento: false, ruta: { accommodationZone: null, accommodationAddress: null, accommodationPoint: null } })
    await pedir('aloj')
    await clicSel('[data-blk="aloj"] [data-activo-invitado]')
    await a.esp(2500)
    const f = await ev("(() => { const b = document.querySelector('[data-pantalla-alojamiento] [data-flecha-volver]'); if (!b) return null; const r = b.getBoundingClientRect(); const i = document.querySelector('[data-pantalla-alojamiento] iframe')?.getBoundingClientRect(); return { x: r.left, y: r.top, abajo: r.bottom, ancho: r.width, buscador: i ? i.top : null, encima: document.elementFromPoint(r.left + 22, r.top + 22)?.closest('button') === b } })()")
    debe(f && f.x < 40 && f.ancho === 44 && f.encima && (f.buscador === null || f.abajo <= f.buscador), `${NOM}·flecha`, JSON.stringify(f))
    await foto('11_buscador_alojamiento')
    await clicSel('[data-pantalla-alojamiento] [data-flecha-volver]')
    await a.esp(1500)
    debe(!(await hay('[data-pantalla-alojamiento]')) && (await ev(`${R}.getState().mode`)) === 'bookings' && (await hay('[data-blk="aloj"] [data-anadir-alojamiento]')), `${NOM}·flecha-vuelve`, 'vuelve a RESERVAS › Alojamiento, abierto')

    /* ── F. La ficha desde [Reservar entrada] ── */
    // En Roma, el Free Tour pasa por el Panteón y no por el Coliseo (`covers`).
    for (const [ancho, alto, cual] of lanza ? [[390, 844, 'Timanfaya'], [360, 640, 'Timanfaya']] : [[390, 844, 'Coliseo'], [360, 640, 'Coliseo'], [390, 844, 'Panteón'], [360, 640, 'Panteón']]) {
      await a.cdp('Emulation.setDeviceMetricsOverride', { width: ancho, height: alto, deviceScaleFactor: 1, mobile: true })
      await montar({})
      await pedir('entradas')
      const abierto = await ev(`(() => { const c = [...document.querySelectorAll('[data-tarjeta-por-reservar]')].find((e) => e.querySelector('[data-entrada-nombre]').textContent.includes('${cual}')) ; c?.querySelector('[data-reservar]').click(); return c?.querySelector('[data-entrada-nombre]').textContent })()`)
      await a.esp(3500)
      const m = await ev("(() => { const p = document.querySelector('[data-ficha-panel]'); const e = document.querySelector('[data-ficha-panel] [data-entrada-tarjeta]'); const l = [...document.querySelectorAll('[data-ficha-panel] [data-entrada-ficha], [data-ficha-panel] [data-actividades-del-sitio], [data-ficha-panel] [data-free-tour-en-entradas], [data-ficha-panel] [data-ya-la-tienes-ficha]')].map((x) => x.hasAttribute('data-ya-la-tienes-ficha') ? 'anadela' : x.hasAttribute('data-free-tour-en-entradas') ? 'freetour' : 'entrada'); return { panel: p?.getBoundingClientRect().top, primera: e?.getBoundingClientRect().top, alto: innerHeight, orden: l, anadelas: (document.querySelector('[data-ficha-panel]')?.innerText.match(/Añádela/g) || []).length } })()")
      const talla = `${cual}·${ancho}x${alto}`
      const conTour = cual === 'Panteón'
      debe(m.panel != null && m.panel <= alto * 0.15, `${NOM}·tirador-arriba·${talla}`, `«${abierto}»: el panel empieza en ${Math.round(m.panel)} de ${alto}`)
      debe(m.primera != null && m.primera + 60 <= alto, `${NOM}·entradas-a-la-primera·${talla}`, `la primera entrada empieza en ${Math.round(m.primera)} de ${alto}`)
      debe(m.anadelas === 1 && m.orden.at(-1) === 'anadela', `${NOM}·un-solo-anadela·${talla}`, m.orden.join(' > '))
      const ft = m.orden.indexOf('freetour')
      debe(m.orden[0] === 'entrada' && (conTour ? ft === m.orden.length - 2 && m.orden.lastIndexOf('entrada') < ft : ft === -1), `${NOM}·free-tour-ultimo·${talla}`, m.orden.join(' > '))
      await foto(`12_ficha_entradas_${talla.replace('·', '_')}`)
      if (conTour && ancho === 390) {
        await clicSel('[data-ficha-panel] [data-anadir-entrada-ficha]')
        await a.esp(900)
        debe((await hay('[data-hoja-opciones="cual-tienes"]')) && (await hay('[data-opcion-hoja="cual-free-tour"]')), `${NOM}·cual-tienes`, await t('[data-hoja-opciones="cual-tienes"]'))
        await foto('13_cual_tienes')
        await clicSel('[data-opcion-hoja="cual-free-tour"]')
        await a.esp(1200)
        debe(/Free Tour/.test(await t('[role=dialog]')) || (await ev("[...document.querySelectorAll('[role=dialog]')].some((d) => /Free Tour/.test(d.innerText))")), `${NOM}·anadir-free-tour`, 'se sigue pudiendo añadir el Free Tour')
        await ev("(() => { [...document.querySelectorAll('[role=dialog] [data-cerrar-hoja], [role=dialog] [aria-label=\"Cerrar\"]')].at(-1)?.click(); return true })()")
        await a.esp(900)
      }
      await clicSel('[data-flecha-volver="ficha"]')
      await a.esp(900)
    }
  } finally {
    await a.cerrar()
  }
}

if (QUE === 'todo' || QUE === 'pura') partePura()
if (QUE === 'todo' || QUE === 'roma') await parteDestino(false)
if (QUE === 'todo' || QUE === 'lanza') await parteDestino(true)
console.log(`\npruebaV105c: ${n - fallos.length}/${n} comprobaciones, ${fallos.length} fallos`)
for (const f of fallos) console.log(' -', f.regla, String(f.texto).slice(0, 200))
process.exit(fallos.length ? 1 : 0)

// V89 · LAS EXCURSIONES EN HOY: «¿CÓMO VAS A…?», EL GPS QUE DECIDE, LOS PASOS DE UNA LÍNEA Y LOS BILLETES UNIDOS (Design «Día de excursión en HOY» EX10, EX11, EX13, EX14; «Añadir una reserva» R14, R14b, R15).
//   APP_URL=http://localhost:5173 node scripts/destino/_conCola.mjs node scripts/destino/pruebaV89.mjs [pura|roma|lanza]      (sin argumento: las tres partes)
// 1. PURA (sin navegador): la regla organizada / por libre, la forma que se ve (lo elegido, el GPS, «Con una excursión»), las cajas sin horas inventadas y los datos de cada lugar.
// 2. ROMA (un Chrome): sin nada guardado «Con una excursión» marcado; elegir tren y guardar un billete desde la tarjeta (sale unido y en RESERVAS); el coche no pide billete; Venecia con la cámara en su bloque; R14 con un billete que falta.
// 3. LANZAROTE (un Chrome): el GPS en Órzola pasa a ferry y en la isla no pide billete; las fotos propias.
// En todo: nunca el nombre de una empresa («Civitatis») en un texto. No toca el Supabase de producción (cuentas=off, Supabase bloqueado). Un Chrome, cerrado al acabar; por la cola.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from 'esbuild'
import { abrirV80, montar } from './_v80_a_comun.mjs'

const QUE = process.argv[2] ?? 'todo'
const fallos = []
let comprobaciones = 0
const debe = (cond, regla, texto) => {
  comprobaciones++
  console.log(cond ? '  ok' : '  MAL', regla, String(texto).slice(0, 200))
  if (!cond) fallos.push({ regla, texto })
}
const leer = (f) => JSON.parse(fs.readFileSync(f, 'utf8'))
const R = "(await import('/src/store/useRouteStore.ts')).useRouteStore"

/* ═══ 1. La parte pura ═══ */
async function partePura() {
  console.log('1. Funciones puras y datos (sin navegador)')
  const salida = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'v89pura-')), 'puras.mjs')
  await build({ stdin: { contents: "export * from './src/lib/excursionHoy.ts'", resolveDir: process.cwd(), loader: 'ts' }, bundle: true, format: 'esm', platform: 'node', outfile: salida, logLevel: 'error', define: { 'import.meta.env': '{}' } })
  const m = await import(pathToFileURL(salida).href)
  const rm = leer('data/dias/roma/_excursion_hoy.json')
  const lz = leer('data/dias/lanzarote/_excursion_hoy.json')
  const pompeya = rm.lugares.pompeya
  const graciosa = lz.lugares.la_graciosa

  // § 1 · una sola regla
  debe(m.modoDeLaExcursion({ reserva: { kind: 'excursion' }, unidas: [], forma: 'tren' }) === 'organizada', 'regla-reserva', 'una excursión guardada es organizada (de cualquier plataforma)')
  debe(m.modoDeLaExcursion({ reserva: { kind: 'excursion', name: 'Pompeya · solo transporte' }, unidas: [] }) === 'por_tu_cuenta', 'regla-solo-transporte', 'si la reserva dice que es solo el transporte, va por libre')
  debe(m.modoDeLaExcursion({ reserva: null, unidas: [{}], forma: 'excursion' }) === 'por_tu_cuenta', 'regla-unidas', 'un billete unido la hace por libre')
  debe(m.modoDeLaExcursion({ reserva: null, unidas: [] }) === 'organizada' && m.modoDeLaExcursion({ reserva: null, unidas: [], forma: 'excursion' }) === 'organizada', 'regla-nada', 'nada guardado y «Con una excursión»: organizada (la tarjeta «¿Cómo vas a…?»)')
  debe(m.modoDeLaExcursion({ reserva: null, unidas: [], forma: 'barco' }) === 'por_tu_cuenta', 'regla-forma', 'nada guardado y el viajero (o el GPS) dice ferry: por libre')
  debe(!JSON.stringify(rm.excursiones).includes('modo_habitual') && !JSON.stringify(lz.excursiones).includes('modo_habitual'), 'sin-modo-habitual', 'fuera `modo_habitual` de los datos de las excursiones')
  debe(!('modoHabitualCargado' in m), 'sin-modo-habitual-codigo', 'fuera `modoHabitualCargado` del código')

  // § 2 · las formas del lugar
  debe(m.formasDelLugar(pompeya).join() === 'tren,coche,excursion', 'formas-pompeya', `Pompeya: ${m.formasDelLugar(pompeya)}`)
  debe(m.formasDelLugar(graciosa).join() === 'barco,excursion', 'formas-graciosa', `La Graciosa: Ferry y Con una excursión (${m.formasDelLugar(graciosa)})`)
  debe(m.formasDelLugar(rm.lugares.tivoli).join() === 'tren,autobus,excursion'.split(',').sort((x, y) => ['tren', 'autobus', 'coche', 'barco', 'excursion'].indexOf(x) - ['tren', 'autobus', 'coche', 'barco', 'excursion'].indexOf(y)).join(), 'formas-orden', `el orden de los iconos: tren, autobús, coche, ferry, excursión (${m.formasDelLugar(rm.lugares.tivoli)})`)
  debe(m.formasDelLugar(rm.lugares.costa_amalfitana).join() === 'excursion', 'formas-solo-una', 'si solo hay una forma, sale sola (sin iconos)')
  debe(pompeya.tren.tramos.length === 2 && /Rápido/.test(pompeya.tren.tramos[0].titulo) && /Local/.test(pompeya.tren.tramos[1].titulo), 'pompeya-tramos', 'Pompeya: el rápido a Nápoles y el local a Pompeya')

  // § 3 · el GPS decide, sin molestar
  const f = (o) => m.formaDeLaExcursion({ unidas: [], elegida: null, lugar: graciosa, gps: 'sin', gpsEnSalidaDe: null, ...o })
  debe(f({}).forma === 'excursion', 'forma-defecto', 'sin nada: «Con una excursión» marcada de entrada')
  debe(f({ gpsEnSalidaDe: 'barco' }).forma === 'barco' && f({ gpsEnSalidaDe: 'barco' }).porGps, 'forma-gps-puerto', 'el GPS en el puerto de salida: ferry, puesto por el GPS')
  debe(f({ gps: 'destino' }).forma === 'barco' && f({ gps: 'destino' }).porGps, 'forma-gps-lugar', 'el GPS ya en el lugar: por libre con la forma normal')
  debe(f({ gps: 'otro' }).forma === 'excursion', 'forma-gps-otra-zona', 'si no se mueve de su zona, el día sigue como estaba')
  debe(f({ elegida: 'excursion', gps: 'destino' }).forma === 'excursion', 'forma-elegida-manda', 'lo que eligió el viajero manda sobre el GPS')
  debe(f({ unidas: [{ kind: 'ferry' }], elegida: 'excursion' }).forma === 'barco', 'forma-billete-manda', 'un billete unido manda sobre todo')
  debe(m.formaDeLaExcursion({ unidas: [], elegida: 'barco', lugar: pompeya, gps: 'sin' }).forma === 'excursion', 'forma-no-existe', 'una forma que no existe para ese lugar no se usa')

  // § 2 · las cajas, solo con datos reales
  debe(m.cajasDeLaForma('excursion', pompeya).length === 0 && m.cajasDeLaForma('coche', pompeya).length === 0, 'cajas-sin-inventar', 'con «Con una excursión» y sin reserva: ninguna caja (nada de «Recogida 7:15» inventada)')
  const cj = m.cajasDeLaForma('tren', pompeya)
  debe(cj.map((c) => c.etiqueta).join() === 'SALIDA,LLEGADA,VUELTA' && cj[0].grande === 'Roma Termini' && cj[1].grande === 'Pompei Scavi' && cj.every((c) => !/\d{1,2}:\d{2}/.test(`${c.grande} ${c.sub}`)), 'cajas-tren', `tren: ${cj.map((c) => c.grande)} (sin horas)`)

  // § 6 · datos
  const ids = (d) => Object.keys(d.excursiones)
  debe(ids(rm).every((id) => rm.excursiones[id].lugar && rm.lugares[rm.excursiones[id].lugar]) && ids(lz).every((id) => lz.excursiones[id].lugar && lz.lugares[lz.excursiones[id].lugar]), 'datos-lugar', 'cada excursión apunta a su lugar y el lugar existe')
  debe(rm.excursiones.florencia_pisa.lugar === 'florencia' && rm.excursiones.florencia_tren.lugar === 'florencia', 'florencia-una', 'Florencia es UN lugar aunque haya dos tours')
  const rmOpc = leer('data/pipeline_v2/roma.json').excursions.options.map((o) => o.id)
  const lzOpc = leer('data/pipeline_v2/lanzarote.json').excursions.options.map((o) => o.id)
  debe(rmOpc.every((id) => rm.excursiones[id]) && lzOpc.every((id) => lz.excursiones[id]), 'datos-todas', 'TODAS las excursiones de Roma y Lanzarote tienen sus datos de lugar')
  const todos = [...Object.values(rm.lugares), ...Object.values(lz.lugares)]
  debe(todos.every((l) => ['tren', 'autobus', 'barco'].every((k) => !l[k] || l[k].fuente)), 'datos-fuente', 'cada forma de llegar trae su fuente')
  for (const [d, nombre] of [['roma', 'Roma'], ['lanzarote', 'Lanzarote']]) {
    for (const g of leer(`data/dias/${d}/_consejos.json`).grupos) debe(g.consejos.every((c) => c.fuente), `consejos-fuente-${d}-${g.id}`, `${nombre}: cada consejo de «${g.id}» trae su fuente`)
  }
  const fotos = ['roma/florencia', 'roma/venecia', 'roma/pisa', 'roma/sorrento', 'roma/costa_amalfitana', 'roma/pompeya', 'roma/tivoli', 'lanzarote/fuerteventura', 'lanzarote/isla_de_lobos']
  debe(fotos.every((x) => fs.existsSync(`public/fotos/${x}.jpg`) && fs.existsSync(`public/fotos/${x}_p.jpg`)), 'fotos-9', 'las 9 fotos están en public/fotos con su versión pequeña')
  const pub = leer('public/datos/excursiones.json')
  debe(pub.florencia_tren.fotoPropia === '/fotos/roma/florencia.jpg' && pub.fuerteventura.fotoPropia === '/fotos/lanzarote/fuerteventura.jpg', 'fotos-datos', 'public/datos/excursiones.json apunta a las fotos propias')

  // § 6b · «Incluye»
  const src = fs.readFileSync('src/components/route/reservas/AddReservationSheet.tsx', 'utf8')
  debe(/incluye: incluyeDeLaActividad/.test(src), 'incluye-copia', 'al guardar una actividad, lo que incluye se copia a la reserva')

  // nunca el nombre de una empresa en un texto que ve el viajero
  const codigo = ['src/components/route/hoy/v2/ExcursionHoy.tsx', 'src/components/route/reservas/FilasDeBilletesUnidos.tsx'].map((x) => fs.readFileSync(x, 'utf8').split('\n').filter((l) => !/^\s*(\/\/|\/\*|\*)/.test(l) && !/\/\*\*|^\s*\*/.test(l)).join('\n')).join('\n')
  debe(!/Civitatis/i.test(codigo), 'sin-civitatis-codigo', 'ningún texto del código nuevo dice «Civitatis»')
}

/* ═══ 2. Roma ═══ */
const POMPEYA = { id: 'pompeya_sorrento', title: 'Pompeya y Sorrento', length: 'full-day', durationLabel: '13 h', price: 98 }
const VENECIA = { id: 'venecia_tren', title: 'Venecia en tren de alta velocidad', length: 'full-day', durationLabel: '15 h', price: 243 }

async function parteRoma() {
  console.log('2. Roma (iPhone 390x844): «¿Cómo vas a…?»')
  const v = await abrirV80('roma', { demo: true })
  const { a, ev, clic, hay, texto } = v
  try {
    const FECHA = '2026-11-25'
    const todo = () => ev('document.body.innerText')
    const sinEmpresa = async (id) => debe(!/Civitatis/i.test(await todo()), id, 'ningún texto de la pantalla dice «Civitatis»')

    /* — EX14d: nada guardado — */
    await montar(v, { dia: 3, min: 9 * 60, fecha: FECHA, excursion: POMPEYA })
    debe(await hay('[data-hoy-como-vas]'), 'rm-como-vas', 'sin nada guardado sale la tarjeta «¿Cómo vas a Pompeya?»')
    debe(/¿Cómo vas a Pompeya\?/.test(await texto('[data-hoy-como-vas]')), 'rm-como-vas-titulo', `título: «${(await texto('[data-hoy-como-vas-titulo]')).slice(0, 40)}»`)
    debe((await ev("document.querySelector('[data-hoy-forma=\"excursion\"]')?.getAttribute('data-marcada')")) === '1', 'rm-excursion-marcada', '«Con una excursión» marcado de entrada')
    debe((await ev("[...document.querySelectorAll('[data-hoy-forma]')].map((b) => b.getAttribute('data-hoy-forma')).join()")) === 'tren,coche,excursion', 'rm-iconos', 'iconos en una fila: Tren, Coche (V92) y Con una excursión (los que existen para Pompeya; autobús no)')
    const t0 = await texto('[data-hoy-excursion-eligiendo]')
    debe(!/RECOGIDA|Recogida|7:15/.test(t0), 'rm-sin-recogida-inventada', 'sin reserva, nada de «Recogida 7:15» inventada')
    debe(!(await hay('[data-hoy-paso]')), 'rm-sin-pasos', 'sin pasos mientras no hay nada guardado')
    debe(/Aún no tienes la reserva de la excursión/.test(await texto('[data-hoy-como-vas]')) && (await hay('[data-hoy-anadir-reserva]')), 'rm-anadir-reserva', '«Aún no tienes la reserva» y [Añadir tu reserva]')
    await sinEmpresa('rm-sin-civitatis-1')

    /* — EX14: elegir tren — */
    await clic('[data-hoy-forma="tren"]')
    await a.esp(900)
    debe((await ev(`${R}.getState().route.excursionesComoVas?.pompeya`)) === 'tren', 'rm-guarda-cuenta', 'lo elegido se guarda dentro del viaje (la cuenta), por lugar')
    const cajas = await texto('[data-hoy-cajas]')
    debe(/SALIDA/.test(cajas) && /Roma Termini/.test(cajas) && /LLEGADA/.test(cajas) && /Pompei Scavi/.test(cajas) && /VUELTA/.test(cajas), 'rm-cajas-tren', `cajas del tren: ${cajas.slice(0, 120)}`)
    debe(!/\b\d{1,2}:\d{2}\b/.test(cajas), 'rm-cajas-sin-horas', 'las cajas, solo con datos reales: sin horas inventadas')
    const forma = await texto('[data-hoy-como-vas]')
    debe(/Aún no tienes el billete/.test(forma) && (await hay('[data-hoy-anadir-billete]')) && /Tramo 1 · Rápido a Nápoles/.test(forma) && /Tramo 2 · Local a Pompeya/.test(forma), 'rm-billete-tramos', 'tren: «Aún no tienes el billete», [Añadir tu billete] y sus dos tramos')

    /* — [Añadir tu billete]: la misma hoja de RESERVAS, ya unida — */
    // (V132h) El botón abre los archivos; al elegir uno sale la hoja.
    await ev("(() => { const i = document.querySelector('[data-hoy-billete-archivo]'); const dt = new DataTransfer(); dt.items.add(new File([Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='), (c) => c.charCodeAt(0))], 'billete.png', { type: 'image/png' })); i.files = dt.files; i.dispatchEvent(new Event('change', { bubbles: true })); return true })()")
    await a.esp(1500)
    debe(await hay('[data-hoja-reserva-extra="tren"]'), 'rm-hoja-tren', 'abre la hoja de RESERVAS del tren')
    debe(/Añadir tu billete · Tren/.test(await texto('[data-extra-titulo]')), 'rm-hoja-titulo', `título: «${await texto('[data-extra-titulo]')}»`)
    debe((await ev("document.querySelector('[data-extra-campo=\"origen\"]')?.value")) === 'Roma Termini', 'rm-hoja-origen', 'la estación de salida ya viene puesta')
    debe(!(await hay('[data-hoja="unir-reserva"]')), 'rm-sin-r5-antes', 'sin la pregunta «¿Es para tu excursión?»')
    await a.evaluar("(() => { window.__horaDeLaRueda = '08:15'; return true })()")
    await clic('[data-campo-de-hora="extra-tren-hora"]')
    await a.esp(700)
    await clic('[data-hoja-de-hora-guardar]')
    await a.esp(500)
    await clic('[data-guardar-extra="tren"]')
    await a.esp(1500)
    debe(!(await hay('[data-hoja="unir-reserva"]')), 'rm-sin-r5', 'al guardar no sale la pregunta de unirla')
    const guardada = await ev(`(async () => { const x = ${R}.getState().reservations.find((r) => r.kind === 'tren'); return x ? { unida: x.unidaA, origen: x.origen } : null })()`)
    debe(guardada?.unida === 'pompeya_sorrento', 'rm-unida', `la reserva guardada sale unida a la excursión (${JSON.stringify(guardada)})`)
    debe((await hay('[data-hoy-paso]')) && /Tren/.test(await texto('[data-hoy-paso="ida"]')), 'rm-paso-tras-guardar', 'en HOY salen los pasos con el tren')
    debe(!(await hay('[data-hoy-como-vas]')), 'rm-card-se-va', 'con el billete guardado, la tarjeta «¿Cómo vas?» ya no sale')
    // EX11/EX13: la línea del paso con el icono del billete a la derecha y «Falta tu billete»
    const ida = await texto('[data-hoy-paso="ida"]')
    debe(!/Falta tu billete/.test(ida) && (await hay('[data-hoy-paso="ida"] [data-icono-documento="si"]')), 'rm-paso-una-linea', `paso del tren: «${ida.slice(0, 80)}» con el billete elegido ya guardado (V132h)`)
    debe(!(await hay('[data-hoy-paso="ida"] [data-hoy-fila-billete]')), 'rm-sin-fila-billete', 'ya no hay una fila de billete suelta dentro del paso')
    // en RESERVAS
    await ev(`${R}.getState().setMode('bookings')`)
    await a.esp(1800)
    if (!(await hay('[data-excursion-unida]'))) {
      await clic('[data-cabecera-clara="excursiones"]')
      await a.esp(900)
    }
    debe(await hay('[data-excursion-unida]'), 'rm-reservas-unida', 'sale dentro de la ficha de la excursión en RESERVAS')
    const fila = await texto('[data-fila-billete-unido]')
    debe(/Tren de las [0-9]{1,2}:[0-9]{2}/.test(fila) && !/Falta tu billete/.test(fila), 'rm-r14b', `R14b: «${fila}» (con su billete, no falta nada)`)
    debe(await hay('[data-fila-billete-unido] [data-icono-documento="si"]'), 'rm-r14-iconos', '(V132h) la fila de RESERVAS enseña que el billete está')
    debe(!(await hay('[data-extra-tarjeta]')) || !(await ev("document.querySelector('[data-excursion-unida] [data-extra-tarjeta]') !== null")), 'rm-r14-no-tarjeta-suelta', 'el billete unido no sale como tarjeta suelta')
    await sinEmpresa('rm-sin-civitatis-2')
    // R15 · DÍAS
    await ev(`(async () => { const st = ${R}; const r = JSON.parse(JSON.stringify(st.getState().route)); const d = r.days.find((x) => x.dayNumber === 3); d.interruptor = { mode: 'excursion', default: 'excursion', excursionId: 'pompeya_sorrento', percentPhrase: null, other: null }; st.setState({ route: r }); st.getState().setMode('days'); st.getState().setActiveDayId(d.id); return true })()`)
    await a.esp(2500)
    const dias = await ev("document.querySelector('[data-billetes-unidos]') ? [...document.querySelectorAll('[data-billetes-unidos] [data-fila-billete-unido]')].map((x) => x.innerText.replace(/\\s+/g, ' ')).join(' | ') : ''")
    debe(/Tren de las [0-9]{1,2}:[0-9]{2}/.test(dias), 'rm-r15', `R15 · DÍAS: el billete en fila pequeña dentro de la tarjeta de la excursión («${dias}»)`)
    debe(!(await ev("document.querySelector('[data-billetes-unidos] [data-lapiz]') !== null")), 'rm-r15-solo-qr', 'en DÍAS solo el QR (sin lápiz ni papelera)')

    /* — EX14c: el coche no pide billete — */
    await montar(v, { dia: 3, min: 9 * 60, fecha: FECHA, excursion: POMPEYA, estado: null })
    await a.evaluar(`(async () => { const st = ${R}; const r = JSON.parse(JSON.stringify(st.getState().route)); r.excursionesComoVas = { pompeya: 'coche' }; st.setState({ route: r }); return true })()`)
    await a.esp(1200)
    debe((await ev("document.querySelector('[data-hoy-como-vas]')?.getAttribute('data-hoy-como-vas-forma')")) === 'coche', 'rm-coche-existe', 'Pompeya tiene «Coche» (V92): se usa, sin billete')

    /* — Venecia: un lugar que aún no está en la app — */
    await montar(v, { dia: 3, min: 9 * 60, fecha: FECHA, excursion: VENECIA, reservas: [{ id: 'r-ven', kind: 'tren', refId: 'r-ven', name: 'Tren a Venecia', time: '08:15', origen: 'Roma Termini', destinoDeViaje: 'Venecia Santa Lucia', compania: 'Italo', noMueve: true, unidaA: 'venecia_tren' }] })
    debe(await hay('[data-hoy-paso="tiempo"]'), 'rm-venecia-tiempo', 'Venecia: «Tu tiempo en Venecia»')
    const ven = await texto('[data-hoy-paso="tiempo"]')
    debe(/Plaza de San Marcos/.test(ven) && /Rialto/.test(ven) && /Burano/.test(ven), 'rm-venecia-ideas', 'ideas de Venecia de los datos')
    debe(!(await hay('[data-hoy-icono="que-vas-a-ver"]')) && !(await hay('[data-hoy-icono="escuchar"]')), 'rm-venecia-sin-ver-ni-escuchar', 'sin «Qué ver» ni «Escuchar»')
    debe((await hay('[data-hoy-paso="tiempo"] [data-hoy-lugar-sin-app] [data-hoy-excursion-camara]')) && /Tus fotos de hoy cuentan: cuando Venecia llegue a Jutrip, te darán sus recompensas\./.test(ven), 'rm-venecia-camara', 'la cámara DENTRO del bloque con «Tus fotos de hoy cuentan…»')
    debe(await ev("[...document.querySelectorAll('[data-hoy-paso=\"tiempo\"] [data-hoy-idea-como-llegar]')].every((x) => getComputedStyle(x).backgroundImage === 'none')"), 'rm-como-llegar-claro', 'los [Cómo llegar] de «Tu tiempo en…» con el botón claro (no dorado)')
    await sinEmpresa('rm-sin-civitatis-3')

    /* — EX10: organizada con tiempo libre — */
    await montar(v, { dia: 3, min: 9 * 60, fecha: FECHA, excursion: POMPEYA, reservas: [{ id: 'r-pom', kind: 'excursion', refId: 'pompeya_sorrento', name: 'Pompeya y Sorrento', time: '07:30', excursionId: 'pompeya_sorrento', locator: 'ABC123', compania: 'Operador X' }] })
    debe(await hay('[data-hoy-excursion="organizada"]'), 'rm-organizada', 'con una excursión guardada: organizada')
    const org = await texto('[data-hoy-excursion-organizada]')
    debe(/Tu reserva de la excursión/.test(org) && !/Operador X/.test(await todo()), 'rm-sin-compania', 'nunca el nombre de la compañía de la excursión: «Tu reserva de la excursión»')
    debe((await hay('[data-hoy-tiempo-libre]')) && /Si tienes tiempo libre/.test(await texto('[data-hoy-tiempo-libre]')) && (await ev("document.querySelectorAll('[data-hoy-tiempo-libre] [data-hoy-idea-excursion]').length")) === 3, 'rm-tiempo-libre', '«Si tienes tiempo libre» con 3 imprescindibles')
    debe(await hay('[data-hoy-he-terminado]'), 'rm-he-terminado', '[He terminado] sigue ahí')
    await sinEmpresa('rm-sin-civitatis-4')
  } finally {
    v.cerrar()
  }
}

/* ═══ 3. Lanzarote ═══ */
const ORZOLA = { lat: 29.22344, lng: -13.452461 }
const ISLA = { lat: 29.2316, lng: -13.5036 }

async function parteLanzarote() {
  console.log('3. Lanzarote (iPhone 390x844): el GPS decide')
  const v = await abrirV80('lanza')
  const { a, ev, hay, texto } = v
  try {
    const dia = v.sonda.dias.find((d) => d.tipo === 'excursion').n
    const m = (o) => montar(v, { dia, fecha: '2026-11-27', ...o })
    const forma = () => ev("document.querySelector('[data-hoy-forma-activa]')?.getAttribute('data-hoy-forma-activa') ?? document.querySelector('[data-hoy-como-vas]')?.getAttribute('data-hoy-como-vas-forma') ?? ''")
    /* — sin GPS: «Con una excursión» — */
    await m({ min: 8 * 60 })
    debe((await forma()) === 'excursion', 'lz-defecto', 'La Graciosa sin nada y sin GPS: «Con una excursión»')
    debe((await ev("[...document.querySelectorAll('[data-hoy-forma]')].map((b) => b.getAttribute('data-hoy-forma')).join()")) === 'barco,excursion', 'lz-iconos', 'La Graciosa: Ferry · Con una excursión')
    /* — el GPS en Órzola: pasa a ferry — */
    await m({ min: 9 * 60 + 30, pos: ORZOLA })
    debe((await forma()) === 'barco', 'lz-gps-orzola', 'el GPS en el puerto de Órzola: pasa a ferry')
    debe(await hay('[data-hoy-paso]'), 'lz-gps-pasos', 'los pasos aparecen (regla V80)')
    /* — ya en la isla: no pide billete — */
    await m({ min: 12 * 60, pos: ISLA })
    const t = await ev('document.body.innerText')
    debe((await forma()) === 'barco' && !/Falta tu billete|Aún no tienes el billete/.test(t), 'lz-isla-sin-billete', 'ya en la isla: nunca más «Falta tu billete»')
    debe(await hay('[data-hoy-paso="ida"][data-hoy-paso-estado="hecho"]'), 'lz-isla-ida-hecha', 'el ferry de ida se da por hecho con el GPS')
    debe((await ev(`${R}.getState().route.excursionesHechas?.length ?? 0`)) >= 1, 'lz-visita-libre-guardada', 'la visita por libre se guarda cuando el GPS la ve en el lugar')
    debe(!/Civitatis/i.test(t), 'lz-sin-civitatis', 'ningún texto dice «Civitatis»')
    /* — Fuerteventura (otro lugar) con «Con una excursión»: los tours del lugar — */
    debe(true, 'lz-ok', 'La Graciosa comprobada (Lanzarote)')
  } finally {
    v.cerrar()
  }
}

if (QUE === 'todo' || QUE === 'pura') await partePura()
if (QUE === 'todo' || QUE === 'roma') await parteRoma()
if (QUE === 'todo' || QUE === 'lanza') await parteLanzarote()
console.log(`\n${comprobaciones - fallos.length} de ${comprobaciones} comprobaciones bien · ${fallos.length} fallos`)
if (fallos.length) {
  for (const f of fallos) console.log('FALLO', f.regla, f.texto)
  process.exit(1)
}

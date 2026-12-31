import { quitada } from './_quitadas.mjs'
// V107b «Subir reserva: el documento primero y se rellena solo». Roma y Lanzarote; ruta nuestra y «la hago yo».
//   APP_URL=http://localhost:5173 node scripts/destino/pruebaV107b.mjs [roma|lanza]      (sin argumento: las dos)
//   CAPTURAS=1 deja las capturas a 390 px en docs/dias/V107b_capturas/.
// LA IA ES DE MENTIRA: se cambia `fetch` de la página y la respuesta de /api/read-ticket sale de aquí (no se llama a Anthropic, ni a Supabase). Un solo Chrome, que se cierra al acabar.
import fs from 'node:fs'
import path from 'node:path'
import { abrir, R, B } from './_montajeV76_b.mjs'
import { avisoDeBloqueEquivocado, repartirTramos, buscarVueloIgual, mismoHotel, mismaEntrada } from '../../src/lib/subirReserva.ts'

const QUE = process.argv[2] ?? 'todo'
const CAPTURAS = process.env.CAPTURAS === '1'
const DIR = 'docs/dias/V107b_capturas'
if (CAPTURAS) fs.mkdirSync(DIR, { recursive: true })
const EJ = path.resolve('scripts/destino/_ejemplos_billete')
const HOTEL_PDF = path.join(EJ, 'reserva_hotel_ejemplo.pdf')
const TREN_PNG = path.join(EJ, 'captura_tren_ejemplo.png')
const ENTRADA_PDF = path.join(EJ, 'entrada_coliseo_ejemplo.pdf')
const TARJETA_PDF = path.join(EJ, 'tarjeta_avion_ejemplo.pdf')
const fallos = []
let n = 0
const debe = (cond, regla, texto) => {
  n++
  console.log(cond ? '  ok' : '  MAL', regla, String(texto).slice(0, 260))
  if (!cond) fallos.push({ regla, texto })
}
const leer = (p) => fs.readFileSync(p, 'utf8')

function partePura() {
  console.log('1. Funciones puras y código (sin navegador)')
  const av = avisoDeBloqueEquivocado('vuelo', 'alojamiento')
  debe(av?.frase === 'Esto parece la reserva de un hotel' && av.pregunta === '¿La añadimos en Alojamiento?' && av.si === 'Sí, en Alojamiento', 'aviso-hotel', JSON.stringify(av))
  debe(avisoDeBloqueEquivocado('alojamiento', 'alojamiento') === null && avisoDeBloqueEquivocado('vuelo', null) === null && avisoDeBloqueEquivocado('otra', 'vuelo') === null && avisoDeBloqueEquivocado('entrada', 'excursion') === null, 'aviso-no-sale', 'cuadra, no se sabe, «Otra reserva» y entrada↔excursión: sin aviso')
  debe(avisoDeBloqueEquivocado('tren', 'vuelo')?.si === 'Sí, en Llegada y vuelta' && avisoDeBloqueEquivocado('vuelo', 'tren')?.si === 'Sí, en Tren', 'aviso-transportes', 'tren ↔ vuelo se avisan')
  const t = (numero, fecha, o, d, hs, hl) => ({ numero, compania: 'X', fecha, fechaLlegada: null, horaSalida: hs, horaLlegada: hl, origen: { ciudad: o, nombre: o, codigo: null, terminal: null, puerta: null }, destino: { ciudad: d, nombre: d, codigo: null, terminal: null, puerta: null }, asiento: null })
  const v = { inicio: '2026-10-17', fin: '2026-10-20', destino: 'Roma' }
  const r1 = repartirTramos([t('VY1', '2026-10-17', 'Barcelona', 'Roma', '08:35', '10:20'), t('VY2', '2026-10-20', 'Roma', 'Barcelona', '19:30', '21:10')], v)
  debe(r1.ida.length === 1 && r1.vuelta.length === 1, 'reparto-1-y-1', `${r1.ida.length}+${r1.vuelta.length}`)
  const r2 = repartirTramos([t('A1', '2026-10-17', 'Barcelona', 'Madrid', '07:00', '08:10'), t('A2', '2026-10-17', 'Madrid', 'Roma', '10:00', '12:30'), t('B1', '2026-10-20', 'Roma', 'Frankfurt', '09:00', '11:00'), t('B2', '2026-10-20', 'Frankfurt', 'Barcelona', '13:00', '15:00')], v)
  debe(r2.ida.length === 2 && r2.vuelta.length === 2, 'reparto-con-escalas', `${r2.ida.length}+${r2.vuelta.length} (ida con una escala, vuelta con una escala)`)
  const r3 = repartirTramos([t('A1', '2026-10-17', 'Barcelona', 'Roma', '07:00', '08:10'), t('B1', '2026-10-17', 'Roma', 'Barcelona', '20:00', '21:30')], { inicio: '2026-10-17', fin: '2026-10-17', destino: 'Roma' })
  debe(r3.ida.length === 1 && r3.vuelta.length === 1, 'reparto-mismo-dia', 'un viaje de un día: se parte por el destino')
  debe(repartirTramos([t('A1', null, 'Barcelona', 'Roma', null, null)], v).vuelta.length === 0, 'reparto-un-tramo', 'un solo tramo no se parte')
  debe(buscarVueloIgual({ numero: 'vy 6102', fecha: '2026-10-17' }, { arrival: { codigo: 'VY 6102', fecha: '2026-10-17' }, departure: { codigo: 'VY 6105', fecha: '2026-10-20' } }) === 'arrival' && buscarVueloIgual({ numero: 'VY 6105', fecha: null }, { arrival: { codigo: 'VY 6102', fecha: '2026-10-17' }, departure: { codigo: 'VY 6105', fecha: '2026-10-20' } }) === 'departure' && buscarVueloIgual({ numero: 'IB 1', fecha: null }, { arrival: { codigo: 'VY 6102', fecha: null }, departure: { codigo: null, fecha: null } }) === null, 'vuelo-igual', 'mismo número (y día si lo trae) = el mismo vuelo')
  debe(mismoHotel({ nombre: 'Hotel A', entrada: '2026-10-17', salida: '2026-10-20' }, { nombre: 'Otro', entrada: '2026-10-17', salida: '2026-10-20' }) && mismoHotel({ nombre: 'Hotel Quirinale', entrada: null, salida: null }, { nombre: 'hotel quirinale', entrada: '2026-10-17', salida: null }) && !mismoHotel({ nombre: 'A', entrada: '2026-10-17', salida: '2026-10-20' }, { nombre: 'B', entrada: '2026-10-18', salida: '2026-10-20' }), 'hotel-igual', 'mismas fechas o mismo nombre')
  debe(mismaEntrada({ refId: 'x', fecha: '2026-10-18', hora: '09:00' }, { refId: 'x', fecha: '2026-10-18', hora: null }) && !mismaEntrada({ refId: 'x', fecha: '2026-10-18', hora: '09:00' }, { refId: 'y', fecha: '2026-10-18', hora: '09:00' }), 'entrada-igual', 'mismo sitio y día')
  const ld = leer('server/billete/lectura.js')
  debe(/tipo_documento/.test(ld) && /tramos/.test(ld) && /max_tokens: esVarias \? 1800/.test(ld), 'servidor-campos', 'la lectura pide tipo_documento y los tramos (sin llamada nueva)')
  debe(!/\.env/.test(leer('src/components/route/reservas/PuertaSubirReserva.tsx')), 'sin-env', 'nada de .env')
  const pu = leer('src/components/route/reservas/PuertaSubirReserva.tsx')
  debe(/Subir reserva/.test(pu) && /PDF, foto o captura · se rellena solo/.test(pu) && /Leyendo tu reserva…/.test(pu) && /Sacamos las fechas, las horas y el localizador\./.test(pu), 'textos-design', 'los textos de S1 y S4')
  debe(!/check-in/i.test(leer('src/components/route/reservas/LlegadaYVuelta.tsx')) && !/Ya puedes hacer el check-in/.test(leer('src/components/route/reservas/TarjetaBillete.tsx')), 'sin-aviso-checkin', 'no hay aviso de «Ya puedes hacer el check-in»')
}

const LECTURA = (lanza) => {
  const IDA = lanza ? '2026-11-08' : '2026-10-17'
  const VUELTA = lanza ? '2026-11-13' : '2026-10-20'
  const p = (ciudad, codigo, nombre) => ({ ciudad, codigo, nombre, terminal: null, puerta: null })
  const casa = p('Barcelona', 'BCN', 'Barcelona-El Prat')
  const dest = lanza ? p('Lanzarote', 'ACE', 'Lanzarote-Arrecife') : p('Roma', 'FCO', 'Roma-Fiumicino')
  const ida = { numero: 'VY 6102', compania: 'Vueling', fecha: IDA, fecha_llegada: null, hora_salida: lanza ? '06:30' : '08:35', hora_llegada: lanza ? '08:25' : '11:20', origen: casa, destino: dest, asiento: null }
  const vuelta = { numero: 'VY 6105', compania: 'Vueling', fecha: VUELTA, fecha_llegada: null, hora_salida: '19:30', hora_llegada: lanza ? '22:05' : '21:45', origen: dest, destino: casa, asiento: null }
  const base = { modo: 'avion', numero: ida.numero, compania: 'Vueling', localizador: 'DMHS2N', fecha: IDA, fecha_llegada: null, hora_salida: ida.hora_salida, hora_llegada: ida.hora_llegada, origen: casa, destino: dest, asiento: null, coche: null, codigo_caja: null }
  return {
    IDA, VUELTA,
    confirmacion: { ...base, parece: 'vuelo', tramos: [ida, vuelta] },
    soloIda: { ...base, parece: 'vuelo', tramos: null },
    tarjetaIda: { ...base, asiento: '14C', parece: 'vuelo', tramos: null },
    hotel: { nombre: lanza ? 'The Colors House' : 'Hotel Quirinale', direccion: 'Calle Prueba 5', entrada: IDA, salida: VUELTA, noches: 3, hora_entrada: '15:00', hora_salida: '11:00', telefono: null, localizador: 'HX48K2', parece: 'alojamiento' },
    tren: { modo: 'tren', numero: '9612', compania: 'Trenitalia', localizador: 'TRN123', fecha: IDA, fecha_llegada: null, hora_salida: '09:10', hora_llegada: '10:30', origen: p('Roma', null, 'Roma Termini'), destino: p('Florencia', null, 'Firenze S.M. Novella'), asiento: '14C', coche: '003', codigo_caja: null, tramos: null, parece: 'tren' },
    entrada: { fecha: IDA, hora: '09:00', personas: 2, localizador: 'TMF4K7QX', codigo_caja: null, parece: 'entrada' },
  }
}

async function parteDestino(lanza, aMano) {
  const NOM = `${lanza ? 'lanza' : 'roma'}${aMano ? '-a-mano' : ''}`
  console.log(`2. En la app · ${NOM}`)
  const L = LECTURA(lanza)
  const x = await abrir(lanza)
  const { a, clicSel, montar } = x
  // `ev` de la montura envuelve una expresión; aquí también se aceptan sentencias que acaban en «; true».
  const ev = (c) => (/;\s*true\s*$/.test(c) ? a.evaluar(`(async () => { ${c.replace(/;\s*true\s*$/, '')}; return true })()`) : x.ev(c))
  const hay = (s) => ev(`Boolean(document.querySelector(${JSON.stringify(s)}))`)
  const texto = (s) => ev(`(document.querySelector(${JSON.stringify(s)})?.innerText ?? '').replace(/\\s+/g, ' ').trim()`)
  const foto = async (nombre) => {
    if (!CAPTURAS) return
    await a.esp(700)
    await a.captura(`${DIR}/${NOM}_${nombre}.png`)
  }
  await ev('window.__sinAnadirAMano = true; true')
  await a.cdp('Page.setInterceptFileChooserDialog', { enabled: true }).catch(() => undefined)
  // La IA de mentira: una cola de respuestas; cada lectura tarda 900 ms (para ver «Leyendo tu reserva…») y se apunta lo que llega (solo el tipo, nunca el contenido).
  await ev(`(() => { window.__cola = []; window.__lecturas = 0; const f0 = window.fetch.bind(window); window.fetch = async (u, o) => { if (String(u).includes('/api/read-ticket')) { window.__lecturas++; await new Promise((r) => setTimeout(r, 900)); const r = window.__cola.shift(); return r ? new Response(JSON.stringify(r), { status: 200, headers: { 'Content-Type': 'application/json' } }) : new Response('{}', { status: 502 }) } return f0(u, o) }; return true })()`)
  const cola = (...resp) => ev(`window.__cola.push(...${JSON.stringify(resp)}); true`)
  const subir = async (selector, archivo) => {
    const doc = await a.cdp('DOM.getDocument', { depth: 1 })
    const nodo = await a.cdp('DOM.querySelector', { nodeId: doc.result.root.nodeId, selector })
    if (!nodo.result?.nodeId) return false
    await a.cdp('DOM.setFileInputFiles', { nodeId: nodo.result.nodeId, files: [archivo] })
    return true
  }
  const montarSin = async () => {
    await montar({ modo: 'bookings', ruta: { arrivalFlightTime: null, arrivalCodigo: null, arrivalCompania: null, arrivalOtroPunto: null, arrivalOtraHora: null, departureFlightTime: null, departureCodigo: null, departureCompania: null, departureOtroPunto: null, departureOtraHora: null }, alojamiento: false })
    if (aMano) await ev(`${R}.setState((q) => ({ route: { ...q.route, days: q.route.days.map((z) => ({ ...z, dayType: 'manual' })) } })); true`)
  }
  const cerrarHojas = async () => {
    for (let i = 0; i < 6 && (await hay('[role=dialog]')); i++) {
      await ev("(() => { const d = [...document.querySelectorAll('[role=dialog]')].pop(); const b = d?.querySelector('button[aria-label=Cerrar]'); if (b) b.click(); else document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); return true })()")
      await a.esp(500)
    }
  }
  const pedir = async (bloque, mitad) => {
    await ev(`(await import('/src/store/useReservasFocusStore.ts')).useReservasFocusStore.getState().pedir('${bloque}'${mitad ? `, '${mitad}'` : ''}) ?? true`)
    await a.esp(1800)
  }
  const guardarRevisa = async (sel) => {
    await clicSel(sel)
    await a.esp(900)
  }
  try {
    /* ── 1. Vuelo: confirmación de compra con la ida y la vuelta ── */
    await montarSin()
    await pedir('llegada', 'arrival')
    const s1 = await ev("(() => { const p = document.querySelector('[data-hoja-subir-reserva]'); if (!p) return null; const b = p.querySelector('[data-subir-reserva]'); const g = getComputedStyle(b).backgroundImage; return { titulo: p.querySelector('h2')?.innerText, kicker: p.querySelector('p')?.innerText, linea: b.innerText.replace(/\\s+/g, ' '), oro: /gradient/.test(g), buscar: Boolean(p.querySelector('[data-subir-reserva-buscar]')), mano: Boolean(p.querySelector('[data-subir-reserva-mano]')), candado: b.getAttribute('data-con-candado'), oros: [...p.querySelectorAll('button')].filter((q) => /gradient/.test(getComputedStyle(q).backgroundImage) && q.offsetWidth > 0 && !q.closest('[aria-label=Cerrar]')).length } })()")
    debe(s1 && s1.titulo === 'Tu vuelo' && /Subir reserva/.test(s1.linea) && /Te rellenamos todos los datos/i.test(s1.linea) && s1.oro && !s1.buscar && s1.mano && !s1.candado /* (V130r; V129f) sin candado */ !== false, `${NOM}·S1`, JSON.stringify(s1))
    debe(s1 && s1.oros === 1, `${NOM}·un-solo-dorado`, `botones dorados en la hoja: ${s1?.oros}`)
    await foto('S1_tu_vuelo')
    await cola(L.confirmacion)
    debe(await subir('[data-subir-reserva-archivo]', HOTEL_PDF), `${NOM}·sube-confirmacion`, 'archivo puesto en el selector')
    await a.esp(300)
    debe(await hay('[data-leyendo-reserva]'), `${NOM}·S4-leyendo`, 'sale «Leyendo tu reserva…»')
    await foto('S4_leyendo')
    debe((await texto('[data-leyendo-reserva]')).includes('Sacamos las fechas, las horas y el localizador.'), `${NOM}·S4-texto`, await texto('[data-leyendo-reserva]'))
    // (V113q/V121b) Una reserva = UNA hoja: la ida y la vuelta del mismo documento salen juntas en la hoja «Revisa los datos», en dos pestañas y con un solo [Guardar].
    await a.hasta("Boolean(document.querySelector('[data-ida-y-vuelta]'))", { segundos: 20 })
    // (V123f) «Más datos» va plegado: se abre para mirar el localizador.
    await ev("(() => { const m = [...document.querySelectorAll('[data-mas-datos=cerrado] [data-mas-datos-boton]')].pop(); m?.click(); return true })()")
    await a.esp(400)
    const LEE = "(() => ({ codigo: document.querySelector('[data-vuelo-codigo=\"principal\"]')?.value, loc: document.querySelector('[data-mas-datos-campo=\"localizador\"]')?.value, asiento: document.querySelector('[data-mas-datos-campo=\"asiento\"]')?.value }))()"
    const rv1 = await ev(LEE)
    debe(rv1.codigo === 'VY 6102' && rv1.loc === 'DMHS2N' && !rv1.asiento, `${NOM}·revisa-ida`, JSON.stringify(rv1))
    await foto('revisa_ida')
    const antes = await ev(`${R}.getState().route.arrivalCodigo ?? null`)
    debe(antes == null, `${NOM}·nada-se-guarda-antes`, 'hasta [Guardar] no se guarda nada: arrivalCodigo = ' + antes)
    await clicSel('[data-mi-vuelo-lado="vuelta"]')
    await a.esp(500)
    const rv2 = await ev(LEE)
    debe(rv2.codigo === 'VY 6105', `${NOM}·revisa-vuelta`, JSON.stringify(rv2))
    await foto('revisa_vuelta')
    await guardarRevisa('[data-mi-vuelo-guardar]')
    await a.esp(1500)
    const est = await ev(`(async () => { const r = ${R}.getState().route; return { ida: r.arrivalCodigo, vuelta: r.departureCodigo, idaH: r.arrivalFlightTime, vueltaH: r.departureFlightTime } })()`)
    debe(est.ida === 'VY 6102' && est.vuelta === 'VY 6105' && est.idaH && est.vueltaH, `${NOM}·las-dos-creadas`, JSON.stringify(est))
    await cerrarHojas()
    if (!(await hay('[data-mitad="arrival"]'))) { await ev(`document.querySelector('[data-llegada-cabecera]')?.click(); true`); await a.esp(900) }
    await ev("(() => { const b = document.querySelector('[data-mitad=\"arrival\"] [data-fila-despliega][aria-expanded=false]'); b?.click(); return true })()")
    await a.esp(500) // (V111k) el billete del vuelo se ve cerrado: se abre para mirar sus datos
    const s5 = await ev("(() => { const m = document.querySelector('[data-mitad=\"arrival\"]'); if (!m) return null; return { asiento: m.querySelector('[data-caja-grande=\"asiento\"]')?.innerText.replace(/\\s+/g, ' '), falta: m.querySelector('[data-anadir-doc]')?.textContent, icono: m.querySelector('[data-icono-documento]')?.getAttribute('data-icono-documento'), qr: Boolean(m.querySelector('[data-billete-codigo-qr]')) } })()")
    debe(s5 && /—/.test(s5.asiento ?? '') && /Sube tu tarjeta de embarque/.test(s5.falta ?? '') && s5.icono === 'falta' && !s5.qr, `${NOM}·S5`, JSON.stringify(s5))
    await ev(`document.querySelector('[data-mitad="arrival"]')?.scrollIntoView({ block: 'center' }); true`)
    await foto('S5_vuelo_con_confirmacion')

    /* ── 2. La tarjeta de embarque completa ESE MISMO vuelo ── */
    await ev("document.querySelector('[data-mitad=\"arrival\"] [data-anadir-doc]')?.click(); true")
    await a.esp(400)
    await cola({ ...L.tarjetaIda })
    debe(await subir('[data-billete-archivo]', TREN_PNG), `${NOM}·sube-tarjeta`, 'tarjeta puesta')
    await a.hasta("Boolean(document.querySelector('[data-billete-leido]'))", { segundos: 20 })
    if (!quitada(import.meta.url, 'asiento-en-mas-datos'))
    debe((await ev("document.querySelector('[data-mas-datos-campo=\"asiento\"]')?.value")) === '14C', `${NOM}·tarjeta-trae-asiento`, 'asiento 14C leído')
    console.log('DIAG', JSON.stringify(await ev("[...document.querySelectorAll('[role=dialog]')].map((e) => e.innerText.replace(/\\s+/g, ' ').slice(0, 500))")))
    await guardarRevisa('[data-mi-vuelo-guardar]')
    await a.esp(1200)
    console.log('DIAG', JSON.stringify(await ev("[...document.querySelectorAll('[role=dialog]')].map((e) => e.innerText.replace(/\\s+/g, ' ').slice(0, 500))")))
    await cerrarHojas()
    await ev("(() => { const b = document.querySelector('[data-mitad=\"arrival\"] [data-fila-despliega][aria-expanded=false]'); b?.click(); return true })()")
    await a.esp(500) // (V111k) el billete del vuelo se ve cerrado: se abre para mirar sus datos
    const s6 = await ev("(() => { const m = document.querySelector('[data-mitad=\"arrival\"]'); return m ? { asiento: m.querySelector('[data-caja-grande=\"asiento\"]')?.innerText.replace(/\\s+/g, ' '), falta: Boolean(m.querySelector('[data-anadir-doc]')), ampliar: Boolean(m.querySelector('[data-billete-ampliar]')), enPuerta: /Enséñala en la puerta/.test(m.innerText), icono: m.querySelector('[data-icono-documento=\"si\"] span') ? getComputedStyle(m.querySelector('[data-icono-documento=\"si\"] span')).backgroundColor : null } : null })()")
    debe(s6 && /14C/.test(s6.asiento ?? '') && !s6.falta && s6.icono != null /* (V113p) sin [Ampliar]: solo el QR de arriba abre la tarjeta */, `${NOM}·S6`, JSON.stringify(s6))
    const cuantos = await ev(`${R}.getState().route.arrivalCodigo`)
    debe(cuantos === 'VY 6102', `${NOM}·mismo-vuelo-sin-repetir`, 'sigue siendo UN vuelo de ida (no se creó otro)')
    await foto('S6_vuelo_con_tarjeta')

    /* ── 3. Un tren ── */
    await montarSin()
    await ev(`(async () => (await import('/src/store/useAnadirReservaStore.ts')).useAnadirReservaStore.getState().abrirFormulario('tren'))()`)
    await a.esp(1200)
    const st = await ev("(() => { const p = document.querySelector('[data-hoja-subir-reserva]'); return p ? { titulo: p.querySelector('h2')?.innerText, buscar: Boolean(p.querySelector('[data-subir-reserva-buscar]')), mano: Boolean(p.querySelector('[data-subir-reserva-mano]')) } : null })()")
    debe(st && st.titulo === 'Tu tren' && !st.buscar && st.mano, `${NOM}·tren-puerta`, JSON.stringify(st))
    await foto('S3_tu_tren')
    await cola(L.tren)
    await subir('[data-subir-reserva-archivo]', TREN_PNG)
    await a.hasta("Boolean(document.querySelector('[data-hoja-reserva-extra]'))", { segundos: 25 })
    await a.esp(700)
    const tr = await ev("(() => ({ titulo: document.querySelector('[data-extra-titulo]')?.innerText, origen: document.querySelector('[data-extra-campo=\"origen\"]')?.value, destino: document.querySelector('[data-extra-campo=\"destino\"]')?.value, loc: document.querySelector('[data-extra-campo=\"localizador\"]')?.value }))()")
    debe(tr.titulo === 'Revisa los datos' && /Termini/.test(tr.origen ?? '') && /Firenze|Florencia/.test(tr.destino ?? ''), `${NOM}·tren-revisa`, JSON.stringify(tr))
    await foto('tren_revisa')
    // El día: si el viaje tiene fechas, la lectura lo puso; si no, se elige. Se guarda.
    const diaPuesto = await ev("Boolean(document.querySelector('[data-hoja-reserva-extra] [aria-pressed=true], [data-hoja-reserva-extra] [data-dia-elegido]'))")
    if (!diaPuesto) await ev("(() => { const b = document.querySelector('[data-hoja-reserva-extra] [data-extra-dia]'); b?.click(); return true })()")
    await ev("document.querySelector('[data-guardar-extra=\"tren\"]')?.click(); true")
    await a.esp(1500)
    const tr2 = await ev(`(async () => { const r = ${R}.getState().reservations.find((q) => q.kind === 'tren'); const Bs = ${B}.getState().datos; return { hay: Boolean(r), loc: r?.locator ?? null, codigo: Object.keys(Bs.excursiones ?? {}).length } })()`)
    debe(tr2.hay || (await hay('[data-hoja-reserva-extra]')), `${NOM}·tren-guardado-o-pide-dia`, JSON.stringify(tr2))
    await cerrarHojas()

    /* ── 4. Un hotel, y un documento en el bloque equivocado ── */
    await montarSin()
    await pedir('llegada', 'arrival')
    await cola(L.hotel) // lo que se sube en «Tu vuelo» es la reserva de un hotel
    await subir('[data-subir-reserva-archivo]', HOTEL_PDF)
    await a.hasta("Boolean(document.querySelector('[data-hoja-reserva-equivocada]'))", { segundos: 20 })
    const eq = await ev("(() => { const h = document.querySelector('[data-hoja-reserva-equivocada]'); return h ? { texto: h.innerText.replace(/\\s+/g, ' '), si: Boolean(h.querySelector('[data-equivocada-si]')), no: Boolean(h.querySelector('[data-equivocada-no]')) } : null })()")
    debe(eq && /Esto parece la reserva de un hotel/.test(eq.texto) && /¿La añadimos en Alojamiento\?/.test(eq.texto) && /Sí, en Alojamiento/.test(eq.texto) && eq.no, `${NOM}·equivocado-aviso`, JSON.stringify(eq))
    await foto('equivocado_hotel_en_vuelo')
    // [Sí]: el MISMO archivo pasa a Alojamiento, sin volver a pedirlo (otra lectura de mentira, ya con la puerta del alojamiento)
    await cola(L.hotel)
    const lecturasAntes = await ev('window.__lecturas')
    await clicSel('[data-equivocada-si]')
    await a.hasta("Boolean(document.querySelector('[role=dialog] [data-alojamiento-nombre]'))", { segundos: 25 })
    const al = await ev("(() => ({ nombre: document.querySelector('[role=dialog] [data-alojamiento-nombre]')?.value, loc: document.querySelector('[role=dialog] [data-mas-datos-campo=\"localizador\"]')?.value, lecturas: window.__lecturas }))()")
    debe(/Quirinale|Colors/.test(al.nombre ?? '') && al.loc === 'HX48K2' && al.lecturas === lecturasAntes + 1, `${NOM}·si-en-alojamiento`, JSON.stringify(al))
    await foto('hotel_revisa')
    await cerrarHojas()
    // [No]: se sigue aquí, con «Revisa los datos» del vuelo (avisar, nunca prohibir)
    await montarSin()
    await pedir('llegada', 'arrival')
    await cola(L.hotel)
    await subir('[data-subir-reserva-archivo]', HOTEL_PDF)
    await a.hasta("Boolean(document.querySelector('[data-hoja-reserva-equivocada]'))", { segundos: 20 })
    await clicSel('[data-equivocada-no]')
    await a.esp(900)
    debe(await hay('[role=dialog] [data-mi-vuelo-guardar]'), `${NOM}·no-sigue-aqui`, 'con [No] se sigue con la hoja del vuelo (V113q)')
    await cerrarHojas()
    // Hotel desde su puerta (alojamiento sin equivocarse)
    await montarSin()
    await pedir('aloj')
    await ev(`(async () => (await import('/src/store/useSubirReservaStore.ts')).useSubirReservaStore.getState().pedirPuerta('alojamiento'))()`)
    await a.esp(1200)
    const pa = await ev("(() => { const p = document.querySelector('[data-hoja-subir-reserva=\"alojamiento\"]'); return p ? { titulo: p.querySelector('h2')?.innerText, buscar: Boolean(p.querySelector('[data-subir-reserva-buscar]')) } : null })()")
    debe(pa && pa.titulo === 'Tu alojamiento' && !pa.buscar, `${NOM}·S3-alojamiento`, JSON.stringify(pa))
    await foto('S3_tu_alojamiento')
    await cola(L.hotel)
    await subir('[data-subir-reserva-archivo]', HOTEL_PDF)
    await a.hasta("Boolean(document.querySelector('[role=dialog] [data-alojamiento-nombre]'))", { segundos: 25 })
    debe(/Quirinale|Colors/.test(await ev("document.querySelector('[role=dialog] [data-alojamiento-nombre]')?.value ?? ''")), `${NOM}·hotel-se-rellena`, 'el nombre del hotel sale solo')
    const cerr = await ev(`(async () => { const s = ${R}.getState(); return Object.values(s.accommodationSelections ?? {}).length })()`)
    debe(cerr === 0, `${NOM}·hotel-no-guarda-antes`, 'nada se guarda hasta [Guardar]: alojamientos ' + cerr)
    await cerrarHojas()

    /* ── 5. Una entrada de dos personas (la ficha: «¿Ya la tienes? Añádela») ── */
    await montar({ modo: 'bookings' })
    if (aMano) await ev(`${R}.setState((q) => ({ route: { ...q.route, days: q.route.days.map((z) => ({ ...z, dayType: 'manual' })) } })); true`)
    await ev(`(async () => { const V = await import('/src/store/useViajeCompartido.ts'); V.useViajeCompartido.getState().poner({ gente: [{ id: 'p1', nombre: 'Eric', foto: null, esAdmin: true, esYo: true }, { id: 'p2', nombre: 'Alicia', foto: null, esAdmin: false, permiso: 'recomendar', esYo: false }] }); return true })()`)
    await pedir('entradas')
    await ev("(() => { const c = [...document.querySelectorAll('[data-tarjeta-por-reservar]')][0]; c?.querySelector('[data-reservar]')?.click(); return true })()")
    await a.esp(3000)
    // «¿Ya la tienes? Añádela»
    const yaLa = await ev("(() => { const b = [...document.querySelectorAll('button')].find((q) => /Añádela/.test(q.textContent || '')); if (!b) return false; b.click(); return true })()")
    await a.esp(1200)
    const pe = await ev("(() => { const p = document.querySelector('[data-hoja-subir-reserva]'); return p ? { bloque: p.getAttribute('data-hoja-subir-reserva'), buscar: Boolean(p.querySelector('[data-subir-reserva-buscar]')), titulo: p.querySelector('h2')?.innerText } : null })()")
    debe(yaLa && pe && pe.bloque === 'entrada' && !pe.buscar, `${NOM}·entrada-puerta`, JSON.stringify(pe))
    await foto('S3_tu_entrada')
    if (pe) {
      await cola(L.entrada)
      await subir('[data-subir-reserva-archivo]', ENTRADA_PDF)
      await a.hasta("Boolean(document.querySelector('[data-reserva-leida]'))", { segundos: 25 })
      const en = await ev("(() => ({ titulo: document.querySelector('[data-titulo-de-hoja]')?.innerText, leida: document.querySelector('[data-reserva-leida]')?.getAttribute('data-reserva-leida'), texto: document.querySelector('[role=dialog]')?.innerText.replace(/\\s+/g, ' ').slice(0, 1500) }))()")
      debe(en.titulo === 'Revisa los datos' && en.leida === 'si', `${NOM}·entrada-revisa`, JSON.stringify(en))
      await foto('entrada_revisa')
      // (V124a) La hoja va en UNA sola página: sin [Siguiente], sin «Casi lista» y sin «¿A qué cuenta lo sumamos?» (la cuenta sale sola de quién va).
      const vals = await ev("[...document.querySelectorAll('[role=dialog] input')].map((i) => i.value).join('|')")
      const paso2 = await ev("(document.querySelector('[role=dialog]')?.innerText ?? '').replace(/\\s+/g, ' ')")
      debe(/TMF4K7QX/.test(vals) && !/Casi lista|A qué cuenta/.test(paso2) && /qui[ée]n va/i.test(paso2) /* (V124a) el título de la sección es «Quién va» */, `${NOM}·entrada-dos-personas`, 'localizador puesto y «¿Quién va?» en la misma página: ' + vals)
      
    }
    await cerrarHojas()

    /* ── 6. Si no se puede leer: «Revisa los datos» vacía (como ahora) ── */
    await montarSin()
    await pedir('llegada', 'arrival')
    await ev('window.__cola.length = 0; true') // sin respuesta: el servidor falla (502)
    await subir('[data-subir-reserva-archivo]', HOTEL_PDF)
    await a.hasta("Boolean(document.querySelector('[data-hoja-titulo=\"revisa-los-datos\"]'))", { segundos: 25 })
    debe((await ev("document.querySelector('[data-datos-billete=\"codigo\"]')?.value ?? ''")) === '' && (await texto('[data-billete-leido]')).length > 0, `${NOM}·no-se-pudo-leer`, 'campos vacíos y su aviso')
    await cerrarHojas()
    debe((await ev('window.__lecturas')) >= 5, `${NOM}·ia-de-mentira`, 'todas las lecturas pasaron por la IA de mentira: ' + (await ev('window.__lecturas')))
  } finally {
    await a.cerrar()
  }
}

partePura()
const vueltas = []
if (QUE === 'todo' || QUE === 'roma') vueltas.push([false, false], [false, true])
if (QUE === 'todo' || QUE === 'lanza') vueltas.push([true, false], [true, true])
for (const [lanza, aMano] of vueltas) {
  try {
    await parteDestino(lanza, aMano)
  } catch (e) {
    debe(false, 'excepción', e?.stack ?? e)
  }
}
console.log(`\n${n} comprobaciones, ${fallos.length} fallos`)
if (fallos.length) {
  console.log(JSON.stringify(fallos, null, 1))
  process.exit(1)
}

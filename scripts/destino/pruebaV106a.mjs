// V106a «RESERVAS: colores de estado, reservas cerradas y botones». Roma y Lanzarote.
//   APP_URL=http://localhost:5173 API_URL=http://localhost:8787 node scripts/destino/_conCola.mjs node scripts/destino/pruebaV106a.mjs [roma|lanza]      (sin argumento: las dos)
//   CAPTURAS=1 deja las capturas a 390 px en docs/dias/V106a_capturas/. Sin Supabase real. Un solo Chrome cada vez.
import fs from 'node:fs'
import { abrir, QR_AZUL } from './_montajeV76_b.mjs'

const QUE = process.argv[2] ?? 'todo'
const CAPTURAS = process.env.CAPTURAS === '1'
const DIR = 'docs/dias/V106a_capturas'
if (CAPTURAS) fs.mkdirSync(DIR, { recursive: true })
const fallos = []
let n = 0
const debe = (cond, regla, texto) => {
  n++
  console.log(cond ? '  ok' : '  MAL', regla, String(texto).slice(0, 260))
  if (!cond) fallos.push({ regla, texto })
}
const VERDE = 'rgb(242, 248, 243)'
const ROSA = 'rgb(253, 243, 244)'
const BLANCO = 'rgb(255, 253, 248)'
// (V111b/V111k/V113n) lo reservado y la vuelta que falta son un BILLETE blanco (`BilleteMarmol`): ya no hay tarjetas verdes ni rosas; lo que falta por reservar sigue en su tarjeta blanca.
const BILLETE = 'billete'
const leer = (p) => fs.readFileSync(p, 'utf8')

function partePura() {
  console.log('1. Código (sin navegador)')
  const reservas = 'src/components/route/reservas/'
  const eyf = leer(reservas + 'EntradasYFreeTour.tsx')
  debe(!/data-anadir-otra-reserva/.test(eyf), 'sin-boton-final-entradas', 'el botón «Añadir otra reserva» del final de «Entradas y Free Tour» ya no está')
  debe(/Añadir otra reserva/.test(leer(reservas + 'AnadirReserva.tsx')) && !/Añadir una reserva\s*<\/button>/.test(leer(reservas + 'AnadirReserva.tsx')), 'boton-general-texto', '«+ Añadir otra reserva»')
  // (V109b) La tarjeta oscura del pase ya no sale al abrir el bloque: vive solo dentro de «Añadir a mano» (la hoja «Tu alojamiento»).
  debe(!/TarjetaOscuraDelPase/.test(leer(reservas + 'AlojamientoReservas.tsx')) && /* V125f: la hoja pinta su propia tarjeta azul noche, solo sin pase */ /sinPase && \(\s*<button[\s\S]{0,200}data-tarjeta-pase="alojamiento-hoja"/.test(leer('src/components/route/alojamiento/HojaTuAlojamiento.tsx')) && /TEXTO_TARJETA_PASE_ALOJAMIENTO/.test(leer('src/components/route/alojamiento/HojaTuAlojamiento.tsx')), 'pase-tarjeta-oscura', 'la tarjeta oscura del pase de Alojamiento vive solo en la hoja «Tu alojamiento»')
  const sinSuelta = ['ExcursionesReservas', 'TarjetasEntradas', 'EntradaCard', 'YaLaTienesDeLaFicha'].every((f) => /ESTILO_ANADELA/.test(leer(reservas + f + '.tsx')))
  debe(sinSuelta, 'anadela-uno-solo', 'los «Añádela» de RESERVAS usan UN estilo dorado (`ESTILO_ANADELA`)')
}

async function parteDestino(lanza) {
  const NOM = lanza ? 'lanza' : 'roma'
  console.log(`2. En la app · ${NOM}`)
  const x = await abrir(lanza)
  const { a, ev, clicSel, montar, IDA } = x
  const hay = (s) => ev(`Boolean(document.querySelector(${JSON.stringify(s)}))`)
  const t = (s) => ev(`(document.querySelector(${JSON.stringify(s)})?.innerText ?? '').replace(/\\s+/g, ' ').trim()`)
  const fondos = (s) => ev(`[...document.querySelectorAll(${JSON.stringify(s)})].map((e) => { const b = e.querySelector('[data-billete-arriba]'); if (b) return /rgb\\(255, 255, 255\\)/.test(getComputedStyle(b).backgroundImage) ? 'billete' : getComputedStyle(b).backgroundImage; return getComputedStyle(e).backgroundColor })`)
  const sinPase = (v) => ev(`(await import('/src/store/useSinPasePrueba.ts')).useSinPasePrueba.getState().poner(${v}) ?? true`)
  const pedir = async (bloque) => {
    await ev(`(await import('/src/store/useReservasFocusStore.ts')).useReservasFocusStore.getState().pedir('${bloque}') ?? true`)
    await a.esp(1800)
  }
  const foto = async (nombre, sel, bloque = 'start') => {
    if (!CAPTURAS) return
    if (sel) await a.evaluar(`(() => { document.querySelector(${JSON.stringify(sel)})?.scrollIntoView({ block: '${bloque}' }); return true })()`)
    await a.esp(900)
    await a.captura(`${DIR}/${NOM}_${nombre}.png`)
  }
  try {
    const sitios = lanza ? ['Montañas del Fuego (Timanfaya)'] : ['Coliseo', 'Foro Romano y Palatino']
    const nombre = lanza ? 'Montañas del Fuego (Timanfaya)' : 'Coliseo, Foro y Palatino'
    const reservas = [
      { id: 'res-e', kind: 'entrada', refId: nombre, name: nombre, placeNames: sitios, dateIso: IDA, dayNumber: null, time: '11:15' },
      { id: 'res-x', kind: 'excursion', refId: lanza ? 'graciosa_velero' : 'pompeya_sorrento', name: lanza ? 'La Graciosa' : 'Excursión a Pompeya y Sorrento', placeNames: [], dateIso: IDA, dayNumber: null, time: '08:00' },
      { id: 'res-f', kind: 'ferry', refId: 'res-f', name: 'Ferry', placeNames: [], dateIso: IDA, dayNumber: null, time: '10:00', returnTime: '10:25', origen: 'Órzola', destinoDeViaje: 'La Graciosa', compania: 'Líneas Romero' },
    ]
    await montar({ reservas, billetes: [{ clave: lanza ? 'graciosa_velero' : 'pompeya_sorrento', qr: QR_AZUL }] })
    await sinPase(true)

    /* ── 1. Colores ── */
    await x.abrirLlegadaYVuelta()
    await pedir('aloj')
    const vuelos = await fondos('[data-blk="llegada"] [data-mitad]')
    debe(vuelos.length > 0 && vuelos.every((c) => c === BILLETE), `${NOM}·verde·vuelos`, [...new Set(vuelos)].join(' '))
    await pedir('entradas')
    const porReservar = await fondos('[data-blk="entradas"] [data-tarjeta-por-reservar]')
    debe(porReservar.length > 0 && porReservar.every((c) => c === BLANCO), `${NOM}·blanco·por-reservar`, `${porReservar.length} tarjetas: ${[...new Set(porReservar)].join(' ')}`)
    const reservadas = await fondos('[data-blk="entradas"] [data-tarjeta-crema]')
    debe(reservadas.length > 0 && reservadas.every((c) => c === BILLETE), `${NOM}·verde·entrada`, [...new Set(reservadas)].join(' '))

    /* ── 2. Lo reservado va CERRADO ── */
    const cerrada = await ev("(() => { const c = document.querySelector('[data-blk=\"entradas\"] [data-tarjeta-crema]'); if (!c) return null; return { estado: c.querySelector('[data-reserva-plegable]')?.getAttribute('data-reserva-plegable'), linea: (c.querySelector('[data-reserva-linea]')?.innerText ?? '').trim(), iconos: c.querySelectorAll('[data-icono-documento], [data-papelera]').length + (c.querySelector('[aria-label^=\"Cambiar\"]') ? 1 : 0), flecha: Boolean(c.querySelector('[data-reserva-flecha]')), abierta: Boolean(c.querySelector('[data-reserva-abierta]')), miniatura: c.querySelector('[data-miniatura-reserva]')?.getAttribute('data-miniatura-reserva') } })()")
    debe(cerrada && cerrada.estado === 'cerrada' && !cerrada.abierta && cerrada.flecha && /11:15/.test(cerrada.linea) && cerrada.iconos >= 3, `${NOM}·entrada-cerrada`, JSON.stringify(cerrada))
    await foto('01_entradas_cerradas', '[data-blk="entradas"]')
    await clicSel('[data-blk="entradas"] [data-reserva-flecha]')
    await a.esp(700)
    const abierta = await ev("(() => { const c = document.querySelector('[data-blk=\"entradas\"] [data-reserva-abierta]'); return c ? { titulo: (c.closest('[data-tarjeta-crema]') ?? c.parentElement).textContent, texto: c.innerText.replace(/\\s+/g, ' ').trim(), cajaDia: Boolean(c.querySelector('[data-caja-dia]')), cajaHora: Boolean(c.querySelector('[data-caja-hora]')) } : null })()")
    debe(abierta && /Datos de la entrada/i.test(abierta.titulo) /* (V111k) abierto, la fila que despliega pasa a ser el título */ && !abierta.cajaDia && !abierta.cajaHora && !/11:15/.test(abierta.texto), `${NOM}·entrada-abierta-sin-repetir`, JSON.stringify(abierta))
    await foto('02_entrada_abierta', '[data-blk="entradas"] [data-reserva-plegable]')

    await pedir('excursiones')
    const exc = await ev("(() => { const c = document.querySelector('[data-blk=\"excursiones\"] [data-tarjeta-crema=\"excursion\"]'); if (!c) return null; return { estado: c.querySelector('[data-reserva-plegable]')?.getAttribute('data-reserva-plegable'), qr: c.querySelector('[data-icono-documento]')?.getAttribute('data-icono-documento') } })()")
    debe(exc && exc.estado === 'cerrada' && exc.qr === 'si', `${NOM}·excursion-cerrada-con-qr`, JSON.stringify(exc))
    await clicSel('[data-blk="excursiones"] [data-tarjeta-crema="excursion"] [data-icono-documento]')
    await a.esp(900)
    const abreQr = await ev("Boolean(document.querySelector('[data-billete-cerrar]'))")
    debe(abreQr, `${NOM}·qr-de-la-cerrada-abre-el-documento`, 'el QR de la tarjeta cerrada abre el documento en grande')
    await ev("(() => { document.querySelector('[data-billete-cerrar]')?.click(); return true })()")
    await a.esp(600)
    await foto('03_excursiones', '[data-blk="excursiones"]')
    await pedir('aloj')
    const al = await ev("(() => { const c = document.querySelector('[data-tarjeta-crema=\"aloj\"] [data-reserva-plegable]'); return c ? c.getAttribute('data-reserva-plegable') : null })()")
    debe(al === 'cerrada', `${NOM}·alojamiento-cerrado`, String(al))
    await pedir('extra-ferry')
    if (!(await hay('[data-tarjeta-crema="extra-ferry"]'))) await clicSel('[data-cabecera-extra="ferry"]')
    await a.esp(900)
    const fe = await ev("(() => { const c = document.querySelector('[data-tarjeta-crema=\"extra-ferry\"] [data-reserva-plegable]'); return c ? c.getAttribute('data-reserva-plegable') : null })()")
    debe(fe === 'cerrada', `${NOM}·ferry-cerrado`, String(fe))

    /* ── 3. La línea del pase, en la tarjeta oscura ── */
    await pedir('aloj')
    await a.esp(600)
    const pase = await ev("(() => { const e = document.querySelector('[data-blk=\"aloj\"] [data-tarjeta-pase=\"alojamiento-tarjeta\"]'); return e ? { fondo: getComputedStyle(e).backgroundImage, candado: Boolean(e.querySelector('svg')), texto: e.innerText.replace(/\\s+/g, ' ').trim() } : null })()")
    debe(pase === null, `${NOM}·pase-tarjeta-oscura`, 'al abrir el bloque de Alojamiento ya no sale la tarjeta azul noche del pase (V109b)')

    /* ── 4. «Añádela» dorado ── */
    await pedir('excursiones')
    const anadela = await ev("(() => { const b = document.querySelector('[data-ya-tengo-excursion] span'); return b ? getComputedStyle(b).color : null })()")
    debe(anadela === 'rgb(142, 104, 32)', `${NOM}·anadela-excursiones-dorado`, String(anadela))
    await pedir('entradas')
    const otros = await ev("[...document.querySelectorAll('[data-blk=\"entradas\"] [data-tarjeta-por-reservar] button')].filter((b) => b.textContent.trim() === 'Añádela').map((b) => getComputedStyle(b).color)")
    debe(otros.length > 0 && otros.every((c) => c === 'rgb(142, 104, 32)'), `${NOM}·anadela-entradas-dorado`, otros.join(' '))

    /* ── 5. Botones de añadir ── */
    debe(!(await hay('[data-anadir-otra-reserva]')), `${NOM}·sin-boton-final`, 'ningún botón «Añadir otra reserva» al final del bloque')
    const general = await t('[data-anadir-una-reserva]')
    debe(/^\+?\s*Añadir otra reserva$/.test(general), `${NOM}·boton-general`, general)
    await foto('05_boton_general', '[data-anadir-una-reserva]', 'center')

    /* ── 6. «¿Qué excursión tienes?» con foto ── */
    await ev("(await import('/src/store/useReservasFocusStore.ts')).useReservasFocusStore.getState().pedirHoja('excursion') ?? true")
    await a.esp(2500)
    const filas = await ev("[...document.querySelectorAll('[data-fila-excursion]')].map((f) => f.getAttribute('data-fila-excursion'))")
    debe(filas.length > 0 && filas.some((f) => f === 'foto') && !(filas.length > 3 && filas.every((f) => f === 'icono')), `${NOM}·que-excursion-con-foto`, `${filas.filter((f) => f === 'foto').length} con foto de ${filas.length}`)
    await foto('06_que_excursion', '[data-fila-excursion]')
  } finally {
    await a.cerrar()
  }
}

if (QUE === 'todo' || QUE === 'pura') partePura()
if (QUE === 'todo' || QUE === 'roma') await parteDestino(false)
if (QUE === 'todo' || QUE === 'lanza') await parteDestino(true)
console.log(`\npruebaV106a: ${n - fallos.length}/${n} comprobaciones, ${fallos.length} fallos`)
for (const f of fallos) console.log(' -', f.regla, String(f.texto).slice(0, 200))
process.exit(fallos.length ? 1 : 0)

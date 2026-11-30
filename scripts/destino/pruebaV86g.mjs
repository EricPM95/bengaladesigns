// V86g · «Hoy vuelves a casa»: UNA sola tarjeta, con vuelo o sin él (avión, tren, ferry). PRUEBA DE LO QUE SE VE.
//   APP_URL=http://localhost:5173 node scripts/destino/_conCola.mjs node scripts/destino/pruebaV86g.mjs [lanza|otros]   (un solo Chrome a la vez, cerrado al acabar)
// Lanzarote: sin vuelo («ACE ✈ MAD», solo la caja del aeropuerto, solo [+ Añadir mi vuelo]); al guardar el vuelo la MISMA tarjeta se llena (sin alojamiento ni coche como cajas), con tiempo libre [Añadir algo cerca] sin dorado.
// Roma (otros): la vuelta en tren y en ferry dice «tren» o «ferry», nunca «vuelo». Ninguna parte toca el Supabase de producción (cuentas=off, demo).
import { abrirViaje } from './_montajeV84.mjs'

const QUE = process.argv[2] ?? 'todo'
const fallos = []
let n = 0
const debe = (c, regla, texto) => { n++; console.log(c ? '  ok' : '  MAL', regla, String(texto).slice(0, 220)); if (!c) fallos.push({ regla, texto }) }
const sinVuelo = 'st.setState({ route: { ...st.getState().route, departureFlightTime: null, planVuelta: null } })'
const leer = (a) => a.evaluar(`(() => { const t = document.querySelector('[data-hoy-vuelta-tarjeta]'); if (!t) return null; const q = (s) => t.querySelector(s); const cajas = [...t.querySelectorAll('[data-hoy-cajas] > *')].map((x) => x.innerText.replace(/\\s+/g, ' ')); const cerca = document.querySelector('[data-hoy-anadir-cerca]'); const salgo = document.querySelector('[data-hoy-salgo]'); return { texto: t.innerText.replace(/\\s+/g, ' '), pagina: document.body.innerText, sinVuelo: Boolean(q('[data-hoy-vuelta-sin-vuelo]')), destino: q('[data-hoy-vuelta-punto-destino]')?.innerText ?? null, origen: q('[data-hoy-vuelta-punto-origen]')?.innerText ?? null, cajas, boton: q('[data-hoy-vuelta-anadir-vuelo]')?.innerText ?? null, botonSvg: Boolean(q('[data-hoy-vuelta-anadir-vuelo] svg')), salgo: Boolean(salgo), retrasado: Boolean(q('[data-hoy-vuelo-retrasado]')), viejo: Boolean(document.querySelector('[data-hoy-vuelves-h14]')), retrasadoTxt: q('[data-hoy-vuelo-retrasado]')?.innerText ?? '', cerca: cerca ? { fondo: getComputedStyle(cerca).backgroundImage, oro: salgo ? getComputedStyle(salgo).backgroundImage : '' } : null } })()`)

async function parteLanza() {
  console.log('Lanzarote (ACE → origen del viaje)')
  const { a, montar, dia } = await abrirViaje(true)
  try {
    const V = dia(6)
    await montar({ iso: V, min: 10 * 60, setup: sinVuelo })
    await a.esp(1500)
    const s = await leer(a)
    debe(s && s.sinVuelo, 'sin-vuelo', 'la tarjeta de la vuelta sale sin vuelo guardado')
    debe(s?.destino === 'ACE' && Boolean(s?.origen?.trim()), 'dos-puntos', `los dos aeropuertos en grande: ${s?.destino} ✈ ${s?.origen}`)
    debe(s?.cajas.length === 1 && /AEROPUERTO/.test(s.cajas[0]), 'una-caja', `solo la caja del aeropuerto: ${JSON.stringify(s?.cajas)}`)
    debe(/\d+ min/.test(s?.cajas[0] ?? '') && /Desde /.test(s?.cajas[0] ?? ''), 'caja-minutos', 'la caja dice «N min · Desde …»')
    debe(s?.boton === '+ Añadir mi vuelo' && !s.botonSvg, 'solo-boton', `solo «+ Añadir mi vuelo», sin icono delante: «${s?.boton}»`)
    debe(!s?.salgo && !s?.retrasado && !s?.viejo, 'sin-salgo', 'sin [Salgo hacia el aeropuerto], sin [Vuelo retrasado] y sin la tarjeta vieja')
    debe((s?.pagina.match(/Hoy vuelves a casa/g) ?? []).length === 1, 'titulo-una-vez', 'el título «Hoy vuelves a casa» sale una sola vez en la pantalla')
    debe(!/Añade tu vuelo de vuelta/.test(s?.pagina ?? ''), 'sin-texto-viejo', 'ya no sale «Añade tu vuelo de vuelta…»')
    // Marca la tarjeta: al guardar el vuelo tiene que ser la MISMA (se llena sola, sin remontarse).
    await a.evaluar("window.__tarjeta = document.querySelector('[data-hoy-vuelta-tarjeta]'); true")
    await a.evaluar(`(async () => { const st = (await import('/src/store/useRouteStore.ts')).useRouteStore; st.setState({ route: { ...st.getState().route, departureFlightTime: '19:30', departureFechaVista: '${V}', departureCodigo: 'VY3063', departureCompania: 'Vueling' } }); return true })()`)
    await a.esp(2500)
    const c = await leer(a)
    debe(await a.evaluar('document.querySelector("[data-hoy-vuelta-tarjeta]") === window.__tarjeta'), 'misma-tarjeta', 'al guardar el vuelo la tarjeta se llena sola: es la misma, no otra')
    debe(c && !c.sinVuelo && /19:30/.test(c.texto) && /ACE/.test(c.texto), 'con-vuelo', `con vuelo: las horas en grande y ACE debajo: ${c?.texto.slice(0, 120)}`)
    debe(c?.salgo && c.retrasado, 'con-botones', '[Salgo hacia el aeropuerto] y [Vuelo retrasado]')
    debe(!/DEJAR EL ALOJAMIENTO|DEVOLVER EL COCHE/i.test(c?.cajas.join(' ') ?? '') && !/(^| )(ANTES|TU DÍA) /.test(c?.cajas.join(' ') ?? '') && !/Dejar el alojamiento/i.test(c?.texto ?? ''), 'sin-cajas-de-mas', `sin alojamiento ni coche ni «antes» como cajas: ${JSON.stringify(c?.cajas)}`)
    debe(/SALIR/.test(c?.cajas.join(' ') ?? '') && /AEROPUERTO/.test(c?.cajas.join(' ') ?? ''), 'cajas-del-viaje', 'las cajas son SALIR y AEROPUERTO (más terminal, asiento y ref si hay dato)')
    debe(/Cómo llegar al aeropuerto/.test(c?.texto ?? ''), 'como-llegar', '«Cómo llegar al aeropuerto» sigue')
    if (c?.cerca) debe(c.cerca.fondo === 'none' || c.cerca.fondo !== c.cerca.oro, 'cerca-claro', `[Añadir algo cerca] sin dorado: ${c.cerca.fondo.slice(0, 80)}`)
    else debe(true, 'cerca-claro', 'sin tiempo libre este día: el bloque no sale')
  } finally {
    a.cerrar()
  }
}

async function parteOtros() {
  console.log('Roma: la vuelta en tren y en ferry')
  const { a, montar, dia } = await abrirViaje(false)
  try {
    const V = dia(4)
    for (const [medio, id, palabra, retr] of [['tren', 'train', 'tren', 'Tren retrasado'], ['ferry', 'ferry', 'ferry', 'Ferry retrasado']]) {
      await montar({ iso: V, min: 10 * 60, setup: `${sinVuelo}; st.setState({ route: { ...st.getState().route, returnTransportOptionId: '${id}' } })` })
      await a.esp(1500)
      const s = await leer(a)
      debe(s && s.sinVuelo && s.boton === `+ Añadir mi ${palabra}`, `${medio}-sin`, `sin billete: «${s?.boton}»`)
      debe(!/vuelo|aeropuerto/i.test(s?.texto ?? ''), `${medio}-sin-palabra`, `la tarjeta no dice «vuelo» ni «aeropuerto»: ${s?.texto.slice(0, 140)}`)
      await montar({ iso: V, min: 10 * 60, setup: `st.setState({ route: { ...st.getState().route, departureFlightTime: '19:30', departureFechaVista: '${V}', departureCodigo: 'XX123', departureCompania: 'Cía', returnTransportOptionId: '${id}' } })` })
      await a.esp(1500)
      const c = await leer(a)
      debe(c && !c.sinVuelo && c.retrasadoTxt === retr && !/vuelo|aeropuerto/i.test(c.texto), `${medio}-con`, `con billete: «${c?.retrasadoTxt}» y sin «vuelo»: ${c?.texto.slice(0, 140)}`)
    }
  } finally {
    a.cerrar()
  }
}

if (QUE === 'todo' || QUE === 'lanza') await parteLanza()
if (QUE === 'todo' || QUE === 'otros') await parteOtros()
console.log(`\n${n} comprobaciones · ${fallos.length} fallos`)
for (const f of fallos) console.log(`✗ [${f.regla}] ${f.texto}`)
process.exit(fallos.length ? 1 : 0)

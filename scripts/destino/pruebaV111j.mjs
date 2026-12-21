// V111j «Tu primer día» en mármol y oro (Design «Tu primer dia», A y B).
//   1. Servidor (puro, datos reales de Roma y Lanzarote): los logros reales (país, destino y capital nuevos) con la medalla del escalón que tendrás, los exclusivos que de verdad se pueden ganar, los km y la siguiente meta,
//      «Cómo funciona» solo en el primer viaje, sin repetir la capital en los logros de viajero; y el código (piezas de siempre, sin pastillas «NUEVO», sin consulta nueva sin comentar).
//   2. Navegador (Roma y Lanzarote, «nuestra ruta» y «la hago yo»; sin pase, con día de prueba y con pase; iPhone grande y pequeño): la pantalla en mármol, «Tu día de hoy» con los datos REALES del día,
//      los exclusivos justo bajo el título y antes de las colecciones, los tres logros con sus textos de «¡Tu colección crece!», la vuelta al mundo, «Cómo funciona» solo en el primer viaje y [Empezar mi día] fijo.
//   APP_URL=http://localhost:5173 node scripts/destino/pruebaV111j.mjs [codigo|roma|lanza]     CAPTURAS=1 deja las capturas en docs/dias/V111j_capturas/
import fs from 'node:fs'
import { abrirViaje, R } from './_montajeV84.mjs'
import { cargarDatos } from '../../server/logros/datos.js'
import { clave, GLOBAL } from '../../server/logros/motor.js'
import { datosDelPrimerDia } from '../../server/logros/primerDia.js'
import { decidirPrimerDia } from '../../src/lib/primerDia.ts'

const QUE = process.argv[2] ?? 'todo'
const CAPTURAS = process.env.CAPTURAS === '1'
const DIR = 'docs/dias/V111j_capturas'
if (CAPTURAS) fs.mkdirSync(DIR, { recursive: true })
const fallos = []
let n = 0
const debe = (cond, regla, texto) => {
  n++
  console.log(cond ? '  ok' : '  MAL', regla, String(texto).slice(0, 360))
  if (!cond) fallos.push({ regla, texto })
}
const leer = (p) => fs.readFileSync(p, 'utf8')
const sinComentarios = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')

function parteServidor() {
  console.log('1. Servidor y código')
  const datos = cargarDatos()
  const rutaDe = (destino) => ({ id: 'r', destination: destino, answers: { dateRange: { start: '2027-03-10', end: '2027-03-12' }, originPlace: { name: 'Madrid, España', countryCode: 'ES', coordinates: { lat: 40.4168, lng: -3.7038 } } }, days: [{ id: 'd1', dayNumber: 1, city: destino, stops: [{ id: 'p', name: 'Parada', coordinates: destino === 'Roma' ? { lat: 41.8902, lng: 12.4922 } : { lat: 29.0, lng: -13.7 } }] }] })
  const roma = { destino: 'roma', inicio: '2027-03-10', fin: '2027-03-12', con_quien: 'amigos', origen_pais: 'España' }
  const base = { datos, viaje: roma, items: new Map(), route: rutaDe('Roma'), kmAntes: 0, paisVive: 'ES', hoyIso: '2027-03-10' }
  const p = datosDelPrimerDia({ ...base, cuentas: { paises: 0, destinos: 0, capitales: 0 }, plazasHuellas: 40, edicion: { 2027: 'roma' } })
  debe(p.nuevos.map((x) => x.id).join() === 'paises,destinos,capitales', 'nuevos', `país, destino y capital nuevos para quien llega por primera vez: ${p.nuevos.map((x) => x.id)}`)
  const pais = p.nuevos[0]
  debe(pais.sub === 'Italia' && pais.despues === 1 && pais.medalla?.n === 1, 'medalla-pais', 'el país nº 1: Italia, con la medalla del escalón 1 ya ganada con este viaje')
  const cap = p.nuevos[2]
  debe(cap.sub === 'Roma' && cap.despues === 1 && cap.medalla === null && cap.primera.n === 5, 'medalla-capital', 'la 1ª capital: medalla del escalón de 5 sin conseguir («1 de 5»)')
  const cap2 = datosDelPrimerDia({ ...base, cuentas: { paises: 2, destinos: 4, capitales: 1 }, plazasHuellas: 40, edicion: {} }).nuevos
  debe(cap2.find((x) => x.id === 'capitales').despues === 2 && cap2.find((x) => x.id === 'capitales').medalla === null && cap2.find((x) => x.id === 'capitales').primera.n === 5, 'medalla-capital-2', 'con 1 capital antes: «Capitales: ya son 2» y la medalla de 5 sin conseguir')
  const sube = datosDelPrimerDia({ ...base, cuentas: { paises: 2, destinos: 4, capitales: 4 }, edicion: {} }).nuevos
  debe(sube.find((x) => x.id === 'capitales').medalla?.n === 5 && sube.find((x) => x.id === 'paises').medalla?.n === 3 && sube.find((x) => x.id === 'destinos').medalla?.n === 5, 'medalla-alcanzada', 'si el viaje alcanza un escalón, sale esa medalla ya conseguida (capitales 5, países 3, destinos 5)')
  // Quien ya estuvo: nada nuevo.
  const items = new Map([
    [clave(GLOBAL, 'pais', 'Italia'), { logro: 'pais', escalon: 'Italia' }],
    [clave(GLOBAL, 'destino_nuevo', 'roma'), { logro: 'destino_nuevo', escalon: 'roma' }],
  ])
  const ya = datosDelPrimerDia({ ...base, items, cuentas: { paises: 1, destinos: 1, capitales: 1 }, edicion: {} })
  debe(ya.nuevos.length === 0, 'ya-estuvo', 'quien ya estuvo en Roma: ni país, ni destino ni capital nuevos (lo que no es nuevo, no sale)')
  const suPais = datosDelPrimerDia({ ...base, paisVive: 'IT', cuentas: {}, edicion: {} })
  debe(suPais.nuevos.some((x) => x.id === 'viajero_nacional' && x.propio) && !suPais.nuevos.some((x) => x.id === 'paises'), 'su-pais', 'en su propio país: «Turista en tu país», no «País nuevo»')
  debe(!p.viajero.otros.includes('Capital nueva') && p.viajero.otros.includes('Con amigos') && p.viajero.da.includes('Capital nueva'), 'sin-repetir', `en «Logros de viajero de este viaje» no se repite la capital: ${p.viajero.otros}`)
  debe(p.primer_viaje === true && datosDelPrimerDia({ ...base, primerViaje: false }).primer_viaje === false, 'primer-viaje', '`primer_viaje` llega al móvil')
  debe(p.dorados === 5, 'dorados', `5 Dorados (los de los datos de Roma: ${p.dorados})`)
  // Exclusivos.
  const ex = (o) => datosDelPrimerDia({ ...base, edicion: {}, ...o }).exclusivos.map((x) => x.id).join()
  debe(ex({ plazasHuellas: 40, edicion: { 2027: 'roma' } }) === 'huellas,anio', 'exclusivos', 'Roma con plazas y 2027 = Roma: «Primeras huellas» y «Roma 2027»')
  debe(ex({ plazasHuellas: 0, edicion: { 2027: 'roma' } }) === 'anio', 'sin-plazas', 'sin plazas de las 100, «Primeras huellas» no sale')
  debe(ex({ plazasHuellas: null, edicion: {} }) === '', 'sin-saber', 'sin saber las plazas, no se promete')
  debe(ex({ plazasHuellas: 5, edicion: { 2027: 'lanzarote' } }) === 'huellas', 'otro-anio', 'si el destino del año es otro, «Roma 2027» no sale')
  debe(ex({ plazasHuellas: 5, edicion: { 2028: 'roma' } }) === 'huellas', 'otro-anio-2', 'en 2027 con la edición de Roma solo en 2028, tampoco')
  debe(ex({ plazasHuellas: 5, apagados: ['huellas', 'anio'], edicion: { 2027: 'roma' } }) === '', 'apagados', 'los exclusivos apagados en el Panel no salen')
  debe(ex({ plazasHuellas: 5, items: new Map([[clave('roma', 'viajero:pionero', ''), { logro: 'viajero:pionero' }]]), edicion: {} }) === '', 'ya-ganado', 'un exclusivo ya ganado no sale')
  // Vuelta al mundo.
  debe(p.km && p.km.siguiente && p.km.siguiente.faltan === p.km.siguiente.km - p.km.total && (p.km.actual === null) === (p.km.total < 1000), 'km', `la vuelta al mundo: ${p.km?.este} km, siguiente «${p.km?.siguiente?.nombre}» a ${p.km?.siguiente?.faltan} km`)
  const km2 = datosDelPrimerDia({ ...base, kmAntes: 3000 }).km
  debe(km2.actual?.km === 1000 && km2.siguiente?.km === 5000, 'km-medalla', `con 3.000 km de antes: la medalla de 1.000 km ya conseguida y siguiente la de 5.000 (${km2.actual?.nombre} → ${km2.siguiente?.nombre})`)
  // Lanzarote.
  const lz = datosDelPrimerDia({ datos, viaje: { destino: 'lanzarote', inicio: '2027-03-10', fin: '2027-03-17', con_quien: 'pareja' }, items: new Map(), route: rutaDe('Lanzarote'), kmAntes: 0, paisVive: 'ES', hoyIso: '2027-03-10', cuentas: {}, plazasHuellas: 40, edicion: { 2027: 'roma' } })
  debe(lz.exclusivos.length === 0 && lz.dorados === 5 && lz.maravilla === null, 'lanzarote', 'Lanzarote: sin Primeras huellas (apagado en sus datos), sin «Roma 2027», con sus 5 Dorados y sin maravilla')
  debe(lz.nuevos.map((x) => x.id).join() === 'viajero_nacional,destinos', 'lanzarote-nuevos', `Lanzarote (España) para quien vive en España: «Turista en tu país» y destino nuevo; no es capital (${lz.nuevos.map((x) => x.id)})`)
  const lzMx = datosDelPrimerDia({ datos, viaje: { destino: 'lanzarote', inicio: '2027-03-10', fin: '2027-03-17' }, items: new Map(), route: rutaDe('Lanzarote'), kmAntes: 0, paisVive: 'MX', hoyIso: '2027-03-10', cuentas: {} })
  debe(lzMx.nuevos.map((x) => x.id).join() === 'paises,destinos', 'lanzarote-mx', `Lanzarote para quien vive en México: país y destino nuevos (${lzMx.nuevos.map((x) => x.id)})`)
  // La decisión de cuándo sale no cambia (también el día de prueba).
  debe(decidirPrimerDia({ visto: false, antiguoMarcado: false, migrado: true, hoy: '2027-03-10', inicio: '2027-03-10', fin: '2027-03-12' }) === 'enseñar', 'sale-igual', 'sale cuando sale ahora: el primer día de un viaje no visto')
  // Código.
  const ui = sinComentarios(leer('src/components/logros/momentos/PrimerDia.tsx') + leer('src/components/logros/momentos/primerDia/TuDiaDeHoy.tsx'))
  debe(/bg-marmol/.test(ui) && /BOTON_ORO/.test(ui) && /ESTILO_TARJETA/.test(ui) && /CuadradoFecha/.test(ui) && !/FONDO_NOCHE/.test(ui), 'piezas', 'mármol (`bg-marmol`), `BOTON_ORO`, `ESTILO_TARJETA` y `CuadradoFecha`; ya no el azul noche')
  debe(!/NUEVO/.test(ui), 'sin-nuevo', 'sin pastillas «NUEVO» (eran una marca para nosotros)')
  debe((ui.match(/\.\.\.BOTON_ORO/g) ?? []).length === 1, 'un-dorado', 'un solo botón dorado')
  debe(!/supabase/i.test(ui), 'sin-supabase', 'la pantalla no pregunta nada a Supabase (el tiempo, a nuestro servidor)')
  const srv = leer('server/logros/servicio.js')
  debe(/contarLogros\(\)/.test(srv) && /UNA lectura de `logro_contar`/.test(srv), 'consulta-comentada', 'la lectura nueva de `logro_contar` lleva su comentario de cada cuánto y cuánto baja')
  debe(/edicionesDelAnio\(null\)/.test(srv) && !/'roma'/.test(sinComentarios(leer('server/logros/primerDia.js'))), 'ano-sin-escribir', 'el destino del año sale de `ediciones_del_anio` (app_config), nunca escrito en el código de la pantalla')
}

const RUTA = '/?cuentas=off&logros=on&logrosDemo=1&apertura=0&hoy2=on&version=gratis'

function datosDe(lanza, primer) {
  if (lanza) return { ciudad: 'Lanzarote', medalla: { id: 'lanzarote', grado: null }, colecciones: 7, secretos: 11, maravilla: null, patrimonios: [], pais: null, destino: null, km: { este: 3980, pct: 10, total: 3980, actual: { km: 1000, nombre: 'Los primeros mil' }, siguiente: { km: 5000, nombre: 'Gran recorrido', faltan: 1020 } }, viajero: { da: ['Con amigos'], otros: ['Con amigos'], mas: 30 }, primer_viaje: primer, dorados: 5, coleccion: null, nuevos: [], exclusivos: [] }
  return {
    ciudad: 'Roma', medalla: { id: 'roma', grado: null }, colecciones: 11, secretos: 14, maravilla: 'El Coliseo', patrimonios: ['Centro histórico de Roma', 'Ciudad del Vaticano'], pais: { nombre: 'Italia', n: 1 }, destino: { nombre: 'Roma', n: 1 },
    km: { este: 860, pct: 2, total: 860, actual: null, siguiente: { km: 1000, nombre: 'Los primeros mil', faltan: 140 } }, viajero: { da: ['Capital nueva', 'Navidad fuera de casa', 'Con amigos'], otros: ['Navidad fuera de casa', 'Con amigos'], mas: 33 }, primer_viaje: primer, dorados: 5, coleccion: 'imprescindibles',
    nuevos: [
      { id: 'paises', antes: 0, despues: 1, sub: 'Italia', medalla: { n: 1, nombre: 'Primera medalla' }, primera: { n: 1, nombre: 'Primera medalla' }, siguiente: { n: 3, nombre: 'Trotamundos' } },
      { id: 'destinos', antes: 0, despues: 1, sub: 'Roma', medalla: { n: 1, nombre: 'Primera parada' }, primera: { n: 1, nombre: 'Primera parada' }, siguiente: { n: 3, nombre: 'Ciudad tras ciudad' } },
      { id: 'capitales', antes: 1, despues: 2, sub: 'Roma', medalla: null, primera: { n: 5, nombre: 'Ruta de capitales' }, siguiente: { n: 5, nombre: 'Ruta de capitales' } },
    ],
    exclusivos: [{ id: 'huellas', logro: 'pionero', nombre: 'Primeras huellas · Roma', linea: 'Solo para los primeros 100 viajeros', destino: 'roma' }, { id: 'anio', logro: 'edicion_anio', nombre: 'Roma 2027', linea: 'La edición del año', destino: 'roma', anio: '2027' }],
  }
}

async function parteNavegador(lanza, aMano) {
  const NOM = `${lanza ? 'lanza' : 'roma'}${aMano ? '-a-mano' : ''}`
  const DEST = lanza ? 'Lanzarote' : 'Roma'
  console.log(`2. Navegador · ${NOM}`)
  const v = await abrirViaje(lanza, { rutaApp: RUTA })
  const { a, ev } = v
  const HOY = lanza ? '2026-11-08' : '2026-10-17'
  try {
    if (aMano) await ev(`(async () => { const b = JSON.parse(window.__base); b.planMode = 'manual'; b.days = b.days.map((z) => ({ ...z, dayType: 'manual' })); window.__base = JSON.stringify(b); ${R}.setState({ route: b }); return true })()`)
    await ev(`(async () => { ${R}.getState().setDevSimulatedTodayIso('${HOY}'); return true })()`)
    const abrir = async (datos, estadoPase) => {
      await ev(`(async () => { window.__pruebaDelPase = ${JSON.stringify(estadoPase)}; const api = await import('/src/components/logros/momentos/api.ts'); api.datosDePrueba.primerDia = ${JSON.stringify(datos)}; const ui = await import('/src/components/logros/momentos/useMomentosUI.ts'); ui.useMomentosUI.getState().ponerPrimerDia(false); await new Promise((r) => setTimeout(r, 200)); ui.useMomentosUI.getState().ponerPrimerDia(true); return true })()`)
      const ok = await a.hasta(`Boolean(document.querySelector('[data-primer-dia]'))`, { segundos: 30 })
      await a.esp(2200)
      return ok
    }
    const cerrarPantalla = async () => {
      await ev(`(() => { [...document.querySelectorAll('[data-primer-dia] button')].find((x) => /Empezar mi día/.test(x.textContent))?.click(); return true })()`)
      await a.esp(500)
    }
    const cap = async (nombre) => { if (CAPTURAS) await a.captura(`${DIR}/${nombre}.jpg`) }
    const mirar = async () => JSON.parse(await ev(`(async () => JSON.stringify(await (async () => {
      const raiz = document.querySelector('[data-primer-dia]'); const cuerpo = document.querySelector('[data-primer-dia-cuerpo]')
      const r = ${R}.getState().route; const inicio = r.answers.dateRange.start
      const hoy = ${R}.getState().dev_simulated_today_iso
      const dia = r.days.find((d) => { const f = new Date(inicio + 'T12:00:00Z'); f.setUTCDate(f.getUTCDate() + d.dayNumber - 1); return f.toISOString().slice(0, 10) === hoy }) ?? r.days[0]
      const boton = [...raiz.querySelectorAll('button')].find((x) => /Empezar mi día/.test(x.textContent))
      const pos = (sel) => { const e = raiz.querySelector(sel); return e ? Math.round(e.getBoundingClientRect().top + cuerpo.scrollTop) : null }
      return {
        texto: raiz.innerText, fondo: raiz.className, dias: dia.stops.length,
        cifras: raiz.querySelector('[data-primer-dia-cifras]')?.textContent ?? null, empiezas: raiz.querySelector('[data-primer-dia-empiezas]')?.textContent ?? null, tiempo: Boolean(raiz.querySelector('[data-primer-dia-tiempo]')),
        fecha: raiz.querySelector('[data-primer-dia-fecha-cabecera]')?.textContent ?? '', filas: [...raiz.querySelectorAll('[data-gana-fila]')].map((x) => x.getAttribute('data-gana-fila')),
        yExcl: pos('[data-gana-fila="exclusivo-huellas"]'), yCol: pos('[data-gana-fila="colecciones"]'), yRotulo: pos('[data-primer-dia-cuerpo] span[style*="letter-spacing: 0.16em"]'),
        como: Boolean(raiz.querySelector('[data-como-funciona]')), copa: Boolean(raiz.querySelector('[data-copa-y-medallas]')),
        botones: [...raiz.querySelectorAll('button')].length, botonFijo: boton ? getComputedStyle(boton.parentElement).position === 'absolute' && boton.getBoundingClientRect().bottom <= innerHeight && boton.getBoundingClientRect().top > 0 : false,
        desborda: document.documentElement.scrollWidth > innerWidth || cuerpo.scrollWidth > cuerpo.clientWidth, medalla: raiz.querySelector('[data-medalla-del-destino]')?.textContent ?? '',
        medallasTitulos: [...raiz.querySelectorAll('[data-titulo-medalla]')].map((x) => x.textContent), medallasLineas: [...raiz.querySelectorAll('[data-linea-medalla]')].map((x) => x.textContent), km: raiz.querySelector('[data-km-texto]')?.textContent ?? null,
        paradasReales: dia.stops.filter((s) => !s.isArrival && !s.isBreak && !s.isZoneWalk && !s.isFreeWalk && !s.isFreeTime && !s.passThrough && !s.saltada).length,
      }
    })()))()`))

    for (const [estado, pase] of [['sin pase', { cobro: true, conPase: false, puede: false, sabido: true }], ['día de prueba', { cobro: true, conPase: false, puede: false, sabido: true, prueba: { estado: 'pendiente', tripId: null, fecha: HOY } }], ['con pase', { cobro: true, conPase: true, puede: true, sabido: true }]]) {
      const primer = estado === 'sin pase'
      const d = datosDe(lanza, primer)
      debe(await abrir(d, pase), `${NOM}-abre-${estado}`, `«Tu primer día» sale (${estado})`)
      const m = await mirar()
      const t = m.texto.replace(/\s+/g, ' ')
      debe(/bg-marmol/.test(m.fondo), `${NOM}-marmol-${estado}`, 'la pantalla es de mármol (`bg-marmol`)')
      debe(new RegExp(`Tu primer día en ${DEST}`).test(t) && /TU PRIMER DÍA/i.test(m.fecha) && new RegExp(`MEDALLA DE ${DEST.toUpperCase()} · POR GANAR`).test(m.medalla) && /HOY ya está activo/.test(t), `${NOM}-cabecera-${estado}`, `cabecera: «${m.fecha}», título, medalla «${m.medalla}» y «HOY ya está activo»`)
      debe(m.cifras != null && new RegExp(`^${m.paradasReales} paradas?`).test(m.cifras) && /^Empiezas (en|a)/.test(m.empiezas ?? ''), `${NOM}-dia-${estado}`, `«Tu día de hoy» con los datos reales del día: «${m.cifras}» / «${m.empiezas}» (paradas reales ${m.paradasReales})`)
      debe(/Lo que puedes ganar en/i.test(t) && new RegExp(`LO QUE PUEDES GANAR EN ${DEST.toUpperCase()}`).test(m.texto), `${NOM}-titulo-ganar-${estado}`, '«LO QUE PUEDES GANAR EN …»')
      if (!lanza) {
        debe(m.yExcl != null && m.yCol != null && m.yExcl < m.yCol, `${NOM}-exclusivos-${estado}`, `los exclusivos van bajo el título y antes de las colecciones (${m.yExcl} < ${m.yCol})`)
        debe(m.filas.includes('exclusivo-huellas') && m.filas.includes('exclusivo-anio') && /Primeras huellas · Roma/.test(t) && /Roma 2027/.test(t), `${NOM}-exclusivos-2-${estado}`, '«Primeras huellas · Roma» y «Roma 2027»')
        debe(m.medallasTitulos.join('|') === 'Tu país nº 1|Tu destino nº 1|Capitales: ya son 2' && m.medallasLineas.join('|') === 'Primera medalla|Primera parada|2 de 5', `${NOM}-textos-${estado}`, `los tres logros con los textos de «¡Tu colección crece!»: ${m.medallasTitulos.join(' / ')} · ${m.medallasLineas.join(' / ')}`)
        debe(/Una maravilla del mundo/.test(t) && /UNESCO/.test(t) && /5 Dorados escondidos/.test(t) && /Aparecen al pasar cerca/.test(t), `${NOM}-ganar-${estado}`, 'maravilla, UNESCO y los 5 Dorados')
        debe(!/Capital nueva/.test(t), `${NOM}-sin-repetir-${estado}`, 'la capital no se repite en «Logros de viajero de este viaje»')
        debe(/Este viaje suma 860 km · a 140 km de «Los primeros mil»/.test(t), `${NOM}-km-${estado}`, `la vuelta al mundo: «${m.km}»`)
      } else {
        debe(m.filas.join() === 'colecciones,secretos,dorados,km,viajero' && !/maravilla|UNESCO/i.test(t) && m.yExcl == null, `${NOM}-sin-hueco-${estado}`, `Lanzarote: solo lo que tiene, sin dejar hueco (${m.filas})`)
        debe(/Este viaje suma 3\.980 km · a 1\.020 km de «Gran recorrido»/.test(t), `${NOM}-km-${estado}`, `la vuelta al mundo: «${m.km}»`)
      }
      debe(/\+3[03] más por ganar/.test(t), `${NOM}-mas-${estado}`, '«+N más por ganar»')
      debe(m.como === primer && m.copa === primer, `${NOM}-como-${estado}`, `«Cómo funciona» y la copa ${primer ? 'salen' : 'NO salen'} (${primer ? 'primer' : 'segundo'} viaje)`)
      debe(!/NUEVO/.test(m.texto) && !/\bsello\b/i.test(m.texto) && !/\b(bienvenid[oa]s?|listo|lista)\b/i.test(m.texto), `${NOM}-textos-${estado}`, 'sin «NUEVO», sin «sello», sin palabras con género')
      debe(m.botones === 1 && m.botonFijo, `${NOM}-boton-${estado}`, '[Empezar mi día] es el único botón y va fijo abajo')
      debe(!m.desborda, `${NOM}-ancho-${estado}`, 'nada se sale por los lados')
      if (estado === 'sin pase') {
        await cap(`${NOM}_A_arriba`)
        await ev(`(() => { document.querySelector('[data-primer-dia-cuerpo]').scrollTop = 700; return true })()`)
        await a.esp(400)
        await cap(`${NOM}_B_medio`)
        await ev(`(() => { document.querySelector('[data-primer-dia-cuerpo]').scrollTop = 99999; return true })()`)
        await a.esp(400)
        await cap(`${NOM}_C_final`)
      }
      await cerrarPantalla()
      const cerrada = await ev(`!document.querySelector('[data-primer-dia]')`)
      debe(cerrada, `${NOM}-cierra-${estado}`, '[Empezar mi día] la cierra')
    }
    // Segundo viaje (Roma): sin «Cómo funciona»; la pantalla acaba en los logros de viajero.
    if (!lanza) {
      const d2 = datosDe(false, false)
      await abrir(d2, { cobro: true, conPase: false, puede: false, sabido: true })
      const m = await mirar()
      debe(!m.como && !m.copa && m.filas[m.filas.length - 1] === 'viajero', `${NOM}-segundo`, `segundo viaje: acaba en «Logros de viajero» (${m.filas.slice(-2)})`)
      await ev(`(() => { document.querySelector('[data-primer-dia-cuerpo]').scrollTop = 99999; return true })()`)
      await a.esp(300)
      await cap(`${NOM}_D_segundo_viaje`)
      await cerrarPantalla()
    }
    // iPhone pequeño y grande.
    for (const [nombre, w, h] of [['iPhone pequeño', 360, 640], ['iPhone grande', 430, 932]]) {
      await a.cdp('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: true })
      await a.esp(400)
      await abrir(datosDe(lanza, true), { cobro: true, conPase: false, puede: false, sabido: true })
      const m = await mirar()
      debe(!m.desborda && m.botonFijo && m.botones === 1, `${NOM}-${w}`, `${nombre}: no se sale por los lados y el botón queda a la vista`)
      if (!aMano) await cap(`${NOM}_${w === 360 ? 'iphone_pequeno' : 'iphone_grande'}`)
      await cerrarPantalla()
    }
    await a.cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true })
  } finally {
    a.cerrar()
  }
}

if (QUE === 'todo' || QUE === 'codigo') parteServidor()
if (QUE === 'todo' || QUE === 'roma') {
  await parteNavegador(false, false)
  await parteNavegador(false, true)
}
if (QUE === 'todo' || QUE === 'lanza') {
  await parteNavegador(true, false)
  await parteNavegador(true, true)
}
console.log(`\n${n - fallos.length}/${n} ok, ${fallos.length} fallos`)
if (fallos.length) {
  console.log(fallos.map((f) => ` - ${f.regla}: ${f.texto}`).join('\n'))
  process.exit(1)
}
process.exit(0)

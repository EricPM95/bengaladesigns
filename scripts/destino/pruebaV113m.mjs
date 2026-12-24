// V113m · Al cerrar el viaje sin pase: «Hasta N recompensas te esperan» (la última de todas, una vez por viaje).
//   APP_URL=http://localhost:5173 node scripts/destino/_conCola.mjs node scripts/destino/pruebaV113m.mjs [codigo|pura|servidor|navegador|roma|lanza]     (sin argumento: todo)
//   CAPTURAS=1 deja capturas en docs/dias/V113m_capturas/. Un solo Chrome a la vez, cerrado al acabar. Nada toca el Supabase de producción (demo de logros y repo en memoria).
import fs from 'node:fs'
import { cargarDatos, cargarCatalogo } from '../../server/logros/datos.js'
import { crearServicioLogros } from '../../server/logros/servicio.js'
import { ORDEN_DE_LA_FILA } from '../../src/components/logros/momentos/fila.ts'
import { fichasDeRecompensas, hayRecompensas, textoDeDias, textoDeFicha, tituloDeRecompensas } from '../../src/components/logros/momentos/recompensas.ts'

const QUE = process.argv[2] ?? 'todo'
const va = (p) => QUE === 'todo' || QUE === p || (p === 'navegador' && (QUE === 'roma' || QUE === 'lanza'))
const CAPTURAS = process.env.CAPTURAS === '1'
const DIR = 'docs/dias/V113m_capturas'
if (CAPTURAS) fs.mkdirSync(DIR, { recursive: true })
const fallos = []
let n = 0
const debe = (cond, regla, texto = '') => {
  n++
  console.log(cond ? '  ok' : '  MAL', regla, String(texto).slice(0, 360))
  if (!cond) fallos.push({ regla, texto })
}
const leer = (p) => fs.readFileSync(p, 'utf8')
const sinComentarios = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1')

/* ═══ 1. Código ═══ */
function parteCodigo() {
  console.log('1. Código')
  const o = [...ORDEN_DE_LA_FILA]
  debe(o.indexOf('recompensas') > o.indexOf('logrosViajero') && o.indexOf('logrosViajero') > o.indexOf('vueltaViaje') && o.indexOf('vueltaViaje') > o.indexOf('resumenViaje') && o.indexOf('recompensas') < o.indexOf('hojaLogros'), 'orden-de-la-fila', o.join(' → '))
  debe(o.indexOf('resumenDia') < o.indexOf('resumenViaje'), 'resumen-del-dia-antes', 'el resumen del día del último día sigue saliendo antes del resumen del viaje')
  const cierre = sinComentarios(leer('src/lib/cierreDelViaje.ts'))
  debe(/abrirRecompensas\(tripId\)/.test(cierre), 'cierre-la-pide', 'al cerrar el viaje se pide su turno')
  const host = sinComentarios(leer('src/components/logros/momentos/MomentosHost.tsx'))
  debe(/useTurno\('recompensas'/.test(host) && /<RecompensasTeEsperan viaje=/.test(host) && /abrirRecompensas\(id\)/.test(host), 'host', 'el anfitrión le da su turno en la fila y también la pide al abrir la app con el viaje ya acabado')
  const store = sinComentarios(leer('src/components/logros/momentos/useMomentosUI.ts'))
  debe(/'logrosViajero', 'vueltaViaje', 'recompensas'/.test(store), 'borrar-viaje', 'al borrar un viaje se quita lo pendiente también de esta pantalla')
  const pant = sinComentarios(leer('src/components/logros/momentos/RecompensasTeEsperan.tsx'))
  debe(/pase === 'con'/.test(pant) && /pase !== 'pendiente'/.test(pant) && /hay\(claveRecompensasVista/.test(pant) && /poner\(claveRecompensasVista/.test(pant), 'solo-sin-pase-y-una-vez', 'con pase no sale; sin saber si hay pase espera; una vez por viaje')
  debe(/BOTON_ORO/.test(pant) && (pant.match(/\.\.\.BOTON_ORO/g) ?? []).length === 1 && /CruzDeHoja/.test(pant) && /ESTILO_TARJETA/.test(pant) && /bg-marmol/.test(pant), 'piezas', 'un solo botón dorado, la cruz de siempre, la tarjeta blanca y el mármol')
  debe(/abrirPase\(\)/.test(pant) && /nombreDelPase\(destino\)/.test(pant), 'ver-el-pase', '[Ver el Pase …] abre el pase con el nombre del destino (no escrito a mano)')
  debe(!/Roma|Lanzarote|Booking|Civitatis|Stay22|\bsello\b|pedazo|trozo/i.test(pant.replace(/\bRoma\b(?=['"])/g, '')), 'sin-palabras-ni-destinos-a-mano', 'sin destino escrito a mano ni palabras prohibidas')
  debe(!/supabase\.from|\.rpc\(|fetch\(/.test(pant), 'sin-supabase-nuevo', 'ninguna consulta nueva en el móvil (usa el estado que ya bajó el resumen)')
  const vistas = leer('server/logros/vistas.js')
  debe(/export function recompensasQueEsperan/.test(vistas) && /esperan: recompensasQueEsperan/.test(leer('server/logros/servicio.js')), 'servidor', 'el servidor lo manda dentro de `estado` (sin consulta nueva)')
  debe(/V113m/.test(leer('CLAUDE.md')), 'claude-md', 'CLAUDE.md lleva la sección V113m')
}

/* ═══ 2. Pura ═══ */
function partePura() {
  console.log('2. Pura: las fichas')
  const E = (o) => ({ gemas: 0, emblemas: 0, colecciones: 0, dorados: 0, maravillas: 0, patrimonios: 0, ...o, total: Object.values(o).reduce((a, b) => a + b, 0) })
  let f = fichasDeRecompensas(E({ gemas: 9, emblemas: 4, colecciones: 3, dorados: 5, maravillas: 1, patrimonios: 8 }))
  debe(f.fichas.map((x) => `${x.n} ${x.texto}`).join(' | ') === '9 gemas | 4 emblemas ocultos | 3 colecciones' && f.mas === 14, 'muchas', `${f.fichas.map((x) => `${x.n} ${x.texto}`).join(' | ')} · +${f.mas} (Design A: 9, 4, 3 y «+14 más»)`)
  f = fichasDeRecompensas(E({ gemas: 3, emblemas: 1 }))
  debe(f.fichas.map((x) => `${x.n} ${x.texto}`).join(' | ') === '3 gemas | 1 emblema oculto' && f.mas === 0, 'pocas', `${f.fichas.map((x) => `${x.n} ${x.texto}`).join(' | ')} · +${f.mas} (Design B)`)
  f = fichasDeRecompensas(E({ gemas: 1, colecciones: 1, dorados: 1 }))
  debe(f.fichas.length === 3 && f.mas === 0 && f.fichas[0].texto === 'gema' && f.fichas[1].texto === 'colección' && f.fichas[2].texto === 'Dorado', 'singular', f.fichas.map((x) => x.texto).join(', '))
  f = fichasDeRecompensas(E({ gemas: 2, emblemas: 2, colecciones: 2, dorados: 1 }))
  debe(f.fichas.length === 3 && f.mas === 1, 'cuarta-oscura-con-uno', `+${f.mas}`)
  f = fichasDeRecompensas(E({ dorados: 5, patrimonios: 2 }))
  debe(f.fichas.map((x) => x.tipo).join() === 'dorados,patrimonios' && f.mas === 0, 'salta-los-que-no-hay', f.fichas.map((x) => x.tipo).join())
  const t = tituloDeRecompensas(30)
  debe(`${t.antes} ${t.n} ${t.despues}` === 'Hasta 30 recompensas te esperan' && `${tituloDeRecompensas(1).antes} 1 ${tituloDeRecompensas(1).despues}` === 'Hasta 1 recompensa te espera', 'titulo', 'plural y singular')
  debe(textoDeDias(30) === 'Tienes 30 días' && textoDeDias(1) === 'Tienes 1 día', 'dias', 'plural y singular')
  debe(textoDeFicha('emblemas', 1) === 'emblema oculto' && textoDeFicha('gemas', 0) === 'gemas', 'textos', 'singular solo con 1')
  debe(hayRecompensas(E({ gemas: 2 }), 12, false) && !hayRecompensas(E({}), 12, false) && !hayRecompensas(E({ gemas: 2 }), null, false) && hayRecompensas(E({ gemas: 2 }), null, true) && !hayRecompensas(null, 5, false), 'hay-pantalla', 'con algo y con días; sin plazo solo en el modo de pruebas; sin nada, no')
}

/* ═══ 3. Servidor ═══ */
const BCN = { lat: 41.3851, lng: 2.1734 }
async function parteServidor() {
  console.log('3. Servidor: `estado.esperan` de la ruta y de lo ganado (repo en memoria)')
  const datos = cargarDatos()
  const catalogos = { roma: cargarCatalogo('roma'), lanzarote: cargarCatalogo('lanzarote') }
  const parada = (i, name) => ({ id: `s${i}`, name, coordinates: BCN })
  const ruta = (id, destino, nombres) => ({ id, destination: destino, answers: { dateRange: { start: '2026-03-10', end: '2026-03-12' }, originPlace: { name: 'Barcelona', fullName: 'Barcelona, España', coordinates: BCN } }, days: [{ id: 'd0', dayNumber: 1, city: destino, stops: nombres.map((x, i) => parada(i, x)) }] })
  const montar = (filas, ganados = []) => crearServicioLogros({
    datos, catalogos, ahora: () => new Date('2026-03-13T10:00:00Z'), azar: () => 0, cobro: false,
    repo: {
      hechosDe: async () => [], viajesDe: async () => filas, logrosDe: async () => ganados, cuentaDe: async () => ({ alta_cuenta: '2026-01-01T00:00:00Z' }), ordenPionero: async () => ({}), probadorDe: async () => null,
      perfilDe: async () => ({ previos: { paises: [], dias: 0 }, vitrina: { baldas: {}, titulo: null }, exp_max: 0 }), referidosDe: async () => [], invitadorDe: async () => undefined, paisViveDe: async () => null,
      ultimaFrase: async () => null, guardarPerfil: async () => undefined, insertarLogros: async () => [],
    },
  })
  // Lo ganado al ver un sitio: su gema en cada colección en la que suma, su emblema y su maravilla (como lo guarda el servidor).
  const ganado = (destino, sitio) => {
    const d = datos.destinos[destino]
    const en = '2026-03-10T10:00:00Z'
    const filas = d.colecciones.filter((c) => c.sitios.includes(sitio)).map((c) => ({ logro: 'pedazo', escalon: `${c.id}:${sitio}`, destino, trip_id: null, ganado_en: en, animacion_vista: true }))
    for (const e of d.emblemas.filter((x) => x.sitio === sitio)) filas.push({ logro: 'emblema', escalon: e.id, destino, trip_id: null, ganado_en: en, animacion_vista: true })
    if (d.sitios[sitio]?.maravilla) filas.push({ logro: 'maravilla', escalon: d.sitios[sitio].maravilla, destino: '*', trip_id: null, ganado_en: en, animacion_vista: true })
    return filas
  }
  const fila = (r) => ({ id: r.id, route: r, traveler_id: null, es_duo: false })
  // Roma: Coliseo, Panteón, Fontana de Trevi; sin haber visto nada.
  const rr = ruta('tr', 'Roma', ['Coliseo', 'Panteón', 'Fontana de Trevi'])
  const sin = await montar([fila(rr)], []).estado('u1', 'tr')
  const e0 = sin.esperan
  debe(sin.ok && e0 && e0.total > 0 && e0.gemas > 0 && e0.emblemas > 0 && e0.total === e0.gemas + e0.emblemas + e0.colecciones + e0.dorados + e0.maravillas + e0.patrimonios, 'roma-sin-nada', JSON.stringify(e0))
  debe(e0.maravillas >= 1, 'roma-maravilla-del-coliseo', `la maravilla del Coliseo cuenta: ${e0.maravillas}`)
  // Ganó el Coliseo: ya no cuenta su gema, ni su emblema, ni la maravilla.
  const con = await montar([fila(rr)], ganado('roma', 'coliseo')).estado('u1', 'tr')
  const e1 = con.esperan
  debe(e1.gemas < e0.gemas && e1.emblemas === e0.emblemas - 1 && e1.maravillas === e0.maravillas - 1 && e1.total < e0.total, 'roma-lo-ganado-sale', `${JSON.stringify(e0)} → ${JSON.stringify(e1)}`)
  // Dorados: los del destino que faltan (la colección oculta, secreta, no cuenta)
  debe(e0.dorados === (sin.dorados?.total ?? 0) - (sin.dorados?.encontrados ?? 0), 'dorados-los-que-faltan', `${e0.dorados} de ${sin.dorados?.total}`)
  // Una ruta sin sitios con logros: nada de gemas ni emblemas inventados
  const vacia = await montar([fila(ruta('tv', 'Roma', ['Parada inventada']))], []).estado('u1', 'tv')
  debe(vacia.esperan.gemas === 0 && vacia.esperan.emblemas === 0 && vacia.esperan.colecciones === 0 && vacia.esperan.maravillas === 0, 'nada-inventado', JSON.stringify(vacia.esperan))
  // Lanzarote
  const rl = ruta('tl', 'Lanzarote', ['Montañas del Fuego (Timanfaya)', 'Cueva de los Verdes', 'Jardín de Cactus'])
  const lz = await montar([fila(rl)], []).estado('u1', 'tl')
  debe(lz.ok && lz.esperan && lz.esperan.gemas > 0 && lz.esperan.total > 0, 'lanzarote', JSON.stringify(lz.esperan))
  const lz2 = await montar([fila(rl)], ganado('lanzarote', 'montanas_del_fuego')).estado('u1', 'tl')
  debe(lz2.esperan.gemas < lz.esperan.gemas, 'lanzarote-lo-ganado-sale', `${lz.esperan.gemas} → ${lz2.esperan.gemas} gemas`)
}

/* ═══ 4. Navegador ═══ */
const VERSION = (v) => `/?cuentas=off&logros=on&logrosDemo=1&apertura=0&hoy2=on&version=${v}`
const MUCHAS = { gemas: 9, emblemas: 4, colecciones: 3, dorados: 5, maravillas: 1, patrimonios: 8, total: 30 }
const POCAS = { gemas: 3, emblemas: 1, colecciones: 0, dorados: 0, maravillas: 0, patrimonios: 0, total: 4 }
const NADA = { gemas: 0, emblemas: 0, colecciones: 0, dorados: 0, maravillas: 0, patrimonios: 0, total: 0 }

async function parteNavegador(lanza) {
  const { abrirViaje, R } = await import('./_montajeV84.mjs')
  const nombre = lanza ? 'lanzarote' : 'roma'
  const ciudad = lanza ? 'Lanzarote' : 'Roma'
  const base = JSON.parse(leer(`src/dev/escaparates/datos/${lanza ? 'hoja_lz_antes' : 'hoja_antes'}.json`))
  // (caso, versión, esperan, a mano, qué se espera)
  const casos = [
    ['muchas', 'gratis', MUCHAS, false],
    ['pocas', 'gratis', POCAS, true],
    ['ninguna', 'gratis', NADA, false],
    ['con_pase', 'pago', MUCHAS, false],
  ]
  for (const [caso, version, esperan, mano] of casos) {
    console.log(`4. ${ciudad} · ${mano ? 'la hago yo' : 'nuestra ruta'} · ${caso}`)
    const { a } = await abrirViaje(lanza, { rutaApp: VERSION(version) })
    const ev = (e) => a.evaluar(`(async () => (${e}))()`)
    const hay = (s) => ev(`Boolean(document.querySelector(${JSON.stringify(s)}))`)
    try {
      if (mano) await ev(`${R}.setState((q) => ({ route: { ...q.route, planMode: 'manual', days: q.route.days.map((z) => ({ ...z, dayType: 'manual' })) } }))`)
      await ev(`(async () => { (await import('/src/lib/pago.ts')).fijarServidorDiceSinPase(${version === 'gratis'}, null); return true })()`)
      await ev(`${R}.setState((q) => { let k = 0; return { route: { ...q.route, answers: { ...q.route.answers, originPlace: { name: 'Barcelona', fullName: 'Barcelona, España', coordinates: { lat: 41.3851, lng: 2.1734 } } }, days: q.route.days.map((d) => ({ ...d, stops: d.stops.map((s) => (!s.isArrival && !s.isBreak && k++ < 3 ? { ...s, checkedInAt: '2026-01-01T10:00:00Z' } : s)) })) } } })`)
      const id = await ev(`${R}.getState().route.id`)
      const fin = await ev(`${R}.getState().route.answers.dateRange.end`)
      const estado = { ...base, esperan }
      await ev(`(async () => { (await import('/src/components/logros/momentos/api.ts')).datosDePrueba.estado = ${JSON.stringify(estado)}; return true })()`)
      await ev(`(async () => { window.__servidorDemo = (ruta) => ruta.startsWith('/api/logros/coleccion-crece') ? { ok: true, filas: [{ id: 'paises', antes: 1, despues: 2, nombre_nuevo: 'Francia', medalla: { n: 1, nombre: 'Primera medalla' }, primera: { n: 1, nombre: 'Primera medalla' }, nueva: false, siguiente: { n: 3, nombre: 'Trotamundos' } }] } : undefined; window.__pase = []; window.addEventListener('trazo:pagar', () => window.__pase.push(1)); return true })()`)
      await ev(`(async () => { ${R}.getState().setDevSimulatedTodayIso('${fin}'); const c = await import('/src/lib/cierreDelViaje.ts'); c.cerrarMiViaje(${JSON.stringify(id)}); return true })()`)
      const visto = []
      const cerrarLo = {
        resumen: "(async () => { (await import('/src/components/logros/momentos/useMomentosUI.ts')).useMomentosUI.getState().cerrarResumenViaje(); return true })()",
        vuelta: "(async () => { (await import('/src/components/logros/momentos/useMomentosUI.ts')).useMomentosUI.getState().cerrarVueltaViaje(); return true })()",
        crece: "(() => { document.querySelector('[data-logros-de-viajero-seguir]')?.click(); return true })()",
      }
      let parar = false
      for (let i = 0; i < 140 && !parar; i++) {
        await a.esp(500)
        const q = await ev("(() => ({ resumen: Boolean(document.querySelector('[data-resumen-del-viaje]:not([data-resumen-cargando])')), vuelta: Boolean(document.querySelector('[data-vuelta-del-viaje]')), crece: Boolean(document.querySelector('[data-coleccion-crece]')), recompensas: Boolean(document.querySelector('[data-recompensas-esperan]')) }))()")
        const ahora = q.recompensas ? 'recompensas' : q.crece ? 'crece' : q.vuelta ? 'vuelta' : q.resumen ? 'resumen' : null
        if (!ahora) {
          // Tras «¡Tu colección crece!» esperamos un poco más por si sale o no la pantalla nueva.
          if (visto.at(-1) === 'crece-cerrada') {
            await a.esp(2500)
            parar = true
          }
          continue
        }
        if (visto.filter((x) => x !== 'crece-cerrada').at(-1) !== ahora) visto.push(ahora)
        if (ahora === 'recompensas') {
          await a.esp(1800)
          break
        }
        if (ahora === 'resumen') await a.esp(1200)
        if (ahora === 'vuelta') await a.esp(3500)
        if (ahora === 'crece') await a.esp(2500)
        await ev(cerrarLo[ahora])
        if (ahora === 'crece') visto.push('crece-cerrada')
      }
      const sale = await hay('[data-recompensas-esperan]')
      if (caso === 'ninguna' || caso === 'con_pase') {
        debe(!sale, `${nombre}-${caso}-no-sale`, caso === 'ninguna' ? 'si no queda nada por ganar en su ruta, no sale' : 'con pase no sale')
        debe(!visto.includes('recompensas'), `${nombre}-${caso}-orden`, visto.join(' → '))
      } else {
        debe(sale, `${nombre}-${caso}-sale`, `salieron: ${visto.join(' → ')}`)
        const antesDe = visto.filter((x) => x !== 'crece-cerrada')
        debe(antesDe.at(-1) === 'recompensas' && !antesDe.includes('crece') /* (V117b) sin pase no sale «¡Tu colección crece!» */, `${nombre}-${caso}-la-ultima`, `orden: ${antesDe.join(' → ')}`)
        const info = JSON.parse(await ev(`JSON.stringify((() => { const r = document.querySelector('[data-recompensas-esperan]'); if (!r) return null; const fichas = [...r.querySelectorAll('[data-ficha-recompensa]')].map((f) => [f.getAttribute('data-ficha-recompensa'), f.querySelector('[data-ficha-n]')?.textContent, f.querySelector('[data-ficha-texto]')?.textContent ?? 'más']); return { etiqueta: r.querySelector('[data-recompensas-etiqueta]')?.textContent, titulo: r.querySelector('[data-recompensas-titulo]')?.innerText.replace(/\\s+/g, ' '), n: r.querySelector('[data-recompensas-n]')?.textContent, nColor: getComputedStyle(r.querySelector('[data-recompensas-n]')).color, fichas, texto: r.querySelector('[data-recompensas-texto]')?.innerText.replace(/\\s+/g, ' '), dias: r.querySelector('[data-recompensas-dias]')?.innerText.trim(), boton: r.querySelector('[data-recompensas-ver-pase]')?.innerText.trim(), ahoraNo: r.querySelector('[data-recompensas-ahora-no]')?.innerText.trim(), marmol: getComputedStyle(r).backgroundImage.includes('marmol-fondo'), cruz: Boolean(r.querySelector('[data-recompensas-cruz]')), dorados: [...r.querySelectorAll('button')].filter((b) => /gradient/.test(getComputedStyle(b).backgroundImage) && /rgb\\(2(2|3|4)\\d/.test(getComputedStyle(b).backgroundImage)).length, botonesAlto: r.querySelector('[data-recompensas-ver-pase]').getBoundingClientRect().bottom, alto: innerHeight } })())`))
        debe(info.etiqueta === `Lo que te espera en ${ciudad}` && info.marmol && info.cruz, `${nombre}-${caso}-cabecera`, `${info.etiqueta} · mármol ${info.marmol} · cruz ${info.cruz}`)
        debe(info.titulo === `Hasta ${esperan.total} recompensas te esperan` && info.n === String(esperan.total) && info.nColor !== 'rgb(42, 35, 24)', `${nombre}-${caso}-titulo`, `${info.titulo} · N en ${info.nColor}`)
        const f = info.fichas.map((x) => `${x[1]} ${x[2]}`).join(' | ')
        if (caso === 'muchas') debe(f === '9 gemas | 4 emblemas ocultos | 3 colecciones | +14 más', `${nombre}-${caso}-fichas`, f)
        else debe(f === '3 gemas | 1 emblema oculto', `${nombre}-${caso}-fichas`, f)
        debe(info.texto === `Sube tus fotos del viaje y consíguelas con el Pase ${ciudad}.`, `${nombre}-${caso}-texto`, info.texto)
        debe(info.dias === 'Tienes 30 días', `${nombre}-${caso}-dias`, info.dias)
        debe([`Ver el Pase ${ciudad}`, `Comprar el Pase ${ciudad}`].includes(info.boton) && !info.ahoraNo /* (V114a, V117b) */ && info.botonesAlto <= info.alto, `${nombre}-${caso}-botones`, `${info.boton} · ${info.ahoraNo} · fondo del botón a ${Math.round(info.botonesAlto)} de ${info.alto}`)
        if (CAPTURAS) await a.captura(`${DIR}/${nombre}_${mano ? 'mano' : 'ruta'}_${caso}.jpg`, 85)
        // [Ver el Pase] cierra y abre el pase
        await ev("(() => { document.querySelector('[data-recompensas-ver-pase]')?.click(); return true })()")
        await a.esp(700)
        const abierto = await ev('window.__pase.length')
        debe(abierto >= 1 && !(await hay('[data-recompensas-esperan]')), `${nombre}-${caso}-ver-el-pase`, `abre el pase (${abierto}) y se cierra`)
        // Una sola vez por viaje
        await ev(`(async () => { (await import('/src/components/logros/momentos/useMomentosUI.ts')).useMomentosUI.getState().abrirRecompensas(${JSON.stringify(id)}); return true })()`)
        await a.esp(2500)
        debe(!(await hay('[data-recompensas-esperan]')), `${nombre}-${caso}-una-vez`, 'no vuelve a salir en el mismo viaje')
      }
    } finally {
      a.cerrar()
    }
  }
}

/* ═══ Correr ═══ */
if (va('codigo')) parteCodigo()
if (va('pura')) partePura()
if (va('servidor')) await parteServidor()
if (va('navegador')) {
  if (QUE !== 'lanza') await parteNavegador(false)
  if (QUE !== 'roma') await parteNavegador(true)
}
console.log(`\n${n} comprobaciones, ${fallos.length} fallos`)
for (const f of fallos) console.log(' · ' + f.regla + ' — ' + String(f.texto).slice(0, 260))
process.exit(fallos.length ? 1 : 0)

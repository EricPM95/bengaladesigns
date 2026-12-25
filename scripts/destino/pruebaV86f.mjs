// V86f · «Tus logros en…» durante el viaje, el icono de logros de Mis viajes, el botón flotante con su medalla, el Reto del día y «También suma en…». PRUEBA DE LO QUE SE VE Y SE GUARDA.
//   APP_URL=http://localhost:5173 node scripts/destino/_conCola.mjs node scripts/destino/pruebaV86f.mjs [pura|hoja|boton|hoy|perfil|gemas]     (sin argumento: todo; un solo Chrome a la vez, cerrado al acabar)
// Parte 1 (pura, SIN navegador): lo ganado hoy del servidor (`ganadoHoy`), los textos del bloque «AHORA», «Siguiente: … · a N min», el icono de logros de un viaje, «También suma en…», la hoja del Visto, el estudio sin las tarjetas de dos/tres.
// Parte 2 (hoja): «Tus logros en Lanzarote» durante el viaje: nada hoy (sin bloque), una gema, tres (+2), con y sin «Siguiente:», emblemas al doble y «Sigue buscando».
// Parte 3 (boton): la copa hasta la primera medalla y la medalla de bronce a diamante.   Parte 4 (hoy): el Reto del día sin dorado y «Aquí ganas 3 gemas» con «También suma en…».
// Parte 5 (perfil): el icono de logros en Mis viajes (medalla, copa, sin icono) y que abre el Resumen del viaje.   Parte 6 (gemas): la hoja del Visto y la pantalla de gemas con «También suma en…» (una sola, no una por colección).
// Ninguna parte toca el Supabase de producción (cuentas=off, demo de logros, sin sesión).
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from 'esbuild'
import { abrirViaje } from './_montajeV84.mjs'
import { preparar, ponerViajes, abrirPerfil } from './_v83_preparar.mjs'
import { estadoDe } from './_datosV86f.mjs'

const QUE = process.argv[2] ?? 'todo'
const fallos = []
let comprobaciones = 0
const debe = (cond, regla, texto) => {
  comprobaciones++
  console.log(cond ? '  ok' : '  MAL', regla, String(texto).slice(0, 230))
  if (!cond) fallos.push({ regla, texto })
}
const leer = (f) => fs.readFileSync(f, 'utf8')
const sinCom = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1')
const LF = String.fromCharCode(10)
const plano = (t) => String(t ?? '').split(LF).join(' | ')
const resumenVacio = { ok: true, ganado: [], por_categoria: {}, pendiente: { sorpresas: 0, pedazos: 0, dias_para_reclamar: null, plazo_pasado: true, texto: null }, texto_viaje: '', texto_viaje_tipo: 'wow' }

/* ═══ 1. La parte pura ═══ */
async function partePura() {
  console.log('1. Funciones puras (sin navegador)')
  const salida = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'v86f-')), 'puras.mjs')
  const r = await build({
    stdin: {
      contents: [
        "export { ganadoHoy } from './server/logros/vistas.js'",
        "export { etiquetaAhora, textoDeHoy, siguienteConGema, lineaSiguiente } from './src/components/logros/momentos/hoja/ahoraEnElViaje.ts'",
        "export { iconoDeLogrosDeViaje } from './src/lib/medallaDelViaje.ts'",
        "export { etiquetaDePedazos, nombreDePedazos, tambienSumaEn, textoDePedazos } from './src/components/route/hoy/v2/usePedazosDeParada.ts'",
        "export { hojaSegunRespuesta } from './src/components/logros/visto/decidir.ts'",
        "export { animacionDe } from './src/lib/sonidos/animacionDe.ts'",
        "export { planificar } from './src/components/logros/momentos/plan.ts'",
        "export { textoDeCuentaDelReto } from './src/components/route/hoy/v2/RetoDelDia.tsx'",
      ].join(LF),
      resolveDir: process.cwd(),
      loader: 'ts',
    },
    bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'error', jsx: 'automatic', loader: { '.css': 'empty', '.woff2': 'dataurl', '.svg': 'dataurl', '.png': 'dataurl', '.jpg': 'dataurl', '.webp': 'dataurl' }, define: { 'import.meta.env': '{"DEV":false}' },
  })
  fs.writeFileSync(salida, r.outputFiles[0].text)
  const m = await import(pathToFileURL(salida).href)

  // — Lo ganado hoy, del servidor (la misma función que usa `estadoDestino`) —
  const d = { colecciones: [{ id: 'A', sitios: ['x', 'y', 'z'] }, { id: 'B', sitios: ['x', 'w'] }], emblemas: [{ id: 'e1' }, { id: 'e2' }] }
  const mk = (ganados) => (logro, escalon) => ganados[`${logro}|${escalon}`] ?? null
  const delHoy = (it) => Boolean(it && it.hoy)
  const nada = m.ganadoHoy({ d, tiene: mk({ 'pedazo|A:x': { en: '2026-11-24T10:00:00Z', hoy: false } }), delHoy, hoy: '2026-11-25' })
  debe(nada === null, 'hoy-nada', 'si hoy no se ha ganado nada, `de_hoy` es null (sin bloque «AHORA»)')
  debe(m.ganadoHoy({ d, tiene: mk({}), delHoy, hoy: null }) === null, 'hoy-sin-viaje', 'sin viaje (sin «hoy»), null')
  const una = m.ganadoHoy({ d, tiene: mk({ 'pedazo|A:y': { en: '2026-11-25T10:00:00Z', hoy: true } }), delHoy, hoy: '2026-11-25' })
  debe(una.gemas === 1 && una.mas === 0 && una.ultimo.tipo === 'gema' && una.ultimo.coleccion === 'A' && una.ultimo.nuevos.join() === 'y', 'hoy-una', `una gema: ${JSON.stringify(una)}`)
  const tres = m.ganadoHoy({ d, tiene: mk({ 'pedazo|A:x': { en: '2026-11-25T09:00:00Z', hoy: true }, 'pedazo|A:z': { en: '2026-11-25T12:00:00Z', hoy: true }, 'pedazo|B:w': { en: '2026-11-25T10:00:00Z', hoy: true } }), delHoy, hoy: '2026-11-25' })
  debe(tres.gemas === 3 && tres.mas === 2 && tres.ultimo.coleccion === 'A' && tres.ultimo.nuevos.join() === 'x,z', 'hoy-tres', `tres gemas: +2 y lo último es la de las 12:00 (${JSON.stringify(tres.ultimo)})`)
  const emb = m.ganadoHoy({ d, tiene: mk({ 'emblema|e2': { en: '2026-11-25T10:00:00Z', hoy: true } }), delHoy, hoy: '2026-11-25' })
  debe(emb.gemas === 0 && emb.emblemas === 1 && emb.ultimo.tipo === 'emblema' && emb.ultimo.id === 'e2', 'hoy-emblema', `solo un emblema: ${JSON.stringify(emb)}`)

  // — Los textos del bloque —
  debe(m.etiquetaAhora({ inicio: '2026-11-23', fin: '2026-11-28', hoy: '2026-11-25' }) === 'AHORA · DÍA 3 DE 6', 'etiqueta-ahora', `«${m.etiquetaAhora({ inicio: '2026-11-23', fin: '2026-11-28', hoy: '2026-11-25' })}»`)
  debe(m.textoDeHoy(una) === 'Hoy llevas 1 gema' && m.textoDeHoy(tres) === 'Hoy llevas 3 gemas', 'texto-hoy', `«${m.textoDeHoy(una)}» y «${m.textoDeHoy(tres)}»`)
  debe(m.textoDeHoy(emb) === 'Hoy has encontrado 1 emblema' && m.textoDeHoy(null) === null, 'texto-hoy-emblema', `solo emblema: «${m.textoDeHoy(emb)}»; sin nada: null`)

  // — «Siguiente: … · a N min» —
  const parada = (id, name, lat, lng, extra = {}) => ({ id, name, coordinates: { lat, lng }, durationMinutes: 45, ...extra })
  const dia = { id: 'd', dayNumber: 3, stops: [parada('s1', 'Jameos del Agua', 29.157, -13.431, { checkedInAt: '2026-11-25T09:00:00Z' }), parada('s2', 'Mirador sin gema', 29.16, -13.43), parada('s3', 'Cueva de los Verdes', 29.159, -13.436)] }
  const ruta = { destination: 'Roma', days: [dia] }
  const estado = { colecciones: [{ id: 'c', sitios: [{ sitio: 'jameos', visto: true, nombre: 'Jameos del Agua' }, { sitio: 'cueva', visto: false, nombre: 'Cueva de los Verdes' }] }] }
  const sig = m.siguienteConGema({ route: ruta, day: dia, estado })
  debe(sig && sig.nombre === 'Cueva de los Verdes' && Number.isFinite(sig.min) && sig.min > 0, 'siguiente-con-gema', `la siguiente parada que da gema salta la que no da (${JSON.stringify(sig)})`)
  debe(/^Siguiente: Cueva de los Verdes · a \d+ min$/.test(m.lineaSiguiente(sig) ?? ''), 'linea-siguiente', `«${m.lineaSiguiente(sig)}»`)
  const todoGanado = { colecciones: [{ id: 'c', sitios: [{ sitio: 'jameos', visto: true, nombre: 'Jameos del Agua' }, { sitio: 'cueva', visto: true, nombre: 'Cueva de los Verdes' }] }] }
  debe(m.siguienteConGema({ route: ruta, day: dia, estado: todoGanado }) === null && m.lineaSiguiente(null) === null, 'sin-siguiente', 'si hoy no quedan sitios con gema, no hay línea «Siguiente:»')
  const vistaLaSiguiente = { ...dia, stops: dia.stops.map((s) => (s.id === 's3' ? { ...s, checkedInAt: '2026-11-25T11:00:00Z' } : s)) }
  debe(m.siguienteConGema({ route: ruta, day: vistaLaSiguiente, estado }) === null, 'siguiente-ya-vista', 'una parada ya vista (o saltada) no es «la siguiente»')

  // — El icono de logros de «Mis viajes» —
  const destinos = [{ clave: 'roma', ciudad: 'Roma', sello: { id: 'roma', grado: 'oro' } }, { clave: 'lanzarote', ciudad: 'Lanzarote', sello: null }, { clave: 'florencia', ciudad: 'Florencia', sello: { id: 'florencia', grado: 'plata' } }]
  const ic = (viaje) => m.iconoDeLogrosDeViaje(viaje, destinos)
  debe(ic({ destino: 'Roma', ciudades: ['Roma'], fase: 'hecho' })?.tipo === 'medalla' && ic({ destino: 'Roma', ciudades: ['Roma'], fase: 'hecho' })?.grado === 'oro', 'icono-medalla', 'viaje terminado a Roma: la medalla actual (oro)')
  debe(ic({ destino: 'Lanzarote', ciudades: [], fase: 'hecho' })?.tipo === 'copa', 'icono-copa-sin-medalla', 'viaje terminado a un destino sin medalla: la copa')
  debe(ic({ destino: 'Nueva York', ciudades: [], fase: 'hecho' })?.tipo === 'copa', 'icono-copa-sin-destino', 'viaje terminado sin datos de logros de su destino: la copa')
  debe(ic({ destino: 'Roma', ciudades: ['Roma'], fase: 'en_curso' }) === null && ic({ destino: 'Roma', ciudades: ['Roma'], fase: 'proximo' }) === null, 'icono-sin-icono', 'un viaje en curso o que aún no ha empezado: sin icono')
  debe(ic({ destino: 'Roma', ciudades: ['Roma', 'Florencia'], fase: 'hecho' })?.grado === 'oro' && ic({ destino: 'Barcelona', ciudades: ['Florencia', 'Roma'], fase: 'hecho' })?.grado === 'plata', 'icono-varios-destinos', 'varios destinos: la medalla del PRIMER destino (decisión pendiente de Eric: DECISIONES_V86f)')

  // — «Aquí ganas 3 gemas» y «También suma en…» —
  const tresN = ['Los imprescindibles de Roma', 'Las 4 joyas de Roma', 'La Roma antigua']
  debe(m.etiquetaDePedazos(tresN) === 'Aquí ganas 3 gemas' && m.etiquetaDePedazos(['A']) === 'Aquí ganas una gema', 'aqui-ganas', `«${m.etiquetaDePedazos(tresN)}» (nunca «1 gema» si suma en 3)`)
  debe(m.nombreDePedazos(tresN) === 'Los imprescindibles de Roma', 'colecciones-principal', 'la colección principal (la primera) en grande')
  debe(m.tambienSumaEn(tresN) === 'También suma en Las 4 joyas de Roma y La Roma antigua' && m.tambienSumaEn(['A', 'B']) === 'También suma en B' && m.tambienSumaEn(['A']) === null && m.tambienSumaEn([]) === null, 'tambien-suma-en', `«${m.tambienSumaEn(tresN)}»; con 2: «${m.tambienSumaEn(['A', 'B'])}»; con una, nada`)

  // — (V91 §5) Con una gema normal ya NO hay hoja del Visto: directo a las pantallas grandes (antes: la hoja con la colección principal y «También suma en…») —
  const suma = (coleccion, nombre) => ({ tipo: 'suma', cat: 'pedazo', coleccion, destino: 'roma', nombre, n: 1, total: 4, sitios: ['coliseo'], linea: '1 de 4' })
  const h3 = m.hojaSegunRespuesta({ cuenta: true, ubic: 'cerca', hay_pedazo: true, nuevos: [suma('imprescindibles', tresN[0]), suma('cuatro_joyas', tresN[1]), suma('roma_antigua', tresN[2])] }, 'Coliseo')
  debe(h3 === null, 'hoja-visto-tres', `con una gema que suma en tres colecciones, sin hoja (V91): ${h3?.tipo ?? 'ninguna'}`)
  const h1 = m.hojaSegunRespuesta({ cuenta: true, ubic: 'cerca', hay_pedazo: true, nuevos: [suma('imprescindibles', tresN[0])] }, 'Panteón')
  debe(h1 === null, 'hoja-visto-una', 'con una sola colección, tampoco hay hoja (V91)')
  // La ronda de pantallas grandes: UNA sola pantalla de gemas (no una por colección)
  const plan = m.planificar([suma('imprescindibles', tresN[0]), suma('cuatro_joyas', tresN[1]), suma('roma_antigua', tresN[2])])
  debe(plan.filter((p) => p.tipo === 'pedazos').length === 1, 'ronda-una-pantalla', 'las gemas de varias colecciones van en UNA sola pantalla de la ronda')
  // (V98: varias gemas a la vez tienen su propia animación y sonido, pedazo_varias.)
  debe(m.animacionDe('pedazo', [suma('a', 'A'), suma('b', 'B'), suma('c', 'C')]) === 'pedazo_varias' && m.animacionDe('pedazo', [suma('a', 'A')]) === 'pedazo', 'animacion-pedazo', 'con varias colecciones, la animación es pedazo_varias; con una, la de la gema')

  // — El Reto del día —
  debe(m.textoDeCuentaDelReto(2, 3) === '2 de 3 · te falta 1' && m.textoDeCuentaDelReto(1, 4) === '1 de 4 · te faltan 3', 'reto-cuenta', `«${m.textoDeCuentaDelReto(2, 3)}» / «${m.textoDeCuentaDelReto(1, 4)}»`)

  // — El estudio de sonidos: fuera las tarjetas «dos / tres colecciones a la vez» —
  const est = leer('src/lib/sonidos/estudio.ts')
  const json = JSON.parse(leer('data/sonidos/estudio.json'))
  debe(!/id: 'pedazo_dos'|id: 'pedazo_tres'/.test(est) && !('pedazo_dos' in json.animaciones) && !('pedazo_tres' in json.animaciones) && /id: 'pedazo',/.test(est), 'estudio-sin-tarjetas', 'el estudio ya no tiene «Gemas nuevas (dos / tres colecciones a la vez)» (ni en el código ni en los sonidos guardados); la de una gema se queda')

  // — El texto del código —
  const reto = sinCom(leer('src/components/route/hoy/v2/RetoDelDia.tsx'))
  const tarjeta = reto.slice(reto.indexOf('function TarjetaDeReto('), reto.indexOf('export const textoColeccionesMas'))
  debe(!/BOTON_ORO|FBF1D2|F0DCA0|C9A24E/.test(tarjeta) && /BOTON_CLARO/.test(tarjeta) && /#8FDDA6/.test(tarjeta) && /#232840/.test(tarjeta), 'reto-sin-dorado', 'la tarjeta del Reto del día no usa el dorado: azul noche, «RETO DEL DÍA» en verde y [Añadir a mi día] en BOTON_CLARO')
  const hoja = sinCom(leer('src/components/logros/momentos/HojaLogros.tsx'))
  debe(/'VIAJE EN CURSO · HOY'/.test(hoja) && /fase === 'durante' && estado\.de_hoy/.test(hoja) && /data-sigue-buscando/.test(hoja), 'hoja-codigo', 'la hoja durante el viaje: pastilla «VIAJE EN CURSO · HOY», bloque «AHORA» solo si hay algo hoy y «Sigue buscando»')
  const boton = sinCom(leer('src/components/logros/momentos/BotonFlotanteLogros.tsx'))
  debe(/grado && sello \?/.test(boton) && /data-boton-logros-medalla/.test(boton) && /data-boton-logros-trofeo/.test(boton), 'boton-codigo', 'el botón pinta la medalla si tiene grado y la copa si no')
  const reglas = leer('CLAUDE.md')
  debe(/V86f/.test(reglas), 'claude-md', 'CLAUDE.md lleva la regla de la V86f (reto, botón de logros y gemas en varias colecciones)')
}

/* ═══ Lo común de las partes con navegador ═══ */
const importador = (a) => a.evaluar("window.__imp = (p) => { const e = performance.getEntriesByType('resource').map((r) => r.name).find((n) => n.includes(p)); return import(e ?? p) }; true")
const ponerEstado = (a, estado) => a.evaluar(`(async () => { const api = await window.__imp('/src/components/logros/momentos/api.ts'); window.__estudioVisor = {}; api.datosDePrueba.estado = ${JSON.stringify(estado)}; api.datosDePrueba.resumen = ${JSON.stringify(resumenVacio)}; api.datosDePrueba.fotos = []; api.datosDePrueba.fotosTotal = 0; return true })()`)
const cerrarHoja = async (a) => { await a.evaluar("(async () => { (await import('/src/components/logros/momentos/useMomentosUI.ts')).useMomentosUI.getState().cerrarHojaLogros(); return true })()"); await a.esp(500) }

/* ═══ 2. La hoja durante el viaje ═══ */
async function parteHoja() {
  console.log('2. «Tus logros en Lanzarote» durante el viaje (un Chrome)')
  const { a, ev, montar, dia, hay, despejar } = await abrirViaje(true)
  try {
    await importador(a)
    const viaje = (hoy) => ({ id: 'demo', inicio: dia(1), fin: dia(6), hoy })
    const abrir = async (estado, hechas, iso = dia(3), dn = 3, directo = false) => {
      await ponerEstado(a, estado)
      await montar({ iso, min: 11 * 60, marcar: dn, hechas })
      await ev("(async () => { (await import('/src/store/useLogrosStore.ts')).useLogrosStore.setState({ puntito: false }); return true })()")
      for (let i = 0; i < 20 && !(await ev("document.querySelector('[data-boton-logros]')?.getAttribute('aria-label')?.includes('Lanzarote') ?? false")); i++) await a.esp(400)
      await despejar(2)
      // (Con el viaje acabado el botón abre el Resumen del viaje, no la hoja: para mirar la hoja de «después» se abre directamente.)
      if (directo) {
        // El Resumen del viaje sale solo al acabar, con lo que va detrás en la fila (sello, libro, logros de viajero…): se vacía la fila para ver la hoja.
        await a.evaluar("(async () => { const u = (await import('/src/components/logros/momentos/useMomentosUI.ts')).useMomentosUI; u.getState().cerrarResumenViaje(); u.setState({ fila: { mostrando: null, esperan: [] } }); return true })()")
        await a.esp(1200)
        await a.evaluar("(async () => { (await import('/src/components/logros/momentos/useMomentosUI.ts')).useMomentosUI.getState().abrirHojaLogros(); return true })()")
      }
      else await a.evaluar("document.querySelector('[data-boton-logros]').click(); true")
      for (let i = 0; i < 20 && !(await hay('[data-hoja-logros]')); i++) await a.esp(300)
      await a.esp(1500)
      return a.evaluar(`(() => { const h = document.querySelector('[data-hoja-logros]'); const b = h?.querySelector('[data-ahora-en-el-viaje]'); const sec = h?.querySelector('[data-rejilla-de-emblemas]'); const hijos = sec ? [...sec.children].map((c) => Math.round(c.getBoundingClientRect().width)) : []; return JSON.stringify({ fase: h?.dataset.hojaLogros, pastilla: h?.querySelector('[data-etiqueta-de-fase]')?.innerText ?? null, hayBloque: Boolean(b), etiqueta: b?.querySelector('[data-ahora-etiqueta]')?.innerText ?? null, titulo: b?.querySelector('[data-ahora-titulo]')?.innerText ?? null, siguiente: b?.querySelector('[data-ahora-siguiente]')?.innerText ?? null, mas: b?.querySelector('[data-ahora-pastilla]')?.innerText ?? null, dibujo: b?.querySelector('[data-ahora-dibujo] svg') ? true : false, sigue: h?.querySelector('[data-sigue-buscando]')?.innerText ?? null, texto: h?.innerText ?? '', celdas: hijos, hoy: [...h.querySelectorAll('[data-coleccion]')].filter((c) => /HOY/.test(c.innerText)).length }) })()`).then(JSON.parse)
    }
    // H2: el primer día, nada ganado todavía: sin bloque amarillo
    let h = await abrir(estadoDe({ vistos: [], hoy: [], grado: null, viaje: viaje(dia(3)) }), 0)
    debe(h.fase === 'durante' && h.pastilla === 'VIAJE EN CURSO · HOY', 'h2-pastilla', `la pastilla de arriba: «${h.pastilla}»`)
    debe(!h.hayBloque && !/AHORA/.test(h.texto), 'h2-sin-bloque', 'con nada ganado hoy no sale el bloque amarillo «AHORA»')
    debe(/Por conseguir/i.test(h.texto) || /Empieza en bronce/.test(h.texto), 'h2-medalla', 'la tarjeta de la medalla, por conseguir')
    await cerrarHoja(a)
    // H1: una gema hoy, con «Siguiente: …»
    h = await abrir(estadoDe({ vistos: ['montanas_del_fuego', 'jardin_de_cactus'], hoy: ['jardin_de_cactus'], emblemas: ['timanfaya'], grado: 'bronce', viaje: viaje(dia(3)) }), 2)
    debe(h.hayBloque && h.etiqueta === 'AHORA · DÍA 3 DE 6' && h.titulo === 'Hoy llevas 1 gema' && h.dibujo && h.mas === null, 'h1-bloque', `el bloque: «${h.etiqueta}» · «${h.titulo}» (sin «+N»)`)
    debe(/^Siguiente: .+ · a \d+ min$/.test(h.siguiente ?? ''), 'h1-siguiente', `«${h.siguiente}»: la siguiente parada de HOY que da gema, con su tiempo`)
    debe(h.hoy >= 1, 'h1-hoy', `las colecciones que han avanzado hoy llevan la etiqueta HOY (${h.hoy})`)
    debe(h.celdas.length === 11 && h.celdas.every((w) => w >= 130), 'h1-emblemas-dobles', `los emblemas ocultos, al doble (${h.celdas[0]} px; antes 66) y en fila: ${h.celdas.length} huecos`)
    debe(h.sigue === 'Sigue buscando: aún quedan 10' && !/Los que faltan te esperan/.test(h.texto), 'h1-sigue-buscando', `«${h.sigue}» (nunca «Los que faltan te esperan en tu próximo viaje»)`)
    debe(/Te quedan 2 para la plata/.test(h.texto), 'h1-plural', 'singular y plural bien en la medalla («Te quedan 2 para la plata»)')
    await cerrarHoja(a)
    // H1b: tres gemas hoy: una sola insignia y «+2»
    h = await abrir(estadoDe({ vistos: ['montanas_del_fuego', 'jardin_de_cactus', 'casa_museo_cesar_manrique', 'castillo_de_san_jose'], hoy: ['jardin_de_cactus', 'casa_museo_cesar_manrique', 'castillo_de_san_jose'], emblemas: ['timanfaya'], grado: 'bronce', viaje: viaje(dia(3)) }), 2)
    debe(h.hayBloque && h.titulo === 'Hoy llevas 3 gemas' && h.mas === '+2', 'h1b-tres', `«${h.titulo}» con la pastilla «${h.mas}» (una sola insignia)`)
    await cerrarHoja(a)
    // Sin «Siguiente:» cuando hoy no queda ningún sitio con gema
    const todos = estadoDe({ vistos: [], hoy: [], grado: null, viaje: viaje(dia(3)) }).colecciones.flatMap((c) => c.sitios.map((s) => s.sitio))
    h = await abrir(estadoDe({ vistos: todos, hoy: ['jardin_de_cactus'], grado: 'diamante', viaje: viaje(dia(3)) }), 2)
    debe(h.hayBloque && h.siguiente === null, 'sin-siguiente', 'si hoy no quedan sitios con gema, el bloque no lleva la línea «Siguiente:»')
    await cerrarHoja(a)
    // Antes y después del viaje: sin bloque «AHORA» ni pastilla de «en curso»
    h = await abrir(estadoDe({ vistos: ['montanas_del_fuego'], hoy: ['montanas_del_fuego'], grado: 'bronce', viaje: viaje(dia(8)) }), 0, dia(8), 1, true)
    debe(h.fase === 'despues' && !h.hayBloque && !/VIAJE EN CURSO/.test(h.pastilla ?? ''), 'despues-sin-bloque', `después del viaje: fase «${h.fase}», sin bloque «AHORA», pastilla «${h.pastilla}»`)
    await cerrarHoja(a)
  } finally {
    a.cerrar()
  }
}

/* ═══ 3. El botón flotante ═══ */
async function parteBoton() {
  console.log('3. El botón flotante: la copa y la medalla que sube de grado (un Chrome)')
  const { a, ev, montar, dia, despejar } = await abrirViaje(true)
  try {
    await importador(a)
    const viaje = { id: 'demo', inicio: dia(1), fin: dia(6), hoy: dia(3) }
    const cinco = ['montanas_del_fuego', 'jameos_del_agua', 'cueva_de_los_verdes', 'mirador_del_rio', 'fundacion_cesar_manrique']
    const estados = [['ninguno', null, []], ['bronce', 'bronce', cinco.slice(0, 1)], ['plata', 'plata', cinco.slice(0, 3)], ['oro', 'oro', cinco], ['diamante', 'diamante', [...cinco, 'el_golfo_y_el_charco_de_los_clicos', 'la_geria_y_sus_bodegas']]]
    const vistos = []
    for (const [grado, g, ganados] of estados) {
      await ponerEstado(a, estadoDe({ vistos: ganados, hoy: [], grado: g, viaje }))
      await montar({ iso: dia(3), min: 11 * 60, marcar: 3, hechas: 0 })
      await ev("(async () => { const s = (await import('/src/store/useLogrosStore.ts')).useLogrosStore; s.setState({ puntito: false }); return true })()")
      await a.esp(400)
      await ev("(async () => { (await import('/src/store/useLogrosStore.ts')).useLogrosStore.setState({ puntito: true }); return true })()")
      for (let i = 0; i < 20 && !(await ev(`document.querySelector('[data-boton-logros]')?.dataset.grado === '${grado}'`)); i++) await a.esp(400)
      await despejar(2)
      const b = await a.evaluar("JSON.stringify({ grado: document.querySelector('[data-boton-logros]')?.dataset.grado, medalla: document.querySelector('[data-boton-logros] [data-boton-logros-medalla]')?.dataset.botonLogrosMedalla ?? null, copa: Boolean(document.querySelector('[data-boton-logros] [data-boton-logros-trofeo]')), ancho: Math.round(document.querySelector('[data-boton-logros]').getBoundingClientRect().width), alto: Math.round(document.querySelector('[data-boton-logros]').getBoundingClientRect().height) })").then(JSON.parse)
      vistos.push(`${grado}:${b.medalla ?? 'copa'}`)
      if (grado === 'ninguno') debe(b.copa && b.medalla === null, 'boton-copa', 'sin ninguna medalla: la copa')
      else debe(!b.copa && b.medalla === grado, `boton-${grado}`, `con la medalla de ${grado}, el botón es esa medalla (${b.medalla})`)
      debe(b.ancho >= 44 && b.alto >= 44 && b.ancho === 53, `boton-tamano-${grado}`, `(V97c) el botón (su hueco en la pestaña oscura) mide siempre lo mismo: 53 × 50 (${b.ancho}×${b.alto})`)
    }
    debe(vistos.join() === 'ninguno:copa,bronce:bronce,plata:plata,oro:oro,diamante:diamante', 'boton-sube-de-grado', `de la copa a la medalla y subiendo: ${vistos.join(' → ')}`)
    // Tocarlo sigue abriendo la hoja durante el viaje
    await a.evaluar("document.querySelector('[data-boton-logros]').click(); true")
    await a.esp(1800)
    debe(await a.evaluar("Boolean(document.querySelector('[data-hoja-logros]'))"), 'boton-abre-hoja', 'tocar el botón (con medalla) durante el viaje abre «Tus logros en…»')
  } finally {
    a.cerrar()
  }
}

/* ═══ 4. HOY: el Reto del día y «Aquí ganas 3 gemas» ═══ */
async function parteHoy() {
  console.log('4. HOY: el Reto del día y «Aquí ganas 3 gemas» (un Chrome)')
  const { a, ev, montar, dia, hay, despejar } = await abrirViaje(true)
  try {
    await importador(a)
    const retoGeria = {
      coleccion: 'entre_vinas_de_ceniza', nombre: 'Entre viñas de ceniza', faltan: 1, total: 3, completable_hoy: false, faltan_fuera: ['Bodega La Geria'],
      sitios: [
        { sitio: 'la_geria_y_sus_bodegas', nombre: 'La Geria y sus bodegas', ganado: true, hoy: true, estado: 'visto', fecha: null, dia_fecha: null, cerca_de_hoy: false },
        { sitio: 'bodega_el_grifo', nombre: 'Bodega El Grifo', ganado: true, hoy: false, estado: 'visto', fecha: null, dia_fecha: null, cerca_de_hoy: false },
        { sitio: 'bodega_la_geria', nombre: 'Bodega La Geria', ganado: false, hoy: false, estado: 'fuera', fecha: null, dia_fecha: null, cerca_de_hoy: true },
      ],
    }
    const ponerCerca = async () => {
      await a.evaluar(`window.__hoy1Cerca = ${JSON.stringify({ ok: true, cerca: [], juego: null, juego_sitio: null, fuera_de_ruta: null, junto_a: null, reto: null, retos: [retoGeria] })}; window.dispatchEvent(new Event('trazo:hoy1-repreguntar')); true`)
      await a.esp(3500)
      await a.evaluar("(async () => { const u = (await import('/src/components/logros/momentos/useMomentosUI.ts')).useMomentosUI.getState(); u.cerrarResumenDia(); u.cerrarHojaLogros(); return true })()")
      await a.esp(900)
    }
    const estado = estadoDe({ vistos: ['la_geria_y_sus_bodegas', 'bodega_el_grifo'], hoy: ['la_geria_y_sus_bodegas'], grado: 'bronce', viaje: { id: 'demo', inicio: dia(1), fin: dia(6), hoy: dia(3) } })
    await ponerEstado(a, estado)
    const estilos = (sel) => a.evaluar(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return null; const c = getComputedStyle(e); return JSON.stringify({ fondo: c.backgroundImage + ' ' + c.backgroundColor, borde: c.borderTopColor, altura: Math.round(e.getBoundingClientRect().height) }) })()`).then((x) => (x ? JSON.parse(x) : null))
    // Durante el día
    await montar({ iso: dia(3), min: 11 * 60, marcar: 3, hechas: 1 })
    await despejar(2)
    await ponerCerca()
    let t = await a.evaluar("document.querySelector('[data-reto-del-dia]')?.innerText ?? ''")
    debe(/RETO DEL DÍA/.test(t) && /Entre viñas de ceniza/.test(t) && /2 de 3 · te falta 1/.test(t), 'reto-textos', `«${plano(t)}»`)
    const fondo = await estilos('[data-reto-del-dia]')
    debe(fondo && /rgb\(35, 40, 64\)|rgb\(28, 34, 48\)|rgb\(52, 64, 106\)/.test(fondo.fondo) && !/rgb\(251, 241, 210\)|rgb\(240, 220, 160\)/.test(fondo.fondo), 'reto-azul-noche', `el fondo del reto es azul noche, no dorado (${fondo?.fondo.slice(0, 90)})`)
    const etq = await a.evaluar("getComputedStyle(document.querySelector('[data-reto-etiqueta]')).color")
    debe(etq === 'rgb(143, 221, 166)', 'reto-etiqueta-verde', `«RETO DEL DÍA» en verde (${etq})`)
    const barra = await a.evaluar("getComputedStyle(document.querySelector('[data-reto-barra]')).backgroundImage")
    debe(/63, 174, 106/.test(barra), 'reto-barra-verde', 'su barra es verde')
    const dorados = await a.evaluar("[...document.querySelectorAll('[data-reto-del-dia] *')].filter((e) => /rgb\\(2(1[0-9]|2[0-9]), 1[5-9]\\d, 1[0-2]\\d\\)/.test(getComputedStyle(e).backgroundColor + getComputedStyle(e).backgroundImage)).length")
    debe(dorados === 0, 'reto-sin-dorado-pintado', `ningún elemento del reto pinta el dorado (${dorados})`)
    // Con el día acabado: [Añadir a mi día] en el botón claro con borde, y el dorado solo uno
    await montar({ iso: dia(3), min: 17 * 60, marcar: 3, todas: true })
    await despejar(2)
    await ponerCerca()
    const hayBoton = await hay('[data-reto-anadir]')
    debe(hayBoton, 'reto-anadir', 'con el día acabado y un sitio cerca y abierto, sale [Añadir a mi día]')
    if (hayBoton) {
      const b = await a.evaluar("JSON.stringify((() => { const e = document.querySelector('[data-reto-anadir]'); const c = getComputedStyle(e); return { fondo: c.backgroundColor, borde: c.borderTopColor, ancho: c.borderTopWidth, texto: e.innerText } })())").then(JSON.parse)
      debe(b.fondo !== 'rgba(0, 0, 0, 0)' && /^rgb\((25[0-5]|24\d), (25[0-5]|24\d|23\d), (24\d|23\d|22\d|21\d)\)/.test(b.fondo) && b.ancho === '1px' && b.texto === 'Añadir a mi día', 'reto-boton-claro', `[Añadir a mi día] es el botón claro con borde (${b.fondo} · borde ${b.ancho} ${b.borde})`)
      const grad = await a.evaluar("(() => { const e = document.querySelector('[data-reto-anadir]'); return getComputedStyle(e).backgroundImage })()")
      debe(grad === 'none', 'reto-boton-sin-degradado', `sin degradado dorado (${grad})`)
    }
    // «Aquí ganas 3 gemas»
    await ponerEstado(a, estadoDe({ vistos: [], hoy: [], grado: null, viaje: { id: 'demo', inicio: dia(1), fin: dia(6), hoy: dia(2) } }))
    await montar({ iso: dia(2), min: 11 * 60, marcar: 2, hechas: 2 })
    await despejar(2)
    await a.evaluar("window.__pedazosDemo = { 'Mirador del Río': ['Los imprescindibles de Lanzarote', 'La Lanzarote de César Manrique', 'La isla a tus pies'] }; true")
    await a.evaluar("(() => { const e = document.querySelector('[data-hoy]'); if (e) e.scrollTop = 0; document.querySelector('[data-hoy-ya-he-llegado]')?.click(); return true })()")
    await a.esp(2500)
    const et = await a.evaluar("document.querySelector('[data-hoy-pedazos-etiqueta]')?.innerText ?? ''")
    const nom = await a.evaluar("document.querySelector('[data-hoy-pedazos-nombre]')?.innerText ?? ''")
    const tam = await a.evaluar("document.querySelector('[data-hoy-pedazos-tambien]')?.innerText ?? ''")
    debe(/AQUÍ GANAS 3 GEMAS/i.test(et), 'parada-3-gemas', `«${et}»`)
    debe(nom === 'Los imprescindibles de Lanzarote' && tam === 'También suma en La Lanzarote de César Manrique y La isla a tus pies', 'parada-tambien-suma-en', `principal «${nom}» y «${tam}»`)
    // Una sola colección: sin la línea
    await montar({ iso: dia(2), min: 11 * 60, marcar: 2, hechas: 2 })
    await despejar(2)
    await a.evaluar("window.__pedazosDemo = { 'Mirador del Río': ['La isla a tus pies'] }; true")
    await a.evaluar("(() => { const e = document.querySelector('[data-hoy]'); if (e) e.scrollTop = 0; document.querySelector('[data-hoy-ya-he-llegado]')?.click(); return true })()")
    await a.esp(2500)
    debe(!(await hay('[data-hoy-pedazos-tambien]')) && /UNA GEMA/i.test(await a.evaluar("document.querySelector('[data-hoy-pedazos-etiqueta]')?.innerText ?? ''")), 'parada-una-gema', 'con una sola colección: «Aquí ganas una gema» y sin «También suma en…»')
    // El dorado de «Aquí ganas» no cambia (es lo que ganas en ese sitio)
    const oro = await a.evaluar("getComputedStyle(document.querySelector('[data-hoy-pedazos]')).backgroundImage")
    debe(/255, 244, 210/.test(oro), 'aqui-ganas-dorado', '«Aquí ganas…» sigue dorado (el reto es la meta del día, no se parecen)')
  } finally {
    a.cerrar()
  }
}

/* ═══ 5. El Perfil: el icono de logros en «Mis viajes» ═══ */
async function partePerfil() {
  console.log('5. El Perfil: el icono de logros en cada viaje terminado (un Chrome)')
  const P = await preparar()
  const { app, ev } = P
  try {
    await ponerViajes(P, undefined, { hoyDeLaApp: true })
    await ev(`__imp('/src/lib/logrosDemo_perfil.ts').then((m) => { m.ponerPerfilDemo({ destinos: [{ clave: 'roma', ciudad: 'Roma', sello: { id: 'roma', grado: 'oro' }, medallas: { n: 3, total: 4 }, colecciones: { n: 1, total: 11 }, secretos: { n: 3, total: 14 } }, { clave: 'lanzarote', ciudad: 'Lanzarote', sello: { id: 'lanzarote', grado: 'bronce' }, medallas: { n: 1, total: 4 }, colecciones: { n: 0, total: 7 }, secretos: { n: 1, total: 11 } }] }); return true })`)
    await abrirPerfil(P)
    const tarjetas = JSON.parse(await ev("JSON.stringify([...document.querySelectorAll('[data-tarjeta-de-viaje]')].map((t) => { const i = t.querySelector('[data-logros-del-viaje]'); const alb = t.querySelector('[data-recuerdos-del-viaje]'); return { id: t.dataset.tarjetaDeViaje, etiqueta: t.dataset.etiquetaDeViaje, icono: i?.dataset.logrosDelViajeIcono ?? null, izquierda: i && alb ? i.getBoundingClientRect().right <= alb.getBoundingClientRect().left + 1 : null, medalla: Boolean(i?.querySelector('svg:not([data-logros-del-viaje-copa])')) } }))"))
    const por = Object.fromEntries(tarjetas.map((t) => [t.id, t]))
    debe(por['v-roma-1']?.icono === 'oro' && por['v-roma-1'].izquierda && por['v-roma-1'].medalla, 'perfil-medalla', `viaje terminado a Roma: la medalla de oro, a la izquierda del álbum (${JSON.stringify(por['v-roma-1'])})`)
    debe(por['v-sevilla']?.icono === 'copa' && por['v-estambul']?.icono === 'copa', 'perfil-copa', 'viajes terminados sin medalla: la copa')
    debe(tarjetas.filter((t) => t.etiqueta !== 'hecho').every((t) => t.icono === null), 'perfil-sin-icono', `un viaje que aún no ha empezado o está en curso: sin icono (${tarjetas.filter((t) => t.etiqueta !== 'hecho').map((t) => t.id).join(', ') || 'ninguno'})`)
    debe(tarjetas.filter((t) => t.etiqueta === 'hecho').every((t) => t.icono !== null), 'perfil-todos-los-hechos', 'todos los viajes terminados llevan su icono')
    await ev(`(() => { const t = document.querySelector('[data-tarjeta-de-viaje="v-roma-2"]'); t?.scrollIntoView({ inline: 'center', block: 'nearest' }); return true })()`)
    await app.esp(600)
    await ev(`document.querySelector('[data-tarjeta-de-viaje="v-roma-2"] [data-logros-del-viaje]')?.click(); true`)
    let abre = false
    for (let i = 0; i < 20 && !abre; i++) {
      await app.esp(400)
      abre = await ev("Boolean(document.querySelector('[data-resumen-del-viaje]'))")
    }
    debe(abre, 'perfil-abre-resumen', 'tocar el icono abre el Resumen del viaje de ese viaje')
    debe(!(await ev("Boolean(document.querySelector('[data-hoja-logros]'))")), 'perfil-no-hoja', 'y no la hoja «Tus logros en…»')
  } finally {
    app.cerrar()
  }
}

/* ═══ 6. Una gema en varias colecciones: la hoja y la pantalla ═══ */
async function parteGemas() {
  console.log('6. Una gema en varias colecciones: sin hoja y TODAS las insignias en la pantalla grande, a la vez (V91; un Chrome)')
  const { a, ev, hay, despejar } = await abrirViaje(false)
  try {
    await importador(a)
    await despejar(2)
    const suma = (coleccion, nombre, n, total) => ({ tipo: 'suma', cat: 'pedazo', coleccion, destino: 'roma', nombre, n, total, sitios: ['coliseo'], linea: `${n} de ${total}` })
    // (V91 §5) La hoja del Visto de una gema normal ya no existe: no sale ninguna hoja con «Nueva gema».
    // La ronda de pantallas grandes: UNA sola pantalla de gemas con TODAS las insignias a la vez (V91; antes: una grande con «También suma en…»).
    await a.evaluar(`(async () => {
      const lg = await window.__imp('/src/store/useLogrosStore.ts')
      lg.useLogrosStore.setState({ momentos: ${JSON.stringify([suma('imprescindibles', 'Los imprescindibles de Roma', 1, 8), suma('cuatro_joyas', 'Las 4 joyas de Roma', 1, 4), suma('roma_antigua', 'La Roma antigua', 1, 6)])} })
      return true })()`)
    // (V112c) Las gemas de una parada sin emblema salen primero como tarjeta pequeña; esta parte mira la pantalla GRANDE, a la que se llega tocándola.
    for (let i = 0; i < 24; i++) {
      if (await a.evaluar("Boolean(document.querySelector('[data-gema-abrir]'))").catch(() => false)) { await a.evaluar("document.querySelector('[data-gema-abrir]')?.click(); true"); break }
      await a.esp(300)
    }
    let t = ''
    for (let i = 0; i < 24 && !/3 gemas|Gemas nuevas/i.test(t); i++) {
      await a.esp(500)
      t = await a.evaluar("document.body.innerText ?? ''")
    }
    const dentro = await a.evaluar("(document.querySelector('[data-pedazos-tambien-suma-en]')?.innerText ?? '')")
    debe(dentro === '', 'pantalla-sin-tambien-suma-en', `la pantalla de gemas ya no lleva «También suma en…» (V91): «${dentro}»`)
    const nombres = await a.evaluar("[...document.querySelectorAll('[data-cuenta-del-pedazo]')].length")
    debe(nombres === 3, 'pantalla-tres-insignias', `las tres colecciones salen, cada una con su insignia: ${nombres}`)
    debe(/Gemas nuevas/i.test(t), 'pantalla-etiqueta', 'la etiqueta de la pantalla dice «Gemas nuevas»')
    debe(!(await hay('[data-visto=capa]')), 'sin-hoja', 'y no hay ninguna hoja del Visto encima: ' + String(await ev("document.querySelector('[data-visto=capa]')?.innerText")).slice(0, 120))
  } finally {
    a.cerrar()
  }
}

const partes = { pura: partePura, hoja: parteHoja, boton: parteBoton, hoy: parteHoy, perfil: partePerfil, gemas: parteGemas }
for (const [k, f] of Object.entries(partes)) if (QUE === 'todo' || QUE === k) await f()
console.log(`\n${comprobaciones} comprobaciones · ${fallos.length} fallos`)
for (const f of fallos) console.log(`✗ [${f.regla}] ${f.texto}`)
process.exit(fallos.length ? 1 : 0)

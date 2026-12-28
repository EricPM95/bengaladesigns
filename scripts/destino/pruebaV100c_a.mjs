// (V100c, parte A) Lo que Eric decidió tras la V100: un solo botón dorado en Entradas, el del mapa del alojamiento en claro, «Presumir de mi colección» solo abajo, el texto de «La vuelta al mundo» sin km,
// «Toca para añadirlo a tu viaje» (sin «pool»), el aviso largo con 3 sitios y «y N más», y «N países» una sola vez en «Mis viajes». Sin Supabase real (el Chrome de prueba lo tiene bloqueado).
//   node scripts/destino/_conCola.mjs node scripts/destino/pruebaV100c_a.mjs        (APP_URL, por defecto 5173)
//   CAPTURAS=docs/dias/V100c_capturas deja además las capturas (JPEG, 390 px).
import fs from 'node:fs'
import { abrirViaje, R } from './_montajeV84.mjs'

let ok = 0
const fallos = []
const debe = (cond, clave, texto) => {
  if (cond) ok++
  else fallos.push(`${clave}: ${texto}`)
  console.log(`  ${cond ? 'ok   ' : 'FALLA'} [${clave}] ${texto}`)
}
const CAPTURAS = process.env.CAPTURAS ?? ''
if (CAPTURAS) fs.mkdirSync(CAPTURAS, { recursive: true })

/* ── El código ── */
const leer = (f) => fs.readFileSync(f, 'utf8')
const sinComentarios = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1')
const recorrer = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? recorrer(`${dir}/${e.name}`) : /\.(ts|tsx)$/.test(e.name) ? [`${dir}/${e.name}`] : []))
{
  // «pool» en un texto: entre etiquetas, o dentro de comillas junto a otra palabra (las claves como 'pool' o `pool:v4` no son texto).
  const conPool = []
  for (const f of recorrer('src').filter((x) => !/^src\/(dev|components\/dev)\//.test(x))) {
    const t = sinComentarios(leer(f))
    for (const m of t.matchAll(/(['"`])((?:(?!\1)[^\\\n]|\\.)*)\1|>([^<>{}\n=;()]*)</g)) {
      const s = m[2] ?? m[3] ?? ''
      if (/(^|[\s«(])pool(s)?([\s.,:;!?»)]|$)/i.test(s) && /\s/.test(s.trim()) && !/^\[|[\\/]/.test(s)) conPool.push(`${f}: ${s.slice(0, 60)}`)
    }
  }
  debe(conPool.length === 0, 'pool', `ningún texto de la app dice «pool» (${conPool.slice(0, 3).join(' | ')})`)
  debe(/'Toca para añadirlo a tu viaje'/.test(leer('src/components/trazo/StepPool.tsx')), 'pool/texto', '«Toca para añadirlo a tu viaje»')
}

const ORO = 'rgb(246, 231, 189)'
const DORADOS = (raiz) => `Array.from(document.querySelector(${JSON.stringify(raiz)})?.querySelectorAll('button, a') ?? []).filter((b) => b.offsetParent && getComputedStyle(b).backgroundImage.includes('${ORO}')).map((b) => b.innerText.replace(/\\s+/g, ' ').trim())`

async function probar(lanza) {
  const v = await abrirViaje(lanza)
  const { a, ev, montar, dia } = v
  const nombre = lanza ? 'lanzarote' : 'roma'
  const foto = async (n) => {
    if (!CAPTURAS) return
    await a.captura(`${CAPTURAS}/${n}_${nombre}.jpg`, 50)
  }
  const alCentro = (sel, donde = 'center') => a.evaluar(`(() => { document.querySelector(${JSON.stringify(sel)})?.scrollIntoView({ block: '${donde}' }); return true })()`)
  try {
    console.log(`\n== ${nombre}`)
    await montar({ iso: dia(1), min: 9 * 60 })

    /* 1. RESERVAS › Entradas: ningún [Reservar entrada] dorado (V105c, Eric; antes, uno: el primero). Excursiones: un solo dorado. */
    await ev(`(${R}.getState().setActiveDayId(null), ${R}.getState().setMode('bookings'), true)`)
    await a.esp(2500)
    const abrirBloque = async (blk) => {
      await a.evaluar(`(() => { const b = document.querySelector('[data-blk="${blk}"]'); if (!b) return false; if (b.children.length < 2) b.querySelector('[data-cabecera-bloque]')?.click(); return true })()`)
      await a.esp(1200)
    }
    await abrirBloque('entradas')
    const ent = await a.evaluar(`Array.from(document.querySelectorAll('[data-tarjeta-por-reservar] [data-reservar]')).map((b) => ({ t: b.getAttribute('data-reservar'), oro: getComputedStyle(b).backgroundImage.includes('${ORO}'), alto: b.scrollHeight, lineas: Math.round(b.firstChild ? (() => { const r = document.createRange(); r.selectNodeContents(b); return r.getClientRects().length })() : 0) }))`)
    if (ent.length) {
      debe(ent.every((x) => !x.oro && x.t !== 'dorado'), `${nombre}/entradas`, `ningún botón dorado (${ent.filter((x) => x.oro).length} de ${ent.length})`)
      debe(ent.every((x) => x.lineas === 1), `${nombre}/entradas-linea`, `el texto del botón cabe en una línea (${ent.map((x) => x.lineas)})`)
    } else console.log('  (sin entradas por reservar en este viaje)')
    await alCentro('[data-tarjeta-por-reservar]', 'start')
    await a.evaluar("(() => { let e = document.querySelector('[data-tarjeta-por-reservar]'); while (e && !(e.scrollHeight > e.clientHeight + 5 && /auto|scroll/.test(getComputedStyle(e).overflowY))) e = e.parentElement; if (e) e.scrollTop -= 90; return true })()")
    await a.esp(900)
    await foto('1_entradas')
    await abrirBloque('excursiones')
    const exc = await a.evaluar(`Array.from(document.querySelectorAll('[data-blk="excursiones"] [data-reservar]')).map((b) => getComputedStyle(b).backgroundImage.includes('${ORO}'))`)
    if (exc.length) debe(exc.filter(Boolean).length <= 1, `${nombre}/excursiones`, `como mucho un dorado en las excursiones (${exc.filter(Boolean).length} de ${exc.length})`)
    for (const b of ['llegada', 'aloj', 'otras']) await abrirBloque(b)
    console.log(`  (dorados en todo RESERVAS con los bloques abiertos: ${JSON.stringify(await a.evaluar(DORADOS('body')))})`)

    /* 2. La hoja «Tu alojamiento»: el botón del mapa, en claro. */
    await montar({ iso: dia(1), min: 9 * 60 })
    await ev(`(${R}.getState().setActiveDayId(null), ${R}.getState().setMode('bookings'), true)`)
    await a.esp(1500)
    await ev(`(async () => { const r = ${R}; (await import('/src/store/useAlojamientoUi.ts')).useAlojamientoUi.getState().abrirTuAlojamiento(r.getState().route.days[0].id); return true })()`)
    await a.esp(2000)
    const mapa = await a.evaluar("(() => { const b = document.querySelector('[data-alojamiento-poner-en-mapa]'); return b ? { fondo: getComputedStyle(b).backgroundImage, borde: getComputedStyle(b).borderTopWidth, texto: b.innerText.trim() } : null })()")
    debe(Boolean(mapa) && mapa.fondo === 'none' && mapa.borde !== '0px' && /* V125f: el botón lleva una línea debajo */ mapa.texto.split('\n')[0] === 'Pon tu alojamiento en el mapa' && mapa.texto.includes('Toca el mapa y mueve la chincheta'), `${nombre}/mapa`, `«Pon tu alojamiento en el mapa» en claro con borde (${JSON.stringify(mapa)})`)
    await alCentro('[data-alojamiento-poner-en-mapa]')
    await a.evaluar("(() => { document.querySelector('[data-guardar-alojamiento]')?.scrollIntoView({ block: 'end' }); return true })()")
    await a.esp(700)
    await foto('2_alojamiento')
    await a.evaluar("(() => { document.querySelectorAll('[role=dialog] [aria-label^=Cerrar]').forEach((b) => b.click()); return true })()")
    await a.esp(800)

    /* 6/7. El aviso largo: 3 sitios y «y N más». */
    await montar({ iso: dia(lanza ? 2 : 1), min: 19 * 60, marcar: lanza ? 2 : 1 })
    const intro = await a.evaluar("document.querySelector('[data-hoja-cierre=h1] [data-cierre-intro]')?.innerText.replace(/\\s+/g, ' ') ?? ''")
    const tarjetas = await a.evaluar("document.querySelector('[data-hoja-cierre=h1]')?.innerText.replace(/\\s+/g, ' ') ?? ''")
    const resto = Number(/ y (\d+) más/.exec(intro)?.[1] ?? 0)
    if (intro && resto) {
      const nombrados = intro.slice(0, intro.indexOf(` y ${resto} más`)).split(', ')
      debe(nombrados.length >= 3 && intro.length < 260, `${nombre}/aviso`, `3 sitios y «y ${resto} más» (${intro})`)
    } else debe(Boolean(intro) && intro.split(', ').length <= 3, `${nombre}/aviso-corto`, `con pocos sitios, se nombran todos (${intro || tarjetas.slice(0, 120) || 'no salió la hoja'})`)
    await foto('7_aviso_largo')
    const largo = await ev(`import('/src/lib/textosCompanero.ts').then((m) => [m.unirConMas(['A', 'B', 'C']), m.unirConMas(Array.from({ length: 16 }, (_, i) => 'S' + (i + 1)))])`)
    debe(largo[0] === 'A, B y C' && largo[1] === 'S1, S2, S3 y 13 más', `${nombre}/lista`, `«A, B y C» y «S1, S2, S3 y 13 más» (${largo.join(' | ')})`)
    const corto = await ev(`import('/src/lib/hoyCambiarPlan.ts').then((m) => m.unirCorto(['Coliseo', 'Panteón', 'Plaza Venecia', 'Piazza Navona', 'Castillo']))`)
    debe(/ y 2 más$/.test(corto), `${nombre}/lista-aviso`, `el aviso de «ya no llegas», igual (${corto})`)

    if (lanza) return

    /* 3. «Presumir de mi colección»: uno solo, abajo (con exclusivos y sin ellos). */
    await montar({ iso: dia(1), min: 9 * 60 })
    const PAN = "import('/src/components/logros/pantallas/useLogrosPantallas.ts')"
    const API = "import('/src/components/logros/pantallas/todos/api.ts')"
    const presumir = () => a.evaluar("(() => { const bs = Array.from(document.querySelectorAll('[data-presumir]')); const zona = document.querySelector('[data-zona-azul]'); return { n: bs.length, enZona: bs.every((b) => zona?.contains(b)), arriba: Boolean(document.querySelector('[data-cabecera-de-coleccion] [data-presumir]')), exclusivos: document.querySelectorAll('[data-exclusivo]').length, ultimo: bs[0] && zona ? Math.round(zona.getBoundingClientRect().bottom - bs[0].getBoundingClientRect().bottom) : -1 } })()")
    for (const escenario of ['lleno', 'vacio']) {
      await ev(`import('/src/lib/logrosDemo_ganados.ts').then((m) => (m.ponerEscenario('${escenario}'), true))`)
      if (escenario === 'lleno') await a.evaluar(`${PAN}.then((m) => { m.useLogrosPantallas.getState().abrir({ t: 'todos', pestana: 'todos' }); return true })`)
      await a.evaluar(`${API}.then((m) => m.useGanados.getState().cargar(true)).then(() => true)`)
      await a.esp(2500)
      const p = await presumir()
      debe(p.n === 1 && p.enZona && !p.arriba && p.ultimo >= 0 && p.ultimo < 90, `presumir/${escenario}`, `un solo [Presumir de mi colección], al final (${JSON.stringify(p)})`)
      await alCentro('[data-presumir]', 'end')
      await a.esp(900)
      await foto(`3_presumir_${escenario}`)
      if (escenario === 'lleno') {
        await a.evaluar("document.querySelector('[data-presumir]').click(); true")
        await a.esp(1500)
        debe(await a.evaluar("Boolean(document.querySelector('[data-tarjeta-para-presumir]'))"), 'presumir/abre', 'abre la tarjeta para presumir')
        await a.evaluar(`${PAN}.then((m) => { m.useLogrosPantallas.getState().volver(); return true })`)
      }
    }
    await ev("import('/src/lib/logrosDemo_ganados.ts').then((m) => (m.ponerEscenario('lleno'), true))")

    /* 4. «La vuelta al mundo» sin km. */
    await a.evaluar(`${PAN}.then((m) => { m.useLogrosPantallas.getState().cerrarTodo(); m.useLogrosPantallas.getState().abrir({ t: 'vuelta_mundo' }); return true })`)
    await a.esp(3500)
    const vuelta = await a.evaluar("(() => { const s = document.querySelector('[data-tus-recorridos]'); return { km: document.querySelector('[data-vuelta-pantalla]')?.getAttribute('data-km'), texto: s?.querySelector('p')?.innerText ?? '' } })()")
    debe(vuelta.km === '0' && vuelta.texto === 'Tus kilómetros empiezan a sumar en cuanto acabes tu primer viaje.', 'vuelta', `sin km: «${vuelta.texto}»`)
    await alCentro('[data-tus-recorridos]', 'end')
    await a.esp(900)
    await foto('4_vuelta')
    await a.evaluar("document.querySelector('[data-cerrar-vuelta]')?.click(); true")

    /* «Mis viajes»: «N países» una sola vez en la fila de antes de la app. */
    await montar({ iso: dia(1), min: 9 * 60 })
    await a.evaluar("(() => { const b = document.querySelector('header [aria-label*=erfil]'); b?.click(); return Boolean(b) })()")
    await a.esp(3500)
    await a.evaluar("document.querySelector('[data-ver-todos]')?.click(); true")
    await a.esp(1500)
    const fila = await a.evaluar("document.querySelector('[data-abrir-fila=antes]')?.innerText ?? ''")
    debe(/Antes de la app/.test(fila) && (fila.match(/\d+ país/g) ?? []).length === 1, 'mis-viajes', `la cifra de países sale una vez (${fila.replace(/\n/g, ' · ') || 'no se abrió la lista'})`)
    await foto('5_mis_viajes')

    /* 6. El paso de los lugares al crear el viaje: la pieza de verdad, montada sola. */
    const montado = await ev(`(async () => {
      const main = await (await fetch('/src/main.tsx')).text()
      const url = (n) => new RegExp('"([^"]*/deps/' + n + '\\\\.js[^"]*)"').exec(main)?.[1]
      const React = (await import(url('react'))).default
      const dom = await import(url('react-dom_client'))
      const { StepPool } = await import('/src/components/trazo/StepPool.tsx')
      const caja = document.createElement('div'); caja.id = 'prueba-pool'; caja.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#FBF6EC;display:flex;flex-direction:column;overflow:hidden'; document.body.appendChild(caja)
      const lugares = ['Coliseo', 'Panteón', 'Fontana de Trevi', 'Piazza Navona'].map((name) => ({ name, category: 'Imprescindible', duration_min: 60 }))
      ;(dom.createRoot ?? dom.default.createRoot)(caja).render(React.createElement(StepPool, { destinationName: 'Roma', days: 3, curatedPool: lugares, experiences: [], onNext() {} }))
      await new Promise((r) => setTimeout(r, 2500))
      return caja.innerText.replace(/\\s+/g, ' ')
    })()`)
    debe(/Toca para añadirlo a tu viaje/.test(montado) && !/pool/i.test(montado), 'pool/pantalla', 'el paso de los lugares dice «Toca para añadirlo a tu viaje»')
    await foto('6_lugares')
  } finally {
    a.cerrar()
  }
}

try {
  await probar(false)
  await probar(true)
} catch (e) {
  fallos.push(`la prueba se ha roto: ${e.stack?.slice(0, 500)}`)
}
console.log(`\npruebaV100c_a: ${ok} bien, ${fallos.length} fallos`)
for (const f of fallos) console.log('  - ' + f)
process.exit(fallos.length ? 1 : 0)

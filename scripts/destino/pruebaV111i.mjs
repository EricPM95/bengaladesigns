// V111i «El pase, como un libro»: la pantalla del pase pasa de ser una lista por puntos a un libro (portada + 11 páginas que se pasan deslizando o con las flechas ‹ ›).
//   1. Código: el libro sustituye a la lista; la barra de abajo, las piezas de siempre (BOTON_ORO, CruzDeHoja, DORADO); textos de Design sin nombres de proveedores; precios por textoEnMoneda; sin consulta nueva a Supabase.
//   2. Navegador (Roma y Lanzarote, «nuestra ruta» y «la hago yo»; sin pase sin y con día de prueba, prueba usada y con pase): la portada (A y B1), las 12 páginas, deslizar, flechas, iconos de «Lo que incluye», la X,
//      el botón abre «¿Cuántos sois?» con el precio elegido, con pase sin precios ni botón, desde un candado y desde la pastilla de RUTA, y en iPhone grande y pequeño.
//   APP_URL=http://localhost:5173 node scripts/destino/pruebaV111i.mjs [codigo|roma|lanza]     CAPTURAS=1 deja las capturas en docs/dias/V111i_capturas/
import fs from 'node:fs'
import { abrirViaje, R } from './_montajeV84.mjs'

const QUE = process.argv[2] ?? 'todo'
const CAPTURAS = process.env.CAPTURAS === '1'
const DIR = 'docs/dias/V111i_capturas'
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

function parteCodigo() {
  console.log('1. Código')
  const lista = leer('src/components/pase/ListaDelPase.tsx')
  const sin = sinComentarios(lista)
  const piezas = sinComentarios(leer('src/components/pase/libro/PiezasDelLibro.tsx'))
  const gen = leer('src/components/pase/libro/paginasDelLibro.ts')
  debe(!/data-lista-punto|data-lista-seccion|SECCIONES_DE_LA_LISTA|listaParaDestino/.test(sin), 'sin-lista', 'la lista por puntos ya no está en la pantalla del pase')
  debe(/PAGINAS_DEL_LIBRO/.test(sin) && /scrollSnapType: 'x mandatory'/.test(sin) && /TOTAL_DE_PAGINAS/.test(sin), 'libro', 'el pase es un libro que se pasa deslizando (scroll-snap de lado)')
  debe(/<CruzDeHoja /.test(sin) && !/<button[^>]*aria-label="Cerrar"/.test(sin), 'cruz', 'la X es la pieza de siempre (`CruzDeHoja`)')
  debe(/BOTON_ORO/.test(piezas) && /DORADO/.test(piezas) && !/linear-gradient\(135deg,#F6E7BD/.test(piezas), 'dorado', 'el botón y los puntos usan `BOTON_ORO` / `DORADO` (ningún degradado dorado a mano)')
  debe((piezas.match(/data-elegir-pase="1"/g) ?? []).length === 1, 'un-boton', 'un solo botón dorado «Conseguir el pase» en el código')
  debe(/textoEnMoneda\(/.test(sin) && !/[0-9],[0-9]{2} €/.test(sin + piezas), 'precios', 'los precios salen de `precios.json` por `textoEnMoneda`: ningún «6,99 €» escrito a mano')
  debe(/crearPagoDelPase/.test(sin) && /irAPagar/.test(sin) && /hojaCuantosSois/.test(sin), 'pago', '[Conseguir el pase] sigue yendo a «¿Cuántos sois?» y al pago de siempre (ningún cobro nuevo)')
  debe(!/supabase/i.test(sin + piezas), 'sin-supabase', 'el libro no pregunta nada nuevo a Supabase')
  const textos = JSON.stringify(JSON.parse(gen.slice(gen.indexOf('export const PAGINAS_DEL_LIBRO') + 'export const PAGINAS_DEL_LIBRO: PaginaDelLibro[] = '.length)).map((p) => [p.kicker, p.titulo, p.nota, p.puntos, p.dibujo.replace(/<[^>]*>/g, ' ')]))
  debe(!/Booking|Civitatis|Stay22/i.test(textos), 'sin-proveedores', 'ningún texto del libro nombra a Booking, Civitatis ni Stay22')
  debe(!/(?<![Pp]asaporte[^"]{0,40})\bsello\b/i.test(textos.replace(/Tu sello, países/g, 'Tu pasaporte, países')), 'medalla', 'ningún «sello» fuera del pasaporte')
  debe(!/\b(bienvenid[oa]s?|listo|lista)\b/i.test(textos), 'sin-genero', 'sin palabras con género dirigidas al viajero')
  debe(JSON.parse(gen.slice(gen.indexOf('export const PAGINAS_DEL_LIBRO') + 'export const PAGINAS_DEL_LIBRO: PaginaDelLibro[] = '.length)).length === 11, 'paginas', '11 páginas más la portada (12)')
  const roma = JSON.parse(leer('data/logros/roma.json')).emblemas.length
  const lanza = JSON.parse(leer('data/logros/lanzarote.json')).emblemas.length
  const ej = leer('src/components/pase/libro/ejemplosDelDestino.ts')
  debe(/'14 secretos'/.test(gen.replace(/\\"/g, '"')) || /14 secretos/.test(gen), 'secretos-roma', `Roma: «14 secretos» (hay ${roma} emblemas ocultos)`) 
  debe(roma === 14 && new RegExp(`'14 secretos', '${lanza} secretos'`).test(ej), 'secretos-lanza', `Lanzarote: «${lanza} secretos» (los emblemas ocultos de sus datos)`)
}

const RUTA = '/?cuentas=off&logros=on&logrosDemo=1&apertura=0&hoy2=on&version=gratis'
const INICIO = '2027-06-08'
const SEMANA = ['DOMINGO', 'LUNES', 'MARTES', 'MIÉRCOLES', 'JUEVES', 'VIERNES', 'SÁBADO']
const MESES = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC']
const sumar = (iso, d) => new Date(Date.parse(`${iso}T12:00:00Z`) + d * 86400000).toISOString().slice(0, 10)
const dow = (iso) => new Date(`${iso}T12:00:00Z`).getUTCDay()
const minus = (t) => t.charAt(0) + t.slice(1).toLowerCase()

async function parteNavegador(lanza, aMano) {
  const NOM = `${lanza ? 'lanza' : 'roma'}${aMano ? '-a-mano' : ''}`
  const DEST = lanza ? 'Lanzarote' : 'Roma'
  console.log(`2. Navegador · ${NOM}`)
  const v = await abrirViaje(lanza, { rutaApp: RUTA })
  const { a, ev } = v
  const P = `(await import('/src/lib/pago.ts'))`
  try {
    await ev(`(async () => { ${R}.getState().setDevSimulatedTodayIso('2027-06-05'); const b = JSON.parse(window.__base); const k = b.days.filter((d) => !d.isReturnLeg).length; const fin = new Date(Date.UTC(2027, 5, 8 + k - 1)).toISOString().slice(0, 10); b.answers = { ...b.answers, dateRange: { start: '${INICIO}', end: fin } }; ${aMano ? "b.planMode = 'manual'; b.days = b.days.map((z) => ({ ...z, dayType: 'manual' }));" : ''} window.__base = JSON.stringify(b); ${R}.setState({ route: b }); return true })()`)
    const fechas = JSON.parse(await ev(`(async () => JSON.stringify(${R}.getState().route.answers.dateRange))()`))
    const dias = Math.round((Date.parse(fechas.end) - Date.parse(fechas.start)) / 86400000) + 1
    const rango = `${Number(fechas.start.slice(8))} ${MESES[Number(fechas.start.slice(5, 7)) - 1]}`.length && (fechas.start === fechas.end ? `${Number(fechas.start.slice(8))} ${MESES[Number(fechas.start.slice(5, 7)) - 1]}` : fechas.start.slice(5, 7) === fechas.end.slice(5, 7) ? `${Number(fechas.start.slice(8))} – ${Number(fechas.end.slice(8))} ${MESES[Number(fechas.end.slice(5, 7)) - 1]}` : `${Number(fechas.start.slice(8))} ${MESES[Number(fechas.start.slice(5, 7)) - 1]} – ${Number(fechas.end.slice(8))} ${MESES[Number(fechas.end.slice(5, 7)) - 1]}`)
    const lineaEsperada = `${rango} · ${dias} ${dias === 1 ? 'DÍA' : 'DÍAS'}`

    const abrir = async (estado, via = 'directo') => {
      // (V121a) Desde la 4.ª vez se abren los precios: aquí se prueba el libro, así que la cuenta vuelve a cero cada vez.
      await ev(`(async () => { if (!window.__sinContarPase) { window.__sinContarPase = true; window.addEventListener('trazo:libro-del-pase', () => Object.keys(localStorage).filter((k) => k.startsWith('trazo:pase:veces:')).forEach((k) => localStorage.removeItem(k))) } Object.keys(localStorage).filter((k) => k.startsWith('trazo:pase:veces:') || k.startsWith('trazo:pase:libro-visto:')).forEach((k) => localStorage.removeItem(k)); return true })()`)
      const prueba = estado === 'prueba' ? { estado: 'pendiente', tripId: null, fecha: INICIO } : estado === 'usada' ? { estado: 'gastada', tripId: null, fecha: INICIO } : undefined
      await ev(`(async () => { window.__pruebaDelPase = { cobro: true, conPase: ${estado === 'con'}, puede: ${estado === 'con'}, pruebaGastada: ${estado === 'usada'}, sabido: true${prueba ? ', prueba: ' + JSON.stringify(prueba) : ''} }; return true })()`)
      if (via === 'candado') {
        await a.esp(300)
        await ev(`(async () => { (await import('/src/lib/avisoPase.ts')).abrirAvisoPase('escuchar_historia'); return true })()`)
      }
      else await ev(`(async () => { ${P}.abrirPase(); return true })()`)
      const ok = await a.hasta(`Boolean(document.querySelector('[data-libro-del-pase]'))`, { segundos: 40 })
      await a.esp(900)
      return ok
    }
    const cerrar = async () => {
      await ev(`(() => { document.querySelector('[data-libro-del-pase] [data-pelicula-cerrar]')?.click(); return true })()`)
      await a.esp(500)
    }
    const info = async () => JSON.parse(await ev(`JSON.stringify((() => {
      const l = document.querySelector('[data-libro-del-pase]'); const pag = l.querySelector('[data-libro-paginas]')
      return { pagina: Number(l.getAttribute('data-libro-pagina-actual')), contador: l.querySelector('[data-libro-contador]')?.textContent ?? '', n: l.querySelectorAll('[data-libro-pagina]').length,
        botones: l.querySelectorAll('[data-elegir-pase]').length, boton: l.querySelector('[data-elegir-pase]')?.textContent ?? null, scroll: pag ? Math.round(pag.scrollLeft) : -1, ancho: pag ? pag.clientWidth : 0,
        snap: pag ? getComputedStyle(pag).scrollSnapType : '', puntos: l.querySelectorAll('[data-libro-punto]').length, actual: l.querySelector('[data-libro-punto=actual]') ? Array.from(l.querySelectorAll('[data-libro-punto]')).findIndex((x) => x.getAttribute('data-libro-punto') === 'actual') : -1 } })())`))
    const irA = async (i) => { await ev(`(() => { const p = document.querySelector('[data-libro-paginas]'); p.scrollTo({ left: ${i} * p.clientWidth, behavior: 'auto' }); return true })()`); await a.esp(500) }
    const textoPagina = (i) => ev(`document.querySelector('[data-libro-pagina="${i}"]').innerText`)
    const cap = async (nombre) => { if (CAPTURAS) await a.captura(`${DIR}/${nombre}.jpg`) }
    const clic = async (sel) => { await ev(`(() => { document.querySelector(${JSON.stringify(sel)})?.click(); return true })()`); await a.esp(700) }

    // ── Portada A: sin día de prueba ──
    debe(await abrir('sin'), `${NOM}-abre`, 'abrirPase() abre el libro')
    let i = await info()
    debe(i.n === 12 && i.puntos === 12 && i.pagina === 0 && /Desliza para ver más · 1\/12/.test(i.contador), `${NOM}-portada`, `12 páginas, 12 puntos, empieza en la portada (${i.contador})`)
    debe(/mandatory/.test(i.snap), `${NOM}-snap`, `las páginas se pasan de lado con imán (${i.snap})`)
    let t = await textoPagina(0)
    debe(new RegExp(`Pase ${DEST}`).test(t) && /Todo tu viaje, contigo\./.test(t), `${NOM}-tarjeta`, 'la tarjeta: «Pase …» y «Todo tu viaje, contigo.»')
    debe(t.includes(`JUTRIP · ${lanza ? 'ESPAÑA' : 'ITALIA'}`), `${NOM}-pais`, `el país de verdad (${lanza ? 'ESPAÑA' : 'ITALIA'})`)
    debe(t.includes(lineaEsperada), `${NOM}-fechas`, `las fechas y los días del viaje: «${lineaEsperada}»`)
    debe(/6,99 €/.test(t) && /10,99 €/.test(t) && /4,99 €/.test(t) && /1 PERSONA/.test(t) && /DÚO/.test(t) && /GRUPO/.test(t), `${NOM}-precios`, 'los tres precios de `precios.json`')
    debe(!/Tienes un día de prueba/.test(t), `${NOM}-A`, 'A: sin día de prueba, sin tarjeta de prueba')
    debe(/LO QUE INCLUYE/.test(t) && ['Tu ruta', 'HOY', 'Avisos', 'Cerca', 'Reservas', 'Historias', 'Colección', 'Recuerdos'].every((x) => t.includes(x)), `${NOM}-incluye`, '«Lo que incluye» con los 8 iconos')
    debe(i.botones === 1 && /^Conseguir el pase · 6,99 €$/.test((i.boton ?? '').trim()), `${NOM}-boton`, `un solo botón: «${i.boton}»`)
    await cap(`${NOM}_00_portada_A`)
    // El Dúo elegido cambia el botón; el botón abre «¿Cuántos sois?» con 2 personas.
    await clic('[data-libro-precio=duo]')
    i = await info()
    debe(/^Conseguir el pase · 10,99 €$/.test((i.boton ?? '').trim()), `${NOM}-eligo-duo`, `elegir Dúo cambia el botón (${i.boton})`)
    debe((await ev(`document.querySelector('[data-libro-precio=duo]').getAttribute('data-elegido')`)) === '1', `${NOM}-duo-marcado`, 'el elegido va en azul noche (marcado)')
    await clic('[data-elegir-pase]')
    const hoja = await ev(`(() => { const h = document.querySelector('[data-hoja-cuantos-sois]'); return h ? h.innerText : null })()`)
    debe(hoja && /¿Cuántos sois\?/.test(hoja) && /2 personas/.test(hoja) && /Comprar · 10,99 €/.test(hoja), `${NOM}-cuantos-sois`, `el botón abre «¿Cuántos sois?» con el Dúo (${(hoja ?? '').replace(/\s+/g, ' ').slice(0, 90)})`)
    await ev(`(() => { document.querySelector('[data-hoja-cuantos-sois] [data-cruz-de-hoja]')?.click(); return true })()`)
    await a.esp(500)
    await clic('[data-libro-precio=grupo]')
    i = await info()
    debe(/^Conseguir el pase · 4,99 € por persona$/.test((i.boton ?? '').trim()), `${NOM}-eligo-grupo`, `elegir Grupo: «${i.boton}»`)
    await clic('[data-libro-precio=uno]')

    // ── Las 11 páginas, con flechas ──
    const titulos = ['Tu ruta se adapta a ti', 'Tu ruta se adapta a ti', 'HOY, tu guía del día', 'HOY, tu guía del día', 'HOY, tu guía del día', 'Cerca de ti', 'Tus reservas, en tu móvil', 'Las historias, para escuchar', 'Tu colección', 'Tus recuerdos', 'Lo de siempre, gratis']
    let siguiente = true
    for (let p = 1; p <= 11; p++) {
      await clic('[data-libro-siguiente]')
      i = await info()
      const pt = await textoPagina(p)
      const ult = p === 11
      debe(i.pagina === p && i.contador.includes(`${p + 1}/12`) && (ult ? /Eso es todo · 12\/12/.test(i.contador) : /Desliza para ver más/.test(i.contador)), `${NOM}-flecha-${p}`, `la flecha › lleva a la página ${p}: «${i.contador}»`)
      debe(pt.includes(titulos[p - 1]), `${NOM}-titulo-${p}`, `la página ${p} dice «${titulos[p - 1]}»`)
      debe(i.actual === p, `${NOM}-punto-${p}`, `el punto dorado es el ${p + 1}º`)
      debe(Math.abs(i.scroll - p * i.ancho) <= 2, `${NOM}-colocada-${p}`, `la página ${p} queda bien colocada (${i.scroll} de ${p * i.ancho})`)
      const barra = await ev(`(() => { const b = document.querySelector('[data-libro-barra]'); const r = b.getBoundingClientRect(); return { dentro: r.bottom <= innerHeight && r.top > 0, nombre: b.innerText } })()`)
      debe(barra.dentro && new RegExp(`Pase ${DEST}`).test(barra.nombre) && (ult ? !/›/.test('') : true), `${NOM}-barra-${p}`, `la barra «Pase ${DEST} · n/12» y el botón siguen abajo`)
      if (p === 1 || p === 5 || p === 7 || p === 9 || p === 11) await cap(`${NOM}_${String(p).padStart(2, '0')}_pagina_${p}`)
      siguiente = siguiente && true
    }
    debe((await ev(`Boolean(document.querySelector('[data-libro-siguiente]'))`)) === false, `${NOM}-ultima`, 'en la última no hay flecha ›')
    // Flecha ‹
    await clic('[data-libro-anterior]')
    i = await info()
    debe(i.pagina === 10, `${NOM}-anterior`, 'la flecha ‹ vuelve una página')
    // Deslizar: el Chrome sin ventana no hace gestos de dedo sobre un contenedor con imán (ni la rueda); se comprueba que moverlo a mano (scrollLeft, lo que hace el dedo) cambia la página, el contador y el punto, y que el CSS es de deslizar de lado.
    await irA(0)
    await ev(`(() => { const p = document.querySelector('[data-libro-paginas]'); p.scrollTo({ left: p.clientWidth * 2 + 40, behavior: 'auto' }); return true })()`)
    await a.esp(900)
    i = await info()
    debe(i.pagina === 2 && /3\/12/.test(i.contador) && i.actual === 2, `${NOM}-dedo`, `al mover el libro de lado cambian la página, el contador y el punto (página ${i.pagina}, ${i.contador})`)
    debe(await ev(`(() => { const p = document.querySelector('[data-libro-paginas]'); const c = getComputedStyle(p); return c.overflowX === 'auto' && /mandatory/.test(c.scrollSnapType) && c.scrollSnapStop !== 'x' })()`), `${NOM}-css`, 'el libro se desliza de lado con imán (overflow-x y scroll-snap)')
    // Los textos del destino
    const todo = (await Promise.all(Array.from({ length: 12 }, (_, k) => textoPagina(k)))).join('\n')
    if (lanza) {
      debe(!/Coliseo|Panteón|Trastevere|Fiumicino|Leonardo|Vaticano|Altar de la Patria|Pincio/.test(todo), `${NOM}-sin-roma`, 'Lanzarote: ningún ejemplo de Roma')
      debe(/Gasolineras cerca/.test(todo) && /Aparcamientos/.test(todo) && !/Baños cerca|Fuentes de agua/.test(todo), `${NOM}-cerca`, 'Lanzarote: «Cerca de ti» con gasolineras y aparcamientos')
      debe(/Cueva de los Verdes/.test(todo) && /Jameos del Agua/.test(todo), `${NOM}-ejemplos`, 'Lanzarote: ejemplos de la isla (Cueva de los Verdes, Jameos del Agua)')
      debe(/11 secretos/.test(todo) && !/14 secretos/.test(todo), `${NOM}-secretos`, 'Lanzarote: 11 secretos')
    } else {
      debe(/Coliseo/.test(todo) && /Baños cerca/.test(todo) && /14 secretos/.test(todo) && !/Lanzarote/.test(todo), `${NOM}-roma`, 'Roma: los textos de Design (Coliseo, baños y fuentes, 14 secretos)')
    }
    debe(!/Booking|Civitatis|Stay22/i.test(todo), `${NOM}-sin-proveedores`, 'ninguna página nombra a un proveedor')
    // El día en los dibujos sale del viaje (primer día, último día)
    const d1 = `${SEMANA[dow(fechas.start)].slice(0, 3)} ${Number(fechas.start.slice(8))} · LLEGADA`
    debe(todo.includes(d1) || (await textoPagina(1)).includes(d1), `${NOM}-dia-llegada`, `el dibujo de la llegada dice «${d1}»`)
    debe((await textoPagina(3)).includes(`${SEMANA[dow(fechas.start)]} ${Number(fechas.start.slice(8))} · HOY`), `${NOM}-dia-hoy`, 'el dibujo de HOY dice el primer día del viaje')
    // Los iconos de «Lo que incluye»
    await ev(`(() => { document.querySelector('[data-libro-paginas]').scrollTo({ left: 0, behavior: 'auto' }); return true })()`)
    await a.esp(500)
    const destinos = { 'Tu ruta': 1, HOY: 3, Avisos: 4, Cerca: 6, Reservas: 7, Historias: 8, Colección: 9, Recuerdos: 10 }
    for (const [nombre, pag] of Object.entries(destinos)) {
      await irA(0)
      await clic(`[data-libro-incluye-icono="${nombre}"]`)
      await a.esp(500)
      i = await info()
      debe(i.pagina === pag, `${NOM}-icono-${nombre}`, `el icono «${nombre}» lleva a la página ${pag} (${i.pagina})`)
    }
    // La X cierra y vuelve a donde se estaba
    await cerrar()
    debe(!(await ev(`Boolean(document.querySelector('[data-libro-del-pase]'))`)), `${NOM}-x`, 'la X cierra el libro')

    // ── Portada B1: con día de prueba sin usar ──
    debe(await abrir('prueba'), `${NOM}-abre-b1`, 'abre con el día de prueba sin usar')
    t = await textoPagina(0)
    const esperado = `El ${SEMANA[dow(INICIO)].toLowerCase()} ${Number(INICIO.slice(8))}, HOY completo y gratis.`
    debe(/Tienes un día de prueba/.test(t) && t.includes(esperado), `${NOM}-B1`, `B1: «Tienes un día de prueba · ${esperado}»`)
    await cap(`${NOM}_00_portada_B1`)
    await cerrar()
    // Prueba ya usada = A
    debe(await abrir('usada'), `${NOM}-abre-usada`, 'abre con la prueba ya usada')
    debe(!/Tienes un día de prueba/.test(await textoPagina(0)), `${NOM}-usada`, 'con la prueba usada, sin tarjeta de prueba')
    await cerrar()

    // ── Con pase ──
    debe(await abrir('con'), `${NOM}-abre-con`, 'abre con el pase comprado')
    t = await textoPagina(0)
    i = await info()
    debe(t.includes(`✓ Tu Pase ${DEST} está activo`) && !/€/.test(t) && i.botones === 0, `${NOM}-con`, 'con pase: «✓ Tu Pase … está activo», sin precios ni botón')
    await clic('[data-libro-siguiente]')
    i = await info()
    debe(i.pagina === 1 && i.botones === 0, `${NOM}-con-paginas`, 'con pase las páginas se pasan igual (y sin botón)')
    await cap(`${NOM}_con_pase`)
    await cerrar()

    // ── Desde un candado y desde la pastilla de RUTA ──
    const okCandado = await abrir('sin', 'candado')
    debe(okCandado, `${NOM}-candado`, 'un candado (abrirAvisoPase) abre el libro por la portada')
    if (!okCandado) { console.log('pagoActivo', await ev(`(async () => (await import('/src/lib/pago.ts')).pagoActivo())()`)); return }
    i = await info()
    debe(i.pagina === 0, `${NOM}-candado-portada`, 'siempre por la portada')
    const encima = await ev(`(() => { const p = document.querySelector('[data-libro-del-pase]'); const e = document.elementFromPoint(195, 420); return p.contains(e) })()`)
    debe(encima, `${NOM}-encima`, 'el libro tapa toda la app (nada de hoja pequeña encima)')
    await cerrar()
    
    await ev(`(async () => { ${R}.getState().setMode('route'); return true })()`)
    await a.esp(1500)
    const pastilla = await ev(`(() => { const b = document.querySelector('[data-pastilla-pase="sin"]'); if (b) { b.click(); return true } return false })()`)
    if (pastilla) {
      debe(await a.hasta(`Boolean(document.querySelector('[data-libro-del-pase]'))`, { segundos: 20 }), `${NOM}-pastilla`, 'la pastilla del pase de RUTA abre el libro')
      await cerrar()
    } else console.log('  (sin pastilla «sin» visible en RUTA en este viaje; se prueba con el candado)')

    // ── iPhone grande y pequeño ──
    for (const [w, h, nombre] of [[430, 932, 'iPhone grande'], [375, 667, 'iPhone pequeño']]) {
      await a.cdp('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: true })
      await a.esp(600)
      await abrir('prueba')
      await a.esp(600)
      const m = JSON.parse(await ev(`JSON.stringify((() => {
        const l = document.querySelector('[data-libro-del-pase]'); const barra = l.querySelector('[data-libro-barra]').getBoundingClientRect(); const pag = l.querySelector('[data-libro-pagina="0"]')
        pag.scrollTop = pag.scrollHeight
        const inc = l.querySelector('[data-libro-incluye]').getBoundingClientRect(); const cruz = l.querySelector('[data-pelicula-cerrar]').getBoundingClientRect()
        const btn = l.querySelector('[data-elegir-pase]').getBoundingClientRect(); const dib = l.querySelector('[data-libro-pagina="0"] .libro-dibujo').getBoundingClientRect()
        return { barraT: barra.top, barraB: barra.bottom, incB: inc.bottom, cruzR: cruz.right, vw: innerWidth, vh: innerHeight, btnB: btn.bottom, btnR: btn.right, btnL: btn.left, dibR: dib.right, dibL: dib.left } })())`))
      debe(m.barraB <= m.vh && m.btnB <= m.vh - 4 && m.btnL >= 0 && m.btnR <= m.vw, `${NOM}-${w}-boton`, `${nombre} ${w}x${h}: el botón entero a la vista`)
      debe(m.incB <= m.barraT + 2, `${NOM}-${w}-llega`, `${nombre}: al bajar del todo, «Lo que incluye» queda por encima de la barra (${Math.round(m.incB)} ≤ ${Math.round(m.barraT)})`)
      debe(m.dibL >= 0 && m.dibR <= m.vw, `${NOM}-${w}-ancho`, `${nombre}: la tarjeta cabe a lo ancho (${Math.round(m.dibL)}–${Math.round(m.dibR)} de ${m.vw})`)
      await irA(6)
      const m2 = JSON.parse(await ev(`JSON.stringify((() => { const l = document.querySelector('[data-libro-del-pase]'); const pag = l.querySelector('[data-libro-pagina="6"]'); const d = pag.querySelector('.libro-dibujo').getBoundingClientRect(); return { l: d.left, r: d.right, vw: innerWidth, sw: document.documentElement.scrollWidth } })())`))
      debe(m2.l >= 0 && m2.r <= m2.vw && m2.sw <= m2.vw, `${NOM}-${w}-pagina`, `${nombre}: el dibujo de «Cerca de ti» cabe sin cortarse`)
      if (lanza === false && aMano === false) await a.captura?.(`${DIR}/${nombre === 'iPhone grande' ? 'iphone_grande' : 'iphone_pequeno'}.jpg`).catch(() => undefined)
      await cerrar()
    }
    await a.cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true })
  } finally {
    a.cerrar()
  }
}

if (QUE === 'todo' || QUE === 'codigo') parteCodigo()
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

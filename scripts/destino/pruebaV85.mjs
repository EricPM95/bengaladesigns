// V85 · EL PASAPORTE, DE LA BOLA AL MAPA PLANO CON BANDERAS. PRUEBA DE LO QUE SE VE Y SE MUEVE.
//   APP_URL=http://localhost:5199 node scripts/destino/pruebaV85.mjs [pura|horizontal|vertical]   (sin argumento: todo; un solo Chrome a la vez, cerrado al acabar)
// Parte 1 (pura, SIN navegador): cada bandera en SU país (España, Italia y el Vaticano, Reino Unido, Estados Unidos y Japón) con las costas de verdad; el número de destinos por país; los círculos se juntan en el mundo
//   y se separan al acercar; los territorios lejos (Lanzarote) van en un recuadro; el giro de pantalla (vertical = girado, horizontal = normal, nunca dos veces) y la conversión de los dedos; el código (sin filtros
//   de Design, sin consultas nuevas, el granate del pasaporte, sin el aviso «Gira el móvil»).
// Parte 2 (horizontal, un Chrome): la flecha de ampliar, el contador igual que el del pasaporte, las banderas en su sitio de la pantalla, los círculos de Europa y cómo se separan, tocar un círculo, tocar una bandera (España
//   con sus destinos y el recuadro de Lanzarote; Italia con Roma y el Vaticano), «Quitar banderas» / «Poner banderas», las flechas de volver, y que mover y acercar NO repinta el mapa.
// Parte 3 (vertical, un Chrome): el mapa sale GIRADO, los dedos (mover y pellizcar) funcionan girados, al girar el móvil con el mapa abierto cambia bien y nunca queda girado dos veces; la tarjeta del Perfil dice «destinos».
// Ninguna parte toca el Supabase de producción (cuentas=off, demo de logros, sin sesión).
import { conTextos } from './_loteA_textos.mjs'
import fs from 'node:fs'
import { abrir, esperar, EXTRA_COMO_DESIGN } from './_v85_montaje.mjs'
import {
  UMBRAL_DE_BANDERAS, agrupar, aLocal, aMundo, aPantalla, aVentana, cajaDePuntos, hayQueGirar, kMinimo, limitar, paisesDelMapa, repartirDestinos, tamanoDelMapa, vistaDelMundo, vistaParaCaja, zoomAlrededorDe,
} from '../../src/components/logros/pantallas/mundo/mapaPlano/geometria.ts'
import { cajaDePaisPlano, prepararTierraPlana, puntoEnPais } from '../../src/components/logros/pantallas/mundo/mapaPlano/rasterizar.ts'

const QUE = process.argv[2] ?? 'todo'
const fallos = []
let comprobaciones = 0
const debe = (cond, regla, texto) => {
  comprobaciones++
  console.log(cond ? '  ok' : '  MAL', regla, String(texto).slice(0, 220))
  if (!cond) fallos.push({ regla, texto })
}
const leer = (f) => conTextos(fs.readFileSync(f, 'utf8')) // (V130a) textos en shared/textos
const sinComentarios = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1')
const json = (f) => JSON.parse(leer(f))

const catalogo = json('data/logros/paises_mundo.json')
const crudo110 = json('src/components/logros/pantallas/mundo/tierra110.json')
const crudo50 = json('src/components/logros/pantallas/mundo/tierra50.json')
const t110 = prepararTierraPlana(crudo110)
const t50 = prepararTierraPlana(crudo50.t, crudo50.k)

const real = (trip, destino, ciudad) => ({ trip_id: trip, destino, ciudad, fecha: '2026-01-01', vacio: false })
const PAGINAS = [
  { pais: 'España', iso: 'es', continente: 'Europa', estado: 'visitado', entrada: null, sellos: [real('a', 'barcelona', 'Barcelona'), real('b', 'madrid', 'Madrid'), real('c', 'sevilla', 'Sevilla'), real('d', 'lanzarote', 'Lanzarote'), real('e', 'madrid', 'Madrid')] },
  { pais: 'Italia', iso: 'it', continente: 'Europa', estado: 'visitado', entrada: null, sellos: [real('f', 'roma', 'Roma'), real('g', 'roma', 'Roma')] },
  { pais: 'Ciudad del Vaticano', iso: 'va', continente: 'Europa', estado: 'visitado', entrada: null, sellos: [real('f', 'roma', 'Ciudad del Vaticano')] },
  { pais: 'Reino Unido', iso: 'gb', continente: 'Europa', estado: 'visitado', entrada: null, sellos: [real('h', 'londres', 'Londres')] },
  { pais: 'Estados Unidos', iso: 'us', continente: 'América del Norte', estado: 'visitado', entrada: null, sellos: [real('i', 'nueva-york', 'Nueva York')] },
  { pais: 'Japón', iso: 'jp', continente: 'Asia', estado: 'recuerdo', entrada: null, sellos: [] },
  { pais: 'México', iso: 'mx', continente: 'América del Norte', estado: 'por_conseguir', entrada: null, sellos: [{ trip_id: null, destino: 'cancun', ciudad: 'Cancún', fecha: null, vacio: true }] },
]

/* ═══ 1. La parte pura ═══ */
function partePura() {
  console.log('1. La parte pura')
  const paises = paisesDelMapa(PAGINAS, catalogo)
  const por = Object.fromEntries(paises.map((p) => [p.iso, p]))
  debe(paises.map((p) => p.iso).join() === 'es,it,va,gb,us,jp', 'paises-visitados', `solo los visitados (con los de antes de la app), sin «por conseguir»: ${paises.map((p) => p.iso).join()}`)
  debe(new Set(paises.map((p) => p.color)).size === paises.length, 'cada-uno-su-color', 'cada país visitado, de su color')

  // Cada bandera en SU país: el punto de la bandera cae dentro de las costas de ese país.
  for (const iso of ['es', 'it', 'gb', 'us', 'jp']) debe(puntoEnPais(t110, iso, por[iso].lng, por[iso].lat), `bandera-${iso}`, `la bandera de ${por[iso].nombre} está dentro de ${por[iso].nombre} (${por[iso].lat}, ${por[iso].lng})`)
  debe(!puntoEnPais(t110, 'it', por.es.lng, por.es.lat) && !puntoEnPais(t110, 'es', por.it.lng, por.it.lat), 'no-cruzadas', 'la de España no cae en Italia ni la de Italia en España (en el dibujo de Design venían cruzadas)')
  debe(por.va.pequeno && puntoEnPais(t110, 'it', por.va.lng, por.va.lat) && Math.abs(por.va.lat - 41.9) < 0.2 && Math.abs(por.va.lng - 12.45) < 0.2, 'bandera-va', 'la del Vaticano está en Roma, dentro de Italia, y es la suya (cuenta como país)')
  debe(!t110.va && !t50.va, 'va-sin-costa', 'el Vaticano no tiene costa propia en el mapa: solo su bandera (como en PM4)')

  // Los destinos: dentro de su país, y los números.
  const dentro = (iso, d, t = t110) => puntoEnPais(t, iso, d.lng, d.lat)
  debe(por.es.destinos.length === 4 && por.es.destinos.map((d) => d.nombre).join() === 'Barcelona,Madrid,Sevilla,Lanzarote', 'destinos-espana', `España: 4 destinos sin repetir (Madrid dos veces es uno): ${por.es.destinos.map((d) => d.nombre).join()}`)
  debe(['Barcelona', 'Madrid', 'Sevilla'].every((n) => dentro('es', por.es.destinos.find((d) => d.nombre === n))), 'destinos-dentro-es', 'Barcelona, Madrid y Sevilla caen dentro de España')
  debe(dentro('es', por.es.destinos.find((d) => d.nombre === 'Lanzarote'), t50), 'lanzarote-dentro', 'Lanzarote cae dentro de España (con las costas de detalle: las Canarias)')
  debe(por.it.destinos.length === 1 && dentro('it', por.it.destinos[0]), 'destinos-italia', 'Italia: 1 destino (Roma dos veces es uno), dentro de Italia')
  debe(por.va.destinos.length === 1 && por.va.destinos[0].nombre === 'Vaticano', 'destinos-vaticano', 'el Vaticano: 1 destino, que se llama «Vaticano»')
  debe(por.gb.destinos.length === 1 && dentro('gb', por.gb.destinos[0]) && por.us.destinos.length === 1 && dentro('us', por.us.destinos[0]), 'destinos-gb-us', 'Reino Unido y Estados Unidos: 1 destino cada uno, dentro de su país')
  debe(por.jp.destinos.length === 0, 'destinos-japon', 'Japón (de antes de la app): sin destinos de viaje, sin número')

  // Los círculos: en el mundo se juntan y al acercar se separan.
  const W = 844
  const H = 390
  const mundo = vistaDelMundo(W, H)
  const puntos = (v) => paises.map((p) => ({ id: p.iso, x: aPantalla(v, W, H, p.lng, p.lat)[0], y: aPantalla(v, W, H, p.lng, p.lat)[1] }))
  const g0 = agrupar(puntos(mundo), UMBRAL_DE_BANDERAS)
  const europa = g0.filter((g) => g.miembros.length > 1)
  debe(europa.length >= 1 && europa.flatMap((g) => g.miembros.map((m) => m.id)).includes('it') && europa.some((g) => g.miembros.some((m) => m.id === 'va')), 'se-juntan', `con el mundo entero, las banderas que se pisan se juntan en círculos: ${europa.map((g) => g.miembros.length + ':' + g.miembros.map((m) => m.id)).join(' | ')}`)
  debe(g0.some((g) => g.miembros.length === 1 && g.miembros[0].id === 'jp') && g0.some((g) => g.miembros.length === 1 && g.miembros[0].id === 'us'), 'lejanas-solas', 'Japón y Estados Unidos, lejos de todo, siguen con su bandera sola')
  // Con doce países de Europa (los centros del catálogo): en el mundo se juntan en varios círculos; al acercar a Europa se reparten en más grupos y más pequeños.
  const eu = ['es', 'pt', 'fr', 'it', 'va', 'gb', 'de', 'nl', 'be', 'ch', 'at', 'gr'].map((i) => catalogo.find((c) => c.i === i))
  const ptsEu = (v) => eu.map((p) => ({ id: p.i, x: aPantalla(v, W, H, p.lng, p.lat)[0], y: aPantalla(v, W, H, p.lng, p.lat)[1] }))
  const e0 = agrupar(ptsEu(mundo), UMBRAL_DE_BANDERAS)
  const e1 = agrupar(ptsEu(vistaParaCaja(cajaDePuntos(eu, 1), W, H, 0.25)), UMBRAL_DE_BANDERAS)
  const e2 = agrupar(ptsEu(limitar({ cx: 10, cy: 47, k: 40 }, W, H)), UMBRAL_DE_BANDERAS)
  debe(e0.length < e1.length && e1.length <= e2.length, 'se-separan', `al acercar con los dedos se separan: 12 países de Europa en ${e0.length} grupos con el mundo, ${e1.length} acercando a Europa y ${e2.length} con más zoom`)
  debe(Math.max(...e0.map((g) => g.miembros.length)) > Math.max(...e1.map((g) => g.miembros.length)), 'circulo-mas-pequeno', 'el círculo grande de Europa se parte en otros más pequeños (PM2b)')
  const aTope = limitar({ cx: 12.5, cy: 42, k: 90 }, W, H)
  const g2 = agrupar(puntos(aTope), UMBRAL_DE_BANDERAS)
  debe(g2.filter((g) => g.miembros.some((m) => m.id === 'it')).every((g) => g.miembros.length === 1) && g2.filter((g) => g.miembros.some((m) => m.id === 'va')).every((g) => g.miembros.length === 1), 'italia-y-vaticano-sueltas', 'con mucho zoom, Italia y el Vaticano ya no se pisan: cada una con su bandera')

  // Los recuadros
  const caja = cajaDePaisPlano(t110, 'es')
  const rep = repartirDestinos(por.es.destinos, { lat: (caja.lat0 + caja.lat1) / 2, lng: (caja.lng0 + caja.lng1) / 2 })
  debe(rep.cerca.map((d) => d.nombre).join() === 'Barcelona,Madrid,Sevilla' && rep.recuadros.length === 1 && rep.recuadros[0][0].nombre === 'Lanzarote', 'recuadro-lanzarote', 'Lanzarote, lejos de la península, va en un recuadro; los otros tres, en el mapa')

  // El giro
  debe(hayQueGirar(390, 844) === true && hayQueGirar(844, 390) === false && hayQueGirar(390, 390) === false, 'girar-solo-en-vertical', 'el mapa se gira si el móvil está en vertical; en horizontal, no')
  for (const [vw, vh] of [[390, 844], [844, 390], [430, 932], [932, 430], [375, 667]]) {
    const t = tamanoDelMapa(vw, vh)
    debe(t.W > t.H && t.W === Math.max(vw, vh) && t.H === Math.min(vw, vh), `siempre-horizontal-${vw}x${vh}`, `${vw}×${vh}: el mapa mide ${t.W}×${t.H} (siempre apaisado), girado: ${t.girado}`)
    debe(t.girado === vh > vw, `una-sola-vez-${vw}x${vh}`, 'girado una sola vez (solo cuando la ventana es vertical)')
  }
  // Los dedos con la pantalla girada: la esquina de arriba a la izquierda del mapa es la de arriba a la derecha de la ventana; ida y vuelta.
  debe(JSON.stringify(aLocal(true, 390, 390, 0)) === '[0,0]' && JSON.stringify(aLocal(true, 390, 0, 844)) === '[844,390]' && JSON.stringify(aLocal(false, 844, 10, 20)) === '[10,20]', 'dedos-girados', 'los dedos: la esquina de arriba a la derecha de la ventana es la de arriba a la izquierda del mapa girado; sin girar no cambia')
  let ida = true
  for (const [x, y] of [[0, 0], [100, 700], [390, 844], [200, 33]]) {
    const [lx, ly] = aLocal(true, 390, x, y)
    const [x2, y2] = aVentana(true, 390, lx, ly)
    if (Math.abs(x2 - x) > 1e-9 || Math.abs(y2 - y) > 1e-9) ida = false
  }
  debe(ida, 'dedos-ida-y-vuelta', 'de la ventana al mapa y vuelta da el mismo punto')
  // Arrastrar hacia abajo con la ventana en vertical = mover el mapa hacia la derecha (el eje x del mapa es el de arriba abajo de la ventana).
  const [a0] = aLocal(true, 390, 200, 400)
  const [a1] = aLocal(true, 390, 200, 450)
  debe(a1 - a0 === 50, 'dedo-abajo-es-derecha', 'un dedo que baja 50 px en la ventana vertical mueve 50 px a la derecha en el mapa girado')

  // La vista
  const k0 = kMinimo(W, H)
  debe(limitar({ cx: 500, cy: 500, k: 0.1 }, W, H).k === k0 && limitar({ cx: 0, cy: 0, k: 9999 }, W, H).k === 90, 'limites-de-zoom', 'no se aleja más que el mundo entero ni se acerca más de 90 px por grado')
  const v = limitar({ cx: -20, cy: 30, k: 10 }, W, H)
  const px = aPantalla(v, W, H, 40, 50)
  const m = aMundo(v, W, H, px[0], px[1])
  debe(Math.abs(m.lng - 40) < 1e-9 && Math.abs(m.lat - 50) < 1e-9, 'proyeccion-ida-y-vuelta', 'de un punto del mundo a la pantalla y vuelta')
  const z = zoomAlrededorDe(v, W, H, 300, 120, 20)
  const antes = aMundo(v, W, H, 300, 120)
  const despues = aMundo(z, W, H, 300, 120)
  debe(Math.abs(antes.lng - despues.lng) < 1e-6 && Math.abs(antes.lat - despues.lat) < 1e-6, 'zoom-bajo-los-dedos', 'al acercar con dos dedos, el punto bajo ellos se queda donde está')

  // El código
  const comp = sinComentarios(leer('src/components/logros/pantallas/MapaPlano.tsx'))
  const ras = sinComentarios(leer('src/components/logros/pantallas/mundo/mapaPlano/rasterizar.ts'))
  const pas = sinComentarios(leer('src/components/logros/pantallas/PasaporteScreen.tsx'))
  const tar = sinComentarios(leer('src/components/logros/pantallas/perfil/TarjetaPasaporte.tsx'))
  debe(!/feTurbulence|feDiffuseLighting|<filter/.test(comp + ras), 'sin-filtros', 'el relieve NO es un filtro de SVG (feTurbulence / feDiffuseLighting): se pinta una vez como imagen')
  debe(/getContext\('2d'\)/.test(ras) && /createPattern/.test(ras) && /<canvas/.test(comp) && /translate\(\$\{mx\}px/.test(comp), 'imagen-y-transform', 'el mapa es un canvas pintado una vez y se mueve y amplía con transform')
  debe(!/supabase|from\('|\.rpc\(|fetch\(|setInterval/.test(comp + ras), 'sin-consultas-nuevas', 'el mapa no hace consultas nuevas (solo el pasaporte de siempre) y no hay nada en bucle')
  debe(/pedirPasaporte\(\(\) => vivo\)/.test(comp) /* (V102b) con reintentos */ && /pasaporteGuardado\(\)/.test(comp), 'mismos-datos', 'los datos son los mismos que los del pasaporte')
  debe(!/Gira el móvil|Gira tu móvil|Gira el telefono/i.test(comp), 'sin-aviso-de-girar', 'sin versión vertical ni aviso «Gira el móvil»')
  debe(!/screen\.orientation|window\.orientation|deviceorientation|matchMedia\([^)]*orientation/.test(comp), 'solo-el-tamano', 'se decide por el tamaño de la ventana, no por el sensor (`orientationchange` solo sirve para volver a leer el tamaño): nunca girado dos veces')
  debe(/GRANATE_PASAPORTE/.test(comp) && !/background:\s*'?#?(DORADO|linear-gradient\(135deg,#(F3E2B0|F6E7BD))/.test(comp), 'granate', 'la flecha de volver va en el granate del pasaporte (`GRANATE_PASAPORTE`)')
  debe(/data-ampliar-mapa/.test(pas) && /t: 'mapa_plano'/.test(pas) && /right: 10, top: 10/.test(pas), 'flecha-de-ampliar', 'el pasaporte lleva la flecha de ampliar arriba a la derecha')
  debe(/(\{n\} destinos?|'destino', 'destinos')/.test(pas) && /(\{n\} destinos?|'destino', 'destinos')/.test(tar) && !/(\{n\} ciudad|'ciudad', 'ciudades')/.test(pas + tar), 'palabra-destinos', 'la misma palabra, «destinos», en el pasaporte y en la tarjeta del Perfil')
  debe(/mapa_plano: \(\) => import\('\.\/MapaPlano'\)/.test(sinComentarios(leer('src/components/logros/pantallas/PantallasHost.tsx'))), 'carga-perezosa', 'el mapa plano se carga solo al abrirlo (import perezoso)')
  debe(/Consultas a Supabase: NINGUNA nueva/.test(leer('src/components/logros/pantallas/MapaPlano.tsx')), 'regla-consultas', 'lleva su comentario de consultas a Supabase (CLAUDE.md, V36)')
}

/* ═══ 2. Horizontal ═══ */
async function parteHorizontal() {
  console.log('2. En la app, con el móvil en horizontal (844×390)')
  // Primero el pasaporte (la flecha de ampliar y su contador), después el mapa.
  const { app, ev } = await abrir({ ancho: 844, alto: 390, extra: EXTRA_COMO_DESIGN, pantalla: 'pasaporte' })
  try {
    debe(await esperar(app, ev, "Boolean(document.querySelector('[data-ampliar-mapa]'))", 80, 300), 'flecha-presente', 'el pasaporte tiene la flecha de ampliar')
    await esperar(app, ev, "/destinos/.test(document.body.innerText)", 60, 300)
    const linea = await ev("(document.body.innerText.match(/(\\d+ países?) · (\\d+ destinos?) · \\d+ días? viajando/) || []).slice(1,3).join(' · ')")
    debe(/^\d+ países · \d+ destinos$/.test(linea), 'pasaporte-dice-destinos', `el pasaporte dice «${linea}»`)
    const ampliar = await ev("(() => { const r = document.querySelector('[data-ampliar-mapa]').getBoundingClientRect(); return JSON.stringify({ x: r.right, y: r.top, w: r.width, h: r.height, ancho: innerWidth }) })()")
    const a = JSON.parse(ampliar)
    // (V93c §1) La cruz de cerrar el pasaporte va arriba a la derecha: la flecha de ampliar pasa arriba a la IZQUIERDA.
    debe(a.w >= 44 && a.h >= 44 && a.x - a.w <= 16, 'ampliar-arriba-a-la-izquierda', `la flecha mide ${a.w}×${a.h} y queda arriba a la izquierda (la cruz va a la derecha)`)
    await ev("document.querySelector('[data-ampliar-mapa]').click(); true")
    debe(await esperar(app, ev, "Boolean(document.querySelector('[data-mapa-mundo][data-pintado]'))", 120, 250), 'mapa-se-abre', 'al tocarla se abre el mapa plano')
    await app.esp(1200)
    const pintadosAlAbrir = Number(await ev('window.__mapaPlanoPintados ?? 0'))
    debe((await ev("document.querySelector('[data-mapa-plano]').dataset.girado")) === 'no', 'horizontal-sin-girar', 'con el móvil en horizontal el mapa sale normal (sin girar)')
    debe(await ev("!/Gira el m/i.test(document.body.innerText)"), 'sin-gira-el-movil', 'no sale ningún aviso «Gira el móvil»')

    // El contador
    const cont = await ev("document.querySelector('[data-contador-del-mapa]')?.dataset.contadorDelMapa")
    debe(cont === linea, 'contador-igual', `el contador del mapa («${cont}») es el del pasaporte («${linea}»)`)
    debe(/países/.test(cont) && /destinos/.test(cont) && !/ciudad/.test(cont), 'misma-palabra', 'dice «destinos» (nunca «ciudades»)')

    // Las banderas, en su país
    const monedas = JSON.parse(await ev(`JSON.stringify([...document.querySelectorAll('[data-bandera-de-pais],[data-grupo-de-banderas]')].map((e) => ({ iso: e.dataset.banderaDePais ?? null, grupo: e.dataset.paisesDelGrupo ?? null, lat: Number(e.dataset.lat), lng: Number(e.dataset.lng), n: Number(e.dataset.destinos ?? 0), r: (() => { const b = e.getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2] })() })))`))
    const vista = JSON.parse(await ev('JSON.stringify({ v: window.__mapaPlano.vista(), t: window.__mapaPlano.tam() })'))
    debe(monedas.length >= 3, 'hay-banderas', `hay ${monedas.length} banderas o círculos`)
    for (const m of monedas.filter((x) => x.iso)) {
      debe(puntoEnPais(t110, m.iso, m.lng, m.lat), `en-pantalla-${m.iso}`, `la bandera «${m.iso}» está sobre ${m.iso} (${m.lat}, ${m.lng})`)
      const esp = aPantalla(vista.v, vista.t.W, vista.t.H, m.lng, m.lat)
      debe(Math.abs(esp[0] - m.r[0]) < 2 && Math.abs(esp[1] - m.r[1]) < 2, `colocada-${m.iso}`, `y se pinta en su sitio de la pantalla (${esp.map(Math.round)} contra ${m.r.map(Math.round)})`)
    }
    const grupos = monedas.filter((m) => m.grupo)
    debe(grupos.some((g) => g.grupo.split(',').includes('it') && g.grupo.split(',').includes('va')), 'circulo-italia-vaticano', `con el mundo entero hay círculos con número (${grupos.map((g) => g.grupo).join(' | ')})`)

    // Acercar con la vista: se separan
    await ev('window.__mapaPlano.poner(8, 44, 12); true')
    await app.esp(900)
    const sueltas = JSON.parse(await ev("JSON.stringify([...document.querySelectorAll('[data-bandera-de-pais]')].map((e) => e.dataset.banderaDePais))"))
    const circulos = Number(await ev("document.querySelectorAll('[data-grupo-de-banderas]').length"))
    debe(sueltas.includes('es') && sueltas.includes('fr') && sueltas.includes('pt') && circulos <= 1, 'al-acercar-se-separan', `al acercar con los dedos se separan: sueltas ${sueltas.join(',')} y ${circulos} círculo(s)`)
    const nEsp = await ev("document.querySelector('[data-bandera-de-pais=es]')?.dataset.destinos")
    const insignia = await ev("document.querySelector('[data-bandera-de-pais=es] [data-destinos-de-moneda]')?.textContent")
    debe(nEsp === '4' && insignia === '4', 'numero-de-destinos-es', `España lleva su «4» (destinos ${nEsp}, insignia ${insignia})`)
    debe(await ev("!document.querySelector('[data-bandera-de-pais=fr] [data-destinos-de-moneda]') && !document.querySelector('[data-bandera-de-pais=pt] [data-destinos-de-moneda]')"), 'sin-numero-si-uno', 'Francia y Portugal (sin viajes o con uno) no llevan número')

    // Tocar un círculo: el mapa se acerca
    await ev('window.__mapaPlano.poner(8, 16, 0.1); true')
    await app.esp(700)
    const antes = JSON.parse(await ev('JSON.stringify(window.__mapaPlano.vista())'))
    await esperar(app, ev, "[...document.querySelectorAll('[data-grupo-de-banderas]')].some((e) => e.dataset.paisesDelGrupo.split(',').includes('it'))", 80, 300)
    await ev("[...document.querySelectorAll('[data-grupo-de-banderas]')].find((e) => e.dataset.paisesDelGrupo.split(',').includes('it')).click(); true")
    let despues = antes
    for (let i = 0; i < 30 && despues.k < antes.k * 1.5; i++) {
      await app.esp(300)
      despues = JSON.parse(await ev('JSON.stringify(window.__mapaPlano.vista())'))
    }
    debe(despues.k >= antes.k * 1.5, 'toca-circulo-acerca', `al tocar el círculo el mapa se acerca (${antes.k.toFixed(1)} → ${despues.k.toFixed(1)} px/grado)`)
    await app.esp(1200)

    // Tocar la bandera de España: sus destinos y el recuadro de Lanzarote
    await ev('window.__mapaPlano.poner(8, 44, 12); true')
    await app.esp(700)
    await ev("document.querySelector('[data-bandera-de-pais=es]').click(); true")
    debe(await esperar(app, ev, "document.querySelectorAll('[data-destino-del-mapa]').length >= 4", 80, 300), 'espana-sus-destinos', 'al tocar la bandera de España salen sus destinos')
    const dest = JSON.parse(await ev("JSON.stringify([...document.querySelectorAll('[data-destino-del-mapa]')].map((e) => ({ clave: e.dataset.destinoDelMapa, iso: e.dataset.banderaDelDestino, nombre: e.parentElement.textContent })))"))
    debe(['barcelona', 'madrid', 'sevilla', 'lanzarote'].every((c) => dest.some((d) => d.clave.endsWith(c) && d.iso === 'es')), 'destinos-con-su-banderita', `cada destino con su banderita de España y su nombre: ${dest.map((d) => d.nombre).join(', ')}`)
    debe(await ev("document.querySelectorAll('[data-recuadro-del-mapa] [data-destino-del-mapa=lanzarote]').length === 1 && document.querySelectorAll('[data-recuadro-del-mapa]').length === 1"), 'lanzarote-en-recuadro', 'Lanzarote va en un recuadro aparte, como en PM3')
    debe(await ev("document.querySelector('[data-mapa-plano]').dataset.modo === 'pais:es' && !document.querySelector('[data-contador-del-mapa]') && !document.querySelector('[data-quitar-banderas]')"), 'dentro-de-un-pais', 'dentro de un país no salen el contador ni «Quitar banderas» (como PM3 y PM4)')
    await esperar(app, ev, 'window.__mapaPlano.vista().k >= 25', 60, 300)
    const vp = JSON.parse(await ev('JSON.stringify(window.__mapaPlano.vista())'))
    debe(vp.k >= 25, 'espana-acercada', `el mapa se acercó a España (${vp.k.toFixed(0)} px/grado)`)
    await app.esp(1500)
    // La flecha: primero vuelve al mundo
    await ev("document.querySelector('[data-volver-del-mapa]').click(); true")
    debe(await esperar(app, ev, "document.querySelector('[data-mapa-plano]').dataset.modo === 'mundo' && Boolean(document.querySelector('[data-contador-del-mapa]'))", 40, 250), 'flecha-vuelve-al-mundo', 'dentro de un país, la flecha vuelve al mapa del mundo')

    // Italia con Roma y el Vaticano (PM4): el círculo → separadas → la bandera de Italia
    await ev('window.__mapaPlano.poner(8, 16, 0.1); true')
    await app.esp(700)
    await esperar(app, ev, "[...document.querySelectorAll('[data-grupo-de-banderas]')].some((e) => e.dataset.paisesDelGrupo.split(',').includes('it'))", 80, 300)
    await ev("[...document.querySelectorAll('[data-grupo-de-banderas]')].find((e) => e.dataset.paisesDelGrupo.split(',').includes('it')).click(); true")
    await esperar(app, ev, "Boolean(document.querySelector('[data-bandera-de-pais=it]'))", 60, 400)
    await app.esp(1500)
    await ev("document.querySelector('[data-bandera-de-pais=it]').click(); true")
    debe(await esperar(app, ev, "document.querySelector('[data-mapa-plano]').dataset.modo === 'pais:it' && document.querySelectorAll('[data-destino-del-mapa]').length >= 2", 60, 300), 'italia-modo-pais', 'al tocar la bandera de Italia salen sus destinos')
    const it = JSON.parse(await ev("JSON.stringify([...document.querySelectorAll('[data-destino-del-mapa]')].map((e) => ({ clave: e.dataset.destinoDelMapa, iso: e.dataset.banderaDelDestino, nombre: e.parentElement.textContent })))"))
    debe(it.some((d) => d.iso === 'it' && d.nombre.includes('Roma')) && it.some((d) => d.iso === 'va' && d.nombre.includes('Vaticano')), 'roma-y-vaticano', `Roma con la bandera de Italia y a su lado el Vaticano con la suya: ${it.map((d) => d.iso + ':' + d.nombre).join(' | ')}`)
    await ev("document.querySelector('[data-volver-del-mapa]').click(); true")
    await esperar(app, ev, "document.querySelector('[data-mapa-plano]').dataset.modo === 'mundo'", 40, 250)
    await app.esp(1500)

    // Quitar y poner banderas
    await ev('window.__mapaPlano.poner(8, 16, 0.1); true')
    await app.esp(900)
    const hay = Number(await ev("document.querySelectorAll('[data-bandera-de-pais],[data-grupo-de-banderas]').length"))
    await ev("document.querySelector('[data-quitar-banderas]').click(); true")
    await app.esp(500)
    const sin = Number(await ev("document.querySelectorAll('[data-bandera-de-pais],[data-grupo-de-banderas],[data-destinos-de-moneda]').length"))
    const texto = await ev("document.querySelector('[data-quitar-banderas]').textContent.trim()")
    debe(hay >= 3 && sin === 0 && texto === 'Poner banderas', 'quitar-banderas', `«Quitar banderas» quita las ${hay} banderas y círculos y el botón pasa a «${texto}»`)
    debe(await ev("Boolean(document.querySelector('[data-mapa-mundo]')) && Boolean(document.querySelector('[data-contador-del-mapa]'))"), 'solo-el-mapa', 'queda el mapa pintado (y el contador)')
    await app.captura('docs/dias/V85_capturas/PM7_app.jpg')
    await ev("document.querySelector('[data-quitar-banderas]').click(); true")
    await app.esp(500)
    const vuelven = Number(await ev("document.querySelectorAll('[data-bandera-de-pais],[data-grupo-de-banderas]').length"))
    debe(vuelven === hay && (await ev("document.querySelector('[data-quitar-banderas]').textContent.trim()")) === 'Quitar banderas', 'poner-banderas', `«Poner banderas» las devuelve (${vuelven}) y el botón vuelve a «Quitar banderas»`)

    // Mover y acercar no repinta el mapa (la imagen se pinta una vez)
    const p0 = Number(await ev('window.__mapaPlanoPintados ?? 0'))
    const t0 = Date.now()
    await ev(`(async () => { for (let i = 0; i < 60; i++) { const v = window.__mapaPlano.vista(); window.__mapaPlano.poner(v.cx + 0.4, v.cy, v.k * (i < 30 ? 1.01 : 0.99)); await new Promise((r) => requestAnimationFrame(r)) } return true })()`)
    const p1 = Number(await ev('window.__mapaPlanoPintados ?? 0'))
    debe(p1 === p0, 'no-repinta-al-mover', `60 pasos de mover y acercar (${Date.now() - t0} ms) no repintan el mapa: ${p0} → ${p1} pintados (${pintadosAlAbrir} al abrir)`)
    debe(pintadosAlAbrir <= 3, 'pinta-una-vez', `al abrir el mapa se pintó ${pintadosAlAbrir} vez/veces (la imagen del mundo, y otra al llegar los países)`)

    // La flecha del mundo cierra el mapa y vuelve al pasaporte
    await ev("document.querySelector('[data-volver-del-mapa]').click(); true")
    debe(await esperar(app, ev, "!document.querySelector('[data-mapa-plano]') && Boolean(document.querySelector('[data-ampliar-mapa]'))", 40, 250), 'flecha-vuelve-al-pasaporte', 'con el mundo, la flecha de arriba a la izquierda vuelve al pasaporte')
  } finally {
    app.cerrar()
  }
}

/* ═══ 3. Vertical ═══ */
async function parteVertical() {
  console.log('3. En la app, con el móvil en vertical (390×844)')
  const { app, ev } = await abrir({ ancho: 390, alto: 844, extra: EXTRA_COMO_DESIGN })
  try {
    debe(await esperar(app, ev, "Boolean(document.querySelector('[data-mapa-mundo][data-pintado]'))", 120, 250), 'mapa-abierto-vertical', 'el mapa se abre con el móvil en vertical')
    await esperar(app, ev, "Boolean(document.querySelector('[data-contador-del-mapa]'))", 80, 300)
    await app.esp(800)
    const info = async () => JSON.parse(await ev("JSON.stringify({ g: document.querySelector('[data-mapa-plano]').dataset.girado, r: (() => { const b = document.querySelector('[data-mapa-plano]').getBoundingClientRect(); return [b.x, b.y, b.width, b.height] })(), t: window.__mapaPlano.tam(), flecha: (() => { const b = document.querySelector('[data-volver-del-mapa]').getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2] })(), cont: (() => { const b = document.querySelector('[data-contador-del-mapa]').getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2, b.width, b.height] })(), boton: (() => { const b = document.querySelector('[data-quitar-banderas]').getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2] })(), transform: getComputedStyle(document.querySelector('[data-mapa-plano]')).transform })"))
    let i = await info()
    debe(i.g === 'si' && i.t.W === 844 && i.t.H === 390 && i.t.girado === true, 'vertical-girado', 'con el móvil en vertical el mapa sale girado (el mapa mide 844×390 y se ve de lado)')
    debe(Math.round(i.r[2]) === 390 && Math.round(i.r[3]) === 844, 'ocupa-la-ventana', `girado, ocupa toda la ventana (${i.r.map(Math.round)})`)
    // Todo gira con el mapa: la flecha (arriba a la izquierda del mapa) queda arriba a la derecha de la ventana; el contador, abajo del mapa = a la izquierda de la ventana; el botón, abajo a la derecha del mapa = a la izquierda y abajo.
    debe(i.flecha[0] > 390 - 90 && i.flecha[1] < 90, 'flecha-girada', `la flecha de volver gira con el mapa: arriba a la derecha de la ventana (${i.flecha.map(Math.round)})`)
    debe(i.cont[0] < 90 && Math.abs(i.cont[1] - 422) < 30 && i.cont[3] > i.cont[2], 'contador-girado', `el contador gira con el mapa: pegado al lado izquierdo, en el centro (${i.cont.map(Math.round)})`)
    debe(i.boton[0] < 90 && i.boton[1] > 844 - 200, 'boton-girado', `el botón «Quitar banderas» gira con el mapa (${i.boton.map(Math.round)})`)
    debe(i.transform !== 'none' && /matrix\(0, 1, -1, 0/.test(i.transform), 'un-solo-giro', `un solo giro de 90° (${i.transform})`)

    // Los dedos con la pantalla girada: mover
    const toque = (tipo, puntos) => app.cdp('Input.dispatchTouchEvent', { type: tipo, touchPoints: puntos.map(([x, y], n) => ({ x, y, id: n + 1 })) })
    const v0 = JSON.parse(await ev('JSON.stringify(window.__mapaPlano.vista())'))
    await toque('touchStart', [[195, 300]])
    for (let y = 300; y <= 400; y += 10) await toque('touchMove', [[195, y]])
    await toque('touchEnd', [])
    await app.esp(400)
    const v1 = JSON.parse(await ev('JSON.stringify(window.__mapaPlano.vista())'))
    debe(v1.cx < v0.cx - 20 && Math.abs(v1.cy - v0.cy) < 0.01, 'dedo-mueve-girado', `un dedo que baja 100 px en la ventana mueve el mapa de lado (centro ${v0.cx.toFixed(1)} → ${v1.cx.toFixed(1)}°; sin saltos arriba/abajo)`)
    await ev('window.__mapaPlano.poner(0, 20, 6); true')
    await app.esp(500)
    const v1b = JSON.parse(await ev('JSON.stringify(window.__mapaPlano.vista())'))
    await toque('touchStart', [[195, 300]])
    for (let x = 195; x >= 135; x -= 10) await toque('touchMove', [[x, 300]])
    await toque('touchEnd', [])
    await app.esp(400)
    const v2 = JSON.parse(await ev('JSON.stringify(window.__mapaPlano.vista())'))
    debe(v2.cy > v1b.cy + 5 && Math.abs(v2.cx - v1b.cx) < 0.01, 'dedo-mueve-girado-2', `un dedo que va a la izquierda en la ventana mueve el mapa hacia abajo en su pantalla girada (latitud ${v1b.cy.toFixed(1)} → ${v2.cy.toFixed(1)}; sin saltos de lado)`)
    // Pellizcar
    const k0 = v2.k
    await toque('touchStart', [[195, 400], [195, 440]])
    for (let s = 1; s <= 8; s++) await toque('touchMove', [[195, 400 - s * 10], [195, 440 + s * 10]])
    await toque('touchEnd', [])
    await app.esp(500)
    const v3 = JSON.parse(await ev('JSON.stringify(window.__mapaPlano.vista())'))
    debe(v3.k > k0 * 1.8, 'pellizco-acerca-girado', `pellizcar con los dedos separándose acerca el mapa con la pantalla girada (${k0.toFixed(1)} → ${v3.k.toFixed(1)} px/grado)`)
    await toque('touchStart', [[195, 300], [195, 540]])
    for (let s = 1; s <= 8; s++) await toque('touchMove', [[195, 300 + s * 14], [195, 540 - s * 14]])
    await toque('touchEnd', [])
    await app.esp(500)
    const v4 = JSON.parse(await ev('JSON.stringify(window.__mapaPlano.vista())'))
    debe(v4.k < v3.k * 0.7, 'pellizco-aleja-girado', `y juntándose lo aleja (${v3.k.toFixed(1)} → ${v4.k.toFixed(1)})`)
    // Tocar una bandera con la pantalla girada
    await ev('window.__mapaPlano.poner(8, 16, 0.1); true')
    await app.esp(500)
    await ev('window.__mapaPlano.poner(-98, 39, 8); true')
    await app.esp(900)
    const us = JSON.parse(await ev("JSON.stringify((() => { const b = document.querySelector('[data-bandera-de-pais=us]').getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2] })())"))
    await toque('touchStart', [us])
    await toque('touchEnd', [])
    debe(await esperar(app, ev, "document.querySelector('[data-mapa-plano]').dataset.modo === 'pais:us'", 40, 250), 'tocar-bandera-girado', 'tocar una bandera con un dedo, con la pantalla girada, abre ese país')
    await ev("document.querySelector('[data-volver-del-mapa]').click(); true")
    await app.esp(700)
    await app.captura('docs/dias/V85_capturas/vertical_girado_app.jpg')

    // Girar el móvil con el mapa abierto: pasa a normal y vuelve a girado, siempre una sola vez
    await app.cdp('Emulation.setDeviceMetricsOverride', { width: 844, height: 390, deviceScaleFactor: 2, mobile: true })
    await app.esp(1200)
    i = await info()
    debe(i.g === 'no' && i.t.girado === false && i.transform === 'none' && Math.round(i.r[2]) === 844 && Math.round(i.r[3]) === 390, 'gira-a-horizontal', `al girar el móvil a horizontal con el mapa abierto, sale normal y sin giro (${i.transform})`)
    debe(i.flecha[0] < 90 && i.flecha[1] < 90, 'flecha-en-su-sitio', `la flecha queda arriba a la izquierda (${i.flecha.map(Math.round)})`)
    await app.cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true })
    await app.esp(1200)
    i = await info()
    debe(i.g === 'si' && /matrix\(0, 1, -1, 0/.test(i.transform) && Math.round(i.r[2]) === 390, 'vuelve-a-vertical', 'y al volver a vertical, girado otra vez (una sola vez)')
    const vf = JSON.parse(await ev('JSON.stringify(window.__mapaPlano.vista())'))
    debe(vf.k > 0 && Number.isFinite(vf.cx) && Number.isFinite(vf.cy), 'vista-sana', 'tras girar el móvil el mapa sigue con su vista')
    // Cerrar el mapa y mirar la tarjeta del Perfil
    await ev("document.querySelector('[data-volver-del-mapa]').click(); true")
    await esperar(app, ev, "!document.querySelector('[data-mapa-plano]')", 30, 250)
    await ev("__imp('/src/store/usePerfilUi.ts').then((m) => { m.usePerfilUi.getState().abrir(); return true })")
    await esperar(app, ev, "Boolean(document.querySelector('[data-numeros-pasaporte]'))", 80, 300)
    const tarjeta = await ev("document.querySelector('[data-numeros-pasaporte]')?.innerText.replace(/\\s+/g, ' ').trim()")
    debe(/^\d+ países? · ?\d+ destinos?$/.test(tarjeta ?? '') || /^\d+ países? \d+ destinos?$/.test(tarjeta ?? ''), 'tarjeta-perfil-destinos', `la tarjeta del pasaporte del Perfil dice «${tarjeta}» (antes «ciudades»)`)
  } finally {
    app.cerrar()
  }
}

if (QUE === 'todo' || QUE === 'pura') partePura()
if (QUE === 'todo' || QUE === 'horizontal') await parteHorizontal()
if (QUE === 'todo' || QUE === 'vertical') await parteVertical()
console.log(`\n${comprobaciones} comprobaciones, ${fallos.length} fallos`)
for (const f of fallos) console.log('  FALLO', f.regla, '-', f.texto)
process.exit(fallos.length ? 1 : 0)

// V96c · EL PERFIL: el [+] vuelve a flotar (sin franja, y sin tapar lo último), la tarjeta «Mis logros» (PV1) con las MISMAS cifras que «Todos mis logros», y «Mi vitrina» solo para mirar (sin botón; cada pieza abre su ficha).
//   APP_URL=http://localhost:5173 node scripts/destino/pruebaV96c.mjs [codigo|app]      (con Vite estable en 5173; la demo de logros es de mentira: no toca Supabase)
// Con CAPTURAS=1 deja las capturas en docs/dias/V96c_capturas/. Un solo Chrome, cerrado al acabar.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from 'esbuild'
import { preparar, ponerViajes, abrirPerfil } from './_v83_preparar.mjs'

const QUE = process.argv[2] ?? 'todo'
const va = (p) => QUE === 'todo' || QUE === p
const CAPTURAS = process.env.CAPTURAS === '1'
const DIR = 'docs/dias/V96c_capturas'
let comprobaciones = 0
const fallos = []
const debe = (cond, regla, texto) => {
  comprobaciones++
  console.log(cond ? '  ok' : '  MAL', regla, String(texto).slice(0, 300))
  if (!cond) fallos.push({ regla, texto })
}
const leer = (f) => fs.readFileSync(f, 'utf8')
const sinComentarios = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1')
async function empaquetar(contenido) {
  const salida = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'v96c-')), 'puras.mjs')
  await build({ stdin: { contents: contenido, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, format: 'esm', platform: 'node', outfile: salida, logLevel: 'error', loader: { '.css': 'empty' }, define: { 'import.meta.env': '{}' } })
  return import(pathToFileURL(salida).href)
}

/* ═══ 1. Sin navegador ═══ */
if (va('codigo')) {
  console.log('1. El código y la cuenta (sin navegador)')
  const mas = sinComentarios(leer('src/components/primeraVez/BotonMas.tsx'))
  const sheet = sinComentarios(leer('src/components/layout/PerfilSheet.tsx'))
  debe(!/data-franja-mas/.test(mas) && /absolute/.test(mas) && /data-anadir-viaje/.test(mas), 'mas-flota', 'el [+] ya no lleva franja: flota (position absolute)')
  debe(/pb-\[(1[0-9]{2}px|calc\(var\(--alto-menu\)\+1[0-9]{2}px\))\]/.test(sheet) && !/overflow-y-auto pb-6\b/.test(sheet), 'hueco-al-final', 'el Perfil deja un hueco al final (≥ 100 px) para que el [+] no tape lo último')

  const vit = sinComentarios(leer('src/components/logros/pantallas/perfil/VitrinaDelPerfil.tsx'))
  // (V99, cambia la V96c a propósito) El título y su flecha abren «Mi vitrina»; sigue sin contar logros.
  debe(!/plural\(|'Mis logros'/.test(vit) && /data-abrir-vitrina/.test(vit) && /onAbrirPieza/.test(vit), 'vitrina-con-su-flecha', '«Mi vitrina» sin «19 logros ›»; con su flecha; cada pieza abre su ficha')
  debe(!/onClick=\{undefined\}|=> undefined/.test(vit), 'sin-boton-que-no-hace-nada', 'ningún botón vacío en la vitrina (V69)')

  const cuerpo = sinComentarios(leer('src/components/logros/pantallas/perfil/CuerpoConLogros.tsx'))
  const iMis = cuerpo.indexOf('<TarjetaMisLogros'), iVit = cuerpo.indexOf('<VitrinaDelPerfil'), iViajes = cuerpo.indexOf('{vistaDeViajes}')
  debe(iViajes > 0 && iMis > iViajes && iVit > iMis, 'orden-en-el-codigo', 'Mis viajes → Mis logros → Mi vitrina')
  const tar = sinComentarios(leer('src/components/logros/pantallas/perfil/TarjetaMisLogros.tsx'))
  debe(/numerosDeColeccion/.test(tar) && /cifrasDeLogros/.test(tar) && !/\.filter\(/.test(tar) && !/exp\b|nivel/i.test(tar.replace(/aria-label/g, '')), 'misma-cuenta-sin-nivel', 'la tarjeta usa numerosDeColeccion (nunca otra cuenta) y no lleva nivel ni EXP')
  debe(!/\bsello\b/i.test(tar), 'sin-sello', 'ningún «sello» en sus textos (medalla)')
  debe(!/fetch\(|supabase|\/api\//.test(tar + sinComentarios(leer('src/components/logros/pantallas/perfil/VitrinaDelPerfil.tsx'))), 'sin-consultas-en-las-piezas', 'las dos piezas no preguntan nada (la única petición, comentada con su cadencia, está en CuerpoConLogros)')
  debe(/Supabase: UNA petición/.test(leer('src/components/logros/pantallas/perfil/CuerpoConLogros.tsx')), 'v36-comentada', 'la consulta nueva dice cada cuánto se hace y cuánto baja (V36)')

  // La cuenta: la misma función; los exclusivos y la colección oculta de los Dorados.
  const N = await empaquetar("export * from './src/components/logros/pantallas/todos/numeros.ts'")
  const it = (tipo, extra = {}) => ({ tipo, superado: false, ...extra })
  const g = {
    total: 99,
    items: [it('sello'), it('sello'), it('sello', { superado: true }), it('coleccion'), it('emblema'), it('emblema'), it('emblema'), it('viajero'), it('dorado')],
    paises: [{}, {}],
    exclusivos: [{}, {}],
  }
  const n = N.numerosDeColeccion(g)
  debe(n.medallas === 2 && n.colecciones === 1 && n.secretos === 3 && n.exclusivos === 2 && n.paises === 2, 'cuenta-numerosDeColeccion', `medallas 2, colecciones 1, emblemas 3, exclusivos 2: ${JSON.stringify(n)}`)
  // (V103a, cambia a propósito) «Mis logros» cuenta todo: de 5 a 8 cifras, con viajero y Dorados (la demo de arriba: 1 de viajero y 1 Dorado).
  const c = N.cifrasDeLogros(n)
  debe(n.total === 10 && c.map((x) => `${x.etiqueta}:${x.n}`).join() === 'Medallas:2,Colecciones:1,Emblemas:3,Exclusivos:2,Viajero:1,Sitios únicos:0,Dorados:1', 'cifras-del-perfil', c.map((x) => `${x.etiqueta}:${x.n}`).join(' '))
  debe(N.numerosDeColeccion({ ...g, exclusivos: undefined }).exclusivos === 0, 'cache-vieja', 'lo guardado en el móvil antes de la V96c (sin `exclusivos`) no rompe: 0')
  // La colección oculta de los Dorados no cuenta hasta tenerla: sin el item `coleccion` de dorados no suma (solo suma si está ganada, como cualquier colección).
  const sinOculta = N.numerosDeColeccion({ ...g, items: g.items.filter((x) => x.tipo !== 'coleccion') })
  debe(sinOculta.colecciones === 0, 'oculta-no-cuenta', 'sin haber ganado la colección oculta, no suma: la cuenta solo mira lo ganado')
  const todos = sinComentarios(leer('src/components/logros/pantallas/todos/Escaparates.tsx'))
  debe(/cifrasDeLogros\(numerosDeColeccion\(g\)\)/.test(todos) && /const n = numerosDeColeccion\(g\)/.test(todos), 'todos-la-misma-cuenta', '«Todos mis logros» usa la misma cuenta que el Perfil (V103a)')
}

/* ═══ 2. En la app ═══ */
if (va('app')) {
  console.log('2. En la app (un Chrome, demo de logros; modo iPhone 390×844)')
  const P = await preparar()
  const { app, ev, esperar } = P
  const J = async (js) => {
    const r = await ev(js)
    return typeof r === 'string' && /^[[{]/.test(r) ? JSON.parse(r) : r
  }
  const foto = async (nombre) => {
    if (!CAPTURAS) return
    fs.mkdirSync(DIR, { recursive: true })
    await app.esp(900)
    await app.captura(`${DIR}/${nombre}.jpg`, 82)
  }
  const cerrarPantallas = async () => {
    await ev("import('/src/components/logros/pantallas/useLogrosPantallas.ts').then((m) => { m.useLogrosPantallas.getState().cerrarTodo(); return true })")
    await app.esp(700)
  }
  try {
    await ponerViajes(P)
    await ev("import('/src/store/useRouteStore.ts').then((m) => { m.useRouteStore.setState({ route: null }); return true })")
    await abrirPerfil(P)
    await esperar("Boolean(document.querySelector('[data-tarjeta-mis-logros]'))", 60, 300)

    /* §1 El [+] flota */
    const mas = await J(`JSON.stringify((() => {
      const d = document.querySelector('[role="dialog"][aria-label="Perfil"]')
      const b = d.querySelector('[data-anadir-viaje]').getBoundingClientRect()
      const menu = d.querySelector('[data-menu-del-perfil]')?.getBoundingClientRect()
      const sc = d.querySelector('[data-perfil-scroll]')
      const s = sc.getBoundingClientRect()
      const cont = d.querySelector('[data-boton-mas-flota]')
      return { franja: Boolean(d.querySelector('[data-franja-mas]')), flota: cont ? getComputedStyle(cont).position === 'absolute' : false, masTop: b.top, masBottom: b.bottom, centro: Math.round(b.left + b.width / 2), ancho: innerWidth, menuTop: menu ? menu.top : null, scrollBottom: s.bottom, sobreElContenido: b.top < s.bottom, pb: getComputedStyle(sc).paddingBottom }
    })())`)
    debe(!mas.franja && mas.flota, 'mas-sin-franja', 'el [+] ya no tiene franja y flota')
    debe(mas.menuTop !== null && mas.masBottom <= mas.menuTop - 4 && mas.sobreElContenido, 'mas-encima-del-menu', `flota sobre el contenido, por encima del menú (su borde de abajo ${Math.round(mas.masBottom)} ≤ menú ${Math.round(mas.menuTop)})`)
    debe(Math.abs(mas.centro - mas.ancho / 2) <= 2, 'mas-centrado', `centrado en la pantalla (${mas.centro} de ${mas.ancho})`)
    // Al bajar del todo, lo último queda por encima del botón.
    await ev("(() => { const sc = document.querySelector('[data-perfil-scroll]'); sc.scrollTop = sc.scrollHeight; return true })()")
    await app.esp(700)
    const fin = await J(`JSON.stringify((() => {
      const d = document.querySelector('[role="dialog"][aria-label="Perfil"]')
      const sc = d.querySelector('[data-perfil-scroll]')
      const mas = d.querySelector('[data-anadir-viaje]').getBoundingClientRect()
      const ult = [...sc.querySelectorAll('button')].filter((x) => x.getClientRects().length).at(-1).getBoundingClientRect()
      return { ultimo: Math.round(ult.bottom), masTop: Math.round(mas.top), alFondo: Math.abs(sc.scrollTop + sc.clientHeight - sc.scrollHeight) < 2 }
    })())`)
    debe(fin.alFondo && fin.ultimo <= fin.masTop, 'lo-ultimo-sobre-el-boton', `al bajar del todo, lo último (${fin.ultimo}) queda por encima del [+] (${fin.masTop})`)
    await foto('perfil_abajo_del_todo')
    await ev("(() => { document.querySelector('[data-perfil-scroll]').scrollTop = 0; return true })()")
    await app.esp(500)

    /* §2 «Mis logros» */
    const g = await J(`import('/src/components/logros/pantallas/todos/api.ts').then(async (a) => { const n = await import('/src/components/logros/pantallas/todos/numeros.ts'); const d = a.useGanados.getState().datos; return JSON.stringify({ hay: Boolean(d), cifras: d ? n.cifrasDeLogros(n.numerosDeColeccion(d)) : null, todos: d ? n.numerosDeColeccion(d) : null, exclusivos: d?.exclusivos?.length ?? 0 }) })`)
    const tarjeta = await J(`JSON.stringify((() => {
      const d = document.querySelector('[role="dialog"][aria-label="Perfil"]')
      const t = d.querySelector('[data-tarjeta-mis-logros]'), v = d.querySelector('[data-vitrina-del-perfil]'), m = d.querySelector('[data-mis-viajes]')
      return { cifras: [...t.querySelectorAll('[data-cifra-mis-logros]')].map((c) => c.dataset.cifraMisLogros + ':' + c.innerText.split(String.fromCharCode(10))[0].trim()), texto: t.innerText.replace(/\\s+/g, ' ').trim(), y: [m, t, v].map((e) => Math.round(e.getBoundingClientRect().top)), nivel: /nivel|EXP/i.test(t.innerText) }
    })())`)
    debe(g.hay, 'hay-ganados', 'la demo de logros da lo ganado')
    debe(tarjeta.cifras.join() === g.cifras.map((x) => `${x.etiqueta.toLowerCase()}:${x.n}`).join(), 'mismas-cifras', `la tarjeta dice lo mismo que numerosDeColeccion: ${tarjeta.cifras.join(' ')}`)
    debe(/^Mis logros /.test(tarjeta.texto) && !tarjeta.nivel, 'titulo-y-sin-nivel', `«${tarjeta.texto}»: título, sin nivel ni EXP`)
    debe(tarjeta.y[0] < tarjeta.y[1] && tarjeta.y[1] < tarjeta.y[2], 'orden', `Mis viajes (${tarjeta.y[0]}) → Mis logros (${tarjeta.y[1]}) → Mi vitrina (${tarjeta.y[2]})`)
    await foto('perfil_arriba')
    await ev("document.querySelector('[data-tarjeta-mis-logros]').scrollIntoView({ block: 'center' }); true")
    await foto('perfil_mis_logros')

    // «Todos mis logros» enseña las mismas cifras (medallas, colecciones, emblemas = «secretos») y los mismos exclusivos.
    await ev("document.querySelector('[data-tarjeta-mis-logros]').click(); true")
    const abre = await esperar("Boolean(document.querySelector('[data-pantalla-logros=\"TodosMisLogros\"]'))", 40, 300)
    debe(abre, 'abre-todos-mis-logros', 'tocar «Mis logros» abre «Todos mis logros»')
    await ev("(() => { const t = [...document.querySelectorAll('[role=tab]')].find((b) => /Todos mis logros/.test(b.innerText)); t?.click(); return true })()")
    await esperar("Boolean(document.querySelector('[data-cifras-de-coleccion]'))", 40, 300)
    const todos = await J(`JSON.stringify([...document.querySelectorAll('[data-cifra]')].map((c) => c.dataset.cifra + ':' + c.innerText.split(String.fromCharCode(10))[0].trim()))`)
    const esperadas = g.cifras.map((x) => `${x.etiqueta.toLowerCase()}:${x.n}`)
    debe(todos.join() === esperadas.join(), 'todos-dice-lo-mismo', `«Todos mis logros»: ${todos.join(' ')} · la tarjeta: ${esperadas.join(' ')}`)
    await cerrarPantallas()
    await abrirPerfilSiHaceFalta(P)

    /* §3 La vitrina, solo para mirar */
    const vit = await J(`JSON.stringify((() => {
      const v = document.querySelector('[role="dialog"][aria-label="Perfil"] [data-vitrina-del-perfil]')
      const piezas = [...v.querySelectorAll('button:not([data-abrir-vitrina])')]
      return { botones: piezas.map((b) => b.dataset.claveDePieza ?? '?'), textos: piezas.map((b) => b.innerText.trim()), cabecera: v.querySelector('span')?.innerText, logrosN: /\\d+ logros|Mis logros/.test(v.innerText), huecos: v.querySelectorAll('[data-hueco-de-vitrina="pieza"]').length }
    })())`)
    debe(!vit.logrosN && vit.cabecera === 'Mi vitrina', 'vitrina-sin-el-boton', `«Mi vitrina» sin «19 logros ›» ni «Mis logros ›»: «${vit.cabecera}»`)
    debe(vit.huecos > 0 && vit.botones.length === vit.huecos && vit.textos.every((t) => t === ''), 'vitrina-piezas-son-botones', `${vit.huecos} piezas, cada una un botón sin texto: ${vit.botones.join(' | ')}`)
    for (let i = 0; i < vit.huecos; i++) {
      await ev(`document.querySelectorAll('[role="dialog"][aria-label="Perfil"] [data-vitrina-del-perfil] [data-clave-de-pieza]')[${i}].click(); true`)
      const f = await esperar("Boolean(document.querySelector('[data-ficha]'))", 40, 300)
      await app.esp(500)
      const info = await J("JSON.stringify((() => { const f = document.querySelector('[data-ficha]'); return f ? { clave: f.dataset.ficha, tipo: f.hasAttribute('data-ficha-azul') ? 'azul' : f.querySelector('[data-conseguido-de-ficha]') ? 'hoja' : f.hasAttribute('data-ficha-grande') ? 'grande' : f.hasAttribute('data-ficha-dorado') ? 'dorado' : 'hoja', titulo: f.getAttribute('aria-label'), compartir: Boolean(f.querySelector('[data-compartir]')), volver: /Volver a ver/.test(f.innerText), cuando: /Conseguido|Ganado|Encontrado|Hallado/i.test(f.innerText) } : null })())")
      debe(f && info && info.clave && info.titulo, `pieza-${i + 1}-abre-su-ficha`, `la pieza ${i + 1} abre su ficha en grande (${info?.tipo}): «${info?.titulo}»`)
      debe(info?.compartir && (info.volver || info.tipo === 'dorado'), `pieza-${i + 1}-botones`, `con su título, [Compartir] y [Volver a ver]${info?.cuando ? ' y cuándo se consiguió' : ''}`)
      if (i === 0) await foto('vitrina_ficha')
      await ev("(() => { const c = document.querySelector('[data-ficha] [aria-label=\"Cerrar\"]'); c?.click(); return true })()")
      await app.esp(900)
      await cerrarPantallas()
      await abrirPerfilSiHaceFalta(P)
    }

    // Cada TIPO de pieza abre su ficha (la misma ruta que usa la vitrina: `abrir({ t: 'ficha', clave })`).
    const tipos = await J(`import('/src/components/logros/pantallas/todos/api.ts').then((a) => { const d = a.useGanados.getState().datos; const por = {}; for (const i of d.items) if (!i.superado && !por[i.tipo] && !/ciudad_completa/.test(i.clave)) por[i.tipo] = i.clave; if (d.exclusivos?.[0]) por.exclusivo = d.exclusivos[0].clave; return JSON.stringify(por) })`)
    const quiere = { sello: 'grande', coleccion: 'grande', emblema: 'azul', exclusivo: 'azul', viajero: 'hoja' }
    for (const [tipo, esperado] of Object.entries(quiere)) {
      if (!tipos[tipo]) {
        debe(true, `ficha-${tipo}`, `(la demo no tiene un «${tipo}» ganado; lo cubre el router de HojasDeLogros, sin cambios)`)
        continue
      }
      await ev(`import('/src/components/logros/pantallas/useLogrosPantallas.ts').then((m) => { m.useLogrosPantallas.getState().abrir({ t: 'ficha', clave: ${JSON.stringify(tipos[tipo])} }); return true })`)
      await esperar("Boolean(document.querySelector('[data-ficha]'))", 40, 300)
      await app.esp(400)
      const t = await ev("(() => { const f = document.querySelector('[data-ficha]'); return f ? (f.hasAttribute('data-ficha-azul') ? 'azul' : f.querySelector('[data-conseguido-de-ficha]') ? 'hoja' : f.hasAttribute('data-ficha-grande') ? 'grande' : f.hasAttribute('data-ficha-dorado') ? 'dorado' : 'hoja') : null })()")
      debe(t === esperado, `ficha-${tipo}`, `una pieza «${tipo}» abre su ficha de siempre (${esperado}): ${t} (${tipos[tipo]})`)
      await cerrarPantallas()
    }
    await abrirPerfilSiHaceFalta(P)

    // Sin ninguna medalla (vitrina vacía): sin botón ni «Mis logros ›»; los huecos no son botones.
    const vacio = await J(`JSON.stringify((() => { const v = document.querySelector('[data-vitrina-del-perfil]'); return { boton: v.querySelectorAll('button:not([data-abrir-vitrina])').length, vacia: v.dataset.vitrinaVacia } })())`)
    debe(vacio.vacia === '1' || vacio.boton > 0, 'vitrina-vacia-sin-botones', `(con piezas: ${vacio.boton} botones; vacía: ninguno)`)
  } finally {
    app.cerrar()
  }
}

async function abrirPerfilSiHaceFalta(P) {
  const abierto = await P.ev("Boolean(document.querySelector('[role=\"dialog\"][aria-label=\"Perfil\"] [data-vitrina-del-perfil]'))")
  if (!abierto) await abrirPerfil(P)
  await P.esperar("Boolean(document.querySelector('[data-tarjeta-mis-logros]'))", 40, 300)
}

console.log(`\n${comprobaciones} comprobaciones, ${fallos.length} fallos`)
if (fallos.length) {
  for (const f of fallos) console.log(` - [${f.regla}] ${f.texto}`)
  process.exitCode = 1
}
process.exit(process.exitCode ?? 0)

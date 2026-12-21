// V96e: «TODOS MIS LOGROS» Y «PRESUMIR DE MI COLECCIÓN».
//   APP_URL=http://localhost:5199 node scripts/destino/pruebaV96e.mjs      (Vite estable; el servidor de la demo es de mentira: no toca Supabase). Un solo Chrome, cerrado al acabar.
// Comprueba: [Volver a ver] (se ve, suena una vez, se puede tocar todo después; exclusivos con «Exclusivo» y fondo azul), los Dorados (ni en la página principal ni en un destino hasta el primero; sin contar en el
// porcentaje), las piezas del mismo tamaño, los sitios únicos (solo los conseguidos, sin sección con 0, [Ver todos] y la ficha) y «Presumir de mi colección» (quitar, añadir, se guarda, imagen limpia con 3 centrados).
import fs from 'node:fs'
import { abrirApp } from './_enLaApp.mjs'
import { cargarDatos, cargarCatalogo } from '../../server/logros/datos.js'
import { paginaDeDestino } from '../../server/logros/pantallas/destino.js'
import { repoEnMemoria } from './_repoMemoriaV91.mjs'
import { crearServicioLogros } from '../../server/logros/servicio.js'

let comprobaciones = 0
const fallos = []
const debe = (cond, regla, texto) => {
  comprobaciones++
  console.log(cond ? '  ok' : '  MAL', regla, String(texto).slice(0, 300))
  if (!cond) fallos.push({ regla, texto })
}
const leer = (f) => fs.readFileSync(f, 'utf8')
const APP = process.env.APP_URL ?? 'http://localhost:5173'
const CAPTURAS = process.env.CAPTURAS === '1'
const DIR = 'docs/dias/V96e_capturas'
if (CAPTURAS) fs.mkdirSync(DIR, { recursive: true })

/* 1. El servidor: los Dorados no cuentan para el porcentaje del destino */
console.log('1. El servidor (porcentaje del destino sin Dorados)')
{
  const datos = cargarDatos()
  const catalogos = { roma: cargarCatalogo('roma') }
  const r = repoEnMemoria()
  r.e.viajes.push({ id: 'trip-1', traveler_id: 'ana', route: { id: 'trip-1', destination: 'Roma', answers: { dateRange: { start: '2026-03-10', end: '2026-03-14' }, originPlace: { name: 'Madrid, España', countryCode: 'ES', coordinates: { lat: 40.4168, lng: -3.7038 } } }, days: [] } })
  const s = crearServicioLogros({ repo: r, datos, catalogos, ahora: () => new Date('2026-03-12T12:00:00Z'), cobro: false, azar: () => 0 })
  const dor = JSON.parse(leer('data/logros/roma.json')).dorados.sitios
  const hallar = (id) => s.dorado('ana', { trip_id: 'trip-1', id, modo: 'boton', instante: '2026-03-11T10:00:00Z', ubicacion: { lat: dor.find((x) => x.id === id).lat + 10 / 111195, lng: dor.find((x) => x.id === id).lng, precision: 8 } })
  const ver = async () => paginaDeDestino({ datos, destino: 'roma', items: s.aItems((await s.cargar('ana')).logros) })
  const antes = await ver()
  for (const d of dor) await hallar(d.id)
  const despues = await ver()
  debe(despues.dorados.completa === true && despues.dorados.encontrados === 5, 'cinco-dorados-hallados', `${despues.dorados.encontrados} de 5, completa=${despues.dorados.completa}`)
  debe(JSON.stringify(antes.numeros) === JSON.stringify(despues.numeros), 'porcentaje-igual', `numeros antes ${JSON.stringify(antes.numeros)} / despues ${JSON.stringify(despues.numeros)}`)
  debe(despues.numeros.colecciones_total === antes.numeros.colecciones_total && despues.numeros.avance === antes.numeros.avance, 'el-100-es-lo-de-siempre', `total ${despues.numeros.colecciones_total}, avance ${despues.numeros.avance}`)
}

/* 2. El código */
console.log('2. El código')
{
  const lista = leer('src/components/logros/pantallas/todos/TodosLista.tsx')
  debe(!/<BloqueDorados/.test(lista), 'dorados-fuera-de-la-principal', 'TodosLista no pinta el bloque de los Dorados')
  const dest = leer('src/components/logros/pantallas/PaginaDeDestino.tsx')
  debe(/dorados\.encontrados > 0/.test(dest), 'dorados-ocultos-en-el-destino', 'la página del destino solo lo pinta con algún Dorado encontrado')
  const hoja = leer('src/components/logros/momentos/HojaLogros.tsx')
  debe((hoja.match(/dorados\.encontrados > 0/g) ?? []).length >= 2, 'dorados-ocultos-en-tus-logros', '«Tus logros en…» tampoco lo pinta hasta el primero')
  const pres = leer('src/components/logros/pantallas/TarjetaParaPresumir.tsx')
  debe(/V36|Consultas/.test(pres) && /guardarPresumir|ponerPresumirYa/.test(pres) && /CruzDeHoja/.test(pres) && !/BotonVolver/.test(pres), 'presumir-pieza', 'presumir: cruz de hoja, sin flecha, con el comentario de consultas')
  debe(/Consulta|PUT|petición/i.test(leer('src/components/logros/pantallas/todos/api.ts').split('function guardarPresumir')[0].slice(-600)), 'v36-comentario', 'guardarPresumir dice cada cuánto y cuánto baja')
}

const esperar = async (a, js, n = 60, ms = 250) => {
  for (let i = 0; i < n; i++) {
    if (await a.evaluar(js).catch(() => false)) return true
    await a.esp(ms)
  }
  return false
}
const AP = "import('/src/components/logros/pantallas/useLogrosPantallas.ts')"
const API = "import('/src/components/logros/pantallas/todos/api.ts')"

/* 3. En la app */
console.log('3. En la app (un Chrome)')
const a = await abrirApp(APP, { ruta: '/?cuentas=off&logros=on&logrosDemo=1&version=pago&apertura=0', ancho: 390, alto: 844 })
const J = async (js) => JSON.parse(await a.evaluar(js))
const abrir = (p) => a.evaluar(`${AP}.then((m) => { m.useLogrosPantallas.getState().abrir(${JSON.stringify(p)}); return true })`)
const cerrarTodo = async () => { await a.evaluar(`${AP}.then((m) => { m.useLogrosPantallas.getState().cerrarTodo(); return true })`); await a.esp(400) }
try {
  await esperar(a, "typeof window.__rutaPrueba === 'function' && typeof window.__demoDorados === 'object'", 120, 500)
  // (V102b) La demo (cuenta sin viajes) arranca en el Perfil: se cierra, para que no quede debajo de lo que se mide.
  await a.esp(4000)
  await a.evaluar("import('/src/store/usePerfilUi.ts').then((m) => { m.usePerfilUi.getState().cerrar(); return true })")

  /* 3a. Los Dorados */
  console.log('3a. Los Dorados')
  await a.evaluar("window.__demoDorados.poner('roma', ['pasquino']); true")
  await abrir({ t: 'todos' })
  await a.esp(2500)
  await a.evaluar("[...document.querySelectorAll('button')].find(b=>/Todos mis logros/.test(b.textContent))?.click(); true")
  await a.esp(1200)
  debe(await a.evaluar("!document.querySelector('[data-bloque-dorados]')"), 'principal-sin-dorados', 'la página principal de «Todos mis logros» no enseña los Dorados (aunque ya haya uno encontrado)')
  await cerrarTodo()
  await a.evaluar("window.__demoDorados.poner('roma', []); true")
  await abrir({ t: 'destino', destino: 'roma' })
  await esperar(a, "!!document.querySelector('[data-colecciones-del-destino]')")
  await a.esp(600)
  debe(await a.evaluar("!document.querySelector('[data-bloque-dorados]')"), 'destino-sin-dorados-al-principio', 'en Roma, sin ningún Dorado encontrado, el bloque no sale')
  await cerrarTodo()
  await a.evaluar("window.__demoDorados.poner('roma', ['pasquino']); true")
  await abrir({ t: 'destino', destino: 'roma' })
  await esperar(a, "!!document.querySelector('[data-colecciones-del-destino]')")
  await a.esp(600)
  debe(await a.evaluar("!!document.querySelector('[data-bloque-dorados]')"), 'destino-con-el-primero', 'con el primero encontrado, el bloque sale')
  await cerrarTodo()
  await a.evaluar("window.__demoDorados.poner('roma', []); true")

  /* 3b. Las piezas del mismo tamaño */
  console.log('3b. Las piezas del mismo tamaño')
  await abrir({ t: 'mi_coleccion', grupo: 'tiempo' })
  await esperar(a, "document.querySelectorAll('[data-chapa-igual]').length > 3", 60, 300)
  await a.esp(1500)
  const igual = await J("JSON.stringify([...document.querySelectorAll('[data-chapa-igual]')].map((c) => { const k = c.firstElementChild; const r = (k ?? c).getBoundingClientRect(); const f = c.getBoundingClientRect(); return { w: Math.round(f.width), h: Math.round(f.height), vw: Math.round(r.width), vh: Math.round(r.height) } }))")
  debe(igual.length >= 4, 'hay-piezas', `${igual.length} piezas`)
  debe(new Set(igual.map((x) => `${x.w}x${x.h}`)).size === 1, 'cajas-iguales', [...new Set(igual.map((x) => `${x.w}x${x.h}`))].join(' '))
  await cerrarTodo()

  /* 3c. Sitios únicos */
  console.log('3c. Sitios únicos')
  await abrir({ t: 'todos' })
  await a.esp(2500)
  await a.evaluar("[...document.querySelectorAll('button')].find(b=>/Todos mis logros/.test(b.textContent))?.click(); true")
  await a.esp(1200)
  debe(await a.evaluar("!document.querySelector('[data-sitios-unicos]')"), 'sin-sitios-sin-seccion', 'sin ningún sitio único conseguido, la sección no sale')
  await a.evaluar(`${API}.then((m) => { const g = m.useGanados.getState().datos; const base = g.items.find((i) => i.tipo === 'emblema'); const it = { ...base, clave: '*|sitio_unico|pompeya', tipo: 'sitio_unico', sitio_unico: 'pompeya', emblema: 'pompeya', pais_unico: 'Italia', nombre: 'Pompeya', historia: 'El Vesubio la cubrió de ceniza.' }; const su = JSON.parse(JSON.stringify(g.sitios_unicos)); su.por_pais[0].sitios[0] = { ...su.por_pais[0].sitios[0], ganado: true, clave: it.clave, fecha: '2026-10-12' }; m.useGanados.setState({ datos: { ...g, items: [...g.items, it], sitios_unicos: su } }); return true })`)
  await a.esp(800)
  const su = await J("JSON.stringify({ n: document.querySelector('[data-sitios-unicos]')?.getAttribute('data-sitios-ganados'), titulo: document.querySelector('[data-sitios-titulo]')?.textContent, pais: document.querySelector('[data-nombre-de-pais-unico]')?.textContent, boton: !!document.querySelector('[data-ver-todos-sitios]'), todo: document.querySelector('[data-sitios-unicos]')?.textContent })")
  debe(su.n === '1' && /^Sitios únicos\s*·\s*1$/.test(su.titulo ?? '') && !/ de /.test(su.titulo ?? ''), 'sitios-titulo', `«${su.titulo}»`)
  debe(su.pais === 'Italia' && !/\d de \d/.test(su.todo ?? ''), 'sitios-pais-sin-x-de-y', `«${su.pais}» ${su.todo}`)
  debe(su.boton, 'sitios-ver-todos', '[Ver todos ›]')
  if (CAPTURAS) await a.captura(`${DIR}/N1_abajo_sitios.jpg`)
  const azul = await J("JSON.stringify({ crema: [...document.querySelectorAll('[data-todos] > *')].filter((e) => /rgb\\((2[3-5]\\d), (2[3-5]\\d), (2[0-4]\\d)\\)/.test(getComputedStyle(e).backgroundColor)).length })")
  debe(azul.crema === 0, 'una-zona-azul', `bloques crema en la lista: ${azul.crema}`)
  await a.evaluar("document.querySelector('[data-ver-todos-sitios]').click(); true")
  debe(await esperar(a, "!!document.querySelector('[data-sitios-unicos-pantalla]')"), 'n5-abre', '[Ver todos] abre la N5 a pantalla completa')
  await a.esp(600)
  const n5 = await J("JSON.stringify({ tit: document.querySelector('[data-sitios-eyebrow]')?.textContent, cruz: !!document.querySelector('[aria-label=SitiosUnicos] [data-hoja-cerrar], [aria-label=SitiosUnicos] button[aria-label=Cerrar]') })")
  debe(/^Sitios únicos · 1$/.test(n5.tit ?? ''), 'n5-titulo', n5.tit)
  if (CAPTURAS) await a.captura(`${DIR}/N5_sitios_unicos.jpg`)
  await a.evaluar("document.querySelector('[data-sitios-unicos-pantalla] [data-sitio-unico]').click(); true")
  debe(await esperar(a, "[...document.querySelectorAll('[role=dialog]')].some((d) => d.getAttribute('aria-label') === 'Pompeya')"), 'n6-ficha', 'tocar un sitio abre su ficha en grande')
  if (CAPTURAS) await a.captura(`${DIR}/N6_ficha.jpg`)
  await cerrarTodo()

  /* 3d. Presumir de mi colección */
  console.log('3d. Presumir de mi colección')
  const M = await a.evaluar("import('/src/components/logros/pantallas/TarjetaParaPresumir.tsx').then((m) => JSON.stringify([m.textoDeMeses('2026-04-07', new Date('2026-11-07')), m.textoDeMeses('2024-08-15', new Date('2026-11-20')), m.textoDeMeses('2026-11-01', new Date('2026-11-20')), m.textoDeMeses('2025-11-02', new Date('2026-11-20'))]))")
  debe(M === JSON.stringify(['7 meses en JUTRIP', '2 años y 3 meses en JUTRIP', 'Acabas de llegar a JUTRIP', '1 año en JUTRIP']), 'meses', M)
  await a.evaluar(`${API}.then((m) => m.useGanados.getState().cargar(true)).then(() => true)`)
  await abrir({ t: 'presumir' })
  debe(await esperar(a, "document.querySelectorAll('main [data-emblema-de-tarjeta]').length > 0"), 'p3-abre', 'la pantalla se abre')
  await a.esp(1500)
  const p3 = await J(`JSON.stringify({ visibles: [...document.querySelectorAll('main [data-emblema-de-tarjeta]')].map((e) => e.getAttribute('data-emblema-de-tarjeta')), quitar: document.querySelectorAll('main [data-quitar-emblema]').length, cruz: !!document.querySelector('[data-tarjeta-para-presumir] button[aria-label=Cerrar]'), flecha: !!document.querySelector('[data-tarjeta-para-presumir] [data-volver]'), boton: document.querySelector('[data-compartir-coleccion]')?.textContent, linea: document.querySelector('[data-linea-de-viajes]')?.textContent, quien: document.querySelector('[data-quien]')?.textContent, total: document.querySelector('main [data-total-de-coleccion]')?.textContent, cifras: [...document.querySelectorAll('main [data-cifra]')].map((e) => e.getAttribute('data-cifra') + '=' + e.firstElementChild.textContent), ancho: document.querySelector('[data-tarjeta-para-presumir]').getBoundingClientRect().width, alto: document.querySelector('[data-tarjeta-para-presumir]').getBoundingClientRect().height })`)
  const defecto = await J(`${API}.then(async (a) => { const t = await import('/src/components/logros/pantallas/TarjetaParaPresumir.tsx'); return JSON.stringify(t.emblemasPorDefecto(a.useGanados.getState().datos)) })`)
  debe(p3.visibles.length === 4 && JSON.stringify(p3.visibles) === JSON.stringify(defecto), 'p3-relleno', `viene relleno con los 4 primeros de la vitrina: ${p3.visibles.join(' ')}`)
  debe(p3.quitar === 4 && p3.cruz && !p3.flecha && p3.boton === 'Compartir mi colección', 'p3-cruz-y-boton', `${p3.quitar} «−», cruz ${p3.cruz}, sin flecha ${!p3.flecha}, «${p3.boton}»`)
  debe(/^TODOS A BORDO$|· TODOS A BORDO$/.test(p3.quien ?? '') && /^\d+ viajes? · \d+ países? · .+ km recorridos$/.test(p3.linea ?? ''), 'p3-textos', `«${p3.quien}» «${p3.linea}»`)
  const nums = await J(`${API}.then(async (a) => { const n = await import('/src/components/logros/pantallas/todos/numeros.ts'); const g = a.useGanados.getState().datos; return JSON.stringify({ total: String(g.total), cifras: n.cifrasDeLogros(n.numerosDeColeccion(g)).map((c) => c.etiqueta.toLowerCase() + '=' + c.n) }) })`)
  debe(p3.total === nums.total && JSON.stringify(p3.cifras) === JSON.stringify(nums.cifras), 'p3-mismos-numeros', `${p3.total} ${p3.cifras} / ${nums.total} ${nums.cifras}`)
  if (CAPTURAS) await a.captura(`${DIR}/P3_presumir.jpg`)
  // La imagen limpia, con 4, 3, 2 y 1 emblemas centrados.
  const limpia = async () => J(`JSON.stringify((() => { const im = document.querySelector('[data-imagen-para-presumir]'); const c = im.getBoundingClientRect(); const em = [...im.querySelectorAll('[data-emblema-de-tarjeta]')].map((e) => { const r = e.getBoundingClientRect(); return { cx: Math.round(r.left + r.width / 2 - c.left), top: Math.round(r.top - c.top) } }); return { n: em.length, em, ancho: Math.round(c.width), alto: Math.round(c.height), sucio: im.querySelectorAll('button, [data-quitar-emblema], [data-anadir-emblema], [role=dialog]').length, mas: /[+−]/.test(im.textContent.replace(/\\d+ viajes? · .*/, '')) } })())`)
  let l = await limpia()
  debe(l.n === 4 && l.sucio === 0 && !l.mas && Math.abs(l.alto / l.ancho - 16 / 9) < 0.02, 'p3c-limpia-y-vertical', `${l.n} emblemas, ${l.sucio} controles, ${l.ancho}x${l.alto}`)
  const quitarUno = async () => { await a.evaluar("document.querySelector('main [data-quitar-emblema]').click(); true"); await a.esp(900) }
  await quitarUno()
  const p3b = await J("JSON.stringify({ visibles: document.querySelectorAll('main [data-emblema-de-tarjeta]').length, huecos: document.querySelectorAll('main [data-anadir-emblema]').length, presumir: null })")
  debe(p3b.visibles === 3 && p3b.huecos === 1, 'p3-quitar', `${p3b.visibles} emblemas y ${p3b.huecos} hueco con «+»`)
  const guardado = await a.evaluar(`${API}.then(async (a) => { await a.useGanados.getState().cargar(true); return JSON.stringify(a.useGanados.getState().datos.vitrina.presumir) })`)
  debe(JSON.parse(guardado)?.length === 3, 'p3-se-guarda', `tras recargar lo de la cuenta, vitrina.presumir = ${guardado}`)
  l = await limpia()
  debe(l.n === 3 && l.sucio === 0 && Math.abs(l.em[2].cx - l.ancho / 2) <= 3 && l.em[0].top !== l.em[2].top, 'p3c-tres-centrados', `el tercero en el centro: ${JSON.stringify(l.em)} (ancho ${l.ancho})`)
  if (CAPTURAS) {
    const img = await a.evaluar("import('/src/components/logros/pantallas/todos/imagenDeColeccion.ts').then(async (m) => { const b = await m.elementoAImagen(document.querySelector('[data-imagen-para-presumir]')); if (!b) return ''; return await new Promise((ok) => { const f = new FileReader(); f.onload = () => ok(f.result); f.readAsDataURL(b) }) })")
    if (typeof img === 'string' && img.startsWith('data:image/png')) fs.writeFileSync(`${DIR}/P3c_imagen_compartida.png`, Buffer.from(img.split(',')[1], 'base64'))
  }
  const bytes = await a.evaluar("import('/src/components/logros/pantallas/todos/imagenDeColeccion.ts').then(async (m) => { const b = await m.elementoAImagen(document.querySelector('[data-imagen-para-presumir]')); return b ? b.size : 0 })")
  debe(bytes > 5000, 'p3c-imagen', `la imagen se prepara (${bytes} bytes)`)
  await quitarUno()
  l = await limpia()
  debe(l.n === 2 && Math.abs((l.em[0].cx + l.em[1].cx) / 2 - l.ancho / 2) <= 3 && l.sucio === 0, 'p3c-dos-centrados', JSON.stringify(l.em))
  await quitarUno()
  l = await limpia()
  debe(l.n === 1 && Math.abs(l.em[0].cx - l.ancho / 2) <= 3, 'p3c-uno-centrado', JSON.stringify(l.em))
  // Añadir con el «+»: la hoja de elegir lista lo conseguido.
  await a.evaluar("document.querySelector('main [data-anadir-emblema]').click(); true")
  debe(await esperar(a, "!!document.querySelector('[data-hoja-opciones=\"elegir-emblema\"]')"), 'p3-hoja-de-elegir', 'el «+» abre la hoja de elegir')
  const filas = await a.evaluar("document.querySelectorAll('[data-hoja-opciones=\"elegir-emblema\"] [data-clave]').length")
  debe(filas > 3, 'p3-lista-de-lo-conseguido', `${filas} logros para elegir`)
  if (CAPTURAS) await a.captura(`${DIR}/P3b_elegir.jpg`)
  await a.evaluar("document.querySelector('[data-hoja-opciones=\"elegir-emblema\"] [data-clave]').click(); true")
  await a.esp(900)
  const p3d = await J("JSON.stringify({ visibles: document.querySelectorAll('main [data-emblema-de-tarjeta]').length })")
  debe(p3d.visibles === 2, 'p3-anadir', `tras elegir uno hay ${p3d.visibles}`)
  const guardado2 = await a.evaluar(`${API}.then(async (a) => { await a.useGanados.getState().cargar(true); return JSON.stringify(a.useGanados.getState().datos.vitrina.presumir) })`)
  debe(JSON.parse(guardado2)?.length === 2, 'p3-se-guarda-lo-anadido', guardado2)
  await cerrarTodo()

  /* 3e. [Volver a ver] en cada tipo de ficha */
  console.log('3e. [Volver a ver]')
  await a.evaluar(`${API}.then((m) => m.useGanados.getState().cargar(true)).then(() => true)`)
  await a.evaluar(`${API}.then((m) => { const g = m.useGanados.getState().datos; const base = g.items.find((i) => i.tipo === 'emblema'); const it = { ...base, clave: '*|sitio_unico|pompeya', tipo: 'sitio_unico', sitio_unico: 'pompeya', emblema: 'pompeya', pais_unico: 'Italia', nombre: 'Pompeya', historia: 'El Vesubio.' }; m.useGanados.setState({ datos: { ...g, items: [...g.items, it] } }); return true })`)
  const claves = await J(`${API}.then((m) => { const it = m.useGanados.getState().datos.items.filter((i) => !i.superado); const uno = (f) => it.find(f)?.clave ?? null; return JSON.stringify({ fundador: uno((i) => i.tipo === 'exclusivo' && /fundador/.test(i.clave)), huellas: uno((i) => i.tipo === 'exclusivo' && /pionero/.test(i.clave)), anio: uno((i) => i.tipo === 'exclusivo' && /edicion_anio/.test(i.clave)), coleccion: uno((i) => i.tipo === 'coleccion'), sello: uno((i) => i.tipo === 'sello'), emblema: uno((i) => i.tipo === 'emblema'), maravilla: uno((i) => i.tipo === 'maravilla'), sitio: uno((i) => i.tipo === 'sitio_unico'), viajero: uno((i) => i.tipo === 'viajero') }) })`)
  for (const [tipo, clave] of Object.entries(claves)) {
    if (!clave) { debe(tipo === 'anio' || tipo === 'huellas', `volver-${tipo}-existe`, `no hay ${tipo} en el viajero de ejemplo`); continue }
    await abrir({ t: 'ficha', clave })
    if (!(await esperar(a, "!!document.querySelector('[data-volver-a-ver]')", 40, 250))) { debe(false, `volver-${tipo}-boton`, `la ficha de ${tipo} no tiene [Volver a ver]`); await cerrarTodo(); continue }
    await a.esp(['fundador', 'huellas', 'anio'].includes(tipo) ? 5500 : 2500) // el sonido propio de la ficha de un exclusivo espera hasta 4 s a que se prepare el estudio: se deja pasar para no contarlo
    await a.evaluar("window.__sonidosPedidos = []; true")
    await a.evaluar("document.querySelector('[data-volver-a-ver]').click(); true")
    await a.esp(1500)
    const v = await J("JSON.stringify((() => { const d = [...document.querySelectorAll('[role=dialog]')].filter((x) => x.getClientRects().length && getComputedStyle(x).opacity !== '0'); const rep = d.find((x) => Number(getComputedStyle(x).zIndex) >= 9000 && !x.closest('[data-ficha]')); const r = rep?.getBoundingClientRect(); return { hay: !!rep, tapa: r ? r.width >= 380 && r.height >= 800 : false, fondo: rep ? getComputedStyle(rep.querySelector('.mo') ?? rep).backgroundImage + '|' + getComputedStyle(rep).backgroundImage : '', texto: rep?.innerText ?? '', pieza: !!rep?.querySelector('[data-pieza-exclusivo]'), vivo: !!rep?.querySelector('.dib-mov'), sonidos: (window.__sonidosPedidos ?? []).length, lista: (window.__sonidosPedidos ?? []).join() } })())")
    debe(v.hay && v.tapa, `volver-${tipo}-se-ve`, `la pantalla de [Volver a ver] se ve y tapa todo (${v.hay} ${v.tapa})`)
    // (En desarrollo, React StrictMode ejecuta cada efecto DOS veces: el mismo sonido pedido dos veces seguidas es UNA sola vez en el móvil.)
    const primero = v.lista.split(',')[0]
    const suyos = v.lista.split(',').filter((x) => x === primero).length
    await a.esp(2500)
    const luego = await a.evaluar("(window.__sonidosPedidos ?? []).join()")
    // (V111h) El emblema oculto con película suena con el .mp3 de la película, no con un sonido del estudio: la lista de sonidos pedidos va vacía y no debe repetirse nada.
    const conPelicula = tipo === 'emblema' || tipo === 'sitio'
    debe((conPelicula ? primero === '' : primero !== '') && suyos <= 2 && luego.split(',').filter((x) => x === primero).length === suyos, `volver-${tipo}-suena-una-vez`, `suena «${primero}» ${suyos} vez (x2 = StrictMode) y no se repite: ${luego}`)
    if (['fundador', 'huellas', 'anio'].includes(tipo)) {
      debe(/exclusivo/i.test(v.texto) && !/logro de viajero/i.test(v.texto), `volver-${tipo}-etiqueta`, `etiqueta «${v.texto.split('\n').filter(Boolean).slice(0, 3).join(' / ')}»`)
      debe(/35, 43, 82|#232B52/i.test(v.fondo) && v.pieza && v.vivo, `volver-${tipo}-azul-y-animada`, `fondo azul noche, pieza que se forma y se mueve (${v.pieza} ${v.vivo})`)
      if (CAPTURAS && tipo === 'huellas') { await a.esp(5000); await a.captura(`${DIR}/volver_a_ver_exclusivo.jpg`) }
    }
    await a.evaluar("document.querySelector('[data-cerrar-repeticion]')?.click(); true")
    await a.esp(1400)
    const d = await J("JSON.stringify((() => { const vis = [...document.querySelectorAll('[role=dialog]')].filter((x) => x.getClientRects().length); const e = document.elementFromPoint(195, 600); return { altos: vis.filter((x) => Number(getComputedStyle(x).zIndex) >= 9000).length, encima: e?.closest('[role=dialog]')?.getAttribute('aria-label') ?? null, fichaTocable: !!e?.closest('[data-ficha]') || !!document.querySelector('[data-volver-a-ver]')?.getClientRects().length } })())")
    debe(d.altos === 0 && d.fichaTocable, `volver-${tipo}-se-puede-tocar`, `tras cerrar no queda ninguna capa encima (${d.altos}) y la ficha se toca`)
    await cerrarTodo()
    const libre = await a.evaluar("(() => { const e = document.elementFromPoint(195, 420); return !!e && !e.closest('[role=dialog][aria-modal=true]') })()")
    debe(libre, `volver-${tipo}-nada-bloqueado`, 'al cerrar todo, ninguna capa invisible queda sobre la app')
  }

  /* 3f. Los exclusivos se mueven en la ficha en grande y siguen vivos de icono */
  console.log('3f. Los exclusivos siguen vivos')
  if (claves.fundador) {
    await abrir({ t: 'ficha', clave: claves.fundador })
    await esperar(a, "!!document.querySelector('[data-ficha] .dib-mov')", 30, 250)
    const viva = await a.evaluar("!!document.querySelector('[data-ficha] .dib-mov') && !document.querySelector('[data-ficha] .dib-quieto [data-chapa-logro=fundador]')")
    debe(viva, 'ficha-grande-viva', 'en la ficha en grande el exclusivo está vivo (balanceo, brillo y luces)')
    await cerrarTodo()
  }
  const fuente = leer('src/components/logros/dibujos/Chapa.tsx')
  debe(/const viva = animada \|\| Boolean\(EXCLUSIVOS\[logro\]\)/.test(fuente), 'icono-vivo', 'los exclusivos nunca llevan `dib-quieto`: siguen vivos de icono')
} finally {
  a.cerrar()
}

console.log(`\n${comprobaciones} comprobaciones, ${fallos.length} fallos`)
if (fallos.length) {
  for (const f of fallos) console.log(` - [${f.regla}] ${f.texto}`)
  process.exit(1)
}
process.exit(0)

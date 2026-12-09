// V97f (Eric, 9-dic) · PANTALLAS: la carga que sobra, Alojamiento sin cabecera repetida, el ⚠ siempre en la pestaña oscura y el crédito de la foto del Perfil.
//   APP_URL=http://localhost:5199 node scripts/destino/pruebaV97f.mjs [codigo|pestanas|alojamiento|destino|credito]     (Vite estable ya encendido; 390 px; demo de logros de mentira: no toca Supabase)
// UN solo Chrome a la vez entre los agentes: candado `mkdir .chrome_v97f.lock` (atómico), soltado al acabar. Con CAPTURAS=1 deja las capturas en docs/dias/V97f_capturas/.
import fs from 'node:fs'
import { abrirViaje } from './_montajeV84.mjs'

const QUE = process.argv[2] ?? 'todo'
const va = (p) => QUE === 'todo' || QUE === p
const CAPTURAS = process.env.CAPTURAS === '1'
const DIR = 'docs/dias/V97f_capturas'
const CANDADO = '.chrome_v97f.lock'
let comprobaciones = 0
const fallos = []
const debe = (cond, regla, texto) => {
  comprobaciones++
  console.log(cond ? '  ok' : '  MAL', regla, String(texto).slice(0, 300))
  if (!cond) fallos.push({ regla, texto })
}
const leer = (f) => fs.readFileSync(f, 'utf8')
const sinCom = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1')
const dormir = (ms) => new Promise((r) => setTimeout(r, ms))
const R = "(await import('/src/store/useRouteStore.ts')).useRouteStore"

async function conCandado(fn) {
  for (let i = 0; i < 90; i++) {
    try {
      fs.mkdirSync(CANDADO)
      break
    } catch {
      if (i === 89) throw new Error('el candado del Chrome sigue cogido')
      await dormir(20000)
    }
  }
  try {
    return await fn()
  } finally {
    try {
      fs.rmdirSync(CANDADO)
    } catch {
      /* ya soltado */
    }
  }
}

/* ═══ 1. El código ═══ */
if (va('codigo')) {
  console.log('1. El código')
  const main = sinCom(leer('src/main.tsx'))
  debe(/appLista/.test(main) && /quitarYa/.test(main) && /8000/.test(main), 'entrada-espera', 'la animación de entrada no se quita hasta que la app tiene lista la pantalla de después (tope de 8 s)')
  const app = sinCom(leer('src/App.tsx'))
  debe(/dataset\.appLista = '1'/.test(app) && /cargarRouteScreen\(\)/.test(app) && /cargarTrazoFlow\(\)/.test(app), 'entrada-lista', 'App marca `appLista` cuando está bajada la ruta (5 pestañas) o el formulario')
  debe(/requestIdleCallback\(bajar/.test(app), 'precarga', 'las pantallas se bajan por detrás, en reposo')
  const aloj = sinCom(leer('src/components/route/alojamiento/PantallaAlojamiento.tsx'))
  debe(!/aria-label="Cerrar"/.test(aloj) && !/<h2/.test(aloj) && !/Icono nombre="cerrar"/.test(aloj) && /<BottomBar/.test(aloj) && /data-ya-tengo-alojamiento/.test(aloj) && /<iframe/.test(aloj), 'aloj-codigo', 'Alojamiento: sin cruz ni título nuestros, con la barra de abajo, «¿Ya tienes alojamiento?» y el buscador (iframe)')
  const cuentanos = sinCom(leer('src/components/cuentanos/BotonCuentanos.tsx'))
  debe(!/data-pagina-destino/.test(cuentanos) && !/enPaginaDeDestino/.test(cuentanos), 'aviso-codigo', 'el ⚠ ya no se esconde con la página del destino')
  const tarjeta = sinCom(leer('src/components/logros/pantallas/perfil/TarjetaDeViaje.tsx'))
  debe(/<p data-credito-portada/.test(tarjeta) && !/<span data-credito-portada/.test(tarjeta), 'credito-codigo', 'el crédito de la foto es una línea aparte (no un texto flotando sobre la foto)')
  debe(fs.existsSync('docs/dias/DECISIONES_V97f.md'), 'decisiones', 'DECISIONES_V97f existe')
}

/* ═══ 2. Las 5 pestañas: sin pantalla de carga (la app quieta ya las tiene bajadas) ═══ */
async function partePestanas() {
  console.log('2. Cambiar de pestaña, sin carga')
  const { a, ev } = await abrirViaje(false)
  try {
    // La app lleva abierta unos segundos y quieta: lo de por detrás ya está bajado.
    for (let i = 0; i < 20 && (await a.evaluar("document.documentElement.dataset.appLista")) !== '1'; i++) await a.esp(500)
    debe((await a.evaluar('document.documentElement.dataset.appLista')) === '1', 'lista', 'la app marca que la pantalla de después ya está lista (`data-app-lista`)')
    await a.evaluar(`window.__carga = 0; new MutationObserver(() => { if (document.querySelector('[data-pantalla-de-carga]')) window.__carga++ }).observe(document.body, { childList: true, subtree: true }); true`)
    for (const modo of ['route', 'days', 'explore', 'bookings', 'route']) {
      await ev(`${R}.getState().setMode('${modo}')`)
      await a.esp(900)
    }
    const n = await a.evaluar('window.__carga')
    debe(n === 0, 'pestanas-sin-carga', `al pasar por Ruta, Días, Explorar y Reservas no sale «CARGANDO…» (${n} veces)`)
  } finally {
    a.cerrar()
  }
}

/* ═══ 3. Alojamiento ═══ */
async function parteAlojamiento() {
  console.log('3. Alojamiento en {destino}')
  const { a, ev } = await abrirViaje(false)
  try {
    await ev(`${R}.getState().setMode('bookings')`)
    await a.esp(800)
    await a.evaluar("(async () => { (await import('/src/store/useAlojamientoUi.ts')).useAlojamientoUi.getState().abrirMapa(null); return true })()")
    for (let i = 0; i < 20 && !(await a.evaluar("Boolean(document.querySelector('[data-pantalla-alojamiento]'))")); i++) await a.esp(300)
    await a.esp(600)
    const d = JSON.parse(await a.evaluar(`JSON.stringify((() => {
      const p = document.querySelector('[data-pantalla-alojamiento]')
      if (!p) return null
      const nav = p.querySelector('nav[aria-label="Barra del viaje"]')
      const act = nav?.querySelector('[aria-current="page"]')
      const rn = nav?.getBoundingClientRect(); const f = window.innerHeight
      return {
        cruz: p.querySelectorAll('button[aria-label="Cerrar"]').length, titulo: p.querySelectorAll('h1,h2,h3').length, textoAlojamientoEn: /Alojamiento en/.test(p.innerText),
        nav: Boolean(nav), botones: nav ? nav.querySelectorAll('button').length : 0, activa: act?.getAttribute('aria-label') ?? null, navVisible: Boolean(rn && rn.bottom <= f + 1 && rn.height > 40),
        yaTengo: Boolean(p.querySelector('[data-ya-tengo-alojamiento]')), iframe: p.querySelectorAll('iframe').length, mapaVacio: /Todavía no tenemos el mapa/.test(p.innerText), ancho: p.scrollWidth - p.clientWidth,
      }
    })())`))
    debe(d && d.cruz === 0 && d.titulo === 0 && !d.textoAlojamientoEn, 'aloj-sin-cabecera', `sin cruz nuestra (${d?.cruz}) ni título nuestro (${d?.titulo}); texto «Alojamiento en» fuera: ${!d?.textoAlojamientoEn}`)
    debe(d && d.nav && d.botones >= 4 && d.navVisible && /Reservas/.test(d.activa ?? ''), 'aloj-barra', `barra de abajo visible (${d?.botones} botones) con Reservas marcada («${d?.activa}»)`)
    debe(d && d.yaTengo, 'aloj-ya-tengo', '«¿Ya tienes alojamiento? Añádelo» se queda')
    debe(d && (d.iframe === 1 || d.mapaVacio), 'aloj-buscador', `el buscador (iframe) o su aviso sin mapa se quedan (${d?.iframe} iframe)`)
    debe(d && d.ancho <= 1, 'aloj-ancho', 'sin desbordar a los lados')
    if (CAPTURAS) {
      fs.mkdirSync(DIR, { recursive: true })
      await a.captura(`${DIR}/alojamiento.jpg`, 82)
    }
    // La barra sirve para salir: tocar «Ruta» cierra la pantalla y pasa a Ruta.
    await a.evaluar("(() => { Array.from(document.querySelectorAll('[data-pantalla-alojamiento] nav button')).find((b) => b.getAttribute('aria-label') === 'Ruta').click(); return true })()")
    await a.esp(700)
    const fuera = JSON.parse(await a.evaluar(`JSON.stringify({ abierta: Boolean(document.querySelector('[data-pantalla-alojamiento]')) })`))
    const modo = await ev(`${R}.getState().mode`)
    debe(!fuera.abierta && modo === 'route', 'aloj-salir', `tocar «Ruta» en la barra cierra Alojamiento y pasa a Ruta (modo ${modo})`)
  } finally {
    a.cerrar()
  }
}

/* ═══ 4. La pestaña oscura con los tres botones, en la página del destino y en cada pestaña ═══ */
async function parteDestino() {
  console.log('4. La pestaña con los tres botones')
  const { a, ev } = await abrirViaje(false)
  try {
    const botones = () => a.evaluar("(document.querySelector('[data-pestana-flotante]')?.getAttribute('data-pestana-botones') ?? '')")
    for (const modo of ['route', 'days', 'explore', 'bookings']) {
      await ev(`${R}.getState().setMode('${modo}')`)
      await a.esp(700)
      const b = await botones()
      debe(/logros/.test(b) && /camara/.test(b) && /aviso/.test(b), `tres-${modo}`, `en la pestaña ${modo}: medalla, cámara y ⚠ (${b})`)
    }
    await ev(`${R}.getState().setMode('route')`)
    await a.esp(700)
    await a.evaluar("(() => { const b = Array.from(document.querySelectorAll('button')).find((x) => /Roma/.test(x.textContent || '') && x.className.includes('text-left') && !x.closest('nav')); b?.click(); return Boolean(b) })()")
    for (let i = 0; i < 20 && !(await a.evaluar("Boolean(document.querySelector('[data-pagina-destino]'))")); i++) await a.esp(300)
    await a.esp(900)
    const abierta = await a.evaluar("Boolean(document.querySelector('[data-pagina-destino]'))")
    debe(abierta, 'destino-abierta', 'se abre la página del destino')
    const b = await botones()
    const visibles = JSON.parse(await a.evaluar(`JSON.stringify(['logros','camara','aviso'].map((c) => { const h = document.querySelector('[data-hueco-de-pestana="' + c + '"]'); const r = h?.getBoundingClientRect(); const btn = h?.querySelector('button'); return { c, ok: Boolean(btn && r && r.width > 20 && r.height > 20 && r.bottom <= window.innerHeight) } }))`))
    debe(/logros/.test(b) && /camara/.test(b) && /aviso/.test(b) && visibles.every((v) => v.ok), 'tres-destino', `en la página del destino salen los tres: medalla, cámara y ⚠ (${b})`)
    if (CAPTURAS) {
      fs.mkdirSync(DIR, { recursive: true })
      await a.captura(`${DIR}/pagina_destino.jpg`, 82)
    }
    // El ⚠ de la página del destino abre el reporte por encima de la página.
    await a.evaluar("document.querySelector('[data-boton-cuentanos]')?.click(); true")
    await a.esp(900)
    const rep = await a.evaluar(`(() => { const d = Array.from(document.querySelectorAll('[role=dialog]')).find((x) => /Hola|ayudas a mejorar/.test(x.innerText || '')); if (!d) return false; const r = d.getBoundingClientRect(); const e = document.elementFromPoint(r.left + r.width / 2, r.top + Math.min(40, r.height / 2)); return Boolean(e && d.contains(e)) })()`)
    debe(rep === true, 'aviso-abre', 'tocar el ⚠ en la página del destino abre el reporte por encima de la página')
  } finally {
    a.cerrar()
  }
}

/* ═══ 5. El crédito de la foto, en Mis viajes ═══ */
async function parteCredito() {
  console.log('5. El crédito de la foto no pisa la tarjeta')
  const { a } = await abrirViaje(false)
  try {
    // Se abre el Perfil y se mide la tarjeta de un viaje con una portada de Unsplash (se simula la portada vista, sin pedir nada).
    await a.evaluar(`(async () => {
      const r = ${R}.getState().route
      localStorage.setItem('jutrip.portadas_vistas', JSON.stringify({ [r.id]: { url: '/fotos/roma/amanecer_plaza_espana.jpg', origen: 'destino', credito: 'Foto: Un Autor Con Un Nombre Bastante Largo · Unsplash' } }))
      return true })()`)
    // El Perfil se abre por su store.
    await a.evaluar("(async () => { try { (await import('/src/store/usePerfilUi.ts')).usePerfilUi.getState().abrir?.() } catch {} return true })()")
    for (let i = 0; i < 30 && !(await a.evaluar("Boolean(document.querySelector('[data-tarjeta-de-viaje]'))")); i++) await a.esp(500)
    await a.esp(1200)
    const d = JSON.parse(await a.evaluar(`JSON.stringify((() => {
      const c = document.querySelector('[data-tarjeta-de-viaje]'); if (!c) return null
      const r = (e) => { if (!e) return null; const b = e.getBoundingClientRect(); return { l: b.left, r: b.right, t: b.top, b: b.bottom, h: b.height } }
      const foto = c.firstElementChild
      return { tarjeta: r(c), foto: r(foto), credito: r(c.querySelector('[data-credito-portada]')), fechas: r(c.querySelector('[data-fechas-del-viaje]')), nombre: r(c.querySelector('[data-fechas-del-viaje]')?.previousElementSibling), camara: r(c.querySelector('[data-cambiar-portada]')), etiqueta: r(c.querySelector('[data-etiqueta-texto]')) }
    })())`))
    debe(d && d.credito, 'credito-sale', 'la tarjeta enseña el crédito de la foto')
    if (d && d.credito) {
      const c = d.credito
      debe(c.t >= d.foto.b - 1 && c.b <= d.tarjeta.b + 1 && c.l >= d.tarjeta.l && c.r <= d.tarjeta.r + 1, 'credito-fuera-de-la-foto', 'el crédito queda debajo de la foto y dentro de la tarjeta (no sobre la foto)')
      const pisa = (x) => x && !(c.r <= x.l || c.l >= x.r || c.b <= x.t || c.t >= x.b)
      debe(!pisa(d.fechas) && !pisa(d.nombre) && !pisa(d.camara) && !pisa(d.etiqueta), 'credito-no-pisa', 'no pisa las fechas, el nombre, la cámara ni la etiqueta')
      debe(c.h <= 24, 'credito-pequeno', `pequeño y discreto (${Math.round(c.h)} px de alto con su margen, una línea)`)
    }
    if (CAPTURAS) {
      fs.mkdirSync(DIR, { recursive: true })
      await a.captura(`${DIR}/credito.jpg`, 82)
    }
  } finally {
    a.cerrar()
  }
}

if (va('pestanas')) await conCandado(partePestanas)
if (va('alojamiento')) await conCandado(parteAlojamiento)
if (va('destino')) await conCandado(parteDestino)
if (va('credito')) await conCandado(parteCredito)

console.log(`\npruebaV97f: ${comprobaciones} comprobaciones · ${fallos.length} fallos`)
for (const f of fallos) console.log('  FALLO', f.regla, f.texto)
process.exit(fallos.length ? 1 : 0)

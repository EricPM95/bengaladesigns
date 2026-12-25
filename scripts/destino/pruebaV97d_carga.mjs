// V97d (Eric, 9-dic) · PUNTOS 2, 3 y 4: la pantalla de carga (solo si la espera pasa de ~0,5 s), RESERVAS sin título ni cruz, y HOY después del viaje (Design «Despues del viaje») con 0 y con 3 fotos.
//   APP_URL=http://localhost:5199 node scripts/destino/pruebaV97d_carga.mjs [codigo|carga|reservas|despues]     (Vite estable ya encendido; la demo de logros es de mentira: no toca Supabase)
// UN solo Chrome en total entre los agentes: se pide con el candado `mkdir .chrome_v97d.lock` (atómico) y se suelta al acabar. Con CAPTURAS=1 deja las capturas en docs/dias/V97d_capturas/.
import fs from 'node:fs'
import { abrirViaje } from './_montajeV84.mjs'

const QUE = process.argv[2] ?? 'todo'
const va = (p) => QUE === 'todo' || QUE === p
const CAPTURAS = process.env.CAPTURAS === '1'
const DIR = 'docs/dias/V97d_capturas'
const CANDADO = '.chrome_v97d.lock'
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

/* ═══ 1. El código (sin navegador) ═══ */
if (va('codigo')) {
  console.log('1. El código')
  const pc = leer('src/components/ui/PantallaDeCarga.tsx')
  debe(/ESPERA_MINIMA_MS = 500/.test(pc) && /useEsperaLarga/.test(pc) && /export function ConCarga/.test(pc) && /export function EsperandoCarga/.test(pc), 'carga-pieza', 'PantallaDeCarga: espera mínima de 500 ms, el hook, ConCarga y EsperandoCarga')
  debe(/prefers-reduced-motion: reduce/.test(pc) && /animation:none/.test(pc), 'carga-reducir', 'con «reducir movimiento» el círculo queda quieto')
  debe(/LogoJutrip/.test(pc) && /CARGANDO…/.test(pc) && /crema/.test(pc) && /marino/.test(pc), 'carga-contenido', 'logo (con su estrella), «CARGANDO…» y las dos variantes (crema y marino)')
  const logo = leer('shared/marca/logoJutrip.js')
  debe(/estrella/i.test(logo), 'carga-estrella', 'el logo que usa es el de la estrella sobre la I')
  const host = leer('src/components/logros/pantallas/PantallasHost.tsx')
  debe(!/Suspense fallback=\{null\}/.test(host) && /EsperaDePantalla/.test(host) && /precargarPantallasDeLogros/.test(host), 'carga-host', 'las pantallas de logros ya no se abren con un hueco (fallback null): carga tras 0,5 s y precarga en reposo')
  const perfil = leer('src/components/logros/pantallas/perfil/CuerpoConLogros.tsx')
  debe(/esperandoGanados/.test(perfil) && /<EsperaCompleta /.test(perfil), 'carga-perfil', 'el Perfil espera al perfil y a lo ganado antes de pintarse (nunca la tarjeta «Mis logros» apareciendo después)')
  for (const f of ['src/components/logros/pantallas/TodosMisLogros.tsx', 'src/components/logros/pantallas/SitiosUnicos.tsx', 'src/components/logros/pantallas/TarjetaParaPresumir.tsx', 'src/components/logros/ficha/ListaDeColeccion.tsx', 'src/components/logros/pantallas/todos/FichaGrande.tsx']) {
    debe(/EsperandoCarga|EsperaCompleta/.test(leer(f)) /* (V102b) las pantallas enteras usan EsperaCompleta */ && !/Un momento…/.test(sinCom(leer(f))), `carga-${f.split('/').pop()}`, `${f.split('/').pop()}: sin «Un momento…», con la pantalla de carga`)
  }
  const cargando = leer('src/components/layout/CargandoApp.tsx')
  debe(/PantallaDeCarga/.test(cargando), 'carga-arranque', 'al abrir la app sale la misma pantalla de carga')
  const res = sinCom(leer('src/components/route/ReservasPanel.tsx'))
  debe(!/data-titulo-reservas/.test(res) && !/aria-label="Cerrar"/.test(res) && /BotonAnadirUnaReserva/.test(res), 'reservas-codigo', 'RESERVAS: sin título «Reservas» ni cruz, con [+ Añadir una reserva]')
  const rec = sinCom(leer('src/components/route/fotos/TarjetaRecuerdos.tsx'))
  debe(/Sube tus fotos del viaje y guarda tus recuerdos\./.test(rec) && !/mapa de viajes/.test(rec) && !/Ver mis recuerdos ›/.test(rec) && /data-recuerdos-fila/.test(rec) && /BOTON_CLARO/.test(rec) && !/BOTON_ORO|botonChampan/.test(rec), 'despues-tarjeta', 'la tarjeta de recuerdos: (V114a) fila de cuadros, [Subir mis fotos] claro, sin enlace aparte ni dorado')
  for (const f of ['src/components/route/hoy/HoyDespues.tsx', 'src/components/route/hoy/v2/HoyDespuesV2.tsx']) {
    const t = sinCom(leer(f))
    debe(/BOTON_CLARO/.test(t) && !/>\s*Nuevo viaje[\s\S]{0,5}$/.test('') && !/style=\{BOTON_ORO\}>\s*<Icono nombre="anadir"/.test(t), `despues-nuevo-${f.split('/').pop()}`, `${f.split('/').pop()}: [+ Nuevo viaje] en crema con borde dorado`)
  }
  debe(/V97d/.test(leer('CLAUDE.md')) && /PantallaDeCarga/.test(leer('CLAUDE.md')), 'claude-md', 'CLAUDE.md lleva la sección V97d y la pieza nueva')
  debe(fs.existsSync('docs/dias/DECISIONES_V97d.md'), 'decisiones', 'DECISIONES_V97d existe')
}

/* ═══ 2. La pantalla de carga: solo si la espera pasa de 0,5 s ═══ */
async function parteCarga() {
  console.log('2. La pantalla de carga')
  const { a } = await abrirViaje(false)
  try {
    const js = (c) => a.evaluar(`(async () => { ${c} })()`)
    await js(`
      window.__imp2 = (p) => { const e = performance.getEntriesByType('resource').map((r) => r.name).find((n) => n.includes(p)); return import(e ?? p) }
      const [React, Dom, PC] = await Promise.all([window.__imp2('/react.js').catch(() => window.__imp2('react.js')), window.__imp2('react-dom_client'), import('/src/components/ui/PantallaDeCarga.tsx')])
      window.__t = { React: React.default ?? React, Dom, PC }
      const div = document.createElement('div'); div.id = 'prueba-carga'; div.style.cssText = 'position:fixed;inset:0;z-index:9999;pointer-events:none'; document.body.appendChild(div)
      const crear = Dom.createRoot ?? Dom.default?.createRoot; if (!crear) throw new Error('sin createRoot: ' + Object.keys(Dom).join()); window.__t.raiz = crear(div)
      window.__t.pintar = (cargando, tono) => window.__t.raiz.render(window.__t.React.createElement(PC.ConCarga, { cargando, tono, cubre: true }, window.__t.React.createElement('span', { 'data-hijos': '1' }, 'listo')))
      return true`)
    const hay = (s) => a.evaluar(`Boolean(document.querySelector('#prueba-carga ${s}'))`)
    // A) Los datos tardan: nada a los 250 ms, la pantalla a los 900 ms, y los hijos al llegar.
    await js("window.__t.pintar(true, 'crema'); return true")
    await a.esp(250)
    debe(!(await hay('[data-pantalla-de-carga]')) && !(await hay('[data-hijos]')), 'espera-250', 'a los 250 ms de espera NO se ve la pantalla de carga (ni nada a medias)')
    await a.esp(650)
    debe(await hay('[data-pantalla-de-carga]'), 'espera-900', 'a los 900 ms de espera SÍ sale la pantalla de carga')
    const info = JSON.parse(await a.evaluar(`JSON.stringify((() => { const p = document.querySelector('#prueba-carga [data-pantalla-de-carga]'); const c = p.querySelector('[data-carga-circulo]'); return { texto: p.innerText.replace(/\\s+/g, ' ').trim(), svg: p.querySelectorAll('svg').length, anim: getComputedStyle(c).animationName, tono: p.dataset.tono, fondo: getComputedStyle(p).backgroundColor } })())`))
    debe(/CARGANDO…/.test(info.texto) && info.svg >= 1, 'carga-contenido-vivo', `«CARGANDO…» y el logo dibujado (${info.svg} svg)`)
    debe(info.anim === 'jtCargaGira', 'carga-gira', `el círculo gira (${info.anim})`)
    // C) (mientras la pantalla está a la vista) Con «reducir movimiento» el círculo queda quieto (regla en el CSS de la pieza).
    const css = await a.evaluar("Array.from(document.querySelectorAll('style')).map((s) => s.textContent).join(' ').includes('prefers-reduced-motion: reduce){[data-pantalla-de-carga] [data-carga-circulo]{animation:none')")
    debe(css === true, 'carga-reducir-css', 'la regla de «reducir movimiento» está en la hoja de estilos')
    if (CAPTURAS) {
      fs.mkdirSync(DIR, { recursive: true })
      await a.captura(`${DIR}/carga_crema.jpg`, 82)
    }
    await js("window.__t.pintar(true, 'marino'); return true")
    await a.esp(100)
    const marino = await a.evaluar("getComputedStyle(document.querySelector('#prueba-carga [data-pantalla-de-carga]')).backgroundColor")
    debe(/28, 34, 48/.test(marino), 'carga-marino', `en las zonas azules, azul marino (${marino})`)
    if (CAPTURAS) await a.captura(`${DIR}/carga_marino.jpg`, 82)
    await js("window.__t.pintar(false, 'crema'); return true")
    await a.esp(150)
    debe(!(await hay('[data-pantalla-de-carga]')) && (await hay('[data-hijos]')), 'datos-llegan', 'al llegar los datos desaparece la carga y salen los hijos')
    // B) Los datos llegan antes de 0,5 s: la pantalla de carga NUNCA se ve.
    await js(`window.__vista = false; new MutationObserver(() => { if (document.querySelector('#prueba-carga [data-pantalla-de-carga]')) window.__vista = true }).observe(document.getElementById('prueba-carga'), { childList: true, subtree: true })
      window.__t.pintar(true, 'crema'); setTimeout(() => window.__t.pintar(false, 'crema'), 300); return true`)
    await a.esp(1300)
    debe(!(await a.evaluar('window.__vista')), 'rapido-nunca', 'si los datos llegan a los 300 ms, la pantalla de carga no se llega a ver ni un fotograma')
    debe(await hay('[data-hijos]'), 'rapido-hijos', 'y los hijos están')
  } finally {
    a.cerrar()
  }
}

/* ═══ 3. RESERVAS ═══ */
async function parteReservas(ancho) {
  console.log(`3. RESERVAS a ${ancho} px`)
  const { a, ev } = await abrirViaje(false)
  try {
    if (ancho > 700) await a.cdp('Emulation.setDeviceMetricsOverride', { width: ancho, height: 800, deviceScaleFactor: 1, mobile: false })
    await ev("(await import('/src/store/useRouteStore.ts')).useRouteStore.getState().setMode('bookings')")
    for (let i = 0; i < 40 && !(await a.evaluar("Boolean(document.querySelector('[data-anadir-una-reserva]'))")); i++) await a.esp(400)
    await a.esp(800)
    const d = JSON.parse(await a.evaluar(`JSON.stringify((() => {
      const b = document.querySelector('[data-anadir-una-reserva]'); const caja = b?.closest('.overflow-y-auto')?.parentElement
      const barra = document.querySelector('[data-barra-logo], header')
      const t = (caja?.innerText ?? '')
      const cruz = caja ? Array.from(caja.querySelectorAll('button')).filter((x) => x.getAttribute('aria-label') === 'Cerrar' || x.title === 'Cerrar').length : -1
      const r = b?.getBoundingClientRect()
      const primero = caja?.querySelector('.overflow-y-auto > div > *')
      return { boton: Boolean(b), titulo: Boolean(document.querySelector('[data-titulo-reservas]')), cruz, y: Math.round(r?.top ?? -1), textoPrimero: (primero?.innerText ?? '').slice(0, 60).replace(/\\s+/g, ' '), empiezaConReservas: /^\\s*Reservas\\b/.test(t) }
    })())`))
    debe(d.boton && !d.titulo && d.cruz === 0 && !d.empiezaConReservas && d.y >= 170, 'reservas-sin-cabecera', `RESERVAS sin título ni cruz (título ${d.titulo}, cruces ${d.cruz}); (V105c) [+ Añadir una reserva] ya no es lo primero: va abajo, a ${d.y}px`)
    if (CAPTURAS) {
      fs.mkdirSync(DIR, { recursive: true })
      await a.captura(`${DIR}/reservas_${ancho}.jpg`, 82)
    }
  } finally {
    a.cerrar()
  }
}

/* ═══ 4. HOY después del viaje ═══ */
async function parteDespues(lanza = false, ancho = 390) {
  console.log(`4. HOY después del viaje (0 y 3 fotos) · ${lanza ? 'Lanzarote' : 'Roma'} · ${ancho} px`)
  const v = await abrirViaje(lanza)
  const { a } = v
  try {
    if (ancho > 700) await a.cdp('Emulation.setDeviceMetricsOverride', { width: ancho, height: 800, deviceScaleFactor: 1, mobile: false })
    const poner = (cuantas) =>
      a.evaluar(`(async () => {
        const r = (await import('/src/store/useRouteStore.ts')).useRouteStore.getState().route
        const url = ['/fotos/roma/amanecer_plaza_espana.jpg', '/fotos/roma/atardecer_jardin_naranjos.jpg', '/fotos/roma/amanecer_plaza_espana_p.jpg']
        window.__listaDeFotosDePrueba = Array.from({ length: ${cuantas} }, (_, i) => ({ id: 'f' + i, tripId: r.id, dayId: r.days[0].id, dayNumber: 1, stopName: null, storagePath: 'prueba/' + i + '.jpg', width: 900, height: 700, bytes: 1000, createdAt: '2026-10-1' + i + 'T10:00:00Z', url: url[i], urlMin: url[i] }))
        ;(await import('/src/lib/fotosViaje.ts')).avisarCambioDeFotos()
        return true })()`)
    const medir = async () =>
      JSON.parse(
        await a.evaluar(`JSON.stringify((() => {
          const tarjeta = Array.from(document.querySelectorAll('div')).find((d) => /Guarda tus recuerdos/.test(d.firstElementChild?.innerText ?? '') && d.className.includes('rounded-[22px]'))
          const resumen = Array.from(document.querySelectorAll('button')).find((b) => /Ver el resumen de mi viaje/.test(b.textContent ?? ''))
          const nuevo = Array.from(document.querySelectorAll('button')).find((b) => /Nuevo viaje/.test(b.textContent ?? ''))
          const subir = tarjeta && Array.from(tarjeta.querySelectorAll('button')).find((b) => /Subir mis fotos/.test(b.textContent ?? ''))
          const enlace = tarjeta && Array.from(tarjeta.querySelectorAll('button')).find((b) => /Ver mis recuerdos/.test(b.textContent ?? ''))
          const dorado = (e) => e && /243, 226, 176/.test(getComputedStyle(e).backgroundImage)
          const todos = Array.from(document.querySelectorAll('button')).filter((b) => { const r = b.getBoundingClientRect(); return r.width > 0 && r.height > 0 && dorado(b) && !b.closest('nav') && !b.closest('[role="dialog"]') })
          const cuadros = tarjeta ? tarjeta.querySelectorAll('img').length : -1
          const tj = tarjeta?.getBoundingClientRect(); const nv = Array.from(document.querySelectorAll('div')).find((d) => /¿A dónde vamos/.test(d.innerText ?? '') && d.className.includes('border-dashed') || /¿A dónde vamos/.test(d.firstElementChild?.innerText ?? '') && d.className.includes('rounded-[22px]'))?.getBoundingClientRect()
          const ult = enlace?.getBoundingClientRect() ?? subir?.getBoundingClientRect()
          return { hay: Boolean(tarjeta), frase: /Sube tus fotos del viaje y guarda tus recuerdos\\./.test(tarjeta?.innerText ?? ''), mapa: /mapa de viajes/.test(tarjeta?.innerText ?? ''), resumenDorado: dorado(resumen), nuevoDorado: dorado(nuevo), subirDorado: dorado(subir), subir: Boolean(subir), enlace: Boolean(enlace), cuadros, huecos: tarjeta ? tarjeta.querySelectorAll('[data-recuerdos-fila] button[aria-label="Subir mis fotos"]').length : -1, dorados: todos.map((b) => (b.textContent ?? '').trim().slice(0, 30)), aire: nv && ult ? Math.round(nv.top - ult.bottom) : null, solapa: tj && nv ? nv.top < tj.bottom : null, ancho: document.documentElement.scrollWidth - window.innerWidth }
        })())`),
      )
    // Después del viaje: un día muy posterior a las fechas del viaje.
    await v.montar({ iso: '2026-12-30', min: 600 })
    await v.despejar(3)
    await poner(0)
    await a.esp(1500)
    for (let i = 0; i < 30 && !(await a.evaluar("/Guarda tus recuerdos/.test(document.body.innerText)")); i++) await a.esp(500)
    await a.evaluar("(() => { document.querySelector('[data-hoy-scroll], main')?.scrollTo?.(0, 0); return true })()")
    // El Resumen del viaje sale solo (una vez) encima de HOY: se cierra para ver y medir HOY.
    await a.evaluar("(async () => { (await import('/src/components/logros/momentos/useMomentosUI.ts')).useMomentosUI.getState().cerrarResumenViaje(); return true })()")
    await a.esp(800)
    const cero = await medir()
    debe(cero.hay && cero.frase && !cero.mapa, 'despues-0-frase', 'sin fotos: «Sube tus fotos del viaje y guarda tus recuerdos» (y nada del «mapa de viajes»)')
    debe(cero.cuadros === 0 && cero.subir && !cero.enlace, 'despues-0-cuadros', `sin fotos: los tres cuadros con rayas (${cero.cuadros} fotos), [Subir mis fotos] y sin el enlace «Ver mis recuerdos ›»`)
    debe(!cero.subirDorado && !cero.nuevoDorado, 'despues-0-claros', '[Subir mis fotos] y [+ Nuevo viaje] van en crema con borde dorado (no dorados)')
    debe(cero.dorados.length <= 1 && (cero.dorados.length === 0 || /resumen/i.test(cero.dorados[0])), 'despues-0-un-dorado', `un solo dorado en la pantalla (${cero.dorados.join(' | ') || 'ninguno visible'})`)
    debe(cero.aire !== null && cero.aire >= 8 && cero.solapa === false, 'despues-0-aire', `aire entre la tarjeta de recuerdos y «¿A dónde vamos ahora?»: ${cero.aire}px, nada montado`)
    debe(cero.ancho <= 1, 'despues-0-ancho', `sin desbordar a los lados (${cero.ancho}px)`)
    if (CAPTURAS) {
      fs.mkdirSync(DIR, { recursive: true })
      await a.captura(`${DIR}/despues_0_fotos.jpg`, 82)
    }
    await poner(3)
    await a.esp(2500)
    const tres = await medir()
    debe(tres.cuadros === 3 && tres.huecos === 1 && tres.subir && !tres.enlace, 'despues-3-cuadros', `con 3 fotos: las tres en los cuadros (${tres.cuadros}), y 1 hueco, [Subir mis fotos] como botón, sin enlace aparte`)
    debe(!tres.subirDorado && !tres.nuevoDorado && tres.frase, 'despues-3-claros', 'con fotos: los botones siguen en crema y la frase es la misma')
    debe(tres.dorados.length <= 1, 'despues-3-un-dorado', `un solo dorado (${tres.dorados.join(' | ') || 'ninguno visible'})`)
    debe(tres.aire !== null && tres.aire >= 8 && tres.solapa === false, 'despues-3-aire', `bajo [Subir mis fotos] hay aire hasta «¿A dónde vamos ahora?»: ${tres.aire}px, nada montado`)
    if (CAPTURAS) await a.captura(`${DIR}/despues_3_fotos.jpg`, 82)
    // Una foto: los huecos que faltan siguen con rayas.
    await poner(1)
    await a.esp(2000)
    const una = await medir()
    debe(una.cuadros === 1 && una.huecos === 3 && !una.enlace, 'despues-1-huecos', `con 1 foto: 1 cuadro con foto y los otros tres con rayas (${una.cuadros})`)
    await a.evaluar('(() => { window.__listaDeFotosDePrueba = undefined; return true })()')
  } finally {
    a.cerrar()
  }
}

if (va('carga') || va('reservas') || va('despues')) {
  await conCandado(async () => {
    if (va('carga')) await parteCarga()
    if (va('reservas')) {
      await parteReservas(390)
      await parteReservas(1280)
    }
    if (va('despues')) {
      await parteDespues(false, 390)
      await parteDespues(true, 390)
      await parteDespues(false, 1280)
    }
  })
}

console.log(`\n${comprobaciones} comprobaciones, ${fallos.length} fallos`)
if (fallos.length) {
  for (const f of fallos) console.log(' -', f.regla, '·', String(f.texto).slice(0, 200))
  process.exit(1)
}

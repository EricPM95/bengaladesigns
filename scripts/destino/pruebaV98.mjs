// V98 · «Origen Destino» (primer paso de crear el viaje) y sonidos (docs/dias/DECISIONES_V98.md):
//   1. La pantalla 01 sin hueco en blanco: la imagen fija sale en el primer cuadro, antes que el mapa de verdad.
//   2. Elegir el destino de un toque (la burbuja o la tarjeta con foto), el arco y [Trazar ruta] con los dos puestos.
//   3. El tiempo de viaje del primer paso es el MISMO que el de la pantalla de transporte; y en el transporte el origen lleva su nombre.
//   4. Sonidos: abrir el pasaporte, el mapa grande y cualquier ficha NO suenan; «La vuelta al mundo» sí; el estudio sigue entero y varias gemas suenan con `pedazo_varias`.
//   5. Un viaje entero de Roma y otro de Lanzarote, de principio a fin (a 390 px); y las dos primeras pantallas en el ordenador.
//   APP_URL=http://localhost:5173 node scripts/destino/pruebaV98.mjs        (CAPTURAS=1 guarda las capturas en docs/dias/V98_capturas/)
// Ninguna llamada a producción: el Chrome de prueba tiene Supabase bloqueado.
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import { abrirApp } from './_enLaApp.mjs'
import { crearViajeEntero } from './_crearViajeV98.mjs'

let comprobaciones = 0
const fallos = []
const debe = (cond, regla, texto) => {
  comprobaciones++
  if (!cond) {
    fallos.push({ regla, texto })
    console.log(`  FALLO [${regla}] ${texto}`)
  }
}
const leer = (f) => fs.readFileSync(f, 'utf8')
const APP = process.env.APP_URL ?? 'http://localhost:5173'
process.env.APP_URL = APP
const CAP = process.env.CAPTURAS ? 'docs/dias/V98_capturas' : null
if (CAP) fs.mkdirSync(CAP, { recursive: true })
const sinComentarios = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')

/* ───────── 0. El código ───────── */
console.log('0. El código')
{
  const pp = leer('src/components/trazo/PrimeraPantalla.tsx')
  const codigo = sinComentarios(pp)
  debe(/MAPA_FIJO/.test(codigo) && /data-mapa-fijo/.test(codigo), 'imagen-fija', 'la primera pantalla pinta la imagen fija del mapa (MAPA_FIJO)')
  const fijo = leer('src/components/trazo/mapaFijo.ts')
  debe(/span: 400/.test(fijo) && fijo.length > 10000, 'imagen-fija-datos', `mapaFijo.ts lleva el trazado (${(fijo.length / 1024).toFixed(0)} KB)`)
  debe(/BOTON_ORO/.test(codigo) && !/linear-gradient\(135deg,#(F3E2B0|F6E7BD)/.test(codigo), 'un-dorado', '[Trazar ruta] usa BOTON_ORO (nunca un dorado a mano)')
  debe(/Unirme con un código/.test(codigo) && !/Únete con un código/.test(codigo), 'texto-unirme', 'dice «Unirme con un código»')
  debe(/useDestinosCurados\(false\)/.test(codigo) && /lista\.map/.test(codigo), 'destinos-de-los-datos', 'las burbujas salen de los destinos curados (de los datos), sin lista escrita a mano')
  debe(!/Roma|Lanzarote/.test(codigo.replace(/Roma, Italia/g, '')), 'sin-destinos-escritos', 'ningún destino escrito a mano en la pantalla')
  // (V102c) El primer paso ya no enseña el tiempo (se quitó la fila): la cuenta sigue siendo una y la usa el transporte.
  debe(!/tiempoDeViaje\(/.test(codigo) && /filaPorDefecto/.test(leer('src/components/trazo/StepTransport.tsx')) && /filaPorDefecto/.test(leer('src/components/trazo/tiempoDeViaje.ts')), 'misma-cuenta', 'el tiempo sale solo del transporte, con tiempoDeViaje.ts / filaPorDefecto')
  debe(/respuestas\.set/.test(leer('src/hooks/useTransportFeasibility.ts')) && /enVuelo/.test(leer('src/hooks/useTransportFeasibility.ts')), 'misma-respuesta', 'las dos pantallas comparten la respuesta del servidor (una pregunta por pareja)')
  debe(/puntoConNombre/.test(codigo) && /data-etiqueta-punto/.test(codigo), 'nombre-origen', 'en el transporte el origen lleva su nombre')
  debe(!/mapbox-gl|mapboxgl/.test(codigo), 'sin-mapbox-gl', 'la pantalla no carga ningún mapa de Mapbox (solo su buscador de ciudades, al escribir el origen)')
  debe(/CabeceraDePaso/.test(pp) && /data-volver-a-mi-viaje/.test(leer('src/components/trazo/CabeceraDePaso.tsx')) && /data-paso-contador/.test(leer('src/components/trazo/CabeceraDePaso.tsx')), 'volver-y-contador', '(V114c) [Volver a mi viaje] y el contador «N/8» salen de la cabecera común de los pasos')
  debe(/MAPA_FIJO/.test(codigo) && /* V130a: textos con t() */ leer('src/components/layout/PerfilSheet.tsx').includes("t('perfil.perfil_sheet.unirme_con_un_codigo')") && leer('shared/textos/idiomas/es/perfil.perfil_sheet.js').includes(`'perfil.perfil_sheet.unirme_con_un_codigo': "Unirme con un código"`), 'igual-que-el-perfil', 'mismo texto que el [+] del Perfil')
}

/* ───────── 1. Sonidos: el código y los datos ───────── */
console.log('1. Sonidos: el código y el estudio')
{
  const pas = sinComentarios(leer('src/components/logros/pantallas/PasaporteScreen.tsx'))
  const mapa = sinComentarios(leer('src/components/logros/pantallas/MapaPlano.tsx'))
  debe(!/pasaporte_abre/.test(pas) && !/useSonidoAlSalir/.test(pas), 'pasaporte-en-silencio', 'PasaporteScreen ya no pide «pasaporte_abre»')
  debe(/sello_pasaporte/.test(pas) || /sonar\(/.test(pas), 'pasaporte-estampa', 'al estampar sigue sonando')
  debe(!/mapa_pins/.test(mapa) && !/useSonidoAlSalir/.test(mapa), 'mapa-en-silencio', 'MapaPlano ya no pide «mapa_pins»')
  debe(/sonar\(/.test(sinComentarios(leer('src/components/logros/pantallas/VueltaAlMundo.tsx'))), 'vuelta-suena', '«La vuelta al mundo» sigue llamando a `sonar`')
  debe(/useSonidoAlSalir\('tu_mundo'/.test(leer('src/components/logros/pantallas/DondeHasEstado.tsx')), 'tu-mundo', '«Tu mundo» no se ha tocado')
  for (const f of fs.readdirSync('src/components/logros/pantallas/todos').filter((x) => /^Ficha.*\.tsx$/.test(x)).concat(['../FichaDeLogro.tsx', '../FichaDeColeccion.tsx', '../../dorados/FichaDorado.tsx'])) {
    const t = sinComentarios(leer(`src/components/logros/pantallas/todos/${f}`))
    debe(!/\bsonar\(|useSonidoAlSalir|reproducirMomentos/.test(t), `ficha-${f}`, `${f} no pide ningún sonido`)
  }
  const ant = leer('src/lib/sonidos/animacionDe.ts')
  debe(/pedazo_varias/.test(ant), 'anim-varias', 'animacionDe conoce «pedazo_varias»')
  const e = JSON.parse(leer('data/sonidos/estudio.json'))
  const antes = spawnSync('git', ['show', 'HEAD:data/sonidos/estudio.json'], { encoding: 'utf8', maxBuffer: 1 << 26 })
  const previo = antes.status === 0 ? JSON.parse(antes.stdout) : null
  const v = e.animaciones.pedazo_varias
  debe(Boolean(v) && v.capas.length === 2 && v.capas[0].archivo === 'pedazo_varias_1.wav' && v.capas[1].archivo === 'pedazo_varias_2.wav', 'estudio-varias', 'estudio.json trae `pedazo_varias` con sus dos capas')
  debe(e.animaciones.pedazo.capas[0].archivo === 'pedazo_1.wav', 'estudio-pedazo', 'la gema sola no cambia')
  if (previo) {
    const otras = Object.keys(previo.animaciones)
    debe(otras.every((k) => k === 'pedazo_varias' || JSON.stringify(previo.animaciones[k]) === JSON.stringify(e.animaciones[k])), 'estudio-igual', `las otras ${otras.length} animaciones, idénticas a antes`)
    debe(Object.keys(e.animaciones).length >= otras.length, 'estudio-no-pierde', `el estudio no pierde ninguna animación (${otras.length} → ${Object.keys(e.animaciones).length})`)
  }
  for (const n of ['pedazo_varias_1.m4a', 'pedazo_varias_2.m4a']) debe(fs.existsSync(`public/sonidos/estudio/${n}`) && fs.statSync(`public/sonidos/estudio/${n}`).size > 10000, 'archivos-varias', `${n} está, recomprimido`)
  const { animacionDe } = await import('../../src/lib/sonidos/animacionDe.ts')
  debe(animacionDe('pedazo', [{ tipo: 'suma' }, { tipo: 'suma' }]) === 'pedazo_varias' && animacionDe('pedazo', [{ tipo: 'suma' }]) === 'pedazo' && animacionDe('pedazo', []) === 'pedazo', 'anim-reparto', 'varias gemas → «pedazo_varias»; una sola → «pedazo»')
  debe(/NO suena/.test(leer('src/lib/sonidos/estudio.ts')) && /SU PROPIO sonido/.test(leer('src/lib/sonidos/estudio.ts')), 'notas', 'las notas de las tarjetas del estudio están al día')
}

/* ───────── 2. El primer paso (390 px) ───────── */
console.log('2. El primer paso de crear el viaje (390 px)')
{
  const antes = `(() => { window.__cuadros = []; const mira = () => { const p = document.querySelector('[data-primera-pantalla]'); if (p && !window.__cuadros.length) window.__cuadros.push({ fijo: document.querySelector('[data-mapa-fijo]') ? document.querySelector('[data-mapa-fijo]').getAttribute('d').length : 0, real: document.querySelectorAll('[data-mapa-primera] svg path:not([data-mapa-fijo]):not([data-curva])').length }) }; new MutationObserver(mira).observe(document, { childList: true, subtree: true }) })()`
  const app = await abrirApp(APP, { ruta: '/?cuentas=off&apertura=0', ancho: 390, alto: 844, antes })
  try {
    const esperar = async (c, n = 120) => {
      for (let i = 0; i < n; i++) {
        if (await app.evaluar(c).catch(() => false)) return true
        await app.esp(400)
      }
      return false
    }
    debe(await esperar("Boolean(document.querySelector('[data-primera-pantalla]'))", 240), 'abre', 'la primera pantalla abre')
    await app.esp(300)
    const primer = await app.evaluar('window.__cuadros[0] ?? null')
    debe(primer && primer.fijo > 10000 && primer.real === 0, 'sin-hueco', `en el primer cuadro ya está la imagen fija (${primer?.fijo} caracteres) y aún no el mapa de verdad (${primer?.real} trazados): nunca en blanco`)
    debe(await esperar("document.querySelectorAll('[data-mapa-primera] svg path').length >= 1 && !document.querySelector('[data-mapa-fijo]')", 60), 'sustituye', 'luego el mapa de verdad la sustituye y la imagen fija se quita')
    const texto = await app.evaluar('document.body.innerText')
    debe(!/Cargando/i.test(texto), 'sin-cargando', 'nunca «Cargando…» en esta pantalla')
    debe(/01 — Origen y destino/i.test(texto) && /1\/\d/.test(texto) && /¿De dónde sales/.test(texto) && /Unirme con un código/.test(texto), 'textos', '(V114c) «01 — Origen y destino» con su contador, el título y «Unirme con un código»')
    debe((await app.evaluar("document.querySelector('[data-trazar-ruta]').getAttribute('aria-disabled')")) === 'true', 'trazar-apagado', '[Trazar ruta] apagado sin origen ni destino')
    debe(await esperar("document.querySelectorAll('[data-pin]').length >= 2", 40), 'burbujas', 'los destinos salen como burbujas, de los datos')
    const fotos = await app.evaluar("Array.from(document.querySelectorAll('[data-pin] [data-burbuja-foto]')).map((e) => e.getAttribute('data-burbuja-foto'))")
    debe(fotos.length >= 2 && fotos.every(Boolean), 'burbujas-foto', 'cada burbuja lleva su foto')
    if (CAP) await app.captura(`${CAP}/prueba_390_01.jpg`)
    // 02: tocar «Destino» → tarjetas con foto; elegir de un toque.
    await app.evaluar("document.querySelector('[data-campo-destino]').focus()")
    await app.esp(1000)
    debe((await app.evaluar("document.querySelectorAll('[data-destino-card]').length")) >= 2, 'tarjetas', 'al tocar «Destino» suben las tarjetas con foto de nuestros destinos')
    if (CAP) await app.captura(`${CAP}/prueba_390_02.jpg`)
    await app.evaluar("document.querySelector('[data-destino-card=\"Roma\"]').click()")
    await app.esp(900)
    debe((await app.evaluar("document.querySelector('[data-campo-destino]').value")) === 'Roma', 'un-toque', 'el destino se elige de un toque')
    await app.escribir('[data-campo-origen]', 'Barcelona')
    await esperar("Boolean(document.querySelector('[data-origen-opcion]'))", 60)
    await app.evaluar("document.querySelector('[data-origen-opcion]').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }))")
    await app.esp(5200)
    debe(await app.evaluar("document.querySelector('[data-trazar-ruta]').getAttribute('aria-disabled') === 'false'"), 'trazar-activo', 'con origen y destino, [Trazar ruta] se activa')
    debe(await app.evaluar("Boolean(document.querySelector('[data-curva]')) && Boolean(document.querySelector('[data-avion]'))"), 'arco', 'sale el arco dorado con el avión')
    const titulo = (await app.evaluar("document.querySelector('[data-titulo-paso]').innerText")).replace(/\s+/g, ' ')
    debe(/Barcelona → Roma/.test(titulo), 'titulo', `el título dice «Barcelona → Roma» (${titulo})`)
    // (V102c) La fila de debajo de [Trazar ruta] se quitó: repetía el título y el tiempo ya sale en el transporte.
    debe((await app.evaluar("Boolean(document.querySelector('[data-chips-ruta], [data-tiempo-de-viaje]'))")) === false, 'sin-fila', 'debajo de [Trazar ruta] no hay fila de ruta ni de tiempo')
    if (CAP) await app.captura(`${CAP}/prueba_390_03.jpg`)
    await app.evaluar("document.querySelector('[data-trazar-ruta]').dispatchEvent(new MouseEvent('click', { bubbles: true }))")
    await esperar("/≈\\s*\\d/.test(document.querySelector('[data-transportes]')?.innerText ?? '') && /Cómo quieres llegar/.test(document.querySelector('[data-titulo-paso]')?.innerText ?? '')", 120)
    await app.esp(4300)
    const fila = await app.evaluar("(() => { const t = document.querySelector('[data-transportes]')?.innerText ?? ''; const m = /Avión[\\s\\S]*?(≈ [^\\n]+)/.exec(t); return m ? m[1].trim() : null })()")
    debe(/^≈ [\d]/.test(fila ?? ''), 'tiempo-en-transporte', `el tiempo de viaje sale en el transporte («${fila}»)`)
    const et = await app.evaluar("document.querySelector('[data-etiqueta-punto=\"origen\"]')?.innerText ?? null")
    const ed = await app.evaluar("document.querySelector('[data-etiqueta-punto=\"destino\"]')?.innerText ?? null")
    debe(et === 'Barcelona' && ed === 'Roma', 'nombre-del-origen', `en el transporte se ve «${et}» y «${ed}» en el mapa`)
    if (CAP) await app.captura(`${CAP}/prueba_390_04_transporte.jpg`)
  } finally {
    app.cerrar()
  }
}

/* ───────── 3. Sonidos en la app ───────── */
console.log('3. Abrir el pasaporte y las fichas no suena (demo de logros)')
{
  const RUTA = '/?cuentas=off&logros=on&logrosDemo=1&version=pago&apertura=0'
  const app = await abrirApp(APP, { ruta: RUTA, ancho: 390, alto: 844 })
  const imp = (p) => `(() => { const e = performance.getEntriesByType('resource').map((r) => r.name).find((n) => n.includes('${p}')); return import(e ?? '${p}') })()`
  try {
    for (let i = 0; i < 160 && !(await app.evaluar("typeof window.__momentos === 'object'").catch(() => false)); i++) await app.esp(500)
    await app.esp(2500)
    const pedidos = () => app.evaluar('(window.__sonidosPedidos ?? []).slice()')
    await app.evaluar('window.__sonidosPedidos = []; true')
    const abrir = (obj) => app.evaluar(`${imp('/src/components/logros/pantallas/useLogrosPantallas.ts')}.then((m) => { m.useLogrosPantallas.getState().abrir(${JSON.stringify(obj)}); return true })`)
    const cerrarTodo = () => app.evaluar(`${imp('/src/components/logros/pantallas/useLogrosPantallas.ts')}.then((m) => { m.useLogrosPantallas.getState().cerrarTodo(); return true })`)
    await abrir({ t: 'pasaporte' })
    await app.esp(3500)
    let p = await pedidos()
    debe(!p.includes('pasaporte_abre'), 'abrir-pasaporte', `abrir el pasaporte no suena (${JSON.stringify(p)})`)
    await cerrarTodo()
    await abrir({ t: 'mapa_plano' })
    await app.esp(3500)
    p = await pedidos()
    debe(!p.includes('mapa_pins') && !p.includes('pasaporte_abre'), 'mapa-grande', `el mapa grande del pasaporte no suena (${JSON.stringify(p)})`)
    await cerrarTodo()
    // Todas las fichas: una por cada logro, maravilla, sitio único y Dorado de la demo.
    const claves = await app.evaluar(`${imp('/src/components/logros/pantallas/todos/api.ts')}.then(async (m) => { await m.useGanados.getState().cargar(); const g = m.useGanados.getState().datos; const c = new Set((g.items ?? []).map((i) => i.clave)); for (const x of g.maravillas ?? []) if (x.clave) c.add(x.clave); for (const pa of g.sitios_unicos?.por_pais ?? []) for (const s of pa.sitios ?? []) if (s.clave) c.add(s.clave); return [...c] })`)
    let abiertas = 0
    for (const clave of claves) {
      await abrir({ t: 'ficha', clave })
      await app.esp(350)
      if (await app.evaluar("Boolean(document.querySelector('[role=dialog]'))")) abiertas++
      await cerrarTodo()
    }
    p = await pedidos()
    debe(abiertas >= 20, 'fichas-abiertas', `se abrieron ${abiertas} fichas de ${claves.length} (medallas, colecciones, viajero, exclusivos, emblemas, maravillas, sitios únicos…)`)
    debe(p.length === 0, 'fichas-sin-sonido', `abrir ${abiertas} fichas no pide ningún sonido (${JSON.stringify(p)})`)
    // «La vuelta al mundo» solo suena con km ganados (vuelta.km > 0); la demo no los tiene: se vigila en el código (sección 1).
    // Varias gemas: la pantalla REAL (planificar → animacionDeLaPantalla → estudio de Eric) elige su propio sonido; una sola, el de siempre. (La demo no desbloquea el audio, así que se mira lo que la app prepara.)
    const r = JSON.parse(await app.evaluar(`Promise.all([${imp('/src/components/logros/momentos/plan.ts')}, ${imp('/src/lib/sonidos/estudioDeEric.ts')}]).then(async ([pl, es]) => { const ctx = new OfflineAudioContext(2, 44100, 44100); const mk = (n) => Array.from({ length: n }, (_, i) => ({ tipo: 'suma', cat: 'pedazo', coleccion: 'c' + i, destino: 'roma', nombre: 'x', n: 1, total: 3, sitios: ['coliseo'] })); const r = {}; for (const n of [1, 3]) { const ps = pl.planificar(mk(n)); const p = ps.find((x) => pl.sonidoDeLaPantalla(x) === 'pedazo'); const an = p ? pl.animacionDeLaPantalla(p) : null; const e = an ? await es.prepararEstudioDeEric(ctx, an) : null; r[n] = { pantallas: ps.length, an, capas: e ? e.propios.length : null } } return JSON.stringify(r) })`))
    debe(r[3].pantallas === 1 && r[3].an === 'pedazo_varias' && r[3].capas === 2, 'varias-su-sonido', `varias gemas a la vez, en UNA pantalla, suenan con pedazo_varias y sus 2 capas bajan y se decodifican (${JSON.stringify(r[3])})`)
    debe(r[1].an === 'pedazo' && r[1].capas === 2, 'sola-igual', `una gema sola sigue con su sonido de siempre (${JSON.stringify(r[1])})`)
    if (CAP) {
      await app.evaluar("window.__momentos.lanzar('suma_varias'); true")
      await app.esp(3000)
      await app.captura(`${CAP}/prueba_varias_gemas.jpg`)
    }
  } finally {
    app.cerrar()
  }
}

/* ───────── 4. El ordenador ───────── */
console.log('4. Las dos primeras pantallas en el ordenador (1280 px)')
{
  const app = await abrirApp(APP, { ruta: '/?cuentas=off&apertura=0', ancho: 1280, alto: 800 })
  try {
    for (let i = 0; i < 160 && !(await app.evaluar("Boolean(document.querySelector('[data-primera-pantalla]'))").catch(() => false)); i++) await app.esp(500)
    await app.esp(3500)
    debe(await app.evaluar("document.querySelectorAll('[data-pin]').length >= 2 && Boolean(document.querySelector('[data-trazar-ruta]'))"), 'pc-01', 'en el ordenador también salen las burbujas y la tarjeta')
    if (CAP) await app.captura(`${CAP}/prueba_pc_01.jpg`)
    await app.evaluar("document.querySelector('[data-pin=\"Roma\"]').click()")
    await app.escribir('[data-campo-origen]', 'Barcelona')
    for (let i = 0; i < 40 && !(await app.evaluar("Boolean(document.querySelector('[data-origen-opcion]'))")); i++) await app.esp(300)
    await app.evaluar("document.querySelector('[data-origen-opcion]').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }))")
    await app.esp(5500)
    debe(await app.evaluar("Boolean(document.querySelector('[data-curva]'))"), 'pc-03', 'en el ordenador sale el arco')
    if (CAP) await app.captura(`${CAP}/prueba_pc_03.jpg`)
  } finally {
    app.cerrar()
  }
}

/* ───────── 5. Un viaje entero de Roma y otro de Lanzarote (390 px) ───────── */
for (const destino of ['Roma', 'Lanzarote']) {
  console.log(`5. Un viaje entero a ${destino}, de principio a fin (390 px)`)
  const app = await abrirApp(APP, { ruta: '/?cuentas=off&apertura=0', ancho: 390, alto: 844 })
  try {
    const r = await crearViajeEntero(app, { destino, origen: 'Barcelona', log: (t) => console.log(t), captura: CAP ? (n) => app.captura(`${CAP}/viaje_${destino}_${n}.jpg`) : null })
    for (const p of r.pasos) debe(p.ok, `viaje-${destino}`, `${destino}: ${p.n}`)
    debe(r.ok, `viaje-${destino}-entero`, `${destino}: el viaje se crea de principio a fin${r.motivo ? ` (${r.motivo})` : ''}`)
    debe(r.etiquetaOrigen === 'Barcelona', `viaje-${destino}-origen`, `${destino}: el transporte nombra el origen («${r.etiquetaOrigen}»)`)
    console.log(`   ruta: ${JSON.stringify(r.ruta)}`)
  } finally {
    app.cerrar()
  }
}

console.log(`\n${comprobaciones} comprobaciones, ${fallos.length} fallos`)
for (const f of fallos) console.log(` ✗ [${f.regla}] ${f.texto}`)
process.exit(fallos.length ? 1 : 0)

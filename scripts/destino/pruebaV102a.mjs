// La prueba de la V102a: LA PRIMERA VEZ (bienvenida con vida, las 5 preguntas con la flecha, los iconos de compañía, el buscador de país, entrar sin «Entrando…», sin que asome el Perfil y sin traductor).
//   node scripts/destino/_conCola.mjs node scripts/destino/pruebaV102a.mjs      (con el Vite ESTABLE de pruebas en 5173)
// No toca Supabase: la nube y la API son de mentira (`_v102a_baseFalsa.mjs`). Capturas en docs/dias/V102a_capturas/.
import fs from 'node:fs'
import { abrirConBaseFalsa } from './_v102a_baseFalsa.mjs'
import { abrirApp } from './_enLaApp.mjs'
import { decidirArranque, esCuentaRecienCreada } from '../../src/lib/arranquePrimeraVez.ts'
import { ICONOS_COMPANIA } from '../../src/lib/iconosCompania.ts'

let comprobaciones = 0
let fallos = 0
const debe = (cond, texto) => {
  comprobaciones++
  if (!cond) fallos++
  console.log(`${cond ? 'OK ' : 'MAL'} ${texto}`)
}
const APP = process.env.APP_URL ?? 'http://localhost:5173'
const CAP = 'docs/dias/V102a_capturas'
fs.mkdirSync(CAP, { recursive: true })
const leer = (f) => fs.readFileSync(f, 'utf8')
const J = async (a, js) => JSON.parse(await a.evaluar(`JSON.stringify(${js})`))
const hay = (sel) => `Boolean(document.querySelector(${JSON.stringify(sel)}))`
const SOLO = process.env.SOLO ? process.env.SOLO.split(',') : null
const toca = (n) => !SOLO || SOLO.includes(n)
const PERFIL = '[role="dialog"][aria-label="Perfil"]'
/** Lo que se vio antes de la primera vez que salió `meta`. */
const antesDe = (linea, meta) => {
  const i = linea.findIndex(([, q]) => q.includes(meta))
  return (i < 0 ? linea : linea.slice(0, i)).map(([, q]) => q)
}

/** Graba una captura cada 100 ms mientras se hace `accion` y hasta que se cumple `fin` (más 1,5 s). */
async function grabar(a, accion, fin) {
  const desde = Date.now()
  const fotos = []
  let seguir = true
  const bucle = (async () => {
    while (seguir && fotos.length < 150) {
      const t = Date.now() - desde
      const r = await a.cdp('Page.captureScreenshot', { format: 'jpeg', quality: 45 }).catch(() => null)
      if (r?.result?.data) fotos.push([t, r.result.data])
      await a.esp(Math.max(0, 100 - (Date.now() - desde - t)))
    }
  })()
  await accion()
  const llego = await a.hasta(fin, 60)
  await a.esp(1500)
  seguir = false
  await bucle
  return { desde, fotos, llego }
}
/** La tira de la grabación, en una sola imagen. */
async function tira(a, fotos, nombre, titulo) {
  const html = `<body style="margin:0;padding:12px;background:#222;font:12px sans-serif;color:#fff;width:1300px"><div style="padding:0 0 8px">${titulo}</div><div style="display:flex;flex-wrap:wrap;gap:6px">${fotos.map(([t, d]) => `<figure style="margin:0;width:102px"><img width="102" src="data:image/jpeg;base64,${d}"><figcaption>${t} ms</figcaption></figure>`).join('')}</div></body>`
  await a.cdp('Fetch.disable')
  await a.cdp('Emulation.setDeviceMetricsOverride', { width: 1324, height: 900, deviceScaleFactor: 1, mobile: false })
  await a.cdp('Page.navigate', { url: 'about:blank' })
  await a.esp(300)
  await a.evaluar(`document.open(); document.write(${JSON.stringify(html)}); document.close()`)
  await a.esp(900)
  const alto = await a.evaluar('document.documentElement.scrollHeight')
  const r = await a.cdp('Page.captureScreenshot', { format: 'jpeg', quality: 70, captureBeyondViewport: true, clip: { x: 0, y: 0, width: 1324, height: Math.min(alto, 4000), scale: 1 } })
  fs.writeFileSync(`${CAP}/${nombre}.jpg`, Buffer.from(r.result.data, 'base64'))
}

/** ¿Se ve entero y sin nada encima? */
const aLaVista = (sel) => `[...document.querySelectorAll(${JSON.stringify(sel)})].map((e) => { const r = e.getBoundingClientRect(); const x = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { dentro: r.top >= 0 && r.bottom <= innerHeight + 0.5 && r.left >= 0 && r.right <= innerWidth + 0.5, libre: Boolean(x && (e === x || e.contains(x))), alto: Math.round(r.height), desborda: e.scrollHeight - e.clientHeight } })`

/* ───────── 1. Lo que se lee en el código ───────── */
if (toca('codigo')) {
  console.log('1. El código')
  const cuentas = leer('src/lib/cuentas.ts')
  const todo = ['src/lib/cuentas.ts', 'src/lib/cortinaDeEntrada.ts', 'src/components/primeraVez/PrimeraVezArranque.tsx', 'src/components/cuenta/EntrarCuenta.tsx'].map(leer).join('\n')
  debe(!/['">]Entrando…/.test(todo), 'ya no existe el texto «Entrando…»')
  debe(/queryParams: \{ prompt: 'select_account' \}/.test(cuentas), 'Google enseña siempre la lista de cuentas')
  const index = leer('index.html')
  debe(/<html lang="es" translate="no" class="notranslate">/.test(index) && /<meta name="google" content="notranslate" \/>/.test(index), 'la app: lang="es", sin traductor')
  for (const f of ['public/unete/index.html', 'public/privacidad/index.html']) {
    const t = leer(f)
    const cuerpo = t.slice(t.indexOf('<body')).replace(/<style[\s\S]*?<\/style>|<script[\s\S]*?<\/script>|<!--[\s\S]*?-->/g, '').replace(/<jt-marca [^>]*>JUTRIP<\/jt-marca>/g, '').replace(/<[^>]*>/g, ' ')
    debe(/<html lang="es">/.test(t) && /<div class="logo notranslate" translate="no">/.test(t) && !cuerpo.includes('JUTRIP'), `${f}: lang="es"; el logo y cada «JUTRIP» a la vista, sin traducir`)
  }
  debe(/translate="no" class="notranslate"/.test(leer('shared/marca/logoJutrip.js')), 'el logo de letras tampoco se traduce')
  const d = { cuenta: 'cuenta', recienCreada: false, hechoAqui: false, invitacion: false, cargaHecha: false, conViajes: false, hechoEnServidor: undefined }
  debe(decidirArranque({ ...d, recienCreada: true }) === 'preguntas', 'cuenta recién creada: las preguntas sin esperar a nada')
  debe(decidirArranque(d) === 'tapar' && decidirArranque({ ...d, cargaHecha: true }) === 'tapar', 'mientras no se sabe: se tapa')
  debe(decidirArranque({ ...d, cargaHecha: true, hechoEnServidor: true }) === 'perfil' && decidirArranque({ ...d, cargaHecha: true, hechoEnServidor: false }) === 'preguntas', 'según lo que diga el servidor')
  debe(decidirArranque({ ...d, conViajes: true }) === 'nada' && decidirArranque({ ...d, conViajes: true, empezadas: true }) === 'preguntas', 'con viajes, nada nuevo; si las preguntas ya estaban en pantalla, siguen')
  debe(decidirArranque({ ...d, cargaHecha: true, hechoEnServidor: null }) === 'perfil', 'sin respuesta del servidor: el Perfil, nadie se atasca')
  debe(esCuentaRecienCreada(new Date().toISOString()) && !esCuentaRecienCreada('2026-01-01T00:00:00Z') && esCuentaRecienCreada('2026-01-01T00:00:00Z', new Date().toISOString()), 'recién creada: por la fecha de la cuenta o la del correo confirmado')
}

/* ───────── 2. Cuenta nueva con Google: sin «Entrando…», sin Perfil, las preguntas ───────── */
if (toca('google')) {
  console.log('2. Cuenta nueva con Google (390 x 844)')
  const a = await abrirConBaseFalsa(APP, { latencia: 250, google: 'nueva' })
  try {
    debe(await a.hasta(hay('[data-entrar]'), 200), 'sale la pantalla de entrar')
    await a.esp(1500)
    const logo = await J(a, `(() => { const l = document.querySelector('[data-entrar] [data-logo-jutrip]'); return { tag: l.tagName.toLowerCase(), texto: l.textContent.trim(), no: l.getAttribute('translate'), lang: document.documentElement.lang } })()`)
    debe(logo.tag === 'svg' && logo.texto === '' && logo.no === 'no' && logo.lang === 'es', `el logo de entrar es un dibujo, sin letras que traducir (${logo.tag})`)
    await a.captura(`${CAP}/390_0_entrar.jpg`)
    const navegaciones = a.base.navegaciones
    const g = await grabar(a, () => a.clic('[data-entrar-google]'), hay('[data-bienvenida-primera-vez]'))
    debe(g.llego, 'sale la bienvenida')
    const linea = await a.linea(g.desde)
    console.log('     ' + linea.map(([t, q]) => `${t} ${q}`).join(' | '))
    const antes = antesDe(linea, 'bienvenida')
    debe(!linea.some(([, q]) => q.includes('ENTRANDO')), 'nunca se lee «Entrando…»')
    debe(!antes.some((q) => /perfil|crear-viaje/.test(q)), 'ni un fotograma de Perfil ni de «Crear viaje» antes de la bienvenida')
    debe(a.base.autorizaciones.length === 1 && /prompt=select_account/.test(a.base.autorizaciones[0]), 'la ida a Google pide la lista de cuentas')
    debe(a.base.navegaciones - navegaciones === 1, `la app no se recarga después de volver de Google (navegaciones: ${a.base.navegaciones - navegaciones})`)
    const b = await J(a, `(() => { const d = document.querySelector('[data-bienvenida-primera-vez]'); return { texto: d.innerText.replace(/\\s+/g, ' '), atras: Boolean(d.querySelector('[data-atras]')), mapa: Boolean(d.querySelector('[data-mapa-bienvenida]')), saltar: /Saltar/.test(d.innerText) } })()`)
    debe(/Bienvenido a JUTRIP/.test(b.texto) && /De viajeros, para viajeros/i.test(b.texto) && /Cinco preguntas rápidas para conocerte y empezamos/.test(b.texto), 'los textos de siempre')
    debe(b.mapa && !b.atras && !b.saltar, 'con el mapa; sin flecha y sin «Saltar»')
    await a.esp(4000)
    await a.captura(`${CAP}/390_1_bienvenida.jpg`)
    const mueve = await J(a, `({ pines: getComputedStyle(document.querySelector('.bv-pin')).animationName, ruta: getComputedStyle(document.querySelector('[data-mapa-bienvenida] .bv-dash')).animationName, avion: Boolean(document.querySelector('[data-mapa-bienvenida] animateMotion')) })`)
    debe(mueve.pines === 'bvPin' && mueve.ruta === 'bvDash' && mueve.avion, 'en la bienvenida salen países, ruta y avión en movimiento')

    await a.clic('[data-empezar]')
    await a.hasta(hay('[data-pregunta="1"]'))
    await a.esp(900)
    const franja = () => J(a, `({ n: document.querySelector('[data-pregunta]').dataset.pregunta, avion: document.querySelector('[data-avion]').dataset.avion, paradas: document.querySelectorAll('[data-franja-ruta] svg[role=img] circle:not(.bv-pulso)').length, cinta: Boolean(document.querySelector('[data-cinta-monumentos]')), atras: Boolean(document.querySelector('[data-atras]')), saltar: /Saltar/.test(document.querySelector('[data-preguntas-primera-vez]').innerText), titulo: document.querySelector('[data-preguntas-primera-vez] h1').textContent })`)
    const TITULOS = ['¿Cada cuánto viajas?', '¿Con quién sueles viajar?', '¿Cuál es el viaje de tus sueños?', '¿Cuántos años tienes?', '¿En qué país vives?']
    let f = await franja()
    debe(f.titulo === TITULOS[0] && f.avion === '1' && f.paradas === 5 && f.cinta && f.atras && !f.saltar, 'pregunta 1: 5 paradas, avión en la 1, cinta, flecha y sin «Saltar»')
    await a.captura(`${CAP}/390_2_pregunta1.jpg`)
    await a.clic('[data-opcion="dos_o_tres"]')
    await a.clic('[data-continuar]')
    await a.esp(1000)
    f = await franja()
    debe(f.titulo === TITULOS[1] && f.avion === '2', 'pregunta 2: el avión avanza a la parada 2')
    const iconos = await J(a, `[...document.querySelectorAll('[data-opcion]')].map((e) => [e.dataset.opcion, e.textContent.trim(), e.querySelector('svg path').getAttribute('d')])`)
    debe(iconos.map((i) => i[1]).join('|') === 'A mi aire|En pareja|En familia|Con amigos' && iconos.every((i) => i[2] === ICONOS_COMPANIA[i[0]]), 'las 4 opciones de siempre con sus iconos nuevos (mochila, corazón, adulto con niño, copas)')
    await a.clic('[data-opcion="familia"]')
    await a.captura(`${CAP}/390_3_pregunta2.jpg`)
    // Ida y vuelta con la flecha
    await a.clic('[data-atras]')
    await a.esp(900)
    debe((await a.evaluar(`document.querySelector('[data-opcion="dos_o_tres"]')?.getAttribute('aria-pressed')`)) === 'true', 'la flecha vuelve a la 1 con lo que estaba marcado')
    await a.captura(`${CAP}/390_3b_vuelta_a_la_1.jpg`)
    await a.clic('[data-atras]')
    await a.esp(600)
    debe(await a.evaluar(hay('[data-bienvenida-primera-vez]')), 'la flecha de la 1 vuelve a la bienvenida')
    await a.clic('[data-empezar]')
    await a.esp(400)
    await a.clic('[data-continuar]')
    await a.esp(900)
    debe((await a.evaluar(`document.querySelector('[data-opcion="familia"]')?.getAttribute('aria-pressed')`)) === 'true', 'y al seguir, la 2 conserva lo marcado')
    await a.clic('[data-continuar]')
    await a.esp(1000)
    f = await franja()
    debe(f.titulo === TITULOS[2] && f.avion === '3', 'pregunta 3: el viaje de tus sueños')
    await a.captura(`${CAP}/390_4_pregunta3.jpg`)
    await a.clic('[data-continuar]') // sin contestar
    await a.esp(1000)
    f = await franja()
    debe(f.titulo === TITULOS[3] && f.avion === '4', '[Continuar] sin contestar pasa a la 4')
    await a.captura(`${CAP}/390_5_pregunta4.jpg`)
    await a.clic('[data-continuar]')
    await a.esp(1000)
    f = await franja()
    debe(f.titulo === TITULOS[4] && f.avion === '5' && !f.cinta, 'pregunta 5: el país, sin cinta de monumentos')
    const caja = (await J(a, aLaVista('[data-paises]')))[0]
    const hueco = await J(a, `Math.round(document.querySelector('[data-pais-nota]').getBoundingClientRect().top - document.querySelector('[data-paises]').getBoundingClientRect().bottom)`)
    debe(caja.dentro && caja.alto >= 340 && hueco <= 40, `la lista ocupa todo el alto hasta la nota (mide ${caja.alto} px; hasta la nota quedan ${hueco} px)`)
    await a.captura(`${CAP}/390_6_pregunta5.jpg`)
    const buscador = await a.evaluar(`document.querySelector('[data-preguntas-primera-vez] input')?.placeholder`)
    await a.rellenar('[data-preguntas-primera-vez] input', 'Mé')
    await a.esp(400)
    const salen = await J(a, `[...document.querySelectorAll('[data-pais]')].map((e) => e.dataset.pais)`)
    debe(buscador === 'Busca tu país' && salen[0] === 'MX', `«Busca tu país»: con «Mé» sale México el primero (${salen.join()})`)
    await a.captura(`${CAP}/390_7_buscador_Me.jpg`)
    await a.clic('[data-pais="MX"]')
    await a.clic('[data-continuar]')
    debe(await a.hasta(hay(PERFIL), 30), 'al acabar, el Perfil')
    await a.esp(1000)
    const g0 = a.base.guardados[0] ?? {}
    debe(a.base.guardados.length === 1 && g0.frecuencia === 'dos_o_tres' && g0.compania === 'familia' && g0.franja_edad === null && g0.sueno === null && g0.pais_vive === 'MX', `se guarda lo marcado y lo no contestado va vacío (${JSON.stringify(g0)})`)
    await tira(a, g.fotos, 'grabacion_google_cuenta_nueva', `Cuenta nueva con Google: una captura cada 100 ms desde que se toca «Continuar con Google» (cada respuesta de la nube de mentira tarda 250 ms)`)
  } finally {
    a.cerrar()
  }
}

/* ───────── 3. Cuenta nueva con el correo ───────── */
async function entrarPorCorreo(a, correo, fin) {
  await a.hasta(hay('[data-entrar]'), 200)
  await a.esp(1500)
  await a.clic('[data-entrar-email]')
  await a.hasta(hay('input[type=email]'))
  await a.rellenar('input[type=email]', correo)
  await a.clic('form button[type=submit]')
  await a.hasta(hay('[data-codigo-email]'))
  await a.rellenar('[data-codigo-email] input', '123456')
  await a.esp(200)
  return grabar(a, () => a.clic('[data-codigo-email] button[type=submit]'), fin)
}
if (toca('correo')) {
  console.log('3. Cuenta nueva con el correo y su código')
  const a = await abrirConBaseFalsa(APP, { latencia: 250 })
  try {
    const g = await entrarPorCorreo(a, 'nueva@prueba.test', hay('[data-bienvenida-primera-vez]'))
    debe(g.llego, 'sale la bienvenida')
    const linea = await a.linea(g.desde)
    console.log('     ' + linea.map(([t, q]) => `${t} ${q}`).join(' | '))
    debe(!linea.some(([, q]) => /ENTRANDO|entrando/.test(q)), 'sin «Entrando…» ni cortina de entrada')
    debe(!antesDe(linea, 'bienvenida').some((q) => /perfil|crear-viaje/.test(q)), 'ni un fotograma de Perfil ni de «Crear viaje» antes de la bienvenida')
    debe(!linea.some(([, q]) => /perfil/.test(q)), 'y el Perfil no asoma después')
    await tira(a, g.fotos, 'grabacion_correo_cuenta_nueva', 'Cuenta nueva con el correo: una captura cada 100 ms desde que se manda el código')
  } finally {
    a.cerrar()
  }
}

/* ───────── 4. Cuentas de antes: directas al Perfil ───────── */
if (toca('viejas')) {
  console.log('4. Cuenta de antes (ya contestó), con Google y con el correo')
  let a = await abrirConBaseFalsa(APP, { latencia: 250, google: 'vieja', hecho: true })
  try {
    await a.hasta(hay('[data-entrar]'), 200)
    await a.esp(1500)
    const g = await grabar(a, () => a.clic('[data-entrar-google]'), hay(PERFIL))
    const linea = await a.linea(g.desde)
    console.log('     ' + linea.map(([t, q]) => `${t} ${q}`).join(' | '))
    debe(g.llego && !linea.some(([, q]) => /bienvenida|preguntas|crear-viaje|ENTRANDO/.test(q)), 'directa al Perfil, sin bienvenida, sin «Crear viaje» y sin «Entrando…»')

    // Cerrar sesión de verdad, aunque el servidor no conteste.
    console.log('5. Cerrar sesión')
    a.base.sinRedAlSalir = true
    await a.evaluar(`import('/src/lib/cuentas.ts').then((m) => { void m.cerrarSesion() })`)
    await a.esp(2000)
    await a.hasta(hay('[data-entrar]'), 120)
    await a.esp(2500)
    const quedan = await J(a, `Object.keys(localStorage).filter((k) => /^sb-.*-auth-token|trazo:cuenta:respaldo/.test(k)).map((k) => [k, (JSON.parse(localStorage.getItem(k)) || {}).user?.is_anonymous])`)
    debe(await a.evaluar(hay('[data-entrar]')), 'tras cerrar sesión sale la pantalla de entrar')
    debe(quedan.every(([, anonima]) => anonima === true), `en el móvil no queda nada de la cuenta que vuelva a entrar solo (${JSON.stringify(quedan)})`)
  } finally {
    a.cerrar()
  }
  a = await abrirConBaseFalsa(APP, { latencia: 250, hecho: true })
  try {
    const g = await entrarPorCorreo(a, 'vieja@prueba.test', `Boolean(document.elementFromPoint(innerWidth / 2, innerHeight / 2)?.closest(${JSON.stringify(PERFIL)}))`)
    const linea = await a.linea(g.desde)
    console.log('     ' + linea.map(([t, q]) => `${t} ${q}`).join(' | '))
    debe(g.llego && !linea.some(([, q]) => /bienvenida|preguntas|crear-viaje|ENTRANDO/.test(q)), 'con el correo: tapada hasta el Perfil, sin bienvenida y sin «Entrando…»')
    const i = linea.findIndex(([, q]) => q.includes('entrando'))
    const iPerfil = linea.findIndex(([, q]) => q.includes('perfil'))
    debe(i >= 0 && iPerfil > i, 'la cortina tapa mientras la app se recarga con la cuenta: no se ve el Perfil con lo de antes')
  } finally {
    a.cerrar()
  }
}

/* ───────── 6. Móviles de 360 px: todo a la vista ───────── */
if (toca('360')) {
  for (const [ancho, alto] of [[360, 740], [360, 640]]) {
    console.log(`6. ${ancho} x ${alto}: respuestas y [Continuar] a la vista`)
    const a = await abrirConBaseFalsa(APP, { ancho, alto, google: 'nueva' })
    const sufijo = alto === 740 ? '360' : '360x640'
    try {
      await a.hasta(hay('[data-entrar]'), 200)
      await a.esp(800)
      await a.clic('[data-entrar-google]')
      await a.hasta(hay('[data-bienvenida-primera-vez]'), 60)
      await a.esp(3500)
      await a.captura(`${CAP}/${sufijo}_1_bienvenida.jpg`)
      const e = (await J(a, aLaVista('[data-empezar]')))[0]
      debe(e.dentro && e.libre, 'bienvenida: [Empezar] a la vista')
      await a.clic('[data-empezar]')
      for (let n = 1; n <= 5; n++) {
        await a.hasta(hay(`[data-pregunta="${n}"]`))
        await a.esp(1100)
        const c = (await J(a, aLaVista('[data-continuar]')))[0]
        const opciones = await J(a, aLaVista(n === 3 ? '[data-preguntas-primera-vez] input' : n === 5 ? '[data-preguntas-primera-vez] input, [data-paises]' : '[data-opcion]'))
        debe(c.dentro && c.libre && opciones.length > 0 && opciones.every((o) => o.dentro && o.libre && (n === 5 || o.desborda <= 1)), `pregunta ${n}: [Continuar] y las ${opciones.length} respuestas enteras sin bajar${n === 5 ? ` (lista de ${opciones[opciones.length - 1].alto} px)` : ''}`)
        await a.captura(`${CAP}/${sufijo}_${n + 1}_pregunta${n}.jpg`)
        if (n < 5) await a.clic('[data-continuar]')
      }
      await a.clic('[data-atras]')
      await a.esp(900)
      await a.captura(`${CAP}/${sufijo}_7_vuelta_a_la_4.jpg`)
      debe(await a.evaluar(hay('[data-pregunta="4"]')), 'la flecha vuelve de la 5 a la 4')
    } finally {
      a.cerrar()
    }
  }
}

/* ───────── 7. Reducir movimiento ───────── */
if (toca('quieto')) {
  console.log('7. Con «reducir movimiento»: avión y cinta quietos')
  const a = await abrirConBaseFalsa(APP, { reducirMovimiento: true })
  try {
    await a.hasta(hay('[data-entrar]'), 200)
    await a.esp(800)
    await a.clic('[data-entrar-google]')
    await a.hasta(hay('[data-bienvenida-primera-vez]'), 60)
    const b = await J(a, `({ pin: getComputedStyle(document.querySelector('.bv-pin')).animationName, ruta: getComputedStyle(document.querySelector('[data-mapa-bienvenida] .bv-dash')).animationName, avion: Boolean(document.querySelector('[data-mapa-bienvenida] animateMotion')) })`)
    debe(b.pin === 'none' && b.ruta === 'none' && !b.avion, `bienvenida quieta (${JSON.stringify(b)})`)
    await a.clic('[data-empezar]')
    await a.hasta(hay('[data-pregunta="1"]'))
    const q = await J(a, `[...document.querySelectorAll('.bv-cinta,.bv-flota,.bv-nube,.bv-pulso,[data-franja-ruta] .bv-dash')].map((e) => getComputedStyle(e).animationName).concat(getComputedStyle(document.querySelector('.bv-avion')).transitionProperty === 'none' || getComputedStyle(document.querySelector('.bv-avion')).transitionDuration === '0s' ? 'none' : 'transicion')`)
    debe(q.length >= 7 && q.every((x) => x === 'none'), `pregunta: avión, cinta y nubes quietos (${q.length} piezas)`)
  } finally {
    a.cerrar()
  }
}

/* ───────── 8. Crear viaje: las siluetas de siempre y las copas ───────── */
if (toca('crear')) {
  console.log('8. «Crear viaje»: las siluetas de siempre; en «Con amigos», las copas (V103c)')
  const a = await abrirApp(APP, { ruta: '/?cuentas=off&apertura=0' })
  try {
    // La pantalla de «quién viaja» solo se monta al llegar a ella: aquí se monta la pieza de verdad (con el mismo React de la app) en una capa encima.
    await a.evaluar(`(async () => {
      const url = (n) => performance.getEntriesByType('resource').map((e) => e.name).find((u) => u.includes('/.vite/deps/' + n + '.js'))
      const React = (await import(url('react'))).default
      const Dom = await import(url('react-dom_client'))
      const { StepCompanion } = await import('/src/components/trazo/StepCompanion.tsx')
      const caja = document.createElement('div')
      caja.id = 'banco-compania'
      Object.assign(caja.style, { position: 'fixed', inset: '0', zIndex: '9999', background: '#F5EFE4', display: 'flex', flexDirection: 'column', padding: '60px 20px 24px' })
      document.body.appendChild(caja)
      ;(Dom.createRoot ?? Dom.default.createRoot)(caja).render(React.createElement(StepCompanion, { answers: { companion: 'couple' }, onChange() {}, onChangeVehicle() {}, onNext() {} }))
    })()`)
    await a.esp(1500)
    const v = await J(a, `[...document.querySelectorAll('#banco-compania button')].filter((b) => /A mi aire|En pareja|Con amigos|En familia/.test(b.textContent)).map((b) => [b.textContent.trim(), b.firstElementChild.querySelectorAll('svg path').length, b.firstElementChild.firstElementChild.children.length, Array.from(b.firstElementChild.querySelectorAll('svg path')).map((p) => p.getAttribute('d')).join('')])`)
    // (V103c, Eric) Lo de la V102a se deshizo en este formulario: siluetas en tres opciones y las copas solo en «Con amigos».
    debe(v.length === 4 && v[0][1] === 0 && v[0][2] === 1 && v[1][2] === 2 && v[3][2] === 4 && v[2][3] === ICONOS_COMPANIA.amigos, `crear viaje: 1, 2 y 4 siluetas, y las dos copas en «Con amigos» (${v.map((x) => x[0]).join(' · ')})`)
    await a.captura(`${CAP}/390_crear_viaje_iconos.jpg`)
  } finally {
    a.cerrar()
  }
}

console.log(`\nPrueba V102a: ${comprobaciones} comprobaciones · ${fallos} fallos`)
process.exit(fallos ? 1 : 0)

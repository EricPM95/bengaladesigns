// V124c: la ficha de una parada con UN SOLO FONDO, y toda entrada con su bloque completo (foto, «desde N €», botón).
//   APP_URL=http://localhost:5199 node scripts/destino/_conCola.mjs node scripts/destino/pruebaV124c.mjs
//   1) sin navegador: a dónde lleva el botón de cada entrada de todos los destinos y la tarjeta de la ficha.
//   2) con navegador (Roma y Lanzarote, «nuestra ruta» y «la hago yo»): las cuatro pestañas sin cajas de otro color, las pestañas sin franja y las tarjetas de «Entradas».
// Las fichas se abren sin la API de reservas (el caso de las entradas sin datos). Nada toca Supabase.
import fs from 'node:fs'
import { abrirViaje, R } from './_montajeV84.mjs'

let comprobaciones = 0
const fallos = []
const debe = (cond, regla, texto) => {
  comprobaciones++
  if (!cond) {
    fallos.push(texto)
    console.log(`  FALLO [${regla}] ${texto}`)
  }
}
const leer = (f) => fs.readFileSync(f, 'utf8')
const CAP = 'docs/dias/V124c_capturas'
fs.mkdirSync(CAP, { recursive: true })

console.log('1. El código y los datos')
const sheet = leer('src/components/route/dayDetail/StopDetailSheet.tsx')
debe(!sheet.includes('#EDDFC4') && !sheet.includes('#EFE3CC'), 'fondo', 'la ficha ya no pinta el crema tostado')
debe(!leer('src/components/route/dayDetail/FichaPiezas.tsx').includes('rgba(246,239,224'), 'fondo', 'las pestañas ya no llevan su franja')
const enlace = leer('src/lib/entradaEnlace.ts')
debe(/buildActivitySearchUrl\(`\$\{sitio \?\? entrada\.nombre\} \$\{destino\}`\)/.test(enlace) && !enlace.includes('return null'), 'boton', 'toda entrada tiene a dónde ir; sin página ni web oficial, la búsqueda del sitio')
debe(leer('src/components/route/reservas/EntradaDeLaFicha.tsx').includes('c?.fotos.principal?.url ?? fotoDelSitio'), 'foto', 'sin foto de la actividad, la del sitio')

const LISTAR = `(() => {
  const p = document.querySelector('[data-ficha-panel]'); const c = p.querySelector('[data-ficha-cuerpo]')
  const cs = (x) => getComputedStyle(x)
  const claro = (x) => cs(x).backgroundColor
  const raras = []
  for (const x of c.querySelectorAll('*')) {
    const r = x.getBoundingClientRect()
    // Cajas grandes (una franja o un bloque): a lo ancho de media ficha o más.
    if (r.width < 200 || r.height < 36) continue
    if (x.closest('[data-billete-marmol], [data-ficha-seccion="entrada-del-grupo"], button, a, [data-horario-caja], [data-horario-nota], [data-entrada-detalle], [data-ficha-seccion="free-tour-veras"]')) continue
    const s = cs(x)
    const fondo = s.backgroundColor
    const transparente = fondo === 'rgba(0, 0, 0, 0)'
    const blanco = /rgba?\\(25[0-5], 25[0-5], (2[3-5][0-9])/.test(fondo)
    if ((!transparente && !blanco) || (s.backgroundImage !== 'none' && !/url\\(/.test(s.backgroundImage))) raras.push((x.getAttribute('data-ficha-seccion') || x.tagName) + ' ' + fondo + ' ' + s.backgroundImage.slice(0, 60))
  }
  return { raras: [...new Set(raras)].slice(0, 8), cuerpo: cs(c).backgroundImage + ' ' + claro(c), pestanas: claro(p.querySelector('[data-ficha-pestanas]')), tarjetas: [...c.querySelectorAll('[data-ficha-seccion], [data-entrada-ficha]')].length, sobra: p.scrollWidth - p.clientWidth }
})()`

const SIN_LOGROS = '/?cuentas=off&logros=off&apertura=0&hoy2=on&version=pago&civitatis=off'
async function ficha(lanza, aMano, paradas, { rutaApp = SIN_LOGROS, etiqueta = '', tabs = ['Resumen', 'Entradas', 'Tips', 'Logros'], reservada = false } = {}) {
  const NOM = `${lanza ? 'lanza' : 'roma'}${aMano ? '-a-mano' : ''}${etiqueta}`
  console.log(`2. En la app · ${NOM}`)
  const { a, ev } = await abrirViaje(lanza, { rutaApp })
  try {
    if (aMano) await ev(`${R}.setState((q) => ({ route: { ...q.route, days: q.route.days.map((z) => ({ ...z, dayType: 'manual' })) } }))`)
    for (const [clave, sitio, espera] of paradas) {
      // Los logros de prueba de este sitio, en la MISMA copia del módulo que usa la app.
      if (etiqueta.includes('logros')) await a.evaluar(`(async () => { const fuente = await (await fetch('/src/components/logros/ficha/PestanaLogros.tsx')).text(); const m = await import(/from\\s+["']([^"']*\\/momentos\\/api\\.ts[^"']*)["']/.exec(fuente)[1]); const nombre = ${JSON.stringify(sitio)}
        const col = (id, n) => ({ id, grupo: 'destino', orden: n, nombre: n === 1 ? 'Imprescindibles' : 'Miradores', n: 1, total: 3, completa: false, en_tu_ruta: true, nuevo_hoy: false, al_completar: null, sitios: [{ sitio: id + '-a', visto: false, nombre, en_ruta: true }, { sitio: id + '-b', visto: true, nombre: 'Otro sitio B', en_ruta: true }, { sitio: id + '-c', visto: false, nombre: 'Otro sitio C', en_ruta: true }] })
        m.datosDePrueba.estado = { ok: true, destino: ${JSON.stringify(lanza ? 'lanzarote' : 'roma')}, ciudad: ${JSON.stringify(lanza ? 'Lanzarote' : 'Roma')}, sellos: [], secretos: { total: 0, encontrados: 0, texto: '', encontrados_lista: [] }, pendiente: { sorpresas: 0, pedazos: 0, dias_para_reclamar: null, texto: null }, puntito: false, con_tu_ruta_puedes_completar: null, viaje: { id: 'v124c', inicio: '2026-10-17', fin: '2026-10-20', hoy: '2026-10-17' }, colecciones: [col(${JSON.stringify(lanza ? 'lanzarote' : 'roma')} + '_imprescindibles', 1), col('otra', 2)] }; return true })()`)
      // La parada de prueba: se pone el nombre del sitio a la primera parada normal del primer día.
      await a.evaluar(`(async () => {
        const s = ${R}.getState(); let hecho = false
        const days = s.route.days.map((d, i) => ({ ...d, stops: d.stops.map((x) => { if (hecho || x.isArrival || x.isBreak || x.isFreeTour || x.isFreeTime || x.passThrough) return x; hecho = true; return { ...x, name: ${JSON.stringify(sitio)}, fullName: ${JSON.stringify(sitio)}, photoUrl: undefined, reservedId: undefined } }) }))
        ;${R}.setState({ route: { ...s.route, days } }); s.setActiveDayId(days[0].id); s.setMode('days'); return hecho
      })()`)
      // Con la entrada ya guardada: el billete «TU ENTRADA» y debajo «Otras formas de visitarlo» (la captura 03 de Eric).
      if (reservada) await a.evaluar(`(async () => { const st = ${R}; const bk = await import('/src/lib/bookings.ts'); const r = st.getState().route; st.getState().addReservation({ id: 'res-v124c', kind: 'entrada', refId: ${JSON.stringify(sitio)}, name: ${JSON.stringify(sitio)}, placeNames: [${JSON.stringify(sitio)}], dateIso: bk.dateOfDay(r, r.days[0]), dayNumber: null, time: '09:15', paraQuien: null }, null, null); st.getState().setMode('days'); return true })()`)
      await a.esp(2000)
      await a.evaluar(`(() => { const t = Array.from(document.querySelectorAll('span.font-display')).find((x) => x.textContent.startsWith(${JSON.stringify(sitio)})); t?.scrollIntoView({ block: 'center' }); t?.click(); return Boolean(t) })()`)
      let abierta = false
      for (let i = 0; i < 40 && !abierta; i++) {
        await a.esp(500)
        abierta = await a.evaluar("Boolean(document.querySelector('[data-ficha-panel] [data-ficha-pestanas]'))")
      }
      debe(abierta, clave, `${NOM}: se abre la ficha de ${sitio}`)
      if (!abierta) continue
      await a.esp(2500)
      if (etiqueta.includes('logros')) debe(await a.evaluar("[...document.querySelectorAll('[data-ficha-pestanas] button')].some((x) => x.textContent.startsWith('Logros'))"), clave, `${NOM} ${sitio}: hay pestaña Logros`)
      for (const tab of tabs) {
        const hay = await a.evaluar(`(() => { const b = [...document.querySelectorAll('[data-ficha-pestanas] button')].find((x) => x.textContent.startsWith('${tab}')); b?.click(); return Boolean(b) })()`)
        if (!hay) continue
        await a.esp(1200)
        const m = await a.evaluar(LISTAR)
        debe(m.cuerpo === 'none rgba(0, 0, 0, 0)' && m.pestanas === 'rgba(0, 0, 0, 0)', clave, `${NOM} ${sitio} › ${tab}: un solo fondo (cuerpo ${m.cuerpo}; pestañas ${m.pestanas})`)
        debe(m.raras.length === 0, clave, `${NOM} ${sitio} › ${tab}: sin cajas de otro color (${m.raras.join(' / ')})`)
        debe(m.sobra <= 0, clave, `${NOM} ${sitio} › ${tab}: nada se sale a lo ancho`)
        // Con las pestañas pegadas arriba, detrás va el mismo fondo, en el mismo sitio que el de la ficha.
        const pegada = await a.evaluar(`(async () => { const c = document.querySelector('[data-ficha-pestanas]'); const l = c.closest('.overflow-y-auto'); l.scrollTop += c.getBoundingClientRect().top - l.getBoundingClientRect().top; await new Promise((r) => setTimeout(r, 500)); const f = c.querySelector('[data-fondo-de-pestanas] > span'); const p = document.querySelector('[data-ficha-panel]').getBoundingClientRect(); const r = f?.getBoundingClientRect(); return { arriba: c.getBoundingClientRect().top - l.getBoundingClientRect().top, hay: Boolean(f), igual: r ? Math.abs(r.left - p.left) < 1 && Math.abs(r.top - p.top) < 1 && Math.abs(r.width - p.width) < 1 && Math.abs(r.height - p.height) < 1 : false } })()`)
        debe(pegada.arriba > 0.5 ? !pegada.hay : pegada.hay && pegada.igual, clave, `${NOM} ${sitio} › ${tab}: pestañas pegadas con el fondo de la ficha en su sitio (${JSON.stringify(pegada)})`)
        if (tab === 'Entradas' || tab === 'Logros' || (clave === 'vaticanos' && tab !== 'Resumen')) await a.captura(`${CAP}/${NOM}_${clave}_${tab.toLowerCase()}_arriba.jpg`)
        await a.evaluar("(() => { document.querySelector('[data-ficha-pestanas]').closest('.overflow-y-auto').scrollTop = 0; return true })()")
        await a.esp(400)
        if (tab === 'Resumen') await a.captura(`${CAP}/${NOM}_${clave}_resumen.jpg`)
        if (reservada) debe(await a.evaluar("Boolean(document.querySelector('[data-ficha-cuerpo] [data-billete-marmol]'))"), clave, `${NOM} ${sitio}: se ve el billete «TU ENTRADA»`)
        if (tab !== 'Entradas' || !espera) continue
        const c = await a.evaluar(`JSON.stringify([...document.querySelectorAll('[data-ficha-cuerpo] [data-entrada-ficha]')].map((e) => ({ nombre: e.dataset.entradaFicha, foto: Boolean(e.querySelector('[data-entrada-foto] img')), texto: e.innerText.replace(/\\s+/g, ' ') })))`)
        const cerradas = JSON.parse(c)
        debe(cerradas.length > 0 && cerradas.every((x) => x.foto && /desde \d/.test(x.texto)), clave, `${NOM} ${sitio}: cada entrada con su foto y «desde N €» (${c})`)
        await a.evaluar("(() => { window.__abiertas = []; window.open = (u) => { window.__abiertas.push(u); return null }; document.querySelector('[data-ficha-cuerpo] [data-entrada-tarjeta]').click(); return true })()")
        await a.esp(900)
        const boton = await a.evaluar("(() => { const e = document.querySelector('[data-ficha-cuerpo] [data-entrada-ficha]'); const b = e.querySelector('[data-ver-horas-y-reservar]'); b?.scrollIntoView({ block: 'center' }); const foto = Boolean(e.querySelector('[data-entrada-foto-grande] img')); b?.click(); return { texto: b?.innerText.trim() ?? null, foto, url: window.__abiertas[0] ?? '' } })()")
        debe(boton.foto && boton.texto === espera.boton && espera.url.test(boton.url), clave, `${NOM} ${sitio}: abierta, foto grande y [${espera.boton}] (${JSON.stringify(boton)})`)
        await a.esp(500)
        await a.captura(`${CAP}/${NOM}_${clave}_entrada_abierta.jpg`)
        await a.evaluar("(() => { document.querySelector('[data-ficha-cuerpo] [data-entrada-tarjeta]')?.click(); return true })()")
      }
      await a.evaluar("(() => { (document.querySelector('[data-cierra=\"ficha\"], button[aria-label=\"Volver\"]') ?? document.querySelector('button[aria-label=\"Cerrar\"]'))?.click(); return true })()")
      await a.esp(900)
    }
  } finally {
    a.cerrar()
  }
}

const CIVI = (trozo) => new RegExp(`civitatis\\.com/es/.*${trozo}.*aid=5206`)
const BOTON = 'Ver horas y reservar'
const ROMA = [
  ['caracalla', 'Termas de Caracalla', { boton: BOTON, url: CIVI('entradas-termas-caracalla') }],
  ['domus', 'Domus Aurea', { boton: BOTON, url: CIVI('buscar\\?q=Domus') }],
  ['vaticanos', 'Museos Vaticanos y Capilla Sixtina', { boton: BOTON, url: CIVI('museos-vaticanos') }],
]
const LANZA = [
  ['fundacion', 'Fundación César Manrique', { boton: BOTON, url: CIVI('') }],
  ['cactus', 'Jardín de Cactus', { boton: 'Comprar en la web oficial', url: /cactlanzarote|centrosturisticos/ }],
]
for (const aMano of [false, true]) {
  await ficha(false, aMano, aMano ? ROMA.slice(0, 2) : ROMA)
  await ficha(true, aMano, LANZA)
}
// La pestaña «Logros», con los logros de la demo, con y sin pase.
const CON_LOGROS = (version) => `/?cuentas=off&logros=on&logrosDemo=1&apertura=0&hoy2=on&version=${version}&civitatis=off`
for (const version of ['pago', 'gratis']) {
  await ficha(false, false, [['vaticanos', 'Museos Vaticanos y Capilla Sixtina']], { rutaApp: CON_LOGROS(version), etiqueta: `-logros-${version}`, tabs: ['Logros'] })
  await ficha(true, false, [['timanfaya', 'Montañas del Fuego (Timanfaya)']], { rutaApp: CON_LOGROS(version), etiqueta: `-logros-${version}`, tabs: ['Logros'] })
}
// Con la entrada guardada (el billete sobre el fondo de la ficha).
await ficha(false, false, [['vaticanos', 'Museos Vaticanos y Capilla Sixtina']], { rutaApp: SIN_LOGROS.replace('version=pago', 'version=gratis'), etiqueta: '-reservada', tabs: ['Entradas'], reservada: true })

console.log(`\nPrueba V124c: ${comprobaciones} comprobaciones · ${fallos.length} fallos`)
process.exit(fallos.length ? 1 : 0)

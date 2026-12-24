// (V118b) «Hay un destino nuevo» ya no sale sola (y a quien pidió «Avísame» le llega campana, correo y notificación); la ventana de la ubicación; el resumen del viaje en UN solo orden y sin el aviso de la ubicación;
// y la película de la maravilla ENTERA en los resúmenes. Sin Supabase (cuenta y datos de mentira).
//   APP_URL=http://localhost:5173 node scripts/destino/pruebaV118b.mjs      (CAPTURAS=<carpeta> deja capturas; PARTES=puras,ventana,resumen; CASOS=roma,lanza-a-mano)
import fs from 'node:fs'
import { abrirViaje, R } from './_montajeV84.mjs'
import { abrirResumen } from './_datosV84.mjs'
import { diaLlenoRoma } from './_datosV110c.mjs'
import { crearServicioDestinos } from '../../server/panel/destinos.js'

let fallos = 0
let hechas = 0
const debe = (ok, que) => {
  hechas++
  if (!ok) fallos++
  console.log(`  ${ok ? 'bien' : 'MAL '} ${String(que).slice(0, 320)}`)
}
const CAPTURAS = process.env.CAPTURAS
const PARTES = (process.env.PARTES ?? 'puras,ventana,resumen').split(',')
const leer = (f) => fs.readFileSync(f, 'utf8')

async function puras() {
  console.log('1. El código y «Avísame» (sin navegador)')
  debe(!/comprobarDestinosNuevos/.test(leer('src/components/logros/momentos/MomentosHost.tsx')), '§1 nada llama ya a la ventana «Hay un destino nuevo»')
  debe(!/Los logros se ganan estando allí|AVISO_DE_UBICACION/.test(leer('src/components/logros/momentos/CuerpoDeResumen.tsx')), '§3 el resumen ya no lleva el aviso de la ubicación')

  const campanas = new Map()
  const correos = []
  let pushes = 0
  const llamadas = []
  const pedidos = [
    { datos: { destino: 'Lanzarote' }, user_id: 'ana' },
    { datos: { destino: ' lanzarote ' }, user_id: 'ana' },
    { datos: { destino: 'Lanzarote' }, user_id: 'bea' },
    { datos: { destino: 'Oporto' }, user_id: 'carla' },
  ]
  campanas.set('ana|destino:lanzarote', 0) // no: ana aún no tiene campana
  campanas.clear()
  campanas.set('bea|destino:lanzarote', 'ya') // bea ya estaba avisada (pulsó también [Avísame])
  const cadena = { select: () => cadena, eq: () => cadena, neq: () => cadena, limit: async () => ({ data: pedidos, error: null }) }
  const admin = {
    from: () => cadena,
    rpc: async (n, a) => {
      llamadas.push(n)
      if (n === 'panel_destino_ya_disponible') return { data: { campana: 1, ya_avisados: 0, correos: [{ id: 'x', email: 'bea@x.es' }], quedan: 0 }, error: null }
      if (n === 'crear_aviso') {
        const k = `${a.p_uid}|${a.p_clave}`
        if (campanas.has(k)) return { data: false, error: null }
        campanas.set(k, a.p_payload.texto)
        return { data: true, error: null }
      }
      return { data: {}, error: null }
    },
    auth: { admin: { getUserById: async (id) => ({ data: { user: { email: `${id}@x.es` } } }) } },
  }
  const correo = { activo: true, enviar: async (m) => (correos.push(m.para), { enviado: true }) }
  const s = crearServicioDestinos({ admin, correo, proximamente: async () => [], lanzados: () => [{ clave: 'lanzarote', nombre: 'Lanzarote', iso: 'es' }], env: {}, enviarPush: async () => { pushes++ } })
  const r = await s.yaDisponible({ destino: 'Lanzarote' })
  debe(r.estado === 200 && r.cuerpo.campana === 2 && r.cuerpo.correos === 2, `§1 campana y correo a [Avísame] y a «Cuéntanos» con avísame, sin repetir (${JSON.stringify(r.cuerpo)})`)
  debe(correos.sort().join() === 'ana@x.es,bea@x.es' && !campanas.has('carla|destino:lanzarote'), `§1 solo a quien lo pidió (${correos})`)
  debe(pushes === 1, '§1 la notificación al móvil se manda al momento')
  debe(!llamadas.includes('panel_sueno_avisar'), '§1 ya no avisa a quien solo lo soñaba')
}

/* ───────── La ventana de la ubicación ───────── */
// El móvil de mentira: `__perm` (lo que dice el navegador) y `__geo`: 'si' concede, 'no' la persona dice que no (tarda), 'bloqueada' contesta al instante.
const MOVIL = `window.__conVentanaDeUbicacion = true; Object.defineProperty(navigator,'geolocation',{value:{getCurrentPosition(ok,no){const g=window.__geo;if(g==='si'){setTimeout(()=>ok({coords:{latitude:41.9,longitude:12.5,accuracy:10}}),200)}else if(g==='no'){setTimeout(()=>no&&no({code:1}),1200)}else if(no){no({code:1})}},watchPosition(){return 1},clearWatch(){}},configurable:true});`
const NOTA = { season: 'carnaval', icon: 'lanzarote_carnaval', title: 'Fecha especial', text: 'Una fecha especial de prueba.' }
const CIERRE = (ida) => ({ id: 'c1', dayNumber: 1, dateIso: ida, icon: 'cierre', title: 't', tag: 'x', texts: ['Cierran.'], hecho: 'Movido.', kind: 'auto', cierran: ['Sitio A'], campana: 'c', cierre: { sitios: [{ nombre: 'Sitio A', estado: 'movido', a: ida }], motivo: 'semanal', dia_semana: 1 } })

async function ventana(lanza, aMano) {
  const NOM = `${lanza ? 'lanza' : 'roma'}${aMano ? '-a-mano' : ''}`
  console.log(`2. La ventana de la ubicación · ${NOM}`)
  const { a, ev, montar } = await abrirViaje(lanza, { antes: MOVIL })
  const mas = (iso, d) => new Date(Date.parse(`${iso}T12:00:00Z`) + d * 86400000).toISOString().slice(0, 10)
  const IDA = await ev(`${R}.getState().route.answers.dateRange.start`)
  const esta = () => ev("document.querySelector('[data-ventana-ubicacion]')?.getAttribute('data-ventana-ubicacion') ?? null")
  const clic = (s) => ev(`(() => { const e = document.querySelector(${JSON.stringify(s)}); if (!e) return false; e.click(); return true })()`)
  const espera = async (v = true, seg = 9) => {
    for (let i = 0; i < seg * 4; i++) {
      if (Boolean(await esta()) === v) return true
      await a.esp(250)
    }
    return false
  }
  // Lejos del viaje (nada toca), se prepara el móvil y después se pone el día.
  const poner = async ({ d, perm = 'prompt', geo = 'si', ya = false, apagados = false, limpiar = true, especial = false, cierres = false, pase = null, modo = 'route' }) => {
    await clic('[data-ubicacion-ahora-no]')
    await ev(`(async () => {
      const st = ${R}
      st.getState().setDevSimulatedTodayIso('${mas(IDA, -40)}')
      await new Promise((r) => setTimeout(r, 300))
      ${limpiar ? "Object.keys(localStorage).filter((k) => k.startsWith('jutrip:ubicacion') || k.startsWith('jutrip:avisos-ubicacion') || k.startsWith('trazo:regalo')).forEach((k) => localStorage.removeItem(k))" : ''}
      ${ya ? "localStorage.setItem('jutrip:ubicacion:concedida', '1')" : ''}
      ${apagados ? "localStorage.setItem('jutrip:avisos-ubicacion:apagados', '1')" : ''}
      window.__perm = '${perm}'; window.__geo = '${geo}'
      const r = structuredClone(JSON.parse(window.__base))
      r.seasonNote = ${especial ? JSON.stringify(NOTA) : 'null'}; r.seasonNoteDismissed = false
      r.dateNotices = ${cierres ? JSON.stringify([CIERRE(IDA)]) : '[]'}; r.dateNoticesSeenKey = null
      ${aMano ? "r.planMode = 'manual'; r.days = r.days.map((z) => ({ ...z, dayType: 'manual' }))" : ''}
      window.__pruebaDelPase = ${pase ? pase : '{ cobro: true, conPase: true, puede: true, pruebaGastada: false, sabido: true }'}; window.dispatchEvent(new Event('trazo:pase-guardado'))
      st.setState({ route: r, screen: 'route', mode: '${modo}' })
      st.getState().setDevSimulatedTodayIso('${mas(IDA, d)}')
      return true })()`)
  }
  try {
    for (const [ancho, alto] of NOM.startsWith('roma') && !aMano ? [[390, 844], [360, 640]] : [[390, 844]]) {
      await a.cdp('Emulation.setDeviceMetricsOverride', { width: ancho, height: alto, deviceScaleFactor: 1, mobile: true })
      await poner({ d: -5 })
      debe(await espera(true), `${NOM} ${ancho}: a 5 días sale la ventana`)
      await a.esp(700)
      const w = JSON.parse(await ev(`JSON.stringify((() => { const v = document.querySelector('[data-ventana-ubicacion]'); const p = v.querySelector('.trazo-notice-panel'); return { texto: p.innerText.replace(/\\n+/g, ' | '), oros: [...v.querySelectorAll('button')].filter((b) => /243, 226, 176/.test(getComputedStyle(b).backgroundImage)).length, aros: v.querySelectorAll('.ubicacion-aro').length, cabe: p.scrollHeight <= p.clientHeight + 1 && p.getBoundingClientRect().right <= innerWidth } })())`))
      debe(w.texto === 'Tu viaje, en su sitio | En JUTRIP te recomendamos activar tu ubicación para guiarte mejor en tu ruta, guardar tus fotos en su sitio y vivir tu viaje al completo. | Activar ubicación | Ahora no', `textos exactos (${w.texto})`)
      debe(w.oros === 1 && w.aros === 2 && w.cabe, `un solo dorado, el símbolo late y cabe (${JSON.stringify(w)})`)
      if (CAPTURAS) await a.captura(`${CAPTURAS}/${NOM}_${ancho}_A.jpg`, 80)
      await clic('[data-ubicacion-ahora-no]')
      debe(await espera(false, 3), '«Ahora no» la cierra')
    }
    await a.cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true })
    await poner({ d: -5, limpiar: false })
    debe(!(await espera(true, 6)), 'una sola vez por viaje')
    for (const [d, sale] of [[-11, false], [-10, true], [0, true], [1, false]]) {
      await poner({ d })
      debe((await espera(true, sale ? 9 : 5)) === sale, `a ${d} días: ${sale ? 'sale' : 'no sale'}`)
    }
    await poner({ d: -5, modo: 'explore' })
    debe(await espera(true), 'en otra pestaña (Explorar) también sale')
    for (const [que, o] of [['permitida en el móvil', { perm: 'granted' }], ['ya activada alguna vez en JUTRIP (cámara, HOY…)', { ya: true }], ['«No volver a preguntar»', { apagados: true }]]) {
      await poner({ d: -5, ...o })
      debe(!(await espera(true, 6)), `${que}: no sale`)
    }
    await poner({ d: -5, geo: 'si' })
    await espera(true)
    await clic('[data-ubicacion-activar]')
    await a.esp(600)
    debe((await esta()) === 'lista' && /¡Listo! Ya está activada ✓/.test(await ev("document.querySelector('[data-ubicacion-lista]')?.textContent ?? ''")), 'al permitir: «¡Listo! Ya está activada ✓»')
    if (CAPTURAS) await a.captura(`${CAPTURAS}/${NOM}_B.jpg`, 80)
    debe(await espera(false, 4), 'y se cierra sola')
    debe((await ev("localStorage.getItem('jutrip:ubicacion:concedida')")) === '1', 'queda apuntado que la activó')
    await poner({ d: -5, geo: 'no' })
    await espera(true)
    await clic('[data-ubicacion-activar]')
    debe(await espera(false, 5), 'al no permitir: se cierra sin más')
    for (const [nombre, ua] of [['iphone', 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148'], ['android', 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 Chrome/130 Mobile']]) {
      await a.cdp('Emulation.setUserAgentOverride', { userAgent: ua })
      await poner({ d: -5, perm: 'denied' })
      await espera(true)
      await clic('[data-ubicacion-activar]')
      await a.esp(600)
      const c = JSON.parse(await ev("JSON.stringify({ fase: document.querySelector('[data-ventana-ubicacion]')?.getAttribute('data-ventana-ubicacion'), pasos: [...document.querySelectorAll('[data-ubicacion-pasos]')].map((e) => e.getAttribute('data-ubicacion-pasos')), titulo: document.querySelector('#ubicacion-titulo')?.textContent })"))
      debe(c.fase === 'bloqueada' && c.pasos.join() === nombre && c.titulo === 'Tu ubicación está bloqueada', `bloqueada en ${nombre}: solo su bloque (${JSON.stringify(c)})`)
      if (CAPTURAS) await a.captura(`${CAPTURAS}/${NOM}_C_${nombre}.jpg`, 80)
      await clic('[data-ubicacion-entendido]')
      debe(await espera(false, 3), '[Entendido] la cierra')
    }
    // El orden: fecha especial → cierres → regalo → ubicación.
    await poner({ d: -3, especial: true, cierres: true, pase: `{ cobro: true, conPase: false, puede: true, pruebaGastada: false, sabido: true, prueba: { estado: 'pendiente', tripId: null, fecha: '${IDA}', motivo: null } }` })
    await a.esp(5000)
    const hay = (s) => ev(`Boolean(document.querySelector('${s}'))`)
    debe((await hay('[data-tarjeta-especial]')) && !(await esta()), 'primero la fecha especial')
    await ev("(() => { [...document.querySelectorAll('[data-tarjeta-especial] button')].find((b) => (b.textContent || '').trim() === 'Entendido')?.click(); return true })()")
    await a.esp(4000)
    debe((await hay('[data-ventana-avisos]')) && !(await esta()), 'después los cierres')
    await clic('[data-aviso-boton]')
    await a.esp(4000)
    debe((await hay('[data-ventana-regalo]')) && !(await esta()), 'después el regalo')
    await ev("(() => { document.querySelector('[data-ventana-regalo] [data-cruz-de-hoja]')?.click(); return true })()")
    debe(await espera(true), 'y al final, la ubicación')
    debe(!(await hay('[data-ventana-regalo]')), 'nunca una encima de otra')
    await clic('[data-ubicacion-ahora-no]')
  } finally {
    await a.cerrar()
  }
}

/* ───────── El resumen del viaje y la película de la maravilla ───────── */
async function resumen(lanza, aMano) {
  const NOM = `${lanza ? 'lanza' : 'roma'}${aMano ? '-a-mano' : ''}`
  console.log(`3. El resumen del viaje · ${NOM}`)
  const { a, ev } = await abrirViaje(lanza)
  const hay = (s) => ev(`Boolean(document.querySelector(${JSON.stringify(s)}))`)
  try {
    await a.evaluar("window.__imp = (p) => { const e = performance.getEntriesByType('resource').map((r) => r.name).find((x) => x.includes(p)); return import(e ?? p) }; true")
    if (aMano) await ev(`${R}.setState((q) => ({ route: { ...q.route, planMode: 'manual', days: q.route.days.map((z) => ({ ...z, dayType: 'manual' })) } }))`)
    for (const vacio of [false, true]) {
      const d = diaLlenoRoma()
      if (lanza) d.estado = { ...d.estado, destino: 'lanzarote', ciudad: 'Lanzarote', sellos: d.estado.sellos.map((s) => ({ ...s, id: 'lanzarote' })) }
      if (vacio) {
        d.resumen = { ...d.resumen, ganado: [], por_categoria: {} }
        d.estado = { ...d.estado, sellos: d.estado.sellos.map((s) => ({ ...s, grado: null, n: 0 })) }
      }
      // Con plazo y un sitio de la ruta sin su gema, para que salga «Te queda 1 sorpresa por reclamar».
      d.resumen = { ...d.resumen, pendiente: { pendientes: [{ sitio: 'Sitio A', falta: ['pedazo'], colecciones: [], dia: 1 }], plazo_pasado: false, sorpresas: 1, pedazos: 1 } }
      await a.evaluar('window.__momentos?.cerrar(); true')
      await a.esp(600)
      await abrirResumen(a, d, { tipo: 'viaje' })
      await a.esp(5000)
      // El orden en pantalla: la posición de cada bloque que hay.
      const r = JSON.parse(await ev(`JSON.stringify((() => { const raiz = document.querySelector('[data-resumen-del-viaje]'); const pos = (s) => { const e = raiz.querySelector(s); if (!e) return null; const c = document.querySelector('[data-resumen-cuerpo]'); return Math.round(e.getBoundingClientRect().top + c.scrollTop) }; return { titulo: raiz.querySelector('[data-resumen-titulo]')?.textContent, orden: [['titulo', '[data-resumen-titulo]'], ['cifras', '[data-cifras-del-viaje]'], ['fotos', '[data-resumen-fotos]'], ['mapa', '[data-bloque-mapa]'], ['medalla', '[data-resumen-medalla]'], ['ganado', '[data-resumen-filas]'], ['sorpresas', '[data-sorpresas-por-reclamar]'], ['secretos', '[data-resumen-secretos]'], ['botones', '[data-resumen-pie]']].map(([n, s]) => [n, pos(s)]).filter((x) => x[1] !== null), medalla: raiz.querySelector('[data-resumen-frase-medalla]')?.textContent, filas: raiz.querySelectorAll('[data-fila-resumen]').length, sinLogros: raiz.hasAttribute('data-resumen-sin-logros'), texto: raiz.innerText, botones: [...raiz.querySelectorAll('[data-resumen-pie] button')].map((b) => b.textContent.trim()) } })())`))
      const nombres = r.orden.map((x) => x[0])
      const creciente = r.orden.filter((x) => x[0] !== 'botones').every((x, i, l) => i === 0 || x[1] >= l[i - 1][1]) // los botones van fijos abajo, fuera de lo que se desliza
      const ciudad = lanza ? 'Lanzarote' : 'Roma'
      debe(creciente, `${vacio ? 'sin' : 'con'} lo ganado, el orden de Design C: ${nombres.join(' > ')} ${creciente ? '' : JSON.stringify(r.orden)}`)
      debe(['titulo', 'cifras', 'fotos', 'medalla', 'sorpresas', 'secretos', 'botones'].every((n) => nombres.includes(n)), `lleva título, cifras, fotos, medalla y botones (mapa: ${nombres.includes('mapa') ? 'sí' : 'no, sin paradas hechas'})`)
      debe(vacio ? r.titulo === `Resumen de tu viaje a ${ciudad}` && r.filas === 0 && r.sinLogros && r.medalla === `Tu medalla de ${ciudad} te espera en tu próximo viaje` : /ya es tuya/.test(r.titulo) && r.filas > 0 && !r.sinLogros, `título y contenido: «${r.titulo}», filas ${r.filas}, medalla «${r.medalla}»`)
      debe(!/Los logros se ganan estando allí/.test(r.texto), 'sin el aviso de la ubicación')
      debe(r.botones.includes('Compartir mi viaje'), `botones: ${r.botones.join(' | ')}`)
      if (CAPTURAS) await a.captura(`${CAPTURAS}/${NOM}_resumen_${vacio ? 'sin' : 'con'}.jpg`, 80)
      if (!vacio && !lanza) {
        debe(await hay('[data-bloque-maravilla]'), '§5 el resumen del viaje enseña la maravilla')
        await ev("(() => { document.querySelector('[data-bloque-maravilla]').click(); return true })()")
        debe(await a.hasta("Boolean(document.querySelector('[data-pelicula-de-emblema=\"coliseo\"]'))", { segundos: 30 }), '§5 sale la película del Coliseo')
        await a.esp(1500)
        const t = Number(await ev("document.querySelector('[data-pelicula-de-emblema]')?.dataset.t ?? -1"))
        debe(t >= 0 && t < 5.22 && (await hay('[data-frase-de-suspense]')), `§5 entera: empieza en los latidos (${t} s) con su frase`)
        if (CAPTURAS) await a.captura(`${CAPTURAS}/${NOM}_maravilla_latidos.jpg`, 80)
        await ev("(() => { document.querySelector('[data-cerrar-repeticion]').click(); return true })()")
        await a.esp(500)
      }
    }
  } finally {
    await a.cerrar()
  }
}

if (CAPTURAS) fs.mkdirSync(CAPTURAS, { recursive: true })
if (PARTES.includes('puras')) await puras()
const CASOS = (process.env.CASOS ?? 'roma,roma-a-mano,lanza,lanza-a-mano').split(',')
for (const c of CASOS) {
  if (PARTES.includes('ventana')) await ventana(c.startsWith('lanza'), c.endsWith('a-mano'))
  if (PARTES.includes('resumen')) await resumen(c.startsWith('lanza'), c.endsWith('a-mano'))
}
console.log(`\npruebaV118b: ${hechas} comprobaciones, ${fallos} fallos`)
process.exit(fallos ? 1 : 0)

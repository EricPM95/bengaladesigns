// V113j El regalo del día de prueba: qué día es y cómo se avisa (ventana R1/R2, campana R3, notificación R4).
//   APP_URL=http://localhost:5173 node scripts/destino/pruebaV113j.mjs [codigo|servidor|roma|lanza]     CAPTURAS=1 deja capturas en docs/dias/V113j_capturas/
//   1 código · 2 servidor (la regla del día con datos reales de Roma y Lanzarote; el plan y el texto de la notificación) · 3 navegador (Roma y Lanzarote, «nuestra ruta» y «la hago yo», con y sin pase, 390 y 360 px).
import fs from 'node:fs'

const QUE = process.argv[2] ?? 'todo'
const CAPTURAS = process.env.CAPTURAS === '1'
const DIR = 'docs/dias/V113j_capturas'
if (CAPTURAS) fs.mkdirSync(DIR, { recursive: true })
const fallos = []
let n = 0
const debe = (cond, regla, texto) => {
  n++
  console.log(cond ? '  ok' : '  MAL', regla, String(texto).slice(0, 300))
  if (!cond) fallos.push({ regla, texto })
}
const leer = (p) => fs.readFileSync(p, 'utf8')
const sinComentarios = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1')

function parteCodigo() {
  console.log('1. Código')
  const ve = sinComentarios(leer('src/components/route/regalo/VentanaDelRegalo.tsx'))
  const rg = sinComentarios(leer('src/lib/regaloDeHoy.ts'))
  const tx = leer('shared/avisos/textosDeNotificaciones.js')
  const pase = sinComentarios(leer('server/logros/pase.js'))
  debe(/CruzDeHoja/.test(ve) && /FONDO_DE_HOJA/.test(ve) && /BOTON_ORO/.test(ve), 'piezas', 'la ventana usa la cruz, la sombra y el botón dorado de siempre')
  debe((ve.match(/BOTON_ORO/g) ?? []).length === 2 && (ve.match(/<button/g) ?? []).length === 1, 'un-dorado', 'un solo botón en la ventana, el dorado ([Ver HOY])')
  debe(!/\b(Roma|Lanzarote|Coliseo|Vaticano|Timanfaya|Panteón)\b/.test(ve + rg), 'sin-destino-escrito', 'ni la ventana ni la cuenta escriben ningún destino a mano')
  debe(!/supabase|\.rpc\(|fetch\(/.test(ve + rg), 'sin-consultas', 'ninguna consulta nueva en el móvil (sale de lo último que dijo el servidor)')
  debe(/UN REGALO PARA TU VIAJE/.test(tx) && /Tu primer día con/.test(tx) && /Un día con/.test(tx) && /Te regalamos \$\{primerDia/.test(tx), 'textos', 'los textos viven en shared/avisos/textosDeNotificaciones.js (REGALO)')
  debe(/Es tu único día de prueba: úsalo para descubrir cómo funciona HOY y sus recompensas\./.test(tx), 'frase-suave', 'la frase suave es la del prompt')
  debe(!/\bsello\b|pedazo|trozo/i.test(ve + tx.slice(tx.indexOf('export const REGALO'), tx.indexOf('function empiezaEn'))), 'sin-palabras-prohibidas', 'sin «sello», «pedazo» ni «trozo»')
  debe(/tarde_del_dia_1/.test(pase) && /prueba\.motivo !== 'tarde_del_dia_1'/.test(pase), 'sin-pregunta', 'el servidor no pregunta lo de las 12:00 si el regalo es la tarde del día 1')
  debe(/pase\.prueba\?\.motivo !== 'tarde_del_dia_1'/.test(leer('src/components/route/hoy/v2/HoyV2.tsx').replace(/\r/g, '')), 'sin-pregunta-app', 'tampoco la app')
  debe(/datos\.icono \|\| /.test(leer('public/sw.js')) && fs.existsSync('public/icons/regalo-192.png'), 'regalo-a-la-derecha', 'la notificación lleva el regalo como icono (a la derecha en Android)')
  debe(/espera_regalo/.test(leer('shared/avisos/avisosDeEspera.js')) && /espera_regalo/.test(leer('server/avisosViaje.js')), 'notificacion', 'la notificación del regalo está en el plan y en el envío')
}

async function parteServidor() {
  console.log('2. Servidor: el día del regalo, con datos reales')
  const { cargarDatos, cargarCatalogo } = await import('../../server/logros/datos.js')
  const { elegirDiaDePrueba, tardeDelDiaUno, tocaPreguntar, estadoDePrueba } = await import('../../server/logros/pase.js')
  const { contextoDeViaje } = await import('../../server/logros/servicio.js')
  const { planDeEspera, REGALO_DIAS_ANTES, esDeEspera } = await import('../../shared/avisos/avisosDeEspera.js')
  const { REGALO } = await import('../../shared/avisos/textosDeNotificaciones.js')
  const datos = cargarDatos()
  const aj = datos.pase.ajustes
  const catalogos = { roma: cargarCatalogo('roma'), lanzarote: cargarCatalogo('lanzarote') }
  const nombre = (c, id) => {
    const p = catalogos[c].places.find((x) => x.id === id)
    if (!p) throw new Error(`no hay ${id} en ${c}`)
    return p.name
  }
  const ruta = (destino, c, llegada, dia1, extra = {}) => ({
    destination: destino,
    answers: { dateRange: { start: '2027-03-10', end: '2027-03-14' }, companion: 'couple', arrivalFlightTime: llegada },
    days: [dia1, [[c === 'roma' ? 'panteon' : 'teguise', '10:00']]].map((d, i) => ({ id: `d${i + 1}`, dayNumber: i + 1, stops: d.map(([id, hora, sufijo], j) => ({ id: `d${i + 1}s${j + 1}`, name: nombre(c, id), time: hora })) })).concat([3, 4, 5].map((k) => ({ id: `d${k}`, dayNumber: k, stops: [] }))),
    ...extra,
  })
  const dia = (destino, c, llegada, dia1) => {
    const ctx = contextoDeViaje({ id: 'v', route: ruta(destino, c, llegada, dia1) }, datos, catalogos)
    return { ctx, e: elegirDiaDePrueba(ctx, aj), t: tardeDelDiaUno(ctx, aj) }
  }
  // Roma: el ejemplo del prompt.
  const R3 = [['museos_vaticanos_y_capilla_sixtina', '14:00'], ['basilica_de_san_pedro', '16:00'], ['castillo_de_santangelo', '18:00']]
  let r = dia('Roma', 'roma', '10:00', R3)
  debe(r.e.numero === 1 && r.e.motivo === 'tarde_del_dia_1', 'Roma-10h', `llegada 10:00 + Vaticano + San Pedro + Castillo por la tarde → regalo el día 1 (${JSON.stringify(r.t)})`)
  debe(r.t.paradas === 3 && r.t.emblemas === 3 && r.t.gemas === 3, 'Roma-10h-cuenta', `(V113r: Vaticano y San Pedro ya son imprescindibles) 3 paradas, 3 imprescindibles con emblema y 3 con gema (${JSON.stringify(r.t)})`)
  r = dia('Roma', 'roma', '15:00', R3)
  debe(r.e.numero === 2, 'Roma-15h', 'llegada 15:00 con esas paradas → día 2 (no queda libre como tarde a las 15:00)')
  r = dia('Roma', 'roma', '10:00', [['museos_vaticanos_y_capilla_sixtina', '14:00'], ['basilica_de_san_pedro', '16:00']])
  debe(r.e.numero === 2, 'Roma-2-paradas', 'solo 2 paradas por la tarde → día 2')
  r = dia('Roma', 'roma', '10:00', [['museos_vaticanos_y_capilla_sixtina', '14:00'], ['basilica_de_san_pedro', '16:00'], ['plaza_de_san_pedro', '17:00']])
  debe(r.e.numero === 1 && r.t.emblemas === 3, 'Roma-sin-imprescindible', '(V113r) Vaticano y San Pedro ya cuentan como imprescindibles con emblema → día 1')
  r = dia('Roma', 'roma', '10:00', [['coliseo', '13:00', 'por fuera'], ['fontana_de_trevi', '15:00'], ['piazza_navona', '17:00']])
  debe(r.e.numero === 1 && r.t.emblemas >= 1, 'Roma-por-fuera', 'el Coliseo cuenta igual por dentro que por fuera (es la misma parada, imprescindible con emblema) → día 1')
  r = dia('Roma', 'roma', '10:00', [['coliseo', '13:00'], ['trastevere', '15:00'], ['isla_tiberina', '17:00']])
  debe(r.t.cumple, 'Roma-gemas', `Coliseo + Trastevere + Isla Tiberina cumple (${JSON.stringify(r.t)})`)
  // Lanzarote: lo mismo con los datos de Lanzarote.
  const L3 = [['montanas_del_fuego', '13:00'], ['jameos_del_agua', '15:30'], ['cueva_de_los_verdes', '17:30']]
  r = dia('Lanzarote', 'lanzarote', '10:00', L3)
  debe(r.e.numero === 1 && r.e.motivo === 'tarde_del_dia_1', 'Lanza-10h', `Lanzarote, llegada 10:00 + Timanfaya + Jameos + Cueva de los Verdes → día 1 (${JSON.stringify(r.t)})`)
  r = dia('Lanzarote', 'lanzarote', '15:00', L3)
  debe(r.e.numero === 2, 'Lanza-15h', 'Lanzarote, llegada 15:00 → día 2')
  r = dia('Lanzarote', 'lanzarote', '10:00', [['teguise', '14:00'], ['playas_de_papagayo', '16:00'], ['haria_pueblo', '18:00']])
  debe(r.e.numero === 2 && r.t.emblemas === 0, 'Lanza-sin-imprescindible', 'Lanzarote sin ningún imprescindible con emblema → día 2')
  // La pregunta de las 12:00
  const estado = estadoDePrueba({ fila: null, viajes: [dia('Roma', 'roma', '10:00', R3).ctx], hoy: '2027-03-01', ajustes: aj })
  debe(estado.estado === 'pendiente' && estado.motivo === 'tarde_del_dia_1' && estado.fecha === '2027-03-10', 'estado', `la prueba pendiente lleva su motivo (${estado.motivo})`)
  debe(tocaPreguntar({ prueba: estado, hoy: '2027-03-10', minutosLocales: 15 * 60, ajustes: aj }) === false, 'sin-pregunta', 'si el regalo es esa tarde, no sale «Te queda medio día…»')
  const otro = estadoDePrueba({ fila: null, viajes: [dia('Roma', 'roma', '15:00', R3).ctx], hoy: '2027-03-01', ajustes: aj })
  debe(otro.fecha === '2027-03-11' && tocaPreguntar({ prueba: otro, hoy: '2027-03-11', minutosLocales: 13 * 60, ajustes: aj }) === true, 'pregunta-otro-dia', 'si el regalo es el día 2 entero, la pregunta de siempre sigue')
  // Una sola prueba por cuenta, para siempre.
  const gastada = estadoDePrueba({ fila: { trip_id: 'v', fecha: '2027-03-11', gastada_en: '2027-03-11T09:00:00Z', pregunta_hecha: false }, viajes: [dia('Roma', 'roma', '10:00', R3).ctx], hoy: '2027-03-12', ajustes: aj })
  debe(gastada.estado === 'gastada' && gastada.fecha === '2027-03-11', 'una-por-cuenta', 'una prueba gastada no se vuelve a calcular')
  // La notificación: plan y texto.
  const planR = planDeEspera({ route: ruta('Roma', 'roma', '10:00', R3), zona: 'Europe/Rome', ahora: new Date('2027-02-01T00:00:00Z') })
  const regalo = planR.find((p) => p.tipo === 'espera_regalo')
  debe(regalo && regalo.fecha === '2027-03-07' && regalo.min === 600 && REGALO_DIAS_ANTES === 3 && esDeEspera('espera_regalo'), 'plan', `la notificación se programa 3 días antes (${regalo?.fecha} a las 10:00)`)
  debe(REGALO.titulo(true) === '🎁 Te regalamos tu primer día con HOY' && REGALO.titulo(false) === '🎁 Te regalamos un día con HOY', 'titulo-notificacion', 'solo el título, «tu primer día» o «un día»')
  debe(REGALO.campana('viernes 1') === 'Viernes 1, gratis y completo', 'linea-campana', REGALO.campana('viernes 1'))
  debe(REGALO.titulo(true).length <= 100, 'cabe', 'cabe en 100 letras')
}

const RUTA = '/?cuentas=off&logros=on&logrosDemo=1&apertura=0&hoy2=on&version=pago'

async function parteNavegador(lanza, aMano) {
  const { abrirViaje, R } = await import('./_montajeV84.mjs')
  const NOM = `${lanza ? 'lanza' : 'roma'}${aMano ? '-a-mano' : ''}`
  console.log(`3. Navegador · ${NOM}`)
  const v = await abrirViaje(lanza, { rutaApp: RUTA })
  const { a, ev } = v
  const IDA = lanza ? '2026-11-08' : '2026-10-17'
  const mas = (iso, d) => {
    const x = new Date(`${iso}T12:00:00Z`)
    x.setUTCDate(x.getUTCDate() + d)
    return x.toISOString().slice(0, 10)
  }
  const SEMANA = new Intl.DateTimeFormat('es', { weekday: 'long', timeZone: 'UTC' })
  const diaYNum = (iso) => `${SEMANA.format(new Date(`${iso}T12:00:00Z`))} ${Number(iso.slice(8, 10))}`
  const nota = { season: 'carnaval', icon: 'lanzarote_carnaval', title: 'Fecha especial', text: 'Una fecha especial de prueba.' }
  const cierre = (id) => ({ id, dayNumber: 1, dateIso: IDA, icon: 'cierre', title: 't', tag: 'x', texts: ['Cierran.', 'Por eso los hemos puesto en otros días.'], hecho: 'Por eso lo hemos movido.', kind: 'auto', cierran: ['Sitio A'], campana: 'c', cierre: { sitios: [{ nombre: 'Sitio A', estado: 'movido', a: IDA }], motivo: 'semanal', dia_semana: 1 } })
  const pase = (conPase, fecha, motivo = null, estado = 'pendiente') => `window.__pruebaDelPase = ${conPase ? "{ cobro: true, conPase: true, puede: true, pruebaGastada: false, sabido: true }" : `{ cobro: true, conPase: false, puede: true, pruebaGastada: ${estado === 'gastada'}, sabido: true, prueba: { estado: '${estado}', tripId: null, fecha: '${fecha}', motivo: ${motivo ? `'${motivo}'` : 'null'} } }`}; window.dispatchEvent(new Event('trazo:pase-guardado'))`
  const montar = async ({ hoy, conPase = false, fecha = IDA, motivo = null, estado = 'pendiente', fechaEspecial = false, cierres = false, marcarCampanaLeida = false }) => {
    await ev(`(async () => {
      const st = ${R}
      Object.keys(localStorage).filter((k) => k.startsWith('trazo:regalo')).forEach((k) => localStorage.removeItem(k)); { const N = (await import('/src/store/useNoticesStore.ts')).useNoticesStore; N.setState({ readIds: N.getState().readIds.filter((x) => !String(x).startsWith('regalo:')), unreadIds: N.getState().unreadIds.filter((x) => !String(x).startsWith('regalo:')) }) }
      st.getState().setDevSimulatedTodayIso('${hoy}')
      const r = structuredClone(JSON.parse(window.__base))
      r.seasonNote = ${fechaEspecial ? JSON.stringify(nota) : 'null'}; r.seasonNoteDismissed = false
      r.dateNotices = ${cierres ? JSON.stringify([cierre('c1')]) : '[]'}; r.dateNoticesSeenKey = null
      ${aMano ? "r.planMode = 'manual'; r.days = r.days.map((z) => ({ ...z, dayType: 'manual' }))" : ''}
      st.setState({ route: r, mode: 'route' })
      ${marcarCampanaLeida ? "const id = (await import('/src/store/useSyncStore.ts')).useSyncStore.getState().activeTripId ?? st.getState().route.id; (await import('/src/store/useNoticesStore.ts')).useNoticesStore.getState().markRead('regalo:' + id)" : ''}
      ${pase(conPase, fecha, motivo, estado)}
      return true })()`)
    await a.esp(1500)
  }
  const ventana = () => ev(`(() => { const v = document.querySelector('[data-ventana-regalo]'); if (!v) return null; const t = v.querySelector('[data-regalo-titulo]'); const b = [...v.querySelectorAll('button')].filter((x) => !x.hasAttribute('data-cruz-de-hoja')); const caja = v.getBoundingClientRect(); const ti = t.getBoundingClientRect(); return { tipo: v.dataset.ventanaRegalo, dia: v.dataset.regaloDia, etiqueta: v.querySelector('[data-regalo-etiqueta]')?.textContent, titulo: t.textContent, texto: v.querySelector('[data-regalo-texto]')?.textContent, suave: v.querySelector('[data-regalo-suave]')?.textContent, botones: b.map((x) => x.textContent.trim()), dentro: ti.left >= caja.left && ti.right <= caja.right, ancho: Math.round(caja.width) } })()`)
  const campana = () => ev(`(async () => { [...document.querySelectorAll('button')].find((b) => /^Avisos/.test(b.getAttribute('aria-label') || ''))?.click(); await new Promise((r) => setTimeout(r, 900)); const f = document.querySelector('[data-aviso-regalo]'); const lista = [...document.querySelectorAll('[data-fila-aviso]')]; const r = f ? { primero: lista[0] === f, texto: f.innerText.replace(/\\n+/g, ' | '), circulo: getComputedStyle(f.querySelector('span')).borderRadius, hoyDorado: [...f.querySelectorAll('span')].some((s) => s.textContent === 'HOY' && /181, 138, 46/.test(getComputedStyle(s).color)) , punto: Boolean(f.querySelector('[data-punto-aviso]')), ahora: /Ahora/.test(f.innerText) } : null; return r })()`)
  const cerrarCampana = () => ev(`(() => { document.querySelector('[data-campana-cerrar]')?.click(); return true })()`)
  try {
    for (const [ancho, alto] of [[390, 844], [360, 640]]) {
      await a.cdp('Emulation.setDeviceMetricsOverride', { width: ancho, height: alto, deviceScaleFactor: 1, mobile: true })
      const T = `${NOM}-${ancho}`
      // 3a. El regalo es el día 1 (R1), a 3 días del viaje, sin pase.
      await montar({ hoy: mas(IDA, -3), motivo: 'tarde_del_dia_1' })
      let w = await ventana()
      debe(w?.tipo === 'primer-dia' && w.titulo === 'Tu primer día con HOY, gratis' && w.etiqueta === 'UN REGALO PARA TU VIAJE', `${T}-R1`, `ventana del primer día (${JSON.stringify([w?.tipo, w?.titulo])})`)
      debe(w?.texto === `El ${diaYNum(IDA)} tienes HOY completo y gratis para que lo pruebes: tu guía del día, parada a parada.`, `${T}-R1-texto`, w?.texto)
      debe(w?.suave === 'Es tu único día de prueba: úsalo para descubrir cómo funciona HOY y sus recompensas.', `${T}-R1-suave`, w?.suave)
      debe(w?.botones?.join() === 'Ver HOY' && w.dentro, `${T}-R1-un-boton`, `un solo botón dorado y el título cabe (${w?.botones})`)
      debe(!/sello|pedazo|trozo/i.test(`${w?.titulo} ${w?.texto} ${w?.suave}`), `${T}-R1-palabras`, 'sin palabras prohibidas')
      if (CAPTURAS) await a.captura(`${DIR}/${NOM}_${ancho}_1_regalo_dia1.jpg`)
      // 3b. La campana (R3): arriba del todo, con el regalo y el punto.
      await ev(`(() => { document.querySelector('[data-cruz-de-hoja]')?.click(); return true })()`)
      await a.esp(600)
      debe((await ventana()) === null, `${T}-R1-cerrada`, 'la cruz cierra la ventana')
      const c = await campana()
      debe(c?.primero && /Te regalamos tu primer día con HOY/.test(c.texto) && new RegExp(`${diaYNum(IDA).replace(/^./, (x) => x.toUpperCase())}, gratis y completo`).test(c.texto), `${T}-R3`, `la campana lo lleva arriba del todo (${c?.texto})`)
      debe(c?.circulo === '50%' && c.hoyDorado && c.punto && c.ahora, `${T}-R3-forma`, `icono redondo, HOY en dorado, «Ahora» y el punto (${JSON.stringify(c)})`)
      if (CAPTURAS) await a.captura(`${DIR}/${NOM}_${ancho}_3_campana.jpg`)
      await cerrarCampana()
      await a.esp(500)
      // 3c. Solo una vez: al repintar no vuelve.
      await ev(`(() => { ${pase(false, IDA, 'tarde_del_dia_1')}; return true })()`)
      await a.esp(800)
      debe((await ventana()) === null, `${T}-una-vez`, 'cerrada, no vuelve')
      // 3d. El regalo no es el día 1 (R2).
      await montar({ hoy: mas(IDA, -2), fecha: mas(IDA, 1), motivo: 'dia_siguiente' })
      w = await ventana()
      debe(w?.tipo === 'otro-dia' && w.titulo === 'Un día con HOY, gratis', `${T}-R2`, `título «Un día con HOY, gratis» (${w?.titulo})`)
      debe(w?.texto === `El ${diaYNum(mas(IDA, 1))} tienes HOY completo y gratis para que lo pruebes: tu guía del día, parada a parada.`, `${T}-R2-texto`, w?.texto)
      if (CAPTURAS) await a.captura(`${DIR}/${NOM}_${ancho}_2_regalo_otro_dia.jpg`)
      // [Ver HOY] abre HOY.
      await ev(`(() => { document.querySelector('[data-regalo-ver-hoy]').click(); return true })()`)
      await a.esp(900)
      const modo = await ev(`${R}.getState().mode`)
      debe(modo === 'today' && (await ventana()) === null, `${T}-ver-hoy`, `[Ver HOY] cierra y abre HOY (${modo})`)
      const c2 = await campana()
      debe(/Te regalamos un día con HOY/.test(c2?.texto ?? ''), `${T}-R3-otro-dia`, `la campana dice «un día» (${c2?.texto})`)
      await cerrarCampana()
      // 3e. Sale aunque la notificación ya se haya visto (la campana leída).
      await montar({ hoy: mas(IDA, -3), motivo: 'tarde_del_dia_1', marcarCampanaLeida: true })
      debe((await ventana())?.tipo === 'primer-dia', `${T}-aunque-vista`, 'sale aunque ya se haya visto la notificación')
      // 3f. Después de la fecha especial y de los cierres.
      await montar({ hoy: mas(IDA, -3), motivo: 'tarde_del_dia_1', fechaEspecial: true, cierres: true })
      debe((await ventana()) === null && (await ev(`Boolean(document.querySelector('[data-tarjeta-especial]'))`)), `${T}-orden-1`, 'primero la fecha especial; el regalo espera')
      await ev(`(() => { [...document.querySelectorAll('[data-tarjeta-especial] button')].find((b) => (b.textContent || '').trim() === 'Entendido')?.click(); return true })()`)
      await a.esp(900)
      debe((await ventana()) === null && (await ev(`Boolean(document.querySelector('[data-ventana-avisos]'))`)), `${T}-orden-2`, 'después, los cierres; el regalo sigue esperando')
      await ev(`(() => { document.querySelector('[data-aviso-boton]').click(); return true })()`)
      await a.esp(900)
      debe((await ventana())?.tipo === 'primer-dia', `${T}-orden-3`, 'y al cerrar los cierres, el regalo')
      // 3g. Cuándo NO sale: con pase, a más de 3 días, prueba gastada.
      await montar({ hoy: mas(IDA, -3), conPase: true })
      debe((await ventana()) === null && (await campana()) === null, `${T}-con-pase`, 'con pase, ni ventana ni campana')
      await cerrarCampana()
      await montar({ hoy: mas(IDA, -5), motivo: 'tarde_del_dia_1' })
      debe((await ventana()) === null && (await campana()) === null, `${T}-lejos`, 'a más de 3 días del viaje, nada')
      await cerrarCampana()
      await montar({ hoy: mas(IDA, -3), estado: 'gastada' })
      debe((await ventana()) === null && (await campana()) === null, `${T}-gastada`, 'con la prueba ya gastada, nada')
      await cerrarCampana()
    }
    // 3h. La pregunta de las 12:00 durante el viaje: no con el regalo de la tarde del día 1; sí con el de otro día.
    for (const [motivo, fecha, esperada] of [['tarde_del_dia_1', IDA, false], ['dia_siguiente', mas(IDA, 1), true]]) {
      await ev(`(async () => { const S = ${R}; Object.keys(localStorage).filter((k) => k.startsWith('trazo:hoy:uso-del-dia') || k.startsWith('trazo:hoy:pregunta-hecha') || k.startsWith('trazo:hoy:avisos-cerrados') || k.startsWith('trazo:regalo')).forEach((k) => localStorage.removeItem(k));
        ;((await import('/src/store/useLogrosStore.ts')).useLogrosStore).setState({ pregunta: null });
        S.getState().setMode('explore'); S.setState({ route: JSON.parse(window.__base) }); S.getState().setDevSimulatedTodayIso('${fecha}')
        window.__pruebaDelPase = { cobro: true, conPase: false, puede: true, pruebaGastada: false, sabido: true, prueba: { estado: 'pendiente', tripId: null, fecha: '${fecha}', motivo: '${motivo}' } }
        window.__horaFalsa = 13 * 60; S.getState().setMode('today'); return true })()`)
      for (let i = 0; i < 24; i++) {
        await a.esp(500)
        if (await ev(`Boolean(document.querySelector('[data-hoy]'))`)) break
      }
      await a.esp(1500)
      const hay = await ev(`(async () => /Te queda medio día/.test(document.body.innerText))()`)
      debe(hay === esperada, `${NOM}-pregunta-${motivo}`, `«Te queda medio día…» ${esperada ? 'sale' : 'NO sale'} con el regalo «${motivo}» a las 13:00 (${hay})`)
    }
  } finally {
    a.cerrar()
  }
}

if (QUE === 'todo' || QUE === 'codigo') parteCodigo()
if (QUE === 'todo' || QUE === 'servidor') await parteServidor()
if (QUE === 'todo' || QUE === 'roma') {
  await parteNavegador(false, false)
  await parteNavegador(false, true)
}
if (QUE === 'todo' || QUE === 'lanza') {
  await parteNavegador(true, false)
  await parteNavegador(true, true)
}
console.log(`\n${n} comprobaciones, ${fallos.length} fallos`)
if (fallos.length) {
  for (const f of fallos) console.log('  FALLA', f.regla, String(f.texto).slice(0, 300))
  process.exit(1)
}

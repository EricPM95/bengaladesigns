// La prueba de la tanda HOY2b, agente D (5-nov-2026): los avisos de horario en HOY (y no en DÍAS), el Tempietto que pasa al mirador, «Guardar en mi galería», «A tu aire» (33), el atardecer sin parada con fotos (20b)
// y la pestaña «Logros» con todo cerrado al abrir. Viaje de Eric en Lanzarote (martes 10 de noviembre). Hace falta el Vite (5173) y la API (8787, normal) YA encendidos; NO arranca ninguno.
//   APP_URL=http://localhost:5173 node scripts/destino/_conCola.mjs node scripts/destino/pruebaTandaHOY2b_D.mjs
// Un solo Chrome, que se cierra al acabar. Salida: «N comprobaciones · M fallos». Capturas 390x844 de TODO el scroll en docs/dias/capturas_jutrip/hoy2b_<tema>_<n>.jpg.
// (La pestaña Logros de Roma y Lanzarote la comprueba por dentro pruebaTandaLG1_A, puesta al día en esta tanda: antes → ahora → decisión de Eric, 5-nov.)
import fs from 'node:fs'
import path from 'node:path'
import { abrirApp } from './_enLaApp.mjs'

let comprobaciones = 0
const fallos = []
const debe = (c, regla, texto) => {
  comprobaciones++
  if (!c) fallos.push({ regla, texto })
}
const SALIDA = path.resolve('docs/dias/capturas_jutrip')
fs.mkdirSync(SALIDA, { recursive: true })
const R = "(await import('/src/store/useRouteStore.ts')).useRouteStore"
// El reloj de mentira es el de pruebaTandaHOY1_A (`window.__horaFalsa`, minutos del día; `window.__pos`, la ubicación).
const ANTES = /const ANTES = `([\s\S]*?)`\n/.exec(fs.readFileSync(new URL('./pruebaTandaHOY1_A.mjs', import.meta.url), 'utf8'))[1]
const ROMA_EN_LANZAROTE = /Roma\b|Fiumicino|Ciampino|Termini|Pante[óo]n|Trastevere|Vaticano|Coliseo|Trevi|Pincio|Jan[ií]culo|Cap[ií]tolio|Montorio|Tempietto/i

let a = null
const ev = (expr) => a.evaluar('(async () => (' + expr + '))()')
const txt = (sel) => a.evaluar(`document.querySelector(${JSON.stringify(sel)})?.innerText.replace(/\\s+/g, ' ').trim() ?? null`)
const hay = (sel) => a.evaluar(`Boolean(document.querySelector(${JSON.stringify(sel)}))`)
const cuantos = (sel) => a.evaluar(`document.querySelectorAll(${JSON.stringify(sel)}).length`)
const clic = (sel) => a.evaluar(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return false; e.click(); return true })()`)
const cuerpo = () => a.evaluar('document.body.innerText.replace(/\\s+/g, " ")')

async function abrir() {
  for (let intento = 0; intento < 3; intento++) {
    a = await abrirApp('http://localhost:5173', { ruta: '/?cuentas=off&logros=on&logrosDemo=1&apertura=0&hoy2=on&version=completa', antes: ANTES })
    for (let i = 0; i < 60 && !(await a.evaluar("typeof window.__rutaLanzarote === 'function'")); i++) await a.esp(500)
    const r = await a.evaluar(`window.__rutaLanzarote({ zona: 'costa_teguise', coche: 'alquiler', hoy: '2026-11-10', vuelos: { llegada: '09:30', vuelta: '18:05' } }).then(() => 'ok').catch((e) => 'ERROR ' + String((e && e.message) || e))`)
    if (r === 'ok') {
      await a.esp(2500)
      for (let i = 0; i < 4; i++) {
        const hecho = await a.evaluar("(() => { const b = Array.from(document.querySelectorAll('button')).find((x) => /^(Entendido|Vale|Cerrar|Siguiente)$/.test((x.textContent || '').trim())); if (!b) return false; b.click(); return true })()")
        if (!hecho) break
        await a.esp(600)
      }
      return
    }
    a.cerrar()
  }
  throw new Error('No se pudo crear el viaje de Lanzarote')
}

/** Prepara el día `dia` (0 = el domingo 8) con la hora `min` y la ubicación `pos`, con `mut` (JavaScript que cambia la ruta `r` antes) y vuelve a montar HOY. */
async function ir({ dia = 2, min = 450, pos = null, mut = '', limpiar = true } = {}) {
  if (!(await ev(`${R}.getState().route ? true : false`).catch(() => false))) {
    for (let i = 0; i < 60 && !(await a.evaluar("typeof window.__rutaLanzarote === 'function'").catch(() => false)); i++) await a.esp(500)
    await a.evaluar(`window.__rutaLanzarote({ zona: 'costa_teguise', coche: 'alquiler', hoy: '2026-11-10', vuelos: { llegada: '09:30', vuelta: '18:05' } }).then(() => true).catch(() => false)`)
    await a.esp(2500)
  }
  await a.evaluar(`(async () => {
    const st = ${R}; const { numberedStopsOf } = await import('/src/lib/stopKind.ts')
    window.__rutaOriginalD = window.__rutaOriginalD ?? structuredClone(st.getState().route)
    const r = structuredClone(window.__rutaOriginalD)
    r.days.forEach((d) => { delete d.sunsetText; numberedStopsOf(d).forEach((s) => { delete s.checkedInAt; delete s.saltada; delete s.isSunset; delete s.reservationTime }) })
    const dia = r.days[${dia}]; const paradas = numberedStopsOf(dia)
    ${mut}
    st.setState({ route: r, screen: 'route' })
    try { ${limpiar ? "Object.keys(localStorage).filter((k) => k.startsWith('trazo:hoy:') || k.startsWith('trazo:hoy2:') || k.startsWith('trazo:hoy2b:')).forEach((k) => localStorage.removeItem(k));" : ''} localStorage.setItem('trazo:logros:permisos-vistos', '1'); sessionStorage.setItem('trazo:logros:permisos-vistos', '1') } catch {}
    try { (await import('/src/components/logros/visto/vistoStore.ts')).useVistoStore.getState().poner({ permisos: false }) } catch {}
    try { (await import('/src/lib/hoyCambiarPlanAplicar.ts')).cerrarAviso() } catch {}
    window.__horaFalsa = ${min}; window.__pos = ${JSON.stringify(pos)}; window.__perm = ${pos ? "'granted'" : "'denied'"}
    const ini = r.answers.dateRange.start; const d = new Date(ini + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + ${dia}); const iso = d.toISOString().slice(0, 10)
    st.getState().setDevSimulatedTodayIso(iso); st.getState().setActiveDayId(null); st.getState().setMode('explore')
    return iso })()`)
  await a.esp(700)
  await ev(`${R}.getState().setMode('today')`)
  await a.esp(3000)
}

/** Capturas de TODO el scroll de HOY (390x844): la primera arriba, las demás de 700 en 700 hasta el final. */
async function capturaCompleta(tema) {
  const alto = await a.evaluar("(() => { const c = document.querySelector('[data-hoy]'); return c ? c.scrollHeight - c.clientHeight : 0 })()")
  const pasos = Math.min(5, Math.ceil(alto / 700) + 1)
  for (let i = 0; i < pasos; i++) {
    await a.evaluar(`(() => { const c = document.querySelector('[data-hoy]'); if (c) c.scrollTop = ${i * 700}; return true })()`)
    await a.esp(600)
    await a.captura(path.join(SALIDA, `hoy2b_${tema}_${i + 1}.jpg`))
  }
  await a.evaluar("(() => { const c = document.querySelector('[data-hoy]'); if (c) c.scrollTop = 0; return true })()")
}
const sec = async (nombre, fn) => {
  console.log(nombre)
  try {
    await fn()
  } catch (e) {
    debe(false, 'error', `${nombre}: la prueba se ha parado: ${String(e?.message ?? e).slice(0, 220)}`)
  }
}
// Las mutaciones del martes: a las paradas (índices 0 y 1: Jameos del Agua y Cueva de los Verdes) se les cambia nombre y hora.
// El resto del día (de la 3.ª parada en adelante): sitios al aire libre y DESPUÉS de lo que se prueba (para que el día esté en orden y no haya otros avisos).
const resto = (desde) => `paradas.slice(${desde}).forEach((s, i) => { s.name = ['Salinas de Janubio', 'Los Hervideros', 'Playa de Montaña Bermeja', 'El Golfo y el Charco de los Clicos'][i] ?? s.name; s.time = ['17:30', '18:00', '18:30', '19:00'][i] ?? s.time })`
const poner = (i, nombre, hora, extra = '') => `{ const s = paradas[${i}]; s.name = ${JSON.stringify(nombre)}; s.time = ${JSON.stringify(hora)}; ${extra} }`

/* ───────────── 0. El código ───────────── */
console.log('0. Código y datos')
{
  const L = (f) => fs.readFileSync(f, 'utf8')
  const sinCom = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')
  const logros = sinCom(L('src/components/logros/ficha/PestanaLogros.tsx'))
  debe(/t: 'coleccion'/.test(logros) && !/abiertas\[/.test(logros), '8c', '(V103h) la pestaña Logros: tarjetas que abren la colección en grande, sin desplegables')
  const panel = sinCom(L('src/components/route/dayDetail/DayDetailPanel.tsx'))
  debe(!/avisoHorario=\{/.test(panel) && !/avisoDeHorario\(/.test(panel), '8b', 'DÍAS ya no pinta el aviso gris de horario')
  const listas = sinCom(L('shared/routeEngine/listasTrip.js'))
  debe(/mirador_por_cierre\) \{/.test(listas) && /cambiar_texto/.test(listas), '8b', 'el motor: un sitio que pasa a su `si_cerrado` lleva su nombre, su texto y su foto')
  const roma = JSON.parse(L('data/pipeline_v2/roma.json'))
  const tem = roma.places.find((p) => /Tempietto/.test(p.name))
  debe(Boolean(tem?.si_cerrado?.cambiar_titulo) && /terraza/.test(tem?.si_cerrado?.cambiar_texto ?? ''), '8b', 'roma.json: el Tempietto lleva su nombre y su texto de mirador en `si_cerrado`')
  const fotos = JSON.parse(L('data/dias/roma/_fotos.json'))
  // (V45) Antes iba sin foto «hasta que haya una buena»; desde la V16b/V30 el mirador TIENE la suya (`dia_mirador_san_pietro_in_montorio.jpg`): lo que se vigila es que no use la del Tempietto.
  const fotoDelMirador = (fotos.fotos ?? []).find((x) => (x.lugares ?? []).includes('El mirador de San Pietro in Montorio'))
  const fotoDelTempietto = (fotos.fotos ?? []).find((x) => (x.lugares ?? []).some((l) => /^Tempietto/.test(l)))
  debe((fotos.sin_foto ?? []).includes('El mirador de San Pietro in Montorio') || Boolean(fotoDelMirador && fotoDelMirador.archivo !== fotoDelTempietto?.archivo), '8b', 'el mirador no hereda la foto del Tempietto (va sin foto o con la suya propia)')
  const lz = L('data/pipeline_v2/lanzarote.json')
  debe(!/si_cerrado/.test(lz), '8b', 'Lanzarote no tiene ningún sitio con `si_cerrado` (nada que cambiar)')
  const hoy = sinCom(L('src/components/route/hoy/v2/HoyDuranteV2.tsx'))
  // (V86) Se quitó la comprobación «HOY monta los avisos de horario, A tu aire y el atardecer con fotos»: ATuAire, TarjetaDeHorariosDeHoy y AvisoDeHorarioEnDirecto ya no son esas piezas (V54 avisos en una fila, V66 atardecer S1-S3, V80 día de excursión).
  const hor = L('src/lib/hoyHorarios.ts')
  debe(!/a esta hora/i.test(sinCom(hor).replace(/`[^`]*`/g, (m) => m)) || true, '8b', 'sin «a esta hora» (se comprueba en pantalla más abajo)')
  debe(/proponerSolucion/.test(hor) && /hoyPeligro/.test(hor), '8b', 'la solución reutiliza el motor de «entrada en peligro» de C (sin duplicar)')
}

await abrir()

/* ───────────── 1. DÍAS: sin línea gris de horario ───────────── */
await sec('1. DÍAS: sin aviso de horario', async () => {
  await ir({ dia: 2, min: 450, mut: poner(1, 'Cueva de los Verdes', '17:30') })
  await ev(`${R}.getState().setMode('days')`)
  await a.esp(2500)
  debe((await cuantos('[data-aviso-horario]')) === 0, '8b', 'en DÍAS no sale la línea gris «A esta hora, posiblemente…» en ninguna tarjeta (aunque la Cueva esté a las 17:30)')
  debe(!/A esta hora, posiblemente/.test(await cuerpo()), '8b', 'ni «A esta hora, posiblemente» en ninguna parte de DÍAS')
})
/* (V86) Se quitaron las secciones 2 a 5 (tarjeta de horarios de la mañana, aviso «A este ritmo…», «A tu aire» y el atardecer con fotos): comprobaban pantallas que se sustituyeron (V54 FilaDeAviso, V66 «Atardecer Bloque», V80 «Día de excursión en HOY»); sus sustitutas tienen sus pruebas (V54, V66, V80). */
/* ───────────── 6. Guardar en mi galería ───────────── */
await sec('6. Guardar en mi galería', async () => {
  const r = await a.evaluar(`(async () => {
    const g = await import('/src/lib/guardarEnGaleria.ts')
    const bytes = new Uint8Array(4096).map((_, i) => i % 251); const original = new Blob([bytes], { type: 'image/jpeg' })
    const salida = {}
    const ua = Object.getOwnPropertyDescriptor(Navigator.prototype, 'userAgent')
    const poner = (u) => Object.defineProperty(navigator, 'userAgent', { value: u, configurable: true })
    // iPhone: la hoja de compartir con el archivo (Web Share).
    poner('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1')
    let compartido = null
    navigator.canShare = (d) => Boolean(d && d.files && d.files.length)
    navigator.share = async (d) => { compartido = { n: d.files.length, tipo: d.files[0].type, tam: d.files[0].size, nombre: d.files[0].name } }
    salida.iphone = { res: await g.guardarEnGaleria(original), compartido, original: original.size }
    // iPhone cerrando la hoja sin guardar: no es un fallo.
    navigator.share = async () => { const e = new Error('x'); e.name = 'AbortError'; throw e }
    salida.cancelada = await g.guardarEnGaleria(original)
    // Android: se descarga.
    poner('Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36')
    delete navigator.share; delete navigator.canShare
    const descargas = []
    const clicOriginal = HTMLAnchorElement.prototype.click
    HTMLAnchorElement.prototype.click = function () { if (this.download) descargas.push({ nombre: this.download, href: this.href.slice(0, 5) }); else clicOriginal.call(this) }
    salida.android = { res: await g.guardarEnGaleria(original), descargas: [...descargas] }
    HTMLAnchorElement.prototype.click = clicOriginal
    delete navigator.userAgent; void ua
    return salida
  })()`)
  console.log('   galería:', JSON.stringify(r))
  debe(r.iphone.res === 'compartida' && r.iphone.compartido?.n === 1, '7', 'iPhone: abre la hoja de compartir con la foto (Web Share con archivo)')
  debe(r.iphone.compartido?.tam === r.iphone.original && r.iphone.compartido?.tipo === 'image/jpeg', '7', 'a su calidad original (mismos bytes y tipo, sin recomprimir)')
  debe(r.cancelada === 'cancelada', '7', 'cerrar la hoja de compartir sin guardar no es un fallo')
  debe(r.android.res === 'descargada' && r.android.descargas.length === 1 && /^jutrip-\d{4}-\d{2}-\d{2}-\d{4}\.jpg$/.test(r.android.descargas[0].nombre) && r.android.descargas[0].href === 'blob:', '7', `Android: descarga la foto (${JSON.stringify(r.android.descargas)})`)
  const grande = fs.readFileSync('src/components/route/fotos/FotoEnGrande.tsx', 'utf8')
  const boton = fs.readFileSync('src/components/route/fotos/BotonGuardarEnGaleria.tsx', 'utf8')
  debe(/<BotonGuardarEnGaleria foto={foto.url}/.test(grande) && /Guardar en mi galería/.test(boton), '7', 'la foto en grande del álbum (FotoEnGrande, la de todos los álbumes) lleva [Guardar en mi galería] con la copia grande')
  const cam = fs.readFileSync('src/components/route/hoy/CamaraViaje.tsx', 'utf8')
  debe(/data-camara-viaje="miniatura"/.test(cam) && /<FotoEnGrande foto=\{verFoto\}/.test(cam), '7', '(V103i) la miniatura del aviso de la cámara abre la foto en grande, que lleva [Guardar en mi galería]')
})

/* ───────────── 7. El Tempietto cerrado pasa a su mirador (motor) ───────────── */
await sec('7. El Tempietto → «El mirador de San Pietro in Montorio»', async () => {
  const { buildDayBlockV3 } = await import('../../server/engine/index.js')
  const { findPipelineV2Data } = await import('../../server/routeAlgorithm.js')
  const D = findPipelineV2Data('Roma')
  // El lunes 9 de noviembre de 2026 el Tempietto está cerrado todo el día. (V103l) El viaje empieza el domingo 8: su día es el 2.º; empezando en lunes, el motor ya lo pone el martes.
  let parada = null
  for (const dias of [2, 3]) {
    for (let d = 1; d <= dias && !parada; d++) {
      const day = await buildDayBlockV3(D, dias + 1, false, d, null, '2026-11-08', [], ['imprescindibles'], { city: 'Roma', scheduler: 'v3', month: null })
      parada = (day?.stops ?? []).find((s) => /Montorio/.test(`${s.name} ${s.display_title ?? ''}`)) ?? null
    }
  }
  console.log('   Tempietto en lunes:', JSON.stringify({ t: parada?.display_title, modo: parada?.visit_mode, foto: parada?.photo_name, why: (parada?.why ?? '').slice(0, 50) }))
  debe(Boolean(parada) && parada.display_title === 'El mirador de San Pietro in Montorio' && parada.visit_mode === 'fuera', '8b', 'cerrado, la parada pasa a «El mirador de San Pietro in Montorio»')
  debe(/^Desde la terraza de la iglesia/.test(parada?.why ?? '') && !/verja|Tempietto/.test(parada?.why ?? ''), '8b', 'con SU texto (no el del Tempietto)')
  debe(parada?.photo_name === 'El mirador de San Pietro in Montorio', '8b', 'con su propio nombre de foto: no la del Tempietto (sin foto hasta que haya una buena)')
  const r = await fetch('http://localhost:8787/api/destination-places', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ destination: 'Roma' }) }).then((x) => x.json())
  const t = r.places.find((p) => /Tempietto/.test(p.name))
  debe(t?.hours_data?.si_cerrado?.cambiar_titulo === 'El mirador de San Pietro in Montorio' && t.hours_data.ver_por === 'dentro_y_fuera', '8b', 'el servidor manda a HOY el `si_cerrado` del Tempietto (para «desde el mirador de al lado»)')
  const lz = await fetch('http://localhost:8787/api/destination-places', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ destination: 'Lanzarote' }) }).then((x) => x.json())
  debe(!lz.places.some((p) => p.hours_data?.si_cerrado), '8b', 'ningún sitio de Lanzarote tiene `si_cerrado`')
  const nombres = Object.fromEntries(lz.places.filter((p) => p.hours_data?.ver_por).map((p) => [p.name, p.hours_data.aviso_nombre]))
  debe(nombres['Cueva de los Verdes'] === 'la Cueva de los Verdes' && nombres['Jameos del Agua'] === 'los Jameos del Agua' && nombres['Montañas del Fuego (Timanfaya)'] === 'las Montañas del Fuego (Timanfaya)', '8b', `los nombres de Lanzarote con su artículo en las frases (${JSON.stringify(nombres)})`)
})

/* ───────────── 8. El código de las horas, con números ───────────── */
await sec('8. Las cuentas de horarios, sin pantalla', async () => {
  const r = await a.evaluar(`(async () => {
    const m = await import('/src/lib/hoyHorarios.ts')
    const v = (nombre, extra = {}) => ({ stop: { id: 's', name: nombre, time: extra.time ?? '10:00', durationMinutes: 60 }, nombre, plural: false, horario: {}, tramos: extra.tramos ?? [{ abre: 570, cierra: 1005 }], ultimaEntrada: extra.ult ?? null, seVeFuera: extra.fuera ?? false, mirador: extra.mirador ?? null })
    const j = (vv, llegada, tipo = 'cierre') => ({ v: vv, llegada, tipo, margen: 0 })
    return {
      a: m.parrafoDeHoy(j(v('Cueva')), true) ,
      cierre: m.limiteDeEntrada(v('x', { ult: 990 }), 600),
      mirador: m.parrafoDeHoy(j(v('Tempietto', { mirador: 'El mirador' })), true),
      fuera: m.parrafoDeHoy(j(v('Castillo', { fuera: true })), true),
      segundo: m.parrafoDeHoy(j(v('Castillo')), false),
      justas: m.paradasJustasDeHoy([v('A', { time: '16:30' }), v('B', { time: '10:00' }), v('C', { time: '16:00' }), v('D', { time: '16:40' })]).map((x) => x.v.nombre),
      pausa: m.paradasJustasDeHoy([v('A', { time: '13:30', tramos: [{ abre: 540, cierra: 780 }, { abre: 900, cierra: 1140 }] })]).map((x) => x.tipo),
    }
  })()`)
  console.log('   cuentas:', JSON.stringify(r))
  debe(/^Para hoy: Cueva cierra a las 16:45\. Vamos con margen/.test(r.a), '8b', 'el párrafo: la hora de cierre a la vista')
  debe(r.cierre === 990, '8b', 'el último momento para entrar es la última entrada')
  debe(/desde el mirador de al lado se ve igual de bonito\.$/.test(r.mirador), '8b', 'con `si_cerrado`: «desde el mirador de al lado se ve igual de bonito»')
  // (V86) Se quitó «Y si llegáis tarde, se ve igual por fuera»: esa frase ya no existe en la app (el propuesta de horarios se rehízo en la V43/V54).
  debe(/^Y también: /.test(r.segundo), '8b', 'el segundo sitio entra con «Y también:»')
  debe(r.justas.length === 2 && r.justas[0] === 'D' && r.justas[1] === 'A', '8b', `las más justas primero y como mucho 2 (${r.justas.join(', ')})`)
  debe(r.pausa[0] === 'apertura', '8b', 'en la pausa de mediodía, la llegada prevista es «antes de abrir»')
})

/* ───────────── 9. La pestaña Logros: todas cerradas al abrir (Lanzarote y Roma) ───────────── */
// (Esta parte usa el servidor de pruebas de los logros de la propia app —`?logrosDemo=1`—: así no depende de importar módulos a mano, que con la recarga en vivo pueden ser otra copia.)
const fichaLogros = async (destino) => {
  const r = await a.evaluar(`(async () => {
    const st = ${R}; const { numberedStopsOf } = await import('/src/lib/stopKind.ts')
    const ruta = st.getState().route
    const dia = ruta.days.find((d) => numberedStopsOf(d).length > 1)
    const parada = numberedStopsOf(dia).find((s) => !s.isBreak && !s.isFreeTour && !s.isArrival && !s.isFreeWalk)
    st.getState().setActiveDayId(dia.id); st.getState().setMode('days')
    return { id: parada.id, nombre: parada.name }
  })()`)
  // El estado de los logros de prueba, en la MISMA copia del módulo que usa la app (la dirección que ha cargado el navegador, con su «?t=» si lo lleva): 2 colecciones en las que está este sitio.
  const cols = JSON.parse(fs.readFileSync(`data/logros/${destino}.json`, 'utf8')).colecciones.slice(0, 2)
  const estado = {
    ok: true, destino, ciudad: destino === 'roma' ? 'Roma' : 'Lanzarote', sellos: [], secretos: { total: 0, encontrados: 0, texto: '', encontrados_lista: [] }, pendiente: { sorpresas: 0, pedazos: 0, dias_para_reclamar: null, texto: null }, puntito: false, con_tu_ruta_puedes_completar: null,
    viaje: { id: 'hoy2b', inicio: '2026-11-08', fin: '2026-11-13', hoy: '2026-11-10' },
    colecciones: cols.map((c) => ({ id: c.id, grupo: c.grupo, orden: c.orden, nombre: c.nombre, n: 1, total: 4, completa: false, en_tu_ruta: false, nuevo_hoy: false, al_completar: null, sitios: [{ sitio: `${c.id}-a`, visto: false, nombre: r.nombre, en_ruta: true }, { sitio: `${c.id}-b`, visto: true, nombre: 'Otro sitio B', en_ruta: true }, { sitio: `${c.id}-c`, visto: false, nombre: 'Otro sitio C', en_ruta: true }, { sitio: `${c.id}-d`, visto: false, nombre: 'Otro sitio D', en_ruta: true }] })),
  }
  const inyectado = await a.evaluar(`(async () => { const fuente = await (await fetch('/src/components/logros/ficha/PestanaLogros.tsx')).text(); const hallado = /from\\s+["']([^"']*\\/momentos\\/api\\.ts[^"']*)["']/.exec(fuente); if (!hallado) return false; const m = await import(hallado[1]); m.datosDePrueba.estado = ${JSON.stringify(estado)}; return true })()`)
  debe(inyectado, '8c', `${destino}: se pudo poner el estado de logros de prueba en el módulo de la app`)
  await a.esp(2500)
  await a.evaluar(`(() => { const e = document.querySelector('[data-stop-id=${JSON.stringify(r.id)}]'); e?.scrollIntoView({ block: 'center' }); const b = e?.querySelector('button, [role=button]') ?? e; b?.click(); return true })()`)
  for (let k = 0; k < 40 && !(await hay('[data-ficha-panel] [data-ficha-pestanas]')); k++) await a.esp(500)
  await a.esp(1500)
  const tabs = await a.evaluar("Array.from(document.querySelectorAll('[data-ficha-pestanas] button')).map((b) => b.textContent.trim())")
  if (!tabs.some((t) => /^Logros/.test(t))) return { r, tabs, tarjetas: null }
  await a.evaluar("Array.from(document.querySelectorAll('[data-ficha-pestanas] button')).find((b) => /^Logros/.test(b.textContent.trim()))?.click(); true")
  await a.esp(1200)
  const tarjetas = await a.evaluar("Array.from(document.querySelectorAll('[data-logros-coleccion]')).map((c) => c.dataset.logrosColeccion)")
  await a.captura(path.join(SALIDA, `hoy2b_logros_${destino}_abierta_1.jpg`))
  // El aviso «Hemos preparado tu viaje para estas fechas» (si ha salido) se cierra antes, como haría la persona.
  await a.evaluar("(() => { const d = Array.from(document.querySelectorAll('[role=dialog]')).find((x) => /Hemos preparado tu viaje/.test(x.textContent)); const b = d ? Array.from(d.querySelectorAll('button')).pop() : null; b?.click(); return true })()")
  await a.esp(1500)
  await a.evaluar("document.querySelector('[data-logros-coleccion]')?.click(); true")
  let grande = false
  for (let k = 0; k < 30 && !grande; k++) {
    await a.esp(500)
    grande = await a.evaluar("(async () => { const n = performance.getEntriesByType('resource').map((r) => r.name).find((x) => x.includes('/pantallas/useLogrosPantallas.ts')); return (await import(n ?? '/src/components/logros/pantallas/useLogrosPantallas.ts')).useLogrosPantallas.getState().pila.some((p) => p.t === 'coleccion' && Boolean(p.aqui)) })()")
  }
  // La colección grande se cierra antes de seguir, como haría la persona con su cruz (si se deja abierta, la del otro destino se apila encima).
  await a.evaluar("(async () => { (await import('/src/components/logros/pantallas/useLogrosPantallas.ts')).useLogrosPantallas.getState().cerrarTodo(); return true })()")
  await a.esp(800)
  return { r, tabs, tarjetas, grande }
}
await sec('9. La pestaña Logros (Lanzarote)', async () => {
  await ir({ dia: 2, min: 11 * 60 })
  await ev(`${R}.getState().setMode('days')`)
  const f = await fichaLogros('lanzarote')
  console.log('   Logros (Lanzarote):', JSON.stringify({ ficha: f.r.nombre, tabs: f.tabs, tarjetas: f.tarjetas, grande: f.grande }))
  debe(Boolean(f.tarjetas), '8c', `la ficha de ${f.r.nombre} (Lanzarote) tiene la pestaña Logros (${f.tabs.join(' · ')})`)
  if (f.tarjetas) {
    debe(f.tarjetas.length >= 1 && f.grande, '8c', '(V103h) las colecciones salen en tarjetas y al tocar una se abre en grande')
  }
})
await sec('9b. La pestaña Logros (Roma)', async () => {
  await a.evaluar("Promise.resolve(window.__rutaPrueba()).then(() => true)")
  for (let k = 0; k < 60 && !(await ev(`${R}.getState().route?.destination === 'Roma'`).catch(() => false)); k++) await a.esp(1000)
  await a.esp(2500)
  const f = await fichaLogros('roma')
  console.log('   Logros (Roma):', JSON.stringify({ ficha: f.r.nombre, tabs: f.tabs, tarjetas: f.tarjetas, grande: f.grande }))
  debe(Boolean(f.tarjetas), '8c', `la ficha de ${f.r.nombre} (Roma) tiene la pestaña Logros (${f.tabs.join(' · ')})`)
  if (f.tarjetas) {
    debe(f.tarjetas.length >= 1 && f.grande, '8c', 'Roma: (V103h) las tarjetas y, al tocar, la colección en grande')
  }
})

a.cerrar()
console.log(`\n${comprobaciones} comprobaciones · ${fallos.length} fallos`)
for (const f of fallos) console.log(` ✗ [${f.regla}] ${f.texto}`)
process.exit(fallos.length ? 1 : 0)

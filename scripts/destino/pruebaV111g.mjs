// V111g «El regalo del día de HOY: desde 3 días antes y que se pueda probar»:
//   1. El aviso del regalo sale desde 3 días antes (antes 5); 4 días antes, solo la cuenta atrás; con el viaje creado a 3 días o menos, sale igual; la previsión del tiempo sigue en 5.
//   2. «Sin pase (prueba)» sigue la prueba REAL del servidor (ya no «siempre gastada») y el día de prueba abre SOLO HOY (el pase de verdad, la zona y los documentos, cerrados).
//   Roma y Lanzarote, nuestra ruta y «la hago yo». Un solo Chrome a la vez, que se cierra. Sin Supabase real (cuentas=off, demo).
//   APP_URL=http://localhost:5173 node scripts/destino/pruebaV111g.mjs [codigo|roma|lanza]     CAPTURAS=1 deja las capturas en docs/dias/V111g_capturas/
import fs from 'node:fs'
import { abrirViaje, R } from './_montajeV84.mjs'

const QUE = process.argv[2] ?? 'todo'
const CAPTURAS = process.env.CAPTURAS === '1'
const DIR = 'docs/dias/V111g_capturas'
if (CAPTURAS) fs.mkdirSync(DIR, { recursive: true })
const fallos = []
let n = 0
const debe = (cond, regla, texto) => {
  n++
  console.log(cond ? '  ok' : '  MAL', regla, String(texto).slice(0, 360))
  if (!cond) fallos.push({ regla, texto })
}
const leer = (p) => fs.readFileSync(p, 'utf8')
const sinComentarios = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')

function parteCodigo() {
  console.log('1. Código')
  const dia = leer('src/lib/diaDePrueba.ts')
  debe(/export const DIAS_ANTES_DE_LA_PRUEBA = 3\b/.test(dia), 'tres-dias', '`DIAS_ANTES_DE_LA_PRUEBA` es 3')
  debe(!/(?:desde|más de) 5 días/.test(dia) && !/(?:desde|más de) 5 días/.test(leer('src/components/route/hoy/TarjetaDeLaPrueba.tsx')), 'textos-sin-5', 'los textos del regalo ya no dicen «5 días»')
  const tarjeta = leer('src/components/route/reservas/TarjetaCuentaAtras.tsx')
  debe(/DIAS_DE_PREVISION = 5/.test(tarjeta), 'tiempo-sigue-en-5', 'la previsión del tiempo de la cuenta atrás sigue desde 5 días antes')
  const srv = sinComentarios(leer('server/logros/servicio.js'))
  debe(!/motivo: 'sin_pase_prueba', ya_usada: true/.test(srv) && !/return \{ puede: false, motivo: 'sin_pase_prueba' \}/.test(srv), 'servidor-real', 'el servidor ya no devuelve la prueba «siempre gastada» con «Sin pase (prueba)»')
  const estado = srv.slice(srv.indexOf('async function estadoDelPase'), srv.indexOf('async function usarHoy'))
  debe(/pruebaDeLaCuenta\(userId, c\)/.test(estado) && /sinPase \? \[\] :/.test(estado) && /sinPase \? true :/.test(estado), 'servidor-estado', 'con «Sin pase (prueba)»: cobro puesto, sin pase y la prueba leída de la tabla (`hoy_prueba`)')
  const pago = sinComentarios(leer('src/lib/pago.ts'))
  const enHoy = pago.match(/export function pagoActivoEnHoy\(\)[^{]*\{([\s\S]*?)\n\}/)?.[1] ?? ''
  debe(!/sinPasePruebaActivo/.test(enHoy) && /enDiaDePrueba/.test(enHoy), 'pago-en-hoy', '`pagoActivoEnHoy()` deja que el día de prueba abra HOY también con «Sin pase (prueba)»')
  const activo = pago.match(/export function pagoActivo\(\)[^{]*\{([\s\S]*?)\n\}/)?.[1] ?? ''
  debe(/sinPasePruebaActivo\(\)\) return false/.test(activo) && !/enDiaDePrueba/.test(activo), 'pago-verdad', '`pagoActivo()` (el pase de verdad) sigue cerrado con «Sin pase (prueba)» y no mira el día de prueba')
}

const RUTA = '/?cuentas=off&logros=on&logrosDemo=1&apertura=0&hoy2=on&version=completa'
const sumar = (iso, d) => new Date(Date.parse(`${iso}T12:00:00Z`) + d * 86400000).toISOString().slice(0, 10)

async function parteNavegador(lanza, aMano) {
  const NOM = `${lanza ? 'lanza' : 'roma'}${aMano ? '-a-mano' : ''}`
  console.log(`2. Navegador · ${NOM}`)
  const v = await abrirViaje(lanza, { rutaApp: RUTA })
  const { a, ev } = v
  const P = `(await import('/src/lib/pago.ts'))`
  const ESTADOS = `(await import('/src/store/useSinPasePrueba.ts')).useSinPasePrueba`
  const estado = async () => JSON.parse(await ev(`(async () => { const p = ${P}; return JSON.stringify({ activo: p.pagoActivo(), enHoy: p.pagoActivoEnHoy(), zona: p.estadoDelPaseParaLaZona(), docs: p.estadoDelPaseParaDocumentos() }) })()`))
  const INICIO = '2027-06-08'
  try {
    // Fechas futuras (el viaje de pruebas ya pasó); «la hago yo» = página en blanco (planMode manual).
    await ev(`(async () => { const b = JSON.parse(window.__base); const n = b.days.filter((d) => !d.isReturnLeg).length; const fin = new Date(Date.UTC(2027, 5, 8 + n - 1)).toISOString().slice(0, 10); b.answers = { ...b.answers, dateRange: { start: '${INICIO}', end: fin } }; ${aMano ? "b.planMode = 'manual'; b.days = b.days.map((z) => ({ ...z, dayType: 'manual' }));" : ''} window.__base = JSON.stringify(b); ${R}.setState({ route: b }); return true })()`)
    // «Sin pase (prueba)» encendido, cobro puesto: como lo deja el servidor (V111g: la prueba es la real).
    await ev(`(async () => { const p = ${P}; const S = ${ESTADOS}
      sessionStorage.removeItem('trazo:version')
      history.replaceState(null, '', location.pathname + '?cuentas=off&logros=on&logrosDemo=1&apertura=0&hoy2=on&version=completa')
      S.setState({ activo: true, leido: true }); p.fijarEsperaDelSinPase(false); p.fijarServidorDiceSinPase(false, 'trip-v111g'); p.fijarDiaDePrueba(false); return true })()`)
    /** Pone el día de hoy (simulado) y lo que dice el servidor de la prueba; devuelve lo que se ve en HOY. */
    const poner = async (hoy, prueba, puede = false) => {
      await ev(`(async () => { const S = ${R}; S.setState({ route: JSON.parse(window.__base) }); S.getState().setDevSimulatedTodayIso('${hoy}')
        window.__pruebaDelPase = { cobro: true, conPase: false, puede: ${puede}, pruebaGastada: ${prueba.estado === 'gastada'}, sabido: true, prueba: ${JSON.stringify(prueba)} }
        window.__horaFalsa = 600; S.getState().setMode('today'); return true })()`)
      for (let i = 0; i < 24; i++) {
        await a.esp(500)
        const hay = await ev(`Boolean(document.querySelector('[data-hoy]'))`)
        if (hay) break
      }
      await a.esp(900)
      return JSON.parse(await ev(`JSON.stringify({ fila: document.querySelector('[data-hoy-aviso-prueba]')?.getAttribute('data-hoy-aviso-prueba') ?? null, texto: document.querySelector('[data-hoy-aviso-prueba]')?.textContent ?? '', modo: document.querySelector('[data-hoy]')?.getAttribute('data-hoy') ?? null, caja: document.querySelector('[data-hoy-caja-prueba]')?.getAttribute('data-hoy-caja-prueba') ?? null, t: document.body.innerText })`))
    }
    const dia1 = INICIO
    const dia2 = sumar(INICIO, 1)
    // ── 1. De 5 a 3 días ──
    let r = await poner(sumar(INICIO, -4), { estado: 'pendiente', tripId: null, fecha: dia1 })
    debe(r.fila === null && !/Te regalamos/.test(r.t), `${NOM}-4-antes`, `4 días antes: solo la cuenta atrás, sin regalo (${r.fila})`)
    r = await poner(sumar(INICIO, -3), { estado: 'pendiente', tripId: null, fecha: dia1 })
    debe(r.fila === 'prueba_primer_dia' && /TU DÍA DE PRUEBA.*HOY completo y gratis/.test(r.texto), `${NOM}-3-antes`, `3 días antes: sale el regalo (${r.fila}: ${r.texto.slice(0, 70)})`)
    if (CAPTURAS) await a.captura(`${DIR}/${NOM}_1_tres_dias_antes.jpg`)
    r = await poner(sumar(INICIO, -3), { estado: 'pendiente', tripId: null, fecha: dia2 })
    debe(r.fila === 'prueba_otro_dia' && /TU DÍA DE PRUEBA.*HOY completo y gratis/.test(r.texto), `${NOM}-3-antes-otro-dia`, `3 días antes, prueba el día 2: «Te regalamos un día…» (${r.fila})`)
    r = await poner(sumar(INICIO, -1), { estado: 'pendiente', tripId: null, fecha: dia1 })
    debe(r.fila === 'prueba_primer_dia', `${NOM}-creado-a-1-dia`, `viaje creado cuando falta 1 día: el aviso sale igual (${r.fila})`)
    // ── 2. «Sin pase (prueba)» como un viajero nuevo ──
    // La víspera de la prueba (la prueba es el día 2): «Mañana es tu día de prueba…»
    r = await poner(dia1, { estado: 'pendiente', tripId: null, fecha: dia2 })
    debe(r.fila === 'manana_es_prueba' && /Mañana es tu día de prueba/.test(r.texto), `${NOM}-vispera`, `la víspera: «Mañana es tu día de prueba…» (${r.fila})`)
    // El día de prueba abre SOLO HOY, con «Sin pase (prueba)» encendido.
    r = await poner(dia2, { estado: 'pendiente', tripId: null, fecha: dia2 }, true)
    let tiempo = null
    for (let i = 0; i < 40 && !tiempo; i++) { const s = await estado(); if (s.enHoy) tiempo = s; else await a.esp(500) }
    const st = await estado()
    debe(Boolean(tiempo) && !st.activo, `${NOM}-dia-prueba-abre-hoy`, `«Sin pase (prueba)» + día de prueba: HOY abierto y el pase de verdad cerrado (${JSON.stringify(st)})`)
    debe(st.zona === 'sin' && st.docs === 'sin', `${NOM}-dia-prueba-candados`, `la zona y los documentos siguen con candado (${JSON.stringify(st)})`)
    debe(!(await ev(`Boolean(document.querySelector('[data-hoy="sin-pase"]'))`)), `${NOM}-dia-prueba-hoy-entera`, 'se ve HOY entera, no la de «sin pase»')
    if (CAPTURAS) await a.captura(`${DIR}/${NOM}_2_dia_de_prueba_hoy.jpg`)
    // Al día siguiente: «¿Qué tal ayer con HOY?» y «Ya has usado tu día de prueba».
    r = await poner(sumar(INICIO, 2), { estado: 'gastada', tripId: null, fecha: dia2 }, false)
    debe(r.fila === 'tras_prueba' && /¿Qué tal ayer con HOY\?/.test(r.texto), `${NOM}-tras-prueba`, `al día siguiente: «¿Qué tal ayer con HOY?» (${r.fila})`)
    const s3 = await estado()
    debe(!s3.enHoy && !s3.activo, `${NOM}-tras-prueba-cerrado`, `y HOY vuelve a estar cerrado (${JSON.stringify(s3)})`)
    debe(/Ya has usado tu día de prueba/.test(r.t), `${NOM}-ya-usado`, 'sale «Ya has usado tu día de prueba»')
    if (CAPTURAS) await a.captura(`${DIR}/${NOM}_3_tras_la_prueba.jpg`)
    await ev(`(async () => { window.__pruebaDelPase = undefined; ${R}.getState().setMode('explore'); return true })()`)
  } finally {
    a.cerrar()
  }
}

if (QUE === 'todo' || QUE === 'codigo') parteCodigo()
if (QUE === 'todo' || QUE === 'roma') { await parteNavegador(false, false); await parteNavegador(false, true) }
if (QUE === 'todo' || QUE === 'lanza') { await parteNavegador(true, false); await parteNavegador(true, true) }
console.log(`\npruebaV111g: ${n} comprobaciones · ${fallos.length} fallos`)
process.exit(fallos.length ? 1 : 0)

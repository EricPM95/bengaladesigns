// V112e · los GRANDES MOMENTOS en mármol (medalla que sube, colección completa, gema en grande, chapas, «¡Tu colección crece!») y el aviso «Hora de comer» solo sin comida puesta.
//   APP_URL=http://localhost:5173 node scripts/destino/_conCola.mjs node scripts/destino/pruebaV112e.mjs [codigo|roma|lanza]     (sin argumento: todo)
// Con CAPTURAS=1 deja las capturas en docs/dias/V112e_capturas/. Un solo Chrome a la vez, cerrado al acabar. Sin Supabase de producción (demo de logros).
import fs from 'node:fs'
import os from 'node:os'
import { abrirViaje } from './_montajeV84.mjs'

const QUE = process.argv[2] ?? 'todo'
const va = (p) => QUE === 'todo' || QUE === p
const CAPTURAS = process.env.CAPTURAS === '1'
const DIR = 'docs/dias/V112e_capturas'
const fallos = []
let n = 0
const debe = (cond, regla, texto) => {
  n++
  console.log(cond ? '  ok' : '  MAL', regla, String(texto).slice(0, 300))
  if (!cond) fallos.push({ regla, texto })
}
const leer = (f) => fs.readFileSync(f, 'utf8')
const sinComentarios = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')

/* ═══ 1. Código ═══ */
function parteCodigo() {
  console.log('1. El código (sin navegador)')
  const b = leer('src/components/logros/momentos/base.tsx')
  const p = leer('src/components/logros/momentos/pantallas.tsx')
  const d = leer('src/components/logros/momentos/PantallasDeDorados.tsx')
  const lv = leer('src/components/logros/momentos/LogrosDeViajero.tsx')
  const corte = (nombre, siguiente) => p.slice(p.indexOf(`function ${nombre}(`), p.indexOf(siguiente))
  debe(/marmol \? 'mo bg-marmol'/.test(b) && /TonoMarmol/.test(b), 'pieza', 'la pieza común (PantallaOscura marmol → bg-marmol + contexto de tinta y dorado)')
  debe(/<PantallaOscura[^>]*\bmarmol\b/.test(corte('PantallaSello', '/** Si en una misma ronda')), 'sello', 'la medalla que sube (también diamante) va en mármol')
  debe(!/FONDO_CALIDO|#33416B/.test(corte('PantallaSello', '/** Si en una misma ronda')), 'sello-sin-oscuro', 'la medalla ya no pinta el fondo oscuro ni el azul del diamante')
  debe(/<PantallaOscura marmol/.test(corte('PantallaPedazos', 'function PantallaColeccion')), 'gema', 'la gema en grande va en mármol')
  debe(/<PantallaOscura marmol/.test(corte('PantallaColeccion', '/* ── (V112d)')), 'coleccion', '«¡Colección completa!» va en mármol')
  debe(/<PantallaOscura marmol/.test(corte('PantallaChapa', 'export function pantallaEsMarmol')), 'chapa', 'las chapas (logros de viajero, Patrimonio, capital…) van en mármol')
  debe(/className="mo bg-marmol"/.test(lv) && !/radial-gradient\(120% 70%/.test(lv), 'crece', '«¡Tu colección crece!» (logros de viajero del final del viaje) va en mármol')
  debe(/fondo=\{FONDO_NOCHE\}/.test(corte('PantallaFinal7', 'function PantallaUnaMaravillaNueva')) && /#1E2744/.test(corte('PantallaUnaMaravillaNueva', 'export function tituloDeMomento')), 'azules', '«El final de las 7» y «Una maravilla nueva» siguen en azul noche')
  debe(/FONDO_EXCLUSIVO/.test(corte('PantallaExclusivo', 'function PantallaChapa')) && !/\bmarmol\b/.test(corte('PantallaExclusivo', 'function PantallaChapa')), 'exclusivo', 'los exclusivos siguen con su fondo holográfico/azul de ficha')
  debe(/FONDO_DORADO/.test(d) && !/\bmarmol\b/.test(sinComentarios(d)), 'dorados', 'los Dorados siguen con su fondo dorado')
  debe(/#46302A/.test(corte('PantallaSellado', 'function PantallaFinal7')) && !/\bmarmol\b/.test(corte('PantallaSellado', 'function PantallaFinal7')), 'pasaporte', 'el sello del pasaporte (país, destino, continente) sigue en cuero')
  debe(/pantallaEsMarmol/.test(leer('src/components/logros/pantallas/todos/Repetir.tsx')) && /claro/.test(leer('src/components/logros/momentos/Repeticion.tsx')), 'volver-a-ver', '[Volver a ver] de lo que es mármol también sale en mármol, con la cruz azul noche')
  // El aviso de comer
  const h = leer('src/lib/hoyComer.ts')
  debe(/export function comidaLibreDeAhora/.test(h), 'comida-libre', 'hay una función que dice cuándo el día NO tiene comida puesta')
  const c = leer('src/components/route/hoy/v2/ComerAhora.tsx')
  debe(/data-hoy-comida-pide/.test(c) && /sitio && nombre \? nombre/.test(c), 'comida-parada', 'con la comida puesta, la tarjeta lleva el nombre del restaurante (parada) y el «Pide…» dentro')
  const t = sinComentarios(p + b + lv)
  debe(!/\bsello\b|pedazo|trozo/i.test((t.match(/>[^<>{}\n]{3,}</g) ?? []).join(' ')), 'textos', 'sin «sello», «pedazo» ni «trozo» en los textos')
}

/* ═══ 2. Navegador ═══ */
const esperar = async (a, js, k = 40) => { for (let i = 0; i < k; i++) { if (await a.evaluar(js).catch(() => false)) return true; await a.esp(300) } return false }
const FONDO_DEL_DIALOGO = `(() => { const ds = [...document.querySelectorAll('[role=dialog][aria-modal=true]')].filter((d) => d.getClientRects().length); const d = ds.at(-1); if (!d) return null; const cs = getComputedStyle(d); return { etiqueta: d.getAttribute('aria-label'), imagen: cs.backgroundImage, color: cs.backgroundColor, marcado: d.getAttribute('data-fondo-pantalla'), texto: getComputedStyle(d).color } })()`
const esMarmol = (f) => Boolean(f) && /marmol-fondo/.test(f.imagen)
const cerrarTodo = (a) => a.evaluar("(() => { for (let i = 0; i < 6; i++) { const b = [...document.querySelectorAll('button')].filter((x) => x.getClientRects().length && /^(Seguir|Saltar)$/.test(x.textContent.trim())).at(-1); if (!b) break; b.click() } return true })()")

const CASOS = [
  // [nombre, clave de la demo, ¿mármol?]
  ['bronce', 'sello', true],
  ['plata', 'sello_s2', true],
  ['diamante', 'sello_diamante', true],
  ['coleccion_completa', 'coleccion', true],
  ['patrimonio', 'patrimonio', true],
  ['logro_de_viajero', 'viajero', true],
  ['pasaporte_pais', 'pais', false],
  ['maravilla', 'maravilla', false],
  ['emblema_oculto', 'emblema:panteon', false],
]

async function parteMomentos(lanza) {
  const nombre = lanza ? 'lanzarote' : 'roma'
  console.log(`2. ${lanza ? 'Lanzarote' : 'Roma'} · los grandes momentos`)
  const { a } = await abrirViaje(lanza, { sorpresas: true })
  try {
    await a.evaluar("(async () => { await import('/src/components/logros/momentos/demoMomentos.ts'); return true })()").catch(() => 0)
    for (let i = 0; i < 40 && !(await a.evaluar('Boolean(window.__momentos)').catch(() => false)); i++) await a.esp(500)
    for (const [caso, clave, marmol] of CASOS) {
      await a.evaluar(`window.__momentos.lanzar(${JSON.stringify(clave)})`)
      await a.esp(clave.startsWith('emblema') ? 2500 : 1500)
      const f = await a.evaluar(FONDO_DEL_DIALOGO)
      debe(f != null && (marmol ? esMarmol(f) : !esMarmol(f)), `${nombre}-${caso}`, `${nombre} · ${caso}: ${marmol ? 'fondo de mármol' : 'se queda con su fondo oscuro'} (${f?.etiqueta ?? 'sin pantalla'}; ${f?.marcado ?? '-'})`)
      if (marmol && f) {
        const [r, g, b] = (f.texto.match(/\d+/g) ?? []).map(Number)
        debe(r + g + b < 300, `${nombre}-${caso}-tinta`, `${nombre} · ${caso}: los textos van en tinta oscura (${f.texto})`)
      }
      if (CAPTURAS && ['bronce', 'plata', 'coleccion_completa', 'gema', 'logro_de_viajero', 'maravilla'].includes(caso)) { await a.esp(3500); await a.captura(`${DIR}/${nombre}_${caso}.jpg`, 85) }
      await cerrarTodo(a)
      await a.esp(500)
      await cerrarTodo(a)
    }
  } finally { a.cerrar() }
}

/* La comida: un día con la comida puesta y otro sin ella (a la hora de comer). */
async function parteComida(lanza, mano) {
  const nombre = (lanza ? 'lanzarote' : 'roma') + (mano ? '_mano' : '')
  console.log(`3. ${lanza ? 'Lanzarote' : 'Roma'} · ${mano ? 'sin comida puesta' : 'con comida puesta'}`)
  const { a, montar, dia: diaDe } = await abrirViaje(lanza, {})
  try {
    // El día con una comida entre las 12:55 y las 15:00 (y paradas antes y después).
    const dia0 = await a.evaluar(`(async () => { const r = JSON.parse(window.__base); const mm = (t) => { const [h, k] = String(t).split(':').map(Number); return h * 60 + k }
      const d = r.days.find((x) => !x.isReturnLeg && x.dayNumber >= 2 && x.stops.length > 2 && x.meals.some((m) => m.mealTime === 'lunch' && mm(m.time) >= 775 && mm(m.time) <= 900 && (m.chosenRestaurant ?? m.recommendedRestaurant)))
      if (!d) return null; const m = d.meals.find((x) => x.mealTime === 'lunch'); return { n: d.dayNumber, min: mm(m.time) + 5, hora: m.time, sitio: (m.chosenRestaurant ?? m.recommendedRestaurant).name } })()`)
    const dia = dia0 ? { ...dia0, iso: diaDe(dia0.n) } : null
    debe(Boolean(dia?.iso), `${nombre}-dia`, `${nombre}: hay un día con comida puesta a mediodía (${JSON.stringify(dia)})`)
    if (!dia?.iso) return
    const setup = `{ const d = r.days.find((x) => x.dayNumber === ${dia.n}); const mm = (t) => { const [h, k] = String(t).split(':').map(Number); return h * 60 + k }; d.stops.forEach((s) => { if (s.time && mm(s.time) < ${dia.min - 5} && !s.isBreak) s.checkedInAt = '${dia.iso}T10:00:00.000Z' }); ${mano ? 'd.meals = []' : ''} }`
    await montar({ iso: dia.iso, min: Math.max(dia.min, 13 * 60 + 5), setup })
    await a.esp(3000)
    const r = await a.evaluar(`(() => { const c = document.querySelector('[data-hoy-comida]'); const txt = document.body.innerText; return { tarjeta: Boolean(c), aviso: /Es hora de (comer|cenar)|Hora de (comer|cenar)/.test(txt), pide: Boolean(document.querySelector('[data-hoy-comida-pide]')), titulo: c?.querySelector('[data-hoy-comida-titulo]')?.textContent ?? null, ahora: /Ahora/.test(txt) } })()`)
    if (mano) debe(r.tarjeta && r.aviso, `${nombre}-aviso`, `${nombre}: sin comida puesta SÍ sale el aviso «Hora de comer» (${JSON.stringify(r)})`)
    else debe(r.tarjeta && !r.aviso && r.titulo === dia.sitio, `${nombre}-sin-aviso`, `${nombre}: con la comida puesta NO sale «Hora de comer»: la tarjeta es la parada de comida (${dia.sitio}) (${JSON.stringify(r)})`)
    if (CAPTURAS) await a.captura(`${DIR}/${nombre}_comida.jpg`, 85)
  } finally { a.cerrar() }
}

try { os.setPriority(process.pid, os.constants.priority.PRIORITY_BELOW_NORMAL) } catch {}
if (CAPTURAS) fs.mkdirSync(DIR, { recursive: true })
if (va('codigo')) parteCodigo()
if (va('roma')) { await parteMomentos(false); await parteComida(false, false); await parteComida(false, true) }
if (va('lanza')) { await parteMomentos(true); await parteComida(true, false); await parteComida(true, true) }
console.log(`\nPrueba de la V112e: ${n} comprobaciones · ${fallos.length} fallos`)
for (const f of fallos) console.log('  x', f.regla, f.texto)
process.exit(fallos.length ? 1 : 0)

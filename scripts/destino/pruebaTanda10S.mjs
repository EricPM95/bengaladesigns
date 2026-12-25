// La prueba de la Tanda 10S (agente C): los tres retoques de la 10N12 y el peso de la descarga.
//   · el texto del aviso de Logros;
//   · el botón de la cama en HOY: con pase sale, en el día de prueba sin sale NO;
//   · la ✕ de la lista del pase no pisa ningún texto al bajar (por geometría), a 390x844 y 375x667;
//   · la descarga al abrir, por debajo de 340 KB comprimidos (con un dist recién construido: se construye en una carpeta temporal;
//     con PESO_DIST=<carpeta> se mide esa en vez de construir).
//   APP_URL=http://localhost:5173 API_URL=http://localhost:8787 node scripts/destino/_conCola.mjs node scripts/destino/pruebaTanda10S.mjs
// Acaba imprimiendo «N comprobaciones · M fallos». Capturas en docs/dias/capturas_jutrip/10s_*.jpg
import fs from 'node:fs'
import path from 'node:path'
import { abrirApp } from './_enLaApp.mjs'
import { conViaje as conViajeComun, modulo, cuando as cuandoComun, esp as espComun } from './_10n5_comun.mjs'

let comprobaciones = 0
const fallos = []
const debe = (c, regla, texto) => {
  comprobaciones++
  if (!c) fallos.push({ regla, texto })
}
const BASE = process.env.APP_URL || 'http://localhost:5173'
const SALIDA = path.resolve('docs/dias/capturas_jutrip')
fs.mkdirSync(SALIDA, { recursive: true })
const leer = (f) => fs.readFileSync(f, 'utf8')
const foto = (n) => path.join(SALIDA, `10s_${n}.jpg`)
const TOPE_KB = 340

const store = "import('/src/store/useRouteStore.ts').then((m) => m.useRouteStore.getState())"

async function cerrarAvisos(a) {
  for (let i = 0; i < 4; i++) {
    const hecho = await a.evaluar("(() => { const b = Array.from(document.querySelectorAll('button')).find((x) => /^(Entendido|Vale|Siguiente|Genial|Ya lo sé)$/.test((x.textContent || '').trim())); if (!b) return false; b.click(); return true })()")
    if (!hecho) break
    await a.esp(600)
  }
}

async function conViaje(pase, ancho = 390, alto = 844, ruta = '/?cuentas=off&logros=on&logrosDemo=1&version=gratis&apertura=0') {
  const antes = `try{localStorage.setItem('trazo:moneda-pase','EUR')}catch(x){}; window.__pruebaDelPase = ${JSON.stringify(pase)}`
  const a = await abrirApp(BASE, { ruta, antes, ancho, alto })
  for (let i = 0; i < 120 && !(await a.evaluar("typeof window.__rutaPrueba === 'function'")); i++) await a.esp(500)
  await a.evaluar('window.__rutaPrueba().then(() => true)')
  for (let i = 0; i < 60 && !(await a.evaluar("import('/src/store/useRouteStore.ts').then((m) => Boolean(m.useRouteStore.getState().route))")); i++) await a.esp(1000)
  await a.esp(3500)
  await cerrarAvisos(a)
  return a
}

const SIN = { cobro: true, conPase: false, puede: true, pruebaGastada: false }
const CON = { cobro: true, conPase: true, puede: true, pruebaGastada: false }
// V2 (15-nov): el botón de la cama de arriba (data-boton-cama-hoy) está BORRADO (y la fila solo existe en el HOY V2: estas pruebas abren con ?hoy2=on); lo que lo sustituye es la fila «Volver al alojamiento» de abajo (data-alojamiento-hoy, solo con pase). El nombre «camaEn» se queda para no tocar el resto.
const camaEn = (a) => a.evaluar("(() => { const e = document.querySelector('[data-alojamiento-hoy]'); return e ? e.getAttribute('data-alojamiento-hoy') : null })()")
const hoyEn = async (a, pase, iso, rango) => {
  await a.evaluar(`window.__pruebaDelPase = ${JSON.stringify(pase)}; true`)
  await a.evaluar(`${store}.then((s) => { ${rango ? `s.setRouteDateRange(${JSON.stringify(rango)});` : ''} s.setDevSimulatedTodayIso(${JSON.stringify(iso)}); s.setMode('today'); return true })`)
  await a.esp(2500)
  await cerrarAvisos(a)
}

/* ───────── 1. El aviso de Logros ───────── */
console.log('1. El aviso de Logros')
{
  const t = leer('src/lib/avisoPaseTextos.ts')
  const m = t.match(/logros:\s*\{[^}]*linea2:\s*'([^']*)'/)
  const linea = (m?.[1] ?? '').replace('{pase}', 'Pase Roma')
  debe(linea === 'Con el Pase Roma, consigues la medalla de cada destino que visitas, las colecciones y los emblemas secretos.', 'aviso', `el aviso de Logros dice lo pedido (${linea})`)
  debe(!/suma a tus logros del viaje/.test(t), 'aviso', 'el texto viejo de Logros ya no está')
}

/* ───────── 2. La cama en HOY ───────── */
console.log('2. La cama en HOY')
{
  const c = leer('src/components/route/hoy/HoyView.tsx')
  debe(/conCama\s*=\s*estado\?\.phase === 'during' && !diaDePrueba/.test(c), 'codigo', 'HoyView no pinta la cama en el día de prueba')
  const a = await conViaje(CON, 390, 844, '/?cuentas=off&logros=on&logrosDemo=1&version=completa&apertura=0&hoy2=on')
  try {
    await hoyEn(a, CON, '2026-10-18', { start: '2026-10-17', end: '2026-10-20' })
    debe((await camaEn(a)) !== null, 'con pase', 'con pase, en un día del viaje, la cama sale')
  } finally {
    a.cerrar()
  }
  const b = await conViaje({ ...SIN, prueba: { estado: 'pendiente', fecha: '2026-10-18', tripId: null } }, 390, 844, '/?cuentas=off&logros=on&logrosDemo=1&version=gratis&apertura=0&hoy2=on')
  try {
    // Día 17: durante el viaje y SIN ser el día de prueba (es el 18): HOY sin pase completo, sin cama.
    await hoyEn(b, { ...SIN, prueba: { estado: 'pendiente', fecha: '2026-10-18', tripId: null } }, '2026-10-18', { start: '2026-10-17', end: '2026-10-20' })
    const diaPrueba = await b.evaluar("Boolean(document.querySelector('[data-hoy]:not([data-hoy=\"sin-pase\"])'))")
    debe(diaPrueba, 'dia de prueba', 'el día de prueba HOY sale entero (no el HOY sin pase)')
    debe((await camaEn(b)) === null, 'dia de prueba', 'en el día de prueba sin pase la cama NO sale')
    await b.captura(foto('cama_dia_de_prueba'))
    await hoyEn(b, { ...SIN, prueba: { estado: 'pendiente', fecha: '2026-10-18', tripId: null } }, '2026-10-10')
    debe((await camaEn(b)) === null, 'sin pase', 'sin pase y fuera del día de prueba la cama tampoco sale')
  } finally {
    b.cerrar()
  }
}

// 3. (V111i) La lista del pase ya no existe (es un libro con la X fuera de las páginas): lo vigila pruebaV111i.

/* ───────── 4. La línea de fechas de la tarjeta de Mis viajes ───────── */
console.log('4. La línea de fechas de la tarjeta de Mis viajes, sin «N días»')
{
  const t = leer('src/components/logros/pantallas/perfil/TarjetaDeViaje.tsx')
  debe(!/fechasYDias/.test(t), 'codigo', 'la tarjeta ya no compone «fechas · N días»')
  const b = await conViajeComun({ ancho: 390, alto: 844, version: 'pago', ruta: '/?cuentas=off&logros=off&version=pago&apertura=0' })
  try {
    await b.evaluar(`${modulo('/src/store/usePerfilUi.ts')}.then((m) => { m.usePerfilUi.getState().abrir(); return true })`)
    await cuandoComun(b, "Boolean(document.querySelector('[data-fila-de-viajes]'))", 60)
    await espComun(1200)
    const r = await b.evaluar("Array.from(document.querySelectorAll('[data-tarjeta-de-viaje]')).map((c) => ({ fechas: c.querySelector('[data-fechas-del-viaje]')?.innerText.trim(), chips: Array.from(c.querySelectorAll('[data-chip-del-viaje]')).map((x) => x.innerText.trim()), etiqueta: c.querySelector('[data-etiqueta-texto]')?.innerText.trim() }))")
    debe(r.length >= 1, 'tarjeta', 'hay una tarjeta en Mis viajes')
    for (const c of r) {
      debe(Boolean(c.fechas) && !/\d+ días?/.test(c.fechas), 'tarjeta', `la línea de fechas de la tarjeta lleva solo las fechas, sin «N días» (${c.fechas})`)
      if (c.etiqueta) debe(c.chips.some((x) => /^\d+ días?$/.test(x)), 'tarjeta', 'los chips de debajo siguen diciendo «N días»')
    }
    await b.captura(foto('mis_viajes_fechas'))
  } finally {
    b.cerrar()
  }
}

/* ───────── 4b. Zonas de toque de 44 × 44 (Ajustes y la cama de HOY) ───────── */
console.log('4b. Zona de toque de 44 × 44 sin cambiar lo que se ve (Ajustes y la cama de HOY)')
{
  const { medirZonaToque } = await import('./_zonaToque.mjs')
  const b = await conViajeComun({ ancho: 390, alto: 844, version: 'pago', ruta: '/?cuentas=off&logros=on&logrosDemo=1&version=pago&apertura=0' })
  const juzga = (m, nombre) => {
    debe(m !== null, 'toque', `${nombre}: existe`)
    if (!m) return
    debe(Math.abs(m.w - 40) < 0.6 && Math.abs(m.h - 40) < 0.6, 'toque', `${nombre}: a la vista sigue de 40 × 40 (${m.w} × ${m.h})`)
    debe(m.zona44, 'toque', `${nombre}: las 4 esquinas y el centro del cuadrado de 44 × 44 son el botón (${JSON.stringify(m.esquinas)} centro ${m.centro})`)
    debe(m.fuera.every(Boolean), 'toque', `${nombre}: 1 px fuera de la zona de 44 × 44 ya no es el botón (${JSON.stringify(m.fuera)})`)
  }
  try {
    await b.evaluar(`${modulo('/src/store/useRouteStore.ts')}.then((m) => { const e = m.useRouteStore.getState(); const n = e.route.days.length; const d = (k) => { const f = new Date('2026-12-01T12:00:00Z'); f.setUTCDate(f.getUTCDate() + k); return f.toISOString().slice(0, 10) }; e.setRouteDateRange({ start: '2026-12-01', end: d(n - 1) }); e.setDevSimulatedTodayIso(d(1)); e.setMode('today'); return true })`)
    await espComun(3000)
    // V2: la cama de HOY (data-boton-cama-hoy) ya no existe (la sustituye la fila «Volver al alojamiento», con su [Cómo llegar] de 44 px); solo se mide Ajustes.
    debe((await b.evaluar("document.querySelector('[data-boton-cama-hoy]')")) === null, 'toque', 'la cama de arriba de HOY ya no existe (V2)')
    await b.evaluar(`${modulo('/src/store/useRouteStore.ts')}.then((m) => { m.useRouteStore.getState().setMode('route'); return true })`)
    await b.evaluar(`${modulo('/src/store/usePerfilUi.ts')}.then((m) => { m.usePerfilUi.getState().abrir(); return true })`)
    await cuandoComun(b, "Boolean(document.querySelector('[data-ajustes]'))", 60)
    await espComun(1200)
    juzga(await b.evaluar(medirZonaToque('[data-ajustes]')), 'Ajustes del Perfil')
  } finally {
    b.cerrar()
  }
}

/* ───────── 5. El peso de la descarga ───────── */
console.log('5. El peso de la descarga')
{
  try {
    const { distFresco } = await import('./_distFresco.mjs')
    const { pesoAlAbrir } = await import('./_pesoAlAbrir.mjs')
    const dir = process.env.PESO_DIST || distFresco()
    const p = pesoAlAbrir(dir)
    const kb = p.gz / 1024
    console.log(`   al abrir: ${kb.toFixed(1)} KB comprimidos en ${p.filas.length} archivos (tope ${TOPE_KB} KB)`)
    debe(kb < TOPE_KB, 'peso', `la descarga al abrir pesa ${kb.toFixed(1)} KB, menos de ${TOPE_KB} KB`)
  } catch (e) {
    debe(false, 'peso', `no se ha podido medir el peso (${e.message})`)
  }
}

console.log(`\n${comprobaciones} comprobaciones · ${fallos.length} fallos`)
for (const f of fallos) console.log(`  ✗ [${f.regla}] ${f.texto}`)
process.exit(fallos.length ? 1 : 0)

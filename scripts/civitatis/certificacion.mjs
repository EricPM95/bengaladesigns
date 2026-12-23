/**
 * V108a · Certificación de la API de consulta de Civitatis: los 6 casos de uso del documento «Certificación API Consultiva».
 *
 *   node scripts/civitatis/certificacion.mjs
 *
 * - Usa el cliente de siempre (server/civitatis/cliente.js): las claves salen de .env.local (nunca se leen ni se escriben aquí) y el entorno de
 *   CIVITATIS_API_ENV (sandbox por defecto). PARA PASARLO CON LAS CLAVES DE PRODUCCIÓN: poner en .env.local las claves nuevas y
 *   CIVITATIS_API_ENV=production, y volver a lanzar este mismo comando (el script no cambia). El sandbox solo funciona de 7:00 a 2:00 (España).
 * - Escribe un archivo por caso en docs/civitatis/certificacion/logs/casoN.jsonl (JSON por líneas: fecha y hora, método, ruta y parámetros, estado,
 *   milisegundos y la respuesta RESUMIDA) y el documento relleno docs/civitatis/certificacion/RESULTADOS.md. Sin claves, sin token, sin datos de nadie.
 * - Ritmo: el del cliente (8 peticiones por segundo como mucho; el límite de Civitatis es 20).
 * - Se puede volver a pasar tal cual: cada pasada reescribe los logs y el documento.
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { config } from 'dotenv'
config({ path: '.env.local' })
import { crearClienteCivitatis, URL_BASE } from '../../server/civitatis/cliente.js'

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const CARPETA = path.join(RAIZ, 'docs/civitatis/certificacion')
const LOGS = path.join(CARPETA, 'logs')
fs.mkdirSync(LOGS, { recursive: true })

const cliente = crearClienteCivitatis()
const ENTORNO = cliente.entorno
const IDIOMA = 'es'
const MONEDA = 'EUR'
const ROMA = 19
const ACT = { vaticanos: 84, coliseo: 3834, guiadaColiseo: 83, sanPedro: 75875 }

const sumar = (dias) => new Date(Date.now() + dias * 86400000).toISOString().slice(0, 10)
const DESDE = sumar(30)
const HASTA = sumar(44)

let casoActual = 0
const lineas = {}
function registrar(caso, linea) {
  ;(lineas[caso] ??= []).push(JSON.stringify(linea))
}

/** Una llamada con su registro. `resumir(datos)` devuelve el resumen que se guarda (nunca la respuesta entera). */
async function llamar(caso, metodo, ruta, { consulta = null, cuerpo = null, resumir = null } = {}) {
  const t0 = Date.now()
  const x = await cliente.pedir(ruta, { metodo, consulta, cuerpo })
  const ms = Date.now() - t0
  let resumen = null
  try {
    resumen = x.ok ? (resumir ? resumir(x.datos) : null) : { motivo: x.motivo, mensaje: x.mensaje ?? null }
  } catch (e) {
    resumen = { fallo_al_resumir: String(e?.message ?? e) }
  }
  registrar(caso, { fecha: new Date().toISOString(), entorno: ENTORNO, metodo, ruta, consulta, cuerpo, estado: x.estado ?? (x.ok ? 200 : null), ok: x.ok, ms, resumen })
  return x
}

const lista = (d) => (Array.isArray(d) ? d : [])
const resumenActividad = (a) => ({ id: a.id, title: a.title, minimumPrice: a.minimumPrice ?? null, currency: a.currency ?? null, originalPrice: a.originalPrice ?? null })
const completa = (a) => a && a.id != null && a.title && a.minimumPrice != null && a.currency

const informe = { casos: {} }

// ─── Caso 1: autenticación ──────────────────────────────────────────────────────────────────────────────────────────────────────────
async function caso1() {
  casoActual = 1
  let auth = { estado: null, expiresIn: null, token: false }
  const t0 = Date.now()
  try {
    const r = await fetch(`${URL_BASE[ENTORNO]}/auth`, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ username: process.env.CIVITATIS_API_USER, password: process.env.CIVITATIS_API_PASSWORD }) })
    const c = await r.json().catch(() => null)
    auth = { estado: r.status, expiresIn: c?.expiresIn ?? null, token: Boolean(c?.token) }
  } catch (e) {
    auth = { estado: null, expiresIn: null, token: false, error: 'sin_conexion' }
  }
  registrar(1, { fecha: new Date().toISOString(), entorno: ENTORNO, metodo: 'POST', ruta: '/auth', cuerpo: '(usuario y clave ocultos)', estado: auth.estado, ok: auth.estado === 200, ms: Date.now() - t0, resumen: { token: auth.token ? '(token oculto)' : null, expiresIn: auth.expiresIn } })
  const paises = await llamar(1, 'GET', '/countries', { resumir: (d) => ({ paises: lista(d).length }) })
  informe.casos[1] = { auth, paisesEstado: paises.estado ?? null, ok: auth.estado === 200 && paises.ok && paises.estado === 200 }
  informe.paises = lista(paises.datos)
}

// ─── Caso 2: países, destinos y zonas ───────────────────────────────────────────────────────────────────────────────────────────────
async function caso2() {
  casoActual = 2
  const filas = []
  let ok = true
  const paises = await llamar(2, 'GET', '/countries', { resumir: (d) => ({ paises: lista(d).length }) })
  const todos = lista(paises.datos)
  const pais = (iso) => todos.find((p) => p.ISO2 === iso)
  informe.arrecife = null
  for (const [iso, buscar] of [['IT', 'Roma'], ['ES', 'Arrecife']]) {
    const p = pais(iso)
    if (!p) { ok = false; continue }
    const dest = await llamar(2, 'GET', `/countries/${p.id}/destinations`, { consulta: { lang: IDIOMA }, resumir: (d) => ({ destinos: lista(d).length, ejemplos: lista(d).slice(0, 5).map((x) => ({ id: x.id, name: x.name })) }) })
    if (!dest.ok) ok = false
    const d = lista(dest.datos).find((x) => x.name === buscar)
    if (d) {
      if (buscar === 'Arrecife') informe.arrecife = d.id
      const det = await llamar(2, 'GET', `/destinations/${d.id}`, { resumir: (x) => ({ id: x.id, name: x.name, countryId: x.countryId, zoneId: x.zoneId ?? null, hasActivities: x.hasActivities ?? null, gps: x.gps ?? null }) })
      filas.push({ lang: IDIOMA, countryId: p.id, pais: p.name, destinationId: d.id, nombre: det.datos?.name ?? d.name, zoneId: det.datos?.zoneId ?? null, ok: det.ok })
      if (!det.ok) ok = false
    } else { ok = false; filas.push({ lang: IDIOMA, countryId: p.id, pais: p.name, destinationId: null, nombre: `(${buscar} no aparece)`, zoneId: null, ok: false }) }
  }
  informe.casos[2] = { filas, ok: ok && paises.ok }
}

// ─── Caso 3: actividades y precios ──────────────────────────────────────────────────────────────────────────────────────────────────
async function caso3() {
  casoActual = 3
  const filas = []
  let ok = true
  informe.listados = {}
  const destinos = [['Roma', ROMA], ['Arrecife (Lanzarote)', informe.arrecife]]
  for (const [nombre, id] of destinos) {
    if (id == null) { ok = false; continue }
    const x = await llamar(3, 'GET', `/destinations/${id}/activities`, { consulta: { lang: IDIOMA, currency: MONEDA }, resumir: (d) => ({ actividades: lista(d).length, con_todos_los_campos: lista(d).filter(completa).length, con_originalPrice_mayor: lista(d).filter((a) => Number(a.originalPrice) > Number(a.minimumPrice)).length, primeras5: lista(d).slice(0, 5).map(resumenActividad) }) })
    informe.listados[nombre] = lista(x.datos)
    for (const a of lista(x.datos).slice(0, 5)) filas.push({ destino: nombre, ...resumenActividad(a), ok: completa(a) })
    if (!x.ok || lista(x.datos).length === 0) ok = false
    // Si no hay ninguna actividad con los campos, KO; si faltan en alguna de las 5 apuntadas, se dice.
    if (lista(x.datos).slice(0, 5).some((a) => !completa(a))) ok = false
  }
  const b = await llamar(3, 'POST', '/search', { cuerpo: { searchText: 'Coliseo', lang: IDIOMA, currency: MONEDA, destinationId: ROMA }, resumir: (d) => ({ resultados: lista(d?.activities ?? d).length, primeras5: lista(d?.activities ?? d).slice(0, 5).map(resumenActividad) }) })
  for (const a of lista(b.datos?.activities ?? b.datos).slice(0, 5)) filas.push({ destino: 'Búsqueda «Coliseo»', ...resumenActividad(a), ok: completa(a) })
  if (!b.ok) ok = false
  informe.casos[3] = { filas, ok }
}

// ─── Caso 4: detalle y pasajeros ────────────────────────────────────────────────────────────────────────────────────────────────────
async function caso4() {
  casoActual = 4
  const filas = []
  let ok = true
  informe.detalles = {}
  for (const [nombre, id] of Object.entries(ACT)) {
    const x = await llamar(4, 'GET', `/activities/${id}`, { consulta: { currency: MONEDA }, resumir: (a) => ({ id: a.id, title: a.title, score: a.score ?? null, reviews: a.reviews ?? null, MinimumPaxPerBooking: a.MinimumPaxPerBooking ?? a.minimumPaxPerBooking ?? null, minimumPaxPerActivity: a.minimumPaxPerActivity ?? null, maximumPaxPerActivity: a.maximumPaxPerActivity ?? null, isCategoryPaxGroup: a.isCategoryPaxGroup ?? null, hasDynamicPrice: a.hasDynamicPrice ?? null, minimumPrice: a.minimumPrice ?? null, originalPrice: a.originalPrice ?? null, currency: a.currency ?? null }) })
    let a = x.datos
    let origen = 'GET /activities/{id}'
    if (!x.ok) {
      // En el sandbox algunas fichas dan 404 aunque la actividad exista (sale en /search y tiene calendario): se apuntan sus datos de /search y la fila queda como KO.
      const clave = { borghese: 'Borghese', santangelo: 'Sant Angelo' }[nombre] ?? nombre
      const b = await llamar(4, 'POST', '/search', { cuerpo: { searchText: clave, lang: IDIOMA, currency: MONEDA, destinationId: ROMA }, resumir: (d) => ({ resultados: lista(d).length, encontrada: lista(d).some((r) => r.id === id) }) })
      a = lista(b.datos).find((r) => r.id === id) ?? null
      origen = a ? 'POST /search (la ficha da 404 en el sandbox)' : 'sin datos'
    }
    informe.detalles[id] = x.ok ? a : null
    filas.push({ nombre, activityId: id, titulo: a?.title ?? null, isCategoryPaxGroup: a?.isCategoryPaxGroup ?? null, MinimumPaxPerBooking: a?.MinimumPaxPerBooking ?? a?.minimumPaxPerBooking ?? 'no viene', minimumPaxPerActivity: a?.minimumPaxPerActivity ?? null, maximumPaxPerActivity: a?.maximumPaxPerActivity ?? null, hasDynamicPrice: a?.hasDynamicPrice ?? null, ok: x.ok, motivo: x.ok ? null : `ficha ${x.estado ?? x.motivo}; datos de ${origen}` })
  }
  ok = filas.every((f) => f.ok)
  informe.casos[4] = { filas, ok }
}

// ─── Caso 5: calendario ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
const resumenCalendario = (c) => ({ activityId: c.activityId, currency: c.currency, hasHours: c.hasHours, fechas: lista(c.schedule).length, primera: c.schedule?.[0]?.date ?? null, ultima: c.schedule?.[c.schedule.length - 1]?.date ?? null, baseRates: Object.keys(c.baseRates ?? {}).length })

/** Primera tarifa de un calendario: { date, hour, categoryId, price, originalPrice, quota }. */
function primeraTarifa(c) {
  const dia = lista(c?.schedule)[0]
  if (!dia) return null
  const br = c.baseRates?.[dia.baseRatesId?.[0]]
  const h = br?.hours?.[0]
  const cat = h?.rates?.[0]?.categories?.[0]
  if (!cat) return null
  return { date: dia.date, hour: h.hour ?? null, categoryId: cat.id, categoryText: cat.text ?? null, price: cat.price, originalPrice: cat.originalPrice ?? null, quota: h.quota ?? null }
}
/** Todas las categorías de un calendario (para buscar una con descuento). */
function conDescuento(c) {
  for (const dia of lista(c?.schedule)) {
    const br = c.baseRates?.[dia.baseRatesId?.[0]]
    for (const h of lista(br?.hours)) for (const r of lista(h.rates)) for (const cat of lista(r.categories)) if (Number(cat.originalPrice) > Number(cat.price)) return { date: dia.date, hour: h.hour, categoryId: cat.id, price: cat.price, originalPrice: cat.originalPrice }
  }
  return null
}

async function calendario(caso, id, moneda) {
  return llamar(caso, 'GET', `/calendar/activities/${id}`, { consulta: { dateFrom: DESDE, dateTo: HASTA, currency: moneda }, resumir: (c) => ({ ...resumenCalendario(c), primera_tarifa: primeraTarifa(c), con_descuento: conDescuento(c) }) })
}

async function caso5() {
  casoActual = 5
  const filas = []
  const monedas = []
  let ok = true
  // Una con horas (Coliseo) y una sin horas: se busca entre las actividades de Roma y de Lanzarote la primera con hasHours falso.
  const conHoras = await calendario(5, ACT.coliseo, MONEDA)
  const elegidas = [{ id: ACT.coliseo, cal: conHoras }]
  const candidatas = [...Object.values(ACT).filter((i) => i !== ACT.coliseo), ...Object.values(informe.listados).flatMap((l) => l.slice(0, 12).map((a) => a.id))]
  let sinHoras = null
  for (const id of [...new Set(candidatas)]) {
    const x = await calendario(5, id, MONEDA)
    if (x.ok && x.datos?.hasHours === false && lista(x.datos.schedule).length) { sinHoras = { id, cal: x }; break }
  }
  if (sinHoras) elegidas.push(sinHoras)
  else ok = false
  informe.sinHoras = sinHoras?.id ?? null
  informe.conDescuento = null
  for (const { id, cal } of elegidas) {
    const c = cal.datos
    if (!cal.ok || !c) { ok = false; continue }
    const f = primeraTarifa(c)
    filas.push({ activityId: id, currency: c.currency, hasHours: c.hasHours, date: f?.date ?? null, hour: f?.hour ?? null, categoryId: f?.categoryId ?? null, price: f?.price ?? null, originalPrice: f?.originalPrice ?? null, quota: f?.quota ?? null, ok: Boolean(f) })
    if (!f) ok = false
    const d = conDescuento(c)
    if (d && !informe.conDescuento) informe.conDescuento = { activityId: id, ...d }
    // Otra vez en USD.
    const usd = await calendario(5, id, 'USD')
    const g = usd.ok ? primeraTarifa(usd.datos) : null
    monedas.push({ activityId: id, categoryId: f?.categoryId ?? null, dateA: f?.date ?? null, priceA: f?.price ?? null, dateB: g?.date ?? null, priceB: g?.price ?? null, currency1: c.currency, price1: f?.price ?? null, currency2: usd.datos?.currency ?? null, price2: g?.price ?? null, ok: Boolean(g) && usd.datos?.currency === 'USD' && g.price !== f?.price })
  }
  if (monedas.some((m) => !m.ok)) ok = false
  // Extra (no es del documento): qué monedas del viajero admite Civitatis, para pedirle el precio TAL CUAL en la moneda del viajero (la app solo pide las que admite; las demás las convierte ella).
  const admitidas = []
  const rechazadas = []
  for (const m of ['EUR', 'USD', 'MXN', 'GBP', 'ARS', 'COP', 'CLP', 'BRL', 'PEN', 'CAD', 'CHF', 'AUD', 'JPY']) {
    const x = await calendario(5, ACT.coliseo, m)
    if (x.ok && x.datos?.currency === m) admitidas.push(m)
    else rechazadas.push(m)
  }
  informe.monedas = { admitidas, rechazadas }
  informe.casos[5] = { filas, monedas, ok }
}

// ─── Caso 6: calendario por destino ─────────────────────────────────────────────────────────────────────────────────────────────────
async function caso6() {
  casoActual = 6
  const filas = []
  let ok = true
  const intentos = [
    ['destinationId', ROMA, { destinationId: ROMA }, true],
    ['coordinate', 'Roma 41.8905, 12.4942 (5 km)', { coordinate: { latitude: '41.89049', longitude: '12.494159', distance: '5' } }, false],
  ]
  for (const [tipo, ref, cuerpo, obligatorio] of intentos) {
    const x = await llamar(6, 'POST', '/calendar/activities', { consulta: { dateFrom: DESDE, dateTo: sumar(33), lang: IDIOMA, currency: MONEDA, page: 1 }, cuerpo, resumir: (d) => ({ currentPage: d?.currentPage ?? null, totalPages: d?.totalPages ?? null, calendars: lista(d?.calendars).length, primer_calendario: lista(d?.calendars)[0] ? resumenCalendario(d.calendars[0]) : null }) })
    const bien = x.ok && x.datos?.currentPage != null && x.datos?.totalPages != null && Array.isArray(x.datos?.calendars)
    filas.push({ tipo, ref, rango: `${DESDE} a ${sumar(33)}`, currentPage: x.datos?.currentPage ?? null, totalPages: x.datos?.totalPages ?? null, calendars: lista(x.datos?.calendars).length, ok: bien, obligatorio, motivo: x.ok ? null : `${x.motivo ?? ''} ${x.mensaje ?? ''}`.trim() })
    if (obligatorio && !bien) ok = false
  }
  informe.casos[6] = { filas, ok }
}

// ─── El documento ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────
const ok_ = (b) => (b ? 'OK' : 'KO')
const v = (x) => (x == null ? '—' : String(x).replace(/\|/g, '/'))
function tabla(cols, filas) {
  return [`| ${cols.map((c) => c[0]).join(' | ')} |`, `| ${cols.map(() => '---').join(' | ')} |`, ...filas.map((f) => `| ${cols.map((c) => v(c[1](f))).join(' | ')} |`)].join('\n')
}

function escribirResultados() {
  const c = informe.casos
  const ahora = new Date().toISOString()
  const todos = Object.values(c)
  const md = []
  md.push('# JUTRIP · Resultados de la certificación de la API de consulta de Civitatis')
  md.push(`Entorno: **${ENTORNO}** · pasada del ${ahora} (UTC) · rango de fechas del calendario: ${DESDE} a ${HASTA} · idioma ${IDIOMA} · moneda ${MONEDA}.`)
  md.push('Los registros de cada llamada (fecha y hora, método, ruta con parámetros, estado, milisegundos y respuesta resumida; sin claves ni token) están en `docs/civitatis/certificacion/logs/casoN.jsonl`, un archivo por caso.')
  md.push('Cómo volver a pasarlo: `node scripts/civitatis/certificacion.mjs` (con las claves de producción en `.env.local` y `CIVITATIS_API_ENV=production`, el mismo comando).')
  md.push(`**Resumen: ${todos.filter((x) => x.ok).length} de ${todos.length} casos OK.** ` + Object.entries(c).map(([n, x]) => `Caso ${n}: ${ok_(x.ok)}`).join(' · '))

  md.push('## Caso de uso 1 · Autenticación y llamada de prueba')
  md.push(tabla([['Endpoint', (f) => f.e], ['expiresIn', (f) => f.x], ['HTTP status de prueba (esperado 200)', (f) => f.s], ['Resultado', (f) => f.r]], [
    { e: 'POST /auth', x: c[1].auth.expiresIn, s: c[1].auth.estado, r: ok_(c[1].auth.estado === 200) },
    { e: 'GET /countries', x: '—', s: c[1].paisesEstado, r: ok_(c[1].paisesEstado === 200) },
  ]))
  md.push(`Resultado del caso: **${ok_(c[1].ok)}**. El token se guarda solo en la memoria del servidor; aquí y en los registros solo aparece «(token oculto)».`)

  md.push('## Caso de uso 2 · Catálogo de países, destinos y zonas')
  md.push(tabla([['lang', (f) => f.lang], ['countryId', (f) => `${f.countryId} (${f.pais})`], ['destinationId', (f) => f.destinationId], ['Nombre del destino', (f) => f.nombre], ['zoneId', (f) => f.zoneId ?? 'no trae'], ['Resultado', (f) => ok_(f.ok)]], c[2].filas))
  md.push(`Resultado del caso: **${ok_(c[2].ok)}**. JUTRIP trabaja por destino, no por zona.`)

  md.push('## Caso de uso 3 · Listado de actividades y precios')
  md.push(tabla([['Destino / búsqueda', (f) => f.destino], ['activityId', (f) => f.id], ['Título', (f) => f.title], ['minimumPrice', (f) => f.minimumPrice], ['originalPrice', (f) => f.originalPrice], ['currency', (f) => f.currency], ['Resultado', (f) => ok_(f.ok)]], c[3].filas))
  md.push(`Resultado del caso: **${ok_(c[3].ok)}**.`)
  md.push('El precio de 16.500 € de la actividad 84 es el que devuelve el listado del sandbox; en la app usamos el precio del calendario.')

  md.push('## Caso de uso 4 · Detalle de actividad y reglas de pasajeros')
  md.push(tabla([['Actividad', (f) => f.nombre], ['activityId', (f) => f.activityId], ['isCategoryPaxGroup', (f) => f.isCategoryPaxGroup], ['MinimumPaxPerBooking', (f) => f.MinimumPaxPerBooking], ['minimumPaxPerActivity', (f) => f.minimumPaxPerActivity], ['maximumPaxPerActivity', (f) => f.maximumPaxPerActivity], ['hasDynamicPrice', (f) => f.hasDynamicPrice], ['Resultado', (f) => ok_(f.ok) + (f.motivo ? ` (${f.motivo})` : '')]], c[4].filas))
  md.push(`Resultado del caso: **${ok_(c[4].ok)}**. Las cuatro fichas se piden con GET /activities/{id}.`)

  md.push('## Caso de uso 5 · Calendario: disponibilidad y precios por día y horario')
  md.push(tabla([['activityId', (f) => f.activityId], ['currency', (f) => f.currency], ['hasHours', (f) => f.hasHours], ['date', (f) => f.date], ['hour', (f) => f.hour], ['categoryId', (f) => f.categoryId], ['price', (f) => f.price], ['originalPrice', (f) => f.originalPrice], ['quota', (f) => (f.quota === -1 ? '-1 (sin límite)' : f.quota)], ['Resultado', (f) => ok_(f.ok)]], c[5].filas))
  md.push('Misma consulta en otra moneda (EUR y USD):')
  md.push(tabla([['activityId', (f) => f.activityId], ['categoryId', (f) => f.categoryId], ['date A', (f) => f.dateA], ['price A', (f) => f.priceA], ['date B', (f) => f.dateB], ['price B', (f) => f.priceB], ['currency 1', (f) => f.currency1], ['price', (f) => f.price1], ['currency 2', (f) => f.currency2], ['price', (f) => f.price2], ['Resultado', (f) => ok_(f.ok)]], c[5].monedas))
  md.push(`Monedas que admite el calendario (probadas con la actividad 3834): ${informe.monedas?.admitidas.join(', ')}. Rechazadas (Currency not found): ${informe.monedas?.rechazadas.join(', ') || 'ninguna'}. JUTRIP pide a Civitatis la moneda del viajero tal cual cuando está en la primera lista; si no, pide EUR y convierte.`)
  md.push(`Actividad sin horas usada: ${informe.sinHoras ?? 'el sandbox no ha dado ninguna'}. Primera categoría con descuento (originalPrice > price) en el rango: ${informe.conDescuento ? JSON.stringify(informe.conDescuento) : 'ninguna en el sandbox'}.`)
  md.push(`Resultado del caso: **${ok_(c[5].ok)}**.`)

  md.push('## Caso de uso 6 · Calendario por destino / zona / coordenadas')
  md.push(tabla([['tipo (destinationId/zoneId/coordinate)', (f) => f.tipo], ['id/coords', (f) => f.ref], ['dateFrom-dateTo', (f) => f.rango], ['currentPage', (f) => f.currentPage], ['totalPages', (f) => f.totalPages], ['calendars recibidos', (f) => f.calendars], ['Resultado', (f) => ok_(f.ok) + (f.obligatorio ? '' : ' (opcional)') + (f.motivo ? ` — ${f.motivo}` : '')]], c[6].filas))
  md.push('No trabajamos por zona (`zoneId`): el caso por destino es el que usa JUTRIP; el de coordenadas se prueba por si sirve.')
  md.push(`Resultado del caso: **${ok_(c[6].ok)}**.`)

  md.push('## Cómo lo usa JUTRIP')
  md.push([
    'JUTRIP es una aplicación de viajes que organiza el viaje día a día. Somos afiliados y usamos la API de consulta.',
    '',
    '- **Qué enseñamos:** las actividades de cada sitio y de cada destino, con su foto, la nota y las opiniones (siempre de la ficha de la actividad, `GET /activities/{id}`, no de los listados), el precio «desde» y el calendario con los días y las horas disponibles.',
    '- **Precios:** el precio de cada día y de cada hora sale siempre del calendario. Si `originalPrice` es mayor que `price`, enseñamos el precio de antes tachado. Si `hasHours` es falso, el viajero solo elige el día. Si `hasDynamicPrice` es verdadero, no presentamos un precio fijo como si fuera el final. Si `isCategoryPaxGroup` es verdadero, hablamos de grupo y no de personas sueltas. La moneda del viajero se pide a Civitatis tal cual (`currency`).',
    '- **Reserva:** se hace siempre en Civitatis, con nuestro enlace de afiliado (`aid` y `cmp`). JUTRIP no cobra ni gestiona la reserva.',
    '- **Caché:** guardamos las respuestas como mucho 4 horas (el calendario, 1 hora).',
    '- **Ritmo:** nunca pasamos de 20 peticiones por segundo (nos quedamos en 8).',
    '- **Claves:** solo en nuestro servidor; nunca llegan al móvil ni a ningún registro.',
  ].join('\n'))
  fs.writeFileSync(path.join(CARPETA, 'RESULTADOS.md'), md.join('\n\n') + '\n')
}

// ─── Todo ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
const casos = [caso1, caso2, caso3, caso4, caso5, caso6]
for (const caso of casos) {
  try {
    await caso()
  } catch (e) {
    console.error(`Fallo en ${caso.name}:`, String(e?.message ?? e))
    informe.casos[caso.name.replace('caso', '')] = { ok: false, filas: [], monedas: [], auth: {}, error: true }
  }
}
for (let n = 1; n <= 6; n++) fs.writeFileSync(path.join(LOGS, `caso${n}.jsonl`), (lineas[n] ?? []).join('\n') + '\n')
escribirResultados()
console.log(`Entorno ${ENTORNO}. Peticiones: ${cliente.contador.peticiones}. Casos: ` + Object.entries(informe.casos).map(([n, x]) => `${n}=${ok_(x.ok)}`).join(' '))
fs.writeFileSync(path.join(CARPETA, 'resultado.json'), JSON.stringify({ fecha: new Date().toISOString(), entorno: ENTORNO, casos: Object.fromEntries(Object.entries(informe.casos).map(([n, x]) => [n, x.ok])), conDescuento: informe.conDescuento, sinHoras: informe.sinHoras, monedas: informe.monedas }, null, 1) + '\n')

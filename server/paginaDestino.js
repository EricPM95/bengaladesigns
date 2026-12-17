/**
 * (V21) LA PÁGINA DEL DESTINO: las actividades de Civitatis y los hoteles, con datos de verdad de cada destino.
 *   POST /api/destino-pagina  { destination }  →  { ok, destino, actividades: [...], excursiones: [...], todas: [...], hoteles: [...] }
 * `actividades` es la sección de la página del destino; `excursiones` (carrusel) y `todas` ([Ver todas]) son las de RESERVAS (V105c): sin entradas ni Free Tour.
 * ACTIVIDADES (V104b, la regla es la misma para TODOS los destinos): lo que MÁS SE VENDE. (1) Las entradas de los imprescindibles del destino (nivel 1 de sus datos, con su enlace en `_entradas.json`), (2) el Free Tour y (3) una excursión SOLO
 * si el destino la apunta entre lo más visitado (`data/dias/<destino>/_actividades.json` › `excursiones_entre_lo_mas_visitado`; sin el archivo, ninguna). Sin repetir el mismo tipo y de MÁS a MENOS vendido: por el número de opiniones de su enlace
 * (el dato de ventas que tenemos); las que no traen ese dato, detrás y por su prioridad en los datos del destino (el orden de «Entradas y Free Tour» y, si no, el orden de sus sitios). Nunca se inventa nota, opiniones ni precio; como mucho 7.
 * (Antes, V21: de `_civitatis.json` o de las excursiones del JSON del destino, solo las de nota 8,5 o más: en Roma salían solo excursiones.)
 * HOTELES: de `data/dias/<destino>/_hoteles.json` (uno por zona, elegidos por Eric; la nota y las opiniones son las de Booking del día de `nota_de`). Los marcados `pendiente` no salen.
 * Los enlaces de afiliado: los de los hoteles (Stay22) van tal cual; los de Civitatis los sella la app con nuestro `aid` al abrirlos. Sin precio de hoteles. Pura: no lee la red.
 */
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { entradasDe, excursionsFor, fotoPropiaDeParada, photosFor } from './engine/writtenDays.js'
import { excursionPagePayload } from './engine/excursionPage.js'
import { importanciaDeSitios } from '../shared/routeEngine/importanciaDeSitios.js'

const NOTA_MINIMA = 8.5
const MAXIMO = 7

/** Pura: de qué «tipo» es una actividad (para no repetir): Timanfaya, La Graciosa, Papagayo… Sin tipo conocido, ella misma. */
export function tipoDeActividad(nombre, id = '') {
  const t = `${nombre} ${id}`.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  const tipos = [
    ['graciosa', /graciosa/],
    ['lobos', /lobos/],
    ['fuerteventura', /fuerteventura|corralejo/],
    ['timanfaya', /timanfaya|fuego/],
    ['papagayo', /papagayo/],
    ['pompeya', /pompey|pompei|napoles|sorrento|amalfi/],
    ['florencia', /florencia|pisa/],
    ['venecia', /venecia/],
    ['tivoli', /tivoli|villa adriana|villa d.este/],
    ['ostia', /ostia/],
    ['vaticano', /vatican/],
    ['coliseo', /coliseo|foro romano|palatino/],
    ['catacumbas', /catacumba|via apia/],
  ]
  return tipos.find(([, re]) => re.test(t))?.[0] ?? id ?? nombre
}

const sobre10 = (nota, max) => (typeof nota === 'number' ? (max === 5 ? nota * 2 : nota) : null)

/** Pura: de una lista de actividades en bruto ({ id, nombre, foto, nota (sobre 10), opiniones, duracion, desde, url }) deja las que valen, sin repetir tipo, de más a menos opiniones. */
export function elegirActividades(brutas, { notaMinima = NOTA_MINIMA, maximo = MAXIMO } = {}) {
  const validas = brutas
    .filter((a) => a && a.nombre && a.url && typeof a.nota === 'number' && a.nota >= notaMinima && Number.isFinite(a.opiniones) && a.opiniones > 0)
    .sort((a, b) => b.opiniones - a.opiniones)
  const vistos = new Set()
  const salida = []
  for (const a of validas) {
    const tipo = tipoDeActividad(a.nombre, a.id)
    if (vistos.has(tipo)) continue
    vistos.add(tipo)
    salida.push({ ...a, tipo })
    if (salida.length >= maximo) break
  }
  return salida
}

/**
 * (V42 §2) El orden propio de un destino: una lista de ids (orden_actividades, dentro de excursions del JSON del destino o en su _civitatis.json). Las que estén en la lista van primero y en ese orden; el resto, detrás, como estaban.
 * Sin lista, no cambia nada (Roma y Lanzarote, como hoy). Madrid lo usará (MADRID_EXPLORAR.md). Pura.
 */
export function ordenarActividades(lista, orden) {
  if (!Array.isArray(orden) || orden.length === 0) return lista
  const pos = (a) => {
    const i = orden.indexOf(a.id)
    return i < 0 ? Number.MAX_SAFE_INTEGER : i
  }
  return lista.map((a, i) => ({ a, i })).sort((x, y) => pos(x.a) - pos(y.a) || x.i - y.i).map((x) => x.a)
}

const leer = (f) => (existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : null)

/** Las actividades en bruto de un destino (Civitatis del destino si lo tiene; si no, las excursiones de su JSON). */
export function actividadesEnBruto({ civitatis, datosDestino }) {
  const salida = []
  if (civitatis?.excursiones?.length) {
    for (const e of [...civitatis.excursiones, ...(civitatis.free_tours ?? [])]) {
      salida.push({ id: e.id, nombre: e.name, foto: e.photo_url ?? null, nota: sobre10(e.rating, e.rating_max), opiniones: e.review_count, duracion: e.duration_label ?? null, desde: typeof e.price_from_eur === 'number' ? e.price_from_eur : null, gratis: e.price_from_eur === 0, url: e.url ?? null, ...((civitatis.free_tours ?? []).includes(e) ? { free_tour: true } : {}) })
    }
    return salida
  }
  const ciudad = datosDestino?.excursions?.civitatis_city ?? String(datosDestino?.destination ?? '').toLowerCase()
  for (const o of datosDestino?.excursions?.options ?? []) {
    salida.push({
      id: o.id,
      nombre: o.name,
      // (V28) La foto PEQUEÑA de la tarjeta (`-list.jpg`, ~7 KB), no la grande (~730 KB): el iPhone tardaba en cargarla.
      foto: o.photo_url || o.photo_url_big || null,
      nota: sobre10(o.rating, o.rating_max),
      opiniones: o.review_count,
      duracion: o.duration_label ?? (o.duration_hours ? `${o.duration_hours} h` : null),
      desde: typeof o.price_from_eur === 'number' ? Math.round(o.price_from_eur) : null,
      gratis: o.price_from_eur === 0,
      url: o.civitatis_slug ? `https://www.civitatis.com/es/${ciudad}/${o.civitatis_slug}/` : null,
    })
  }
  return salida
}

/** Una foto nuestra, pequeña (`_p`), de un sitio del destino (`_fotos.json`); null si el sitio no la tiene guardada. Nunca se pide nada a Unsplash ni a Wikipedia (V93c). */
export function fotoPropiaPequena({ raiz, clave, datosDestino, nombre }) {
  try {
    const tabla = photosFor(clave)
    if (!tabla) return null
    const foto = fotoPropiaDeParada(tabla, datosDestino, nombre, null)
    if (!foto || foto.cuando === 'noche') return null
    const grande = `${tabla.carpeta}/${foto.archivo}`
    const pequena = grande.replace(/\.jpg$/, '_p.jpg')
    return existsSync(join(raiz, 'public', pequena)) ? pequena : existsSync(join(raiz, 'public', grande)) ? grande : null
  } catch {
    return null
  }
}

const aId = (texto) => String(texto).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '')

/**
 * (V104b) Las ENTRADAS de los imprescindibles de un destino, en bruto: por cada sitio de nivel 1 de sus datos con entrada que se compra (`_entradas.json`, con enlace), su primera entrada. Si el enlace también está en
 * `_enlaces_civitatis.json` (entradas) con su nota, opiniones y precio comprobados, salen esos (confianza media o alta); si no, solo lo que dice `_entradas.json` (nombre y precio «desde»), sin nota ni opiniones.
 * Dos sitios con el mismo enlace (el Coliseo y el Foro) salen una vez. Pura salvo la foto (archivos nuestros).
 */
export function entradasEnBruto({ raiz, clave, datosDestino, entradas, enlaces, pedidas = [] }) {
  // (V106e §7) Un sitio que el destino pide por su id en `orden_actividades` (Galería Borghese, Castillo de Sant'Angelo en Roma) sale aunque no sea de nivel 1: su enlace exacto ya está en `_enlaces_civitatis.json`.
  const pedidasSet = new Set(pedidas)
  const importancia = importanciaDeSitios(datosDestino)
  const porUrl = new Map((enlaces?.entradas ?? []).filter((e) => e?.url && e.confianza !== 'baja').map((e) => [e.url, e]))
  const salida = []
  const vistas = new Set()
  for (const place of datosDestino?.places ?? []) {
    if (!place?.name || !(importancia[place.name] || pedidasSet.has(`entrada_${aId(place.name)}`)) || place.entrada_de_pago) continue
    const entrada = (entradas?.[place.name] ?? []).find((e) => e?.url)
    if (!entrada || vistas.has(entrada.url)) continue
    vistas.add(entrada.url)
    const dato = porUrl.get(entrada.url) ?? null
    salida.push({
      id: `entrada_${aId(place.name)}`,
      nombre: dato?.titulo_civitatis ?? (String(entrada.nombre ?? '').toLowerCase().includes(String(place.name).toLowerCase().split(' ')[0]) ? entrada.nombre : place.name),
      foto: fotoPropiaPequena({ raiz, clave, datosDestino, nombre: place.name }),
      nota: typeof dato?.nota === 'number' ? dato.nota : null,
      opiniones: Number.isFinite(dato?.opiniones) ? dato.opiniones : null,
      duracion: null,
      desde: typeof dato?.desde === 'number' ? dato.desde : typeof entrada.desde === 'number' ? entrada.desde : null,
      gratis: (typeof dato?.desde === 'number' ? dato.desde : entrada.desde) === 0,
      url: entrada.url,
      categoria: 'entrada',
      sitio: place.name,
    })
  }
  return salida
}

/** (V104b) El Free Tour del destino en bruto, de los datos de su Free Tour (nota y opiniones solo si los trae). Con `_civitatis.json` y sus free tours (Lanzarote), salen los de ese archivo. */
export function freeTourEnBruto({ raiz, clave, datosDestino, civitatis }) {
  if (civitatis?.free_tours?.length) {
    return civitatis.free_tours.map((e) => ({ id: e.id, nombre: e.name, foto: e.photo_url ?? null, nota: sobre10(e.rating, e.rating_max), opiniones: e.review_count ?? null, duracion: e.duration_label ?? null, desde: typeof e.price_from_eur === 'number' ? e.price_from_eur : null, gratis: e.price_from_eur === 0, url: e.url ?? null, free_tour: true }))
  }
  const ft = datosDestino?.default_free_tour
  const url = ft?.url ?? ft?.en_ficha?.url ?? null
  if (!ft?.name || !url) return []
  const nota = ft.en_ficha?.valoracion ?? ft.rating
  const min = Number.isFinite(ft.duration_minutes) ? ft.duration_minutes : null
  return [{
    id: `free_tour_${aId(clave)}`,
    nombre: ft.name,
    foto: fotoPropiaPequena({ raiz, clave, datosDestino, nombre: ft.photo_from ?? ft.name }),
    nota: typeof nota === 'number' ? sobre10(nota, ft.rating_max) : null,
    opiniones: Number.isFinite(ft.en_ficha?.opiniones) ? ft.en_ficha.opiniones : null,
    duracion: min ? (min < 60 ? `${min} min` : `${Math.floor(min / 60)} h${min % 60 ? ` ${String(min % 60).padStart(2, '0')} min` : ''}`) : null,
    desde: 0,
    gratis: true,
    url,
    free_tour: true,
  }]
}

/**
 * (V104b) LA REGLA DE «ACTIVIDADES» (todos los destinos): lo que más se vende. Entradas de los imprescindibles + Free Tour + las excursiones que el destino apunta entre lo más visitado, sin repetir tipo, de MÁS a MENOS vendido.
 * «Vendido» = el número de opiniones de su enlace (lo único que tenemos de ventas); sin ese dato, detrás y por prioridad (`prioridad`: nombres de sitio en el orden de los datos del destino). Pura.
 */
export function ordenarPorMasVendido(brutas, prioridad = [], maximo = MAXIMO) {
  const rango = (a) => {
    const i = prioridad.indexOf(a.sitio ?? a.nombre)
    return i < 0 ? Number.MAX_SAFE_INTEGER : i
  }
  const tiene = (a) => Number.isFinite(a.opiniones) && a.opiniones > 0
  const lista = brutas
    .filter((a) => a && a.nombre && a.url)
    .map((a, i) => ({ a, i }))
    .sort((x, y) => (tiene(y.a) ? 1 : 0) - (tiene(x.a) ? 1 : 0) || (tiene(x.a) && tiene(y.a) ? y.a.opiniones - x.a.opiniones : rango(x.a) - rango(y.a)) || x.i - y.i)
    .map((x) => x.a)
  const vistos = new Set()
  const salida = []
  for (const a of lista) {
    const tipo = tipoDeActividad(a.nombre, a.id)
    if (vistos.has(tipo)) continue
    vistos.add(tipo)
    salida.push({ ...a, tipo })
    if (salida.length >= maximo) break
  }
  return salida
}

/** (V45 §5) Pura: de qué CATEGORÍA es (para los filtros de la página de todas): Free tours, Entradas, Excursiones (un día fuera: excursión, ferry, isla…) o Actividades (lo demás). */
export function categoriaDeActividad(a) {
  const t = `${a.nombre ?? ''}`.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  if (a.free_tour || /free ?tour|gratuit/.test(t)) return 'free_tour'
  if (a.categoria) return a.categoria
  if (/^entradas?\b|\bentradas? (a|al|para|del)\b|^billete|\bticket/.test(t) && !/tour|excursion/.test(t)) return 'entrada'
  if (/excursion|\bferry\b|\bisla\b|\bdesde\b|traslado|\bday ?trip\b/.test(t)) return 'excursion'
  return 'actividad'
}

/**
 * (V45 §5) Pura: TODAS las actividades de un destino (la página que abre [Ver todas] de RESERVAS): las del carrusel PRIMERO y en su orden, y luego lo demás (de Civitatis y nuestras) de más a menos opiniones, cada una con su categoría.
 * Sin repetir (por id ni por nombre). Solo las que tienen nombre y enlace.
 */
export function todasLasActividades(brutas, carrusel = []) {
  const norm = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
  const vistos = new Set()
  const salida = []
  const meter = (a) => {
    if (!a || !a.nombre || !a.url) return
    const k = norm(a.nombre)
    if (vistos.has(a.id) || vistos.has(k)) return
    vistos.add(a.id)
    vistos.add(k)
    salida.push({ ...a, categoria: categoriaDeActividad(a) })
  }
  for (const a of carrusel) meter(a)
  for (const a of [...brutas].sort((x, y) => (y.opiniones ?? 0) - (x.opiniones ?? 0))) meter(a)
  return salida
}

/**
 * (V105c, Eric) «EXCURSIONES Y ACTIVIDADES» DE RESERVAS (todos los destinos): solo excursiones y actividades (barco, kayak, clase de cocina…); NUNCA una entrada a un sitio ni el Free Tour (esos están en «Entradas y Free Tour»).
 *   · Con excursiones escritas (`_excursiones.json`, Roma): esas, todas, en el orden del archivo (Pompeya primero), con la foto, la nota y las opiniones de su opción del destino.
 *   · Sin ellas (Lanzarote): las de `_civitatis.json` (o las del JSON del destino), de más a menos opiniones; en el carrusel, sin repetir tipo y como mucho 7; en [Ver todas], todas.
 * NOTA: cuando llegue la API de Civitatis, TODAS (también las escritas a mano) se ordenan de más opiniones a menos. Pura.
 */
export function excursionesDeReservas({ clave, civitatis, datosDestino }) {
  const sirve = (a) => a && a.nombre && a.url && !a.free_tour && !['entrada', 'free_tour'].includes(categoriaDeActividad(a))
  const escritas = excursionPagePayload(clave, datosDestino)?.options ?? []
  if (escritas.length) {
    const opciones = new Map((datosDestino?.excursions?.options ?? []).map((o) => [o.id, o]))
    const archivo = new Map((excursionsFor(clave)?.excursiones ?? []).map((e) => [e.id, e]))
    const lista = escritas
      .map((e) => {
        const o = opciones.get(archivo.get(e.id)?.opcion ?? e.id) ?? null
        return {
          id: e.id,
          nombre: o?.name ?? [e.name_before, `${e.name_destination}${e.name_after}`].filter(Boolean).join(' '),
          foto: o?.photo_url || e.photo?.url || null,
          nota: sobre10(o?.rating, o?.rating_max),
          opiniones: Number.isFinite(o?.review_count) ? o.review_count : null,
          duracion: o?.duration_label ?? (e.duration_hours ? `${e.duration_hours} h` : null),
          desde: typeof e.price_from === 'number' ? Math.round(e.price_from) : null,
          gratis: e.price_from === 0,
          url: e.affiliate_url,
        }
      })
      .filter(sirve)
      .map((a) => ({ ...a, categoria: categoriaDeActividad(a) }))
    return { excursiones: lista, todas: lista }
  }
  const brutas = [...actividadesEnBruto({ civitatis, datosDestino }), ...(civitatis?.excursiones?.length ? actividadesEnBruto({ civitatis: null, datosDestino }) : [])].filter(sirve)
  const carrusel = ordenarPorMasVendido(brutas).map((a) => ({ ...a, categoria: categoriaDeActividad(a) }))
  return { excursiones: carrusel, todas: todasLasActividades(brutas, carrusel) }
}

/** Pura: los hoteles que salen (sin los pendientes ni los que no tienen todo). (V28, decisión de Eric) SIN etiqueta encima de la foto («Mejor nota de …» ni otra): foto, nombre, zona y nota con sus opiniones. */
export function hotelesDeLaPagina(archivo) {
  return (archivo?.hoteles ?? [])
    .filter((h) => !h.pendiente && h.nombre && h.stay22 && typeof h.nota === 'number' && Number.isFinite(h.opiniones))
    .map((h) => ({ id: h.id, nombre: h.nombre, zona: h.zona, nota: h.nota, opiniones: h.opiniones, nota_de: h.nota_de ?? null, foto: h.foto ?? null, foto_pequena: h.foto_pequena ?? null, enlace: h.stay22 }))
}

export function paginaDelDestino({ raiz, destination, datosDestino }) {
  const clave = String(destination ?? '').trim().toLowerCase()
  const dir = join(raiz, 'data', 'dias', clave)
  const civitatis = leer(join(dir, '_civitatis.json'))
  const brutas = actividadesEnBruto({ civitatis, datosDestino })
  // (V104b) El carrusel: lo que más se vende (ver arriba). Las excursiones, solo las que el destino apunta entre lo más visitado.
  const regla = leer(join(dir, '_actividades.json'))
  const masVisitadas = new Set(regla?.excursiones_entre_lo_mas_visitado ?? [])
  const prioridad = [...(datosDestino?.entradas_reservas_orden?.arriba ?? []), ...(datosDestino?.entradas_reservas_orden?.mas ?? []), ...(datosDestino?.places ?? []).map((p) => p.name)]
  const enBruto = [
    ...entradasEnBruto({ raiz, clave, datosDestino, entradas: entradasDe(clave), enlaces: leer(join(dir, '_enlaces_civitatis.json')), pedidas: civitatis?.orden_actividades ?? regla?.orden_actividades ?? datosDestino?.excursions?.orden_actividades ?? [] }),
    ...freeTourEnBruto({ raiz, clave, datosDestino, civitatis }),
    ...brutas.filter((e) => !e.free_tour && masVisitadas.has(e.id)),
  ]
  const actividades = ordenarActividades(ordenarPorMasVendido(enBruto, prioridad, regla?.maximo ?? MAXIMO), civitatis?.orden_actividades ?? regla?.orden_actividades ?? datosDestino?.excursions?.orden_actividades)
  // (V105c) Lo de RESERVAS va en la MISMA petición de siempre (/api/destino-pagina, estática, una vez por destino y sesión): 8-30 actividades × ~350 B = 3-10 KB; no hay bucle.
  const { excursiones, todas } = excursionesDeReservas({ clave, civitatis, datosDestino })
  const hoteles = hotelesDeLaPagina(leer(join(dir, '_hoteles.json')))
  return { ok: true, destino: destination, actividades, excursiones, todas, hoteles }
}

export function registrarRutaPaginaDestino(app, { raiz, findDatos }) {
  app.post('/api/destino-pagina', (req, res) => {
    const destination = String(req.body?.destination ?? '').trim()
    if (!destination) return res.status(400).json({ ok: false, error: 'Falta el destino.' })
    try {
      return res.json(paginaDelDestino({ raiz, destination, datosDestino: findDatos(destination) }))
    } catch (e) {
      console.error('[destino-pagina]', e?.message ?? e)
      // (V104f) Un fallo ya no se hace pasar por «no hay nada»: el móvil no lo guarda y lo vuelve a pedir.
      return res.status(500).json({ ok: false, destino: destination, actividades: [], excursiones: [], todas: [], hoteles: [] })
    }
  })
}

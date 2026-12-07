/**
 * (V96, parte 2) LOS EXCLUSIVOS EN EL PANEL: las cuatro tarjetas, el interruptor «Se puede ganar» y la clasificación.
 * Todo puro (sin base de datos): lo que lee de Supabase lo trae el repo (`exclusivosGanados`, `personasDe`, `exclusivosApagados`).
 */
export const EXCLUSIVOS = [
  { id: 'fundador', logro: 'viajero:fundador', nombre: 'Viajero fundador', linea: 'Estuviste aquí desde el primer año' },
  { id: 'cero', logro: 'viajero:probador', nombre: 'Edición Cero', linea: 'Probaste JUTRIP antes que nadie' },
  { id: 'huellas', logro: 'viajero:pionero', nombre: 'Primeras huellas', linea: 'Entre los primeros en pisar cada destino', porDestino: true },
  { id: 'anio', logro: 'viajero:edicion_anio', nombre: 'La edición del año', linea: 'Quien viaja a un destino en su año', porDestino: true },
]
export const IDS_DE_EXCLUSIVOS = EXCLUSIVOS.map((e) => e.id)
/** Cuántas filas se piden por exclusivo (la lista y la clasificación salen de ellas). */
export const MAXIMO_POR_EXCLUSIVO = 200

/**
 * (V96b) La edición del año es UN SOLO destino por año: en 2027, Roma (por defecto); Eric elige el de cada año en Panel › Exclusivos (se guarda en `app_config`, clave `edicion_del_anio`: { "2027": "roma", … }).
 * Un año con `null` o sin destino no da edición a nadie. Esta es la lista por defecto; lo que Eric guarda manda encima.
 */
export const EDICION_POR_DEFECTO = { 2027: 'roma' }
/** Pura: los destinos de edición de cada año (lo guardado manda sobre el defecto; `null` = ese año, ninguno). */
export const edicionesDelAnio = (guardado) => ({ ...EDICION_POR_DEFECTO, ...(guardado && typeof guardado === 'object' ? guardado : {}) })

/**
 * Lo que el motor calcula, SIN los exclusivos apagados y SIN las ediciones de un destino que no es el del año (solo los NUEVOS: lo que ya tenía guardada la persona se queda).
 * `items`: el Map del motor; `tienen`: las claves ya guardadas; `ediciones`: { año: destino } (ya mezclado con el defecto). Sin `ediciones`, solo se miran los apagados.
 */
export function sinExclusivosApagados(items, apagados, tienen = new Set(), ediciones = null) {
  const lista = Array.isArray(apagados) ? apagados : []
  if (lista.length === 0 && !ediciones) return items
  const fuera = new Set(EXCLUSIVOS.filter((e) => lista.includes(e.id)).map((e) => e.logro))
  const salida = new Map()
  for (const [k, it] of items) {
    if (tienen.has(k)) { salida.set(k, it); continue }
    if (fuera.has(it.logro)) continue
    if (ediciones && it.logro === 'viajero:edicion_anio' && ediciones[String(it.escalon)] !== it.destino) continue
    salida.set(k, it)
  }
  return salida
}

/** ¿Está apagado este exclusivo? (por su id: fundador · cero · huellas · anio) */
export const estaApagado = (apagados, id) => Array.isArray(apagados) && apagados.includes(id)

const fechaDe = (v) => (v ? new Date(v).toISOString() : null)
const ordenar = (filas) => [...filas].sort((a, b) => String(fechaDe(a.ganado_en)).localeCompare(String(fechaDe(b.ganado_en))) || String(a.user_id).localeCompare(String(b.user_id)))

/** Los ids de personas que hacen falta para nombrarlos (las filas que se enseñan y la clasificación). */
export function idsParaNombrar(ganados, { maximoLista = 100, maximoTop = 20 } = {}) {
  const ids = new Set()
  for (const e of EXCLUSIVOS) for (const f of ordenar(ganados?.[e.id]?.filas ?? []).slice(0, maximoLista)) ids.add(f.user_id)
  for (const c of clasificar(ganados).slice(0, maximoTop)) ids.add(c.user_id)
  return [...ids]
}

/** La clasificación: quién tiene más exclusivos, de más a menos (empate: quien consiguió antes el primero). */
export function clasificar(ganados) {
  const por = new Map()
  for (const e of EXCLUSIVOS) {
    for (const f of ganados?.[e.id]?.filas ?? []) {
      const x = por.get(f.user_id) ?? { user_id: f.user_id, total: 0, primero: null }
      x.total += 1
      const cuando = fechaDe(f.ganado_en)
      if (!x.primero || (cuando && cuando < x.primero)) x.primero = cuando
      por.set(f.user_id, x)
    }
  }
  return [...por.values()].sort((a, b) => b.total - a.total || String(a.primero).localeCompare(String(b.primero)) || String(a.user_id).localeCompare(String(b.user_id)))
}

/**
 * La respuesta del panel. `ganados`: { fundador: { filas, total }, cero, huellas, anio } con filas { user_id, destino, escalon, ganado_en };
 * `personas`: [{ id, nombre, email }]; `apagados`: ids apagados; `datos`: los datos de logros (nombre de cada destino y límite de Primeras huellas, límite de Edición Cero).
 */
export function armarPanelDeExclusivos({ ganados, personas = [], apagados = [], datos, ediciones = EDICION_POR_DEFECTO, anios = [], maximoLista = 100, maximoTop = 20 }) {
  const gente = new Map(personas.map((p) => [p.id, p]))
  const quien = (id) => gente.get(id) ?? { nombre: '', email: '' }
  const ciudad = (clave) => datos?.destinos?.[clave]?.ciudad ?? clave
  const tarjetas = EXCLUSIVOS.map((e) => {
    const g = ganados?.[e.id] ?? { filas: [], total: 0 }
    const filas = ordenar(g.filas)
    const contador = new Map()
    const todas = filas.map((f, i) => {
      const destino = e.porDestino ? String(f.destino ?? '') : ''
      const n = (contador.get(destino) ?? 0) + 1
      contador.set(destino, n)
      const p = quien(f.user_id)
      // El número solo lo llevan Edición Cero (su puesto entre quienes lo tienen) y Primeras huellas (su puesto en ese destino).
      const numero = e.id === 'cero' ? i + 1 : e.id === 'huellas' ? n : null
      const de = e.id === 'cero' ? (datos?.ajustes?.probador?.limite ?? null) : e.id === 'huellas' ? (datos?.destinos?.[destino]?.pionero?.limite ?? null) : null
      return { orden: i + 1, user_id: f.user_id, nombre: p.nombre || '', email: p.email || '', fecha: fechaDe(f.ganado_en), numero, de, destino: e.porDestino ? ciudad(destino) : '', destino_clave: e.porDestino ? destino : '', anio: e.id === 'anio' ? String(f.escalon ?? '') : '' }
    })
    const base = { id: e.id, nombre: e.nombre, linea: e.linea, se_puede_ganar: !estaApagado(apagados, e.id), total: Math.max(g.total ?? 0, filas.length), personas: todas.slice(0, maximoLista), limite: e.id === 'cero' ? (datos?.ajustes?.probador?.limite ?? null) : null }
    if (e.id !== 'anio') return base
    // (V96b) La edición del año va POR AÑO: cada año con su destino elegido y quién la tiene. Las de otro destino (de antes de esta regla) se cuentan aparte y NO se borran.
    const años = [...new Set([...anios.map(String), ...Object.keys(ediciones), ...todas.map((x) => x.anio)].filter(Boolean))].sort()
    return {
      ...base,
      por_anio: años.map((anio) => {
        const elegido = ediciones[anio] ?? null
        return { anio, destino: elegido, destino_nombre: elegido ? ciudad(elegido) : '', personas: todas.filter((x) => x.anio === anio).slice(0, maximoLista), fuera_de_edicion: todas.filter((x) => x.anio === anio && (elegido ? x.destino_clave !== elegido : true)).length }
      }),
      destinos: Object.keys(datos?.destinos ?? {}).map((clave) => ({ clave, nombre: ciudad(clave) })),
      fuera_de_edicion: todas.filter((x) => ediciones[x.anio] !== x.destino_clave).length,
    }
  })
  const clasificacion = clasificar(ganados).slice(0, maximoTop).map((c, i) => {
    const p = quien(c.user_id)
    return { puesto: i + 1, user_id: c.user_id, nombre: p.nombre || '', email: p.email || '', total: c.total }
  })
  const parcial = EXCLUSIVOS.some((e) => (ganados?.[e.id]?.total ?? 0) > (ganados?.[e.id]?.filas ?? []).length)
  return { ok: true, tarjetas, clasificacion, parcial }
}

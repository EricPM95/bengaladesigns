/**
 * (UNETE1) El servidor de mentira de «Edición Cero» y «Lista de espera» del Panel (SOLO desarrollo, `?logrosDemo=1`): contesta lo mismo que server/panel/inscripciones.js, con gente inventada y en memoria (nada se guarda ni va a ninguna base).
 * Solo sirve para ver las pantallas; los filtros, los contadores y el CSV de verdad los prueban `scripts/destino/pruebaUnete1.mjs` (con PGlite).
 */
interface Fila {
  id: string
  creado_en: string
  tipo: 'cero' | 'lista'
  nombre: string
  correo: string
  destino: string | null
  destinos: string[]
  otro_destino: string | null
  ida: string | null
  vuelta: string | null
  movil: string | null
  pais: string | null
  con_quien: string | null
  como: string | null
  comentario: string | null
  cuando: string | null
  origen: string | null
  estado: string
  fuera_de_fechas: boolean
  notas: string | null
  prioridad: boolean
  viene_de: string | null
}
const base = (o: Partial<Fila>): Fila => ({ id: '', creado_en: '2026-12-07T10:00:00Z', tipo: 'cero', nombre: '', correo: '', destino: null, destinos: [], otro_destino: null, ida: null, vuelta: null, movil: null, pais: null, con_quien: null, como: null, comentario: null, cuando: null, origen: null, estado: 'pendiente', fuera_de_fechas: false, notas: null, prioridad: false, viene_de: null, ...o })
const NOMBRES = ['Ana Ruiz', 'Bruno Díaz', 'Carla Soler', 'Diego Mora', 'Elena Pons', 'Fabio Rossi', 'Gema Lara', 'Hugo Vidal', 'Inés Marín', 'Jorge Peña', 'Karla Ortiz', 'Leo Brandt']
const DESTINOS = ['Roma', 'Barcelona', 'Madrid', 'Londres', 'París', 'Lisboa', 'Lanzarote']
const PAISES = ['España', 'México', 'Argentina', 'Chile', 'Colombia']
const COMOS = ['TikTok', 'Instagram', 'YouTube', 'Me lo han contado', 'Otro']
const filas: Fila[] = [
  ...NOMBRES.map((n, i): Fila => {
    const dia = 15 + ((i * 3) % 36) // del 15 de enero al 20 de febrero
    const ida = dia <= 31 ? `2027-01-${String(dia).padStart(2, '0')}` : `2027-02-${String(dia - 31).padStart(2, '0')}`
    return base({ id: `c${i}`, tipo: 'cero', nombre: n, correo: `${n.split(' ')[0].toLowerCase()}@ejemplo.es`, destino: DESTINOS[i % DESTINOS.length], ida, vuelta: ida.slice(0, 8) + '28', movil: i % 3 === 0 ? 'iPhone' : 'Android', pais: PAISES[i % PAISES.length], con_quien: 'En pareja', como: COMOS[i % COMOS.length], origen: i % 2 ? 'tiktok' : 'instagram', estado: i < 3 ? 'elegido' : 'pendiente', comentario: i === 4 ? 'Voy a mi luna de miel.' : null })
  }),
  base({ id: 'c99', tipo: 'cero', nombre: 'Marta Tardía', correo: 'marta@ejemplo.es', destino: 'Praga', ida: '2027-03-12', vuelta: '2027-03-18', movil: 'iPhone', pais: 'España', como: 'YouTube', fuera_de_fechas: true }),
  base({ id: 'l1', tipo: 'lista', nombre: 'Nora Vega', correo: 'nora@ejemplo.es', destinos: ['Roma', 'Lisboa'], otro_destino: 'Kioto', cuando: 'Abril-junio', movil: 'iPhone', como: 'TikTok', origen: 'tiktok', prioridad: true }),
  base({ id: 'l2', tipo: 'lista', nombre: 'Omar Gil', correo: 'omar@ejemplo.es', destinos: ['París'], cuando: 'Aún no lo sé', movil: 'Android', como: 'Instagram' }),
  base({ id: 'l3', tipo: 'lista', nombre: 'Paula Sanz', correo: 'paula@ejemplo.es', destinos: [], otro_destino: 'Seúl', cuando: 'Julio-septiembre', movil: 'Android', como: 'YouTube', origen: 'youtube' }),
]

const pedido = (url: URL, k: string): string => (url.searchParams.get(k) ?? '').trim()
function filtrar(url: URL, tipo: string): Fila[] {
  const q = pedido(url, 'q').toLowerCase()
  return filas
    .filter((f) => f.tipo === tipo)
    .filter((f) => {
      const destino = pedido(url, 'destino')
      if (destino && !(tipo === 'cero' ? f.destino === destino : destino === '__otro' ? Boolean(f.otro_destino) : f.destinos.includes(destino))) return false
      const mes = pedido(url, 'mes')
      if (mes && Number(f.ida?.slice(5, 7)) !== Number(mes)) return false
      for (const k of ['movil', 'como', 'estado', 'cuando'] as const) if (pedido(url, k) && f[k] !== pedido(url, k)) return false
      if (pedido(url, 'pais') && (f.pais ?? '').toLowerCase() !== pedido(url, 'pais').toLowerCase()) return false
      if (pedido(url, 'origen') && (f.origen ?? '').toLowerCase() !== pedido(url, 'origen').toLowerCase()) return false
      if (pedido(url, 'fuera') && f.fuera_de_fechas !== (pedido(url, 'fuera') === 'si')) return false
      if (pedido(url, 'prioridad') && f.prioridad !== (pedido(url, 'prioridad') === 'si')) return false
      return !q || f.nombre.toLowerCase().includes(q) || f.correo.includes(q)
    })
    .sort((a, b) => (tipo === 'cero' ? (a.ida ?? '9').localeCompare(b.ida ?? '9') : Number(b.prioridad) - Number(a.prioridad)))
}
const cuenta = (xs: (string | null)[]): { destino: string; n: number }[] => {
  const m = new Map<string, number>()
  for (const x of xs) m.set(x ?? '—', (m.get(x ?? '—') ?? 0) + 1)
  return [...m].map(([destino, n]) => ({ destino, n })).sort((a, b) => b.n - a.n)
}
const unicos = (xs: (string | null)[]): string[] => [...new Set(xs.filter((x): x is string => Boolean(x)))].sort()

export function responder(ruta: string, url: URL, c: Record<string, unknown>, opciones: { metodo?: string; cuerpo?: unknown }): unknown {
  if (!ruta.startsWith('/api/admin/inscripciones')) return undefined
  const metodo = opciones.metodo ?? (opciones.cuerpo ? 'POST' : 'GET')
  const cero = filas.filter((f) => f.tipo === 'cero')
  const lista = filas.filter((f) => f.tipo === 'lista')
  if (ruta === '/api/admin/inscripciones/resumen') {
    const elegidos = cero.filter((f) => f.estado === 'elegido')
    const porEstado: Record<string, number> = {}
    for (const f of cero) porEstado[f.estado] = (porEstado[f.estado] ?? 0) + 1
    const otros = lista.filter((f) => f.otro_destino)
    return {
      ok: true,
      cero: { total: cero.length, por_estado: porEstado, elegidos: elegidos.length, elegidos_android: elegidos.filter((f) => f.movil === 'Android').length, elegidos_iphone: elegidos.filter((f) => f.movil === 'iPhone').length, elegidos_por_destino: cuenta(elegidos.map((f) => f.destino)), por_destino: cuenta(cero.map((f) => f.destino)), fuera_de_fechas: cero.filter((f) => f.fuera_de_fechas).length, paises: unicos(cero.map((f) => f.pais)), como: unicos(cero.map((f) => f.como)), origenes: unicos(cero.map((f) => f.origen)) },
      lista: { total: lista.length, prioridad: lista.filter((f) => f.prioridad).length, por_destino: cuenta(lista.flatMap((f) => f.destinos)), otro_total: otros.length, otro: cuenta(otros.map((f) => (f.otro_destino ?? '').toLowerCase())).map((o) => ({ texto: o.destino, n: o.n })), por_cuando: [], como: unicos(lista.map((f) => f.como)), origenes: unicos(lista.map((f) => f.origen)) },
    }
  }
  if (ruta === '/api/admin/inscripciones/csv') return filtrar(url, pedido(url, 'tipo') === 'lista' ? 'lista' : 'cero').map((f) => [f.nombre, f.correo, f.destino ?? f.destinos.join(' / ')].join(',')).join('\r\n')
  if (ruta === '/api/admin/inscripciones/cambiar' && metodo === 'POST') {
    const f = filas.find((x) => x.id === c.id)
    if (!f) return null
    if (typeof c.estado === 'string') f.estado = c.estado
    if (typeof c.notas === 'string') f.notas = c.notas || null
    return { ok: true, fila: f }
  }
  if (ruta === '/api/admin/inscripciones/a-lista' && metodo === 'POST') {
    const f = filas.find((x) => x.id === c.id && x.tipo === 'cero')
    if (!f || f.estado === 'elegido') return null
    f.estado = 'lista de espera'
    filas.push(base({ id: `l${filas.length}`, tipo: 'lista', nombre: f.nombre, correo: f.correo, destinos: f.destino ? [f.destino] : [], movil: f.movil, como: f.como, origen: f.origen, prioridad: true, viene_de: f.id }))
    return { ok: true, lista_id: filas[filas.length - 1].id, nueva: true }
  }
  if (ruta === '/api/admin/inscripciones') {
    const tipo = pedido(url, 'tipo') === 'lista' ? 'lista' : 'cero'
    const pagina = Math.max(1, Number(pedido(url, 'pagina')) || 1)
    const todas = filtrar(url, tipo)
    return { ok: true, tipo, total: todas.length, filas: todas.slice((pagina - 1) * 50, pagina * 50), pagina, por_pagina: 50, hay_mas: todas.length > pagina * 50 }
  }
  return null
}

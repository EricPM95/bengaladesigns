/**
 * (UNETE1) LOS DOS APARTADOS NUEVOS DEL PANEL: «Edición Cero» y «Lista de espera» (la gente que se apunta en jutrip.app/unete; tabla `inscripciones`, MIGRACION_UNETE1.sql).
 *   GET  /api/admin/inscripciones/resumen                 → los contadores (calculados en la base): { ok, cero: {...}, lista: {...} }
 *   GET  /api/admin/inscripciones?tipo=cero|lista&destino=&mes=&semana=&movil=&pais=&como=&origen=&estado=&fuera=si|no&cuando=&prioridad=si|no&q=&pagina=
 *                                                         → { ok, tipo, total, filas, pagina, por_pagina, hay_mas }  (50 por página)
 *   GET  /api/admin/inscripciones/csv?(los mismos filtros) → el CSV de lo filtrado (hasta 5.000 filas; si hay más, la cabecera X-Hay-Mas: 1 y X-Total)
 *   POST /api/admin/inscripciones/cambiar  { id, estado?, notas? }     → la fila cambiada
 *   POST /api/admin/inscripciones/a-lista  { id }                      → { ok, lista_id, nueva }   («Pasar a lista de espera»: crea la fila 'lista' con prioridad)
 * Todas por el mismo guardián que el resto de /api/admin/* (401 sin sesión, 403 si no es administrador). Los contadores y los filtros se calculan en la base de datos (funciones `inscripcion*`), nunca se baja la tabla entera:
 * la lista baja 50 filas (~25 KB) por página y el resumen una fila de ~3 KB. Cada cuánto: solo cuando el administrador abre el apartado, cambia un filtro (con 250 ms de espera) o pulsa algo. Nada en bucle.
 */
import { rpc } from './guardian.js'

export const POR_PAGINA = 50
export const TOPE_CSV = 5000
export const ESTADOS = ['pendiente', 'elegido', 'lista de espera', 'descartado']
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const SINO = new Set(['si', 'no'])

/** Pura: de la dirección (`?destino=Roma&mes=1…`) a los filtros que entiende la base. Solo claves conocidas, con tope de longitud. */
export function filtrosDe(q = {}, tipo = 'cero') {
  const t = (v, max = 100) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, max) : '')
  const n = (v, min, max) => {
    const x = Number(v)
    return Number.isInteger(x) && x >= min && x <= max ? String(x) : ''
  }
  const f = {
    tipo: tipo === 'lista' ? 'lista' : 'cero',
    destino: t(q.destino, 60),
    mes: n(q.mes, 1, 12),
    semana: n(q.semana, 1, 53),
    movil: q.movil === 'iPhone' || q.movil === 'Android' ? q.movil : '',
    pais: t(q.pais, 80),
    como: t(q.como, 40),
    origen: t(q.origen, 40),
    estado: ESTADOS.includes(q.estado) ? q.estado : '',
    cuando: t(q.cuando, 40),
    fuera: SINO.has(q.fuera) ? q.fuera : '',
    prioridad: SINO.has(q.prioridad) ? q.prioridad : '',
    q: t(q.q, 100),
  }
  return f
}

/** Pura: una celda del CSV. Escapa comillas, comas y saltos de línea, y evita la inyección de fórmulas (celdas que empiezan por = + - @, o por tabulador o retorno, llevan delante un '). */
export function celdaCsv(valor) {
  let s = valor === null || valor === undefined ? '' : Array.isArray(valor) ? valor.join(' / ') : typeof valor === 'boolean' ? (valor ? 'sí' : 'no') : String(valor)
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

export const COLUMNAS_CERO = [
  ['nombre', 'Nombre'], ['correo', 'Correo'], ['destino', 'Destino'], ['ida', 'Ida'], ['vuelta', 'Vuelta'], ['movil', 'Móvil'], ['pais', 'País'], ['con_quien', 'Con quién'], ['como', 'Cómo nos conoció'],
  ['comentario', 'Comentario'], ['origen', 'Origen'], ['estado', 'Estado'], ['fuera_de_fechas', 'Fuera de fechas'], ['notas', 'Notas'], ['creado_en', 'Apuntado el'],
]
export const COLUMNAS_LISTA = [
  ['nombre', 'Nombre'], ['correo', 'Correo'], ['destinos', 'Destinos'], ['otro_destino', 'Otro destino'], ['cuando', 'Cuándo viaja'], ['movil', 'Móvil'], ['como', 'Cómo nos conoció'], ['origen', 'Origen'],
  ['prioridad', 'Prioridad (viene de Edición Cero)'], ['notas', 'Notas'], ['creado_en', 'Apuntado el'],
]

/** Pura: el texto del CSV (con BOM para que Excel lea bien los acentos). */
export function csvDe(tipo, filas) {
  const cols = tipo === 'lista' ? COLUMNAS_LISTA : COLUMNAS_CERO
  const lineas = [cols.map(([, t]) => celdaCsv(t)).join(',')]
  for (const f of filas) lineas.push(cols.map(([k]) => celdaCsv(f[k])).join(','))
  return `﻿${lineas.join('\r\n')}\r\n`
}

export function registrarRutasInscripciones(app, { admin, conAdmin }) {
  const lista = (f, limite, desde) => rpc(admin, 'inscripciones_lista', { p: { ...f, limite, desde } })

  app.get('/api/admin/inscripciones/resumen', conAdmin(async (_req, res) => {
    const r = await rpc(admin, 'inscripciones_resumen')
    res.json({ ok: true, ...r })
  }))

  app.get('/api/admin/inscripciones/csv', conAdmin(async (req, res) => {
    const f = filtrosDe(req.query, req.query.tipo)
    const r = await lista(f, TOPE_CSV, 0)
    const hoy = new Date().toISOString().slice(0, 10)
    res.set({ 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="jutrip-${f.tipo === 'lista' ? 'lista-de-espera' : 'edicion-cero'}-${hoy}.csv"`, 'X-Total': String(r.total), 'X-Hay-Mas': r.total > TOPE_CSV ? '1' : '0', 'Cache-Control': 'no-store' })
    res.send(csvDe(f.tipo, r.filas))
  }))

  app.get('/api/admin/inscripciones', conAdmin(async (req, res) => {
    const f = filtrosDe(req.query, req.query.tipo)
    const pagina = Math.min(Math.max(parseInt(String(req.query.pagina ?? '1'), 10) || 1, 1), 1000)
    const r = await lista(f, POR_PAGINA, (pagina - 1) * POR_PAGINA)
    res.json({ ok: true, tipo: f.tipo, total: r.total, filas: r.filas, pagina, por_pagina: POR_PAGINA, hay_mas: r.total > pagina * POR_PAGINA })
  }))

  app.post('/api/admin/inscripciones/cambiar', conAdmin(async (req, res) => {
    const c = req.body ?? {}
    if (typeof c.id !== 'string' || !UUID.test(c.id)) return res.status(400).json({ ok: false, error: 'Falta la persona.' })
    const p = { id: c.id }
    if ('estado' in c) {
      if (!ESTADOS.includes(c.estado)) return res.status(400).json({ ok: false, error: 'Estado no válido.' })
      p.estado = c.estado
    }
    if ('notas' in c) {
      if (typeof c.notas !== 'string') return res.status(400).json({ ok: false, error: 'Las notas no valen.' })
      p.notas = c.notas.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]+/g, ' ').slice(0, 2000)
    }
    if (!('estado' in p) && !('notas' in p)) return res.status(400).json({ ok: false, error: 'No hay nada que cambiar.' })
    const fila = await rpc(admin, 'inscripcion_cambiar', { p })
    if (!fila) return res.status(404).json({ ok: false, error: 'Esa persona no existe.' })
    return res.json({ ok: true, fila })
  }))

  app.post('/api/admin/inscripciones/a-lista', conAdmin(async (req, res) => {
    const id = req.body?.id
    if (typeof id !== 'string' || !UUID.test(id)) return res.status(400).json({ ok: false, error: 'Falta la persona.' })
    const r = await rpc(admin, 'inscripcion_a_lista', { p_id: id })
    if (!r) return res.status(404).json({ ok: false, error: 'Esa persona no está en Edición Cero.' })
    if (r.error === 'elegido') return res.status(409).json({ ok: false, error: 'Ya está elegida: cámbiale el estado antes.' })
    return res.json({ ok: true, ...r })
  }))
}

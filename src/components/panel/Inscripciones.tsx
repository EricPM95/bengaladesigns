import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { llamarCrudo } from '../../lib/logros'
import { mandar, pedir } from './api'
import { Cifra, etiquetaMono, tarjetaGrande } from './estilo'
import { pildora, Pastilla as Desplegable } from './usuarios/Lista'
import { MONO, numero } from './usuarios/piezas'

/**
 * (UNETE1) LOS DOS APARTADOS NUEVOS DEL PANEL: «Edición Cero» y «Lista de espera» (la gente que se apunta en jutrip.app/unete). Solo administradores (el servidor da 401/403 a los demás: server/panel/inscripciones.js).
 * DISEÑO COPIADO de «Usuarios» (la pantalla más parecida del panel): las cifras de arriba (`Cifra`), el buscador y las pastillas desplegables de la lista de usuarios (`Pastilla` y `pildora` de `usuarios/Lista.tsx`),
 * la tabla blanca con cabecera crema (en el móvil, una tarjeta por persona) y la paginación de 50 en 50. Los contadores y los filtros se calculan en la base de datos (nunca se baja la tabla entera).
 * (V36) Cuándo se pide algo: los contadores, UNA vez al abrir el apartado y después de cada cambio que se hace aquí; la lista, al abrir, al cambiar un filtro (con 250 ms de espera al escribir) y al pasar de página. Nada en bucle ni en segundo plano.
 * Cada lista baja 50 filas (~25 KB). «Exportar CSV» baja hasta 5.000 filas, solo cuando se pulsa.
 */
export interface Inscripcion {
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
interface ListaDe {
  ok: boolean
  total: number
  filas: Inscripcion[]
  pagina: number
  por_pagina: number
  hay_mas: boolean
}
interface N {
  destino: string
  n: number
}
interface ResumenCero {
  total: number
  elegidos: number
  elegidos_android: number
  elegidos_iphone: number
  elegidos_por_destino: N[]
  por_destino: N[]
  por_estado: Record<string, number>
  fuera_de_fechas: number
  paises: string[]
  como: string[]
  origenes: string[]
}
interface ResumenLista {
  total: number
  prioridad: number
  por_destino: N[]
  otro_total: number
  otro: { texto: string; n: number }[]
  por_cuando: { cuando: string; n: number }[]
  como: string[]
  origenes: string[]
}
interface Resumen {
  ok: boolean
  cero: ResumenCero
  lista: ResumenLista
}

const PLAZAS = 50
const OBJETIVO_ANDROID = 25
const TOPE_CSV = 5000
const ESTADOS: [string, string][] = [['pendiente', 'Pendiente'], ['elegido', 'Elegido'], ['lista de espera', 'Lista de espera'], ['descartado', 'Descartado']]
const CUANDO: [string, string][] = ['Enero-marzo 2027', 'Abril-junio', 'Julio-septiembre', 'Octubre-diciembre', 'Aún no lo sé'].map((x) => [x, x])
const MESES_CORTOS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
const COLOR_ESTADO: Record<string, [string, string]> = { pendiente: ['#F1EADC', '#1C2230'], elegido: ['#DCEBDD', '#2F6B43'], 'lista de espera': ['#FBF3E2', '#6E5018'], descartado: ['#EBDDDD', '#8A3A3A'] }

/** Pura: las semanas (numeradas como las del calendario ISO) en que cae el 15 de enero – 20 de febrero de 2027, con su nombre («Sem. 3 · 18–24 ene»). */
export function semanasDeEdicionCero(): [string, string][] {
  const lunes1 = Date.UTC(2027, 0, 4) // el lunes de la semana 1 de 2027
  const dia = (ms: number) => ({ d: new Date(ms).getUTCDate(), m: MESES_CORTOS[new Date(ms).getUTCMonth()] })
  const salida: [string, string][] = []
  for (let n = 2; n <= 7; n++) {
    const a = dia(lunes1 + (n - 1) * 7 * 86_400_000)
    const b = dia(lunes1 + ((n - 1) * 7 + 6) * 86_400_000)
    salida.push([String(n), `Sem. ${n} · ${a.m === b.m ? `${a.d}–${b.d} ${a.m}` : `${a.d} ${a.m}–${b.d} ${b.m}`}`])
  }
  return salida
}

const corta = (d: string | null): string => (d ? `${d.slice(8, 10)}/${d.slice(5, 7)}` : '—')
const textoDeCsv = (cuerpo: string): string => {
  // (En desarrollo, el servidor de mentira devuelve el CSV como un texto JSON entre comillas.)
  if (cuerpo.startsWith('"')) {
    try {
      return String(JSON.parse(cuerpo))
    } catch {
      return cuerpo
    }
  }
  return cuerpo
}

/** Baja el CSV de lo filtrado (el servidor ya escapa comillas y comas y evita las fórmulas) y lo guarda como archivo. */
async function exportar(ruta: string, nombre: string): Promise<boolean> {
  const r = await llamarCrudo(ruta)
  if (r.estado !== 200) return false
  const texto = textoDeCsv(r.cuerpo)
  const blob = new Blob([texto.startsWith('﻿') ? texto : `﻿${texto}`], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = nombre
  document.body.appendChild(a)
  a.click()
  a.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 2000)
  return true
}

type Filtros = Record<string, string>
const consultaDe = (tipo: string, f: Filtros, pagina?: number): string => {
  const p = new URLSearchParams({ tipo })
  for (const [k, v] of Object.entries(f)) if (v.trim()) p.set(k, v.trim())
  if (pagina) p.set('pagina', String(pagina))
  return p.toString()
}

function useResumen(): [Resumen | null | undefined, () => void] {
  const [r, setR] = useState<Resumen | null | undefined>(undefined)
  const cargar = useCallback(() => {
    void pedir<Resumen>('/api/admin/inscripciones/resumen').then((x) => setR(x && x.ok ? x : null))
  }, [])
  useEffect(cargar, [cargar])
  return [r, cargar]
}

function useLista(tipo: 'cero' | 'lista', f: Filtros, pagina: number): [ListaDe | null, boolean, () => void] {
  const [lista, setLista] = useState<ListaDe | null>(null)
  const [cargando, setCargando] = useState(true)
  const [version, setVersion] = useState(0)
  const peticion = useRef(0)
  const consulta = consultaDe(tipo, f, pagina)
  useEffect(() => {
    const n = ++peticion.current
    setCargando(true)
    // Espera un instante a que termines de escribir (no se pide a cada letra).
    const t = window.setTimeout(() => {
      void pedir<ListaDe>(`/api/admin/inscripciones?${consulta}`).then((r) => {
        if (n === peticion.current) {
          setLista(r && r.ok ? r : null)
          setCargando(false)
        }
      })
    }, 250)
    return () => window.clearTimeout(t)
  }, [consulta, version])
  return [lista, cargando, () => setVersion((v) => v + 1)]
}

const MONO_CAB: CSSProperties = { font: `600 10.5px ${MONO}`, letterSpacing: '.1em', color: 'rgba(28,34,48,.55)' }
const CAMPO: CSSProperties = { height: 34, borderRadius: 11, border: '1.5px solid rgba(28,34,48,.14)', background: '#FFFFFF', font: "500 12.5px 'Geist'", color: '#1C2230', padding: '0 8px', minWidth: 0 }

function Buscador({ valor, alCambiar }: { valor: string; alCambiar: (v: string) => void }): ReactNode {
  return (
    <label style={{ flex: 1, minWidth: 0, height: 44, borderRadius: 14, background: '#FFFFFF', border: '1.5px solid rgba(28,34,48,.12)', display: 'flex', alignItems: 'center', gap: 10, padding: '0 14px', color: 'rgba(28,34,48,.45)' }}>
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></svg>
      <input type="search" data-buscar aria-label="Busca por nombre o correo" placeholder="Busca por nombre o correo" value={valor} onChange={(e) => alCambiar(e.target.value)} style={{ flex: 1, minWidth: 0, border: 'none', outline: 'none', background: 'transparent', font: "400 14px 'Geist'", color: '#1C2230' }} />
    </label>
  )
}

function BotonExportar({ ruta, nombre, total }: { ruta: string; nombre: string; total: number }): ReactNode {
  const [estado, setEstado] = useState<'' | 'bajando' | 'mal'>('')
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
      <button
        type="button"
        data-exportar-csv
        disabled={estado === 'bajando' || total === 0}
        onClick={() => {
          setEstado('bajando')
          void exportar(ruta, nombre).then((ok) => setEstado(ok ? '' : 'mal'))
        }}
        style={{ ...pildora(false), minHeight: 44, height: 44, padding: '0 18px', opacity: total === 0 ? 0.45 : 1, cursor: total === 0 ? 'default' : 'pointer' }}
      >
        {estado === 'bajando' ? 'Preparando…' : 'Exportar CSV'}
      </button>
      {total > TOPE_CSV && <span data-aviso-csv style={{ font: "600 12px 'Geist'", color: '#8A3A3A' }}>Hay {numero(total)}: el CSV lleva solo las primeras {numero(TOPE_CSV)}. Filtra para sacar el resto.</span>}
      {estado === 'mal' && <span data-csv-mal style={{ font: "600 12px 'Geist'", color: '#8A3A3A' }}>No hemos podido preparar el CSV.</span>}
    </span>
  )
}

function Paginas({ lista, ir }: { lista: ListaDe; ir: (n: number) => void }): ReactNode {
  if (lista.pagina <= 1 && !lista.hay_mas) return null
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12 }}>
      <button type="button" data-pagina-anterior disabled={lista.pagina <= 1} onClick={() => ir(lista.pagina - 1)} style={{ ...pildora(false), opacity: lista.pagina <= 1 ? 0.45 : 1, minHeight: 44 }}>‹ Anterior</button>
      <span data-pagina style={{ font: "600 13px 'Geist'" }}>Página {lista.pagina}</span>
      <button type="button" data-pagina-siguiente disabled={!lista.hay_mas} onClick={() => ir(lista.pagina + 1)} style={{ ...pildora(false), opacity: lista.hay_mas ? 1 : 0.45, minHeight: 44 }}>Siguiente ›</button>
    </div>
  )
}

function Estado({ e }: { e: string }): ReactNode {
  const [fondo, color] = COLOR_ESTADO[e] ?? COLOR_ESTADO.pendiente
  return <span style={{ flex: 'none', height: 22, padding: '0 9px', borderRadius: 999, background: fondo, color, display: 'inline-flex', alignItems: 'center', font: "600 11px 'Geist'", whiteSpace: 'nowrap' }}>{ESTADOS.find(([v]) => v === e)?.[1] ?? e}</span>
}

function Persona({ f }: { f: Inscripcion }): ReactNode {
  return (
    <span style={{ minWidth: 0, display: 'flex', flexDirection: 'column' }}>
      <span style={{ fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{f.nombre}</span>
      <span style={{ fontSize: 12, color: 'rgba(28,34,48,.5)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{f.correo}</span>
    </span>
  )
}

/* ------------------------------------------------------------------ */
/* Edición Cero                                                        */
/* ------------------------------------------------------------------ */

const FILTROS_CERO: Filtros = { q: '', destino: '', mes: '', semana: '', movil: '', pais: '', como: '', origen: '', estado: '', fuera: '' }
const COLUMNAS_CERO = '1.7fr .9fr .9fr .6fr .9fr 1fr 1.1fr 1.3fr'

function EditorDeFila({ f, cambiado, movil }: { f: Inscripcion; cambiado: (fila: Inscripcion, pasada?: boolean) => void; movil: boolean }): ReactNode {
  const [notas, setNotas] = useState(f.notas ?? '')
  const [ocupado, setOcupado] = useState(false)
  useEffect(() => setNotas(f.notas ?? ''), [f.notas, f.id])
  const guardar = (cambio: { estado?: string; notas?: string }) => {
    setOcupado(true)
    void mandar<{ ok: boolean; fila: Inscripcion }>('/api/admin/inscripciones/cambiar', { id: f.id, ...cambio }).then((r) => {
      setOcupado(false)
      if (r?.ok) cambiado(r.fila)
    })
  }
  const pasar = () => {
    setOcupado(true)
    void mandar<{ ok: boolean }>('/api/admin/inscripciones/a-lista', { id: f.id }).then((r) => {
      setOcupado(false)
      if (r?.ok) cambiado({ ...f, estado: 'lista de espera' }, true)
    })
  }
  return (
    <>
      <span style={{ display: 'flex', flexDirection: 'column', gap: 6, minWidth: 0 }}>
        <select data-estado-de={f.id} aria-label={`Estado de ${f.nombre}`} value={f.estado} disabled={ocupado} onChange={(e) => guardar({ estado: e.target.value })} style={{ ...CAMPO, height: movil ? 44 : 34, fontWeight: 700 }}>
          {ESTADOS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
        </select>
        {f.estado !== 'elegido' && (
          <button type="button" data-pasar-a-lista={f.id} disabled={ocupado || f.estado === 'lista de espera'} onClick={pasar} style={{ ...pildora(false), height: movil ? 44 : 34, minHeight: movil ? 44 : 34, padding: '0 10px', font: "600 11.5px 'Geist'", whiteSpace: 'normal', textAlign: 'left', opacity: f.estado === 'lista de espera' ? 0.5 : 1 }}>
            Pasar a lista de espera
          </button>
        )}
      </span>
      <input data-notas-de={f.id} aria-label={`Notas de ${f.nombre}`} placeholder="Notas" maxLength={2000} value={notas} onChange={(e) => setNotas(e.target.value)} onBlur={() => notas !== (f.notas ?? '') && guardar({ notas })} style={{ ...CAMPO, height: movil ? 44 : 34, width: '100%' }} />
    </>
  )
}

function FilaCero({ f, cambiado, movil }: { f: Inscripcion; cambiado: (fila: Inscripcion, pasada?: boolean) => void; movil: boolean }): ReactNode {
  if (movil) {
    return (
      <div data-inscripcion={f.id} style={{ padding: 14, borderRadius: 20, background: '#FFFFFF', border: '1px solid rgba(28,34,48,.08)', display: 'flex', flexDirection: 'column', gap: 10, font: "400 13px/1.35 'Geist'" }}>
        <span style={{ display: 'flex', alignItems: 'center', gap: 8, justifyContent: 'space-between' }}><Persona f={f} /><Estado e={f.estado} /></span>
        <span><b>{f.destino}</b> · {corta(f.ida)} → {corta(f.vuelta)}{f.fuera_de_fechas && <span data-fuera style={{ marginLeft: 8, color: '#8A3A3A', fontWeight: 700 }}>Fuera de fechas</span>}</span>
        <span style={{ color: 'rgba(28,34,48,.65)' }}>{f.movil} · {f.pais} · {f.como ?? '—'}{f.origen ? ` · origen ${f.origen}` : ''}</span>
        {f.comentario && <span style={{ color: 'rgba(28,34,48,.65)', fontStyle: 'italic' }}>«{f.comentario}»</span>}
        <EditorDeFila f={f} cambiado={cambiado} movil />
      </div>
    )
  }
  return (
    <div data-inscripcion={f.id} style={{ display: 'grid', gridTemplateColumns: COLUMNAS_CERO, gap: 12, padding: '12px 18px', alignItems: 'start', borderTop: '1px solid rgba(28,34,48,.06)', background: '#FFFFFF', font: "400 13px/1.3 'Geist'" }}>
      <Persona f={f} />
      <span style={{ fontWeight: 600 }}>{f.destino}</span>
      <span style={{ display: 'flex', flexDirection: 'column' }}><span>{corta(f.ida)} → {corta(f.vuelta)}</span>{f.fuera_de_fechas && <span data-fuera style={{ fontSize: 11, color: '#8A3A3A', fontWeight: 700 }}>Fuera de fechas</span>}</span>
      <span>{f.movil}</span>
      <span style={{ minWidth: 0, overflowWrap: 'anywhere' }}>{f.pais}</span>
      <span style={{ display: 'flex', flexDirection: 'column', fontSize: 12, color: 'rgba(28,34,48,.65)' }}><span>{f.como ?? '—'}</span>{f.origen && <span>origen: {f.origen}</span>}</span>
      <EditorDeFila f={f} cambiado={cambiado} movil={false} />
    </div>
  )
}

export function EdicionCero({ movil }: { movil: boolean }): ReactNode {
  const [filtros, setFiltros] = useState<Filtros>(FILTROS_CERO)
  const [pagina, setPagina] = useState(1)
  const [resumen, recargarResumen] = useResumen()
  const [lista, cargando, recargarLista] = useLista('cero', filtros, pagina)
  const [aviso, setAviso] = useState('')
  const poner = (p: Filtros) => {
    setFiltros((f) => ({ ...f, ...p }))
    setPagina(1)
  }
  const r = resumen?.cero
  const cambiado = (fila: Inscripcion, pasada = false) => {
    recargarResumen()
    if (pasada) {
      setAviso(`${fila.nombre} pasa a la lista de espera, con prioridad.`)
      recargarLista()
    } else {
      setAviso('')
      recargarLista()
    }
  }
  const destinos: [string, string][] = (r?.por_destino ?? []).map((d) => [d.destino, d.destino])
  const hoy = new Date()
  const nombreDeArchivo = `jutrip-edicion-cero-${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}-${String(hoy.getDate()).padStart(2, '0')}.csv`
  const hayFiltro = Object.values(filtros).some((v) => v)
  return (
    <div data-edicion-cero style={{ display: 'flex', flexDirection: 'column', gap: movil ? 12 : 14 }}>
      {resumen === undefined && <p style={{ margin: 0, font: "400 14px 'Geist'" }}>Cargando…</p>}
      {resumen === null && <p data-sin-resumen style={{ margin: 0, font: "400 14px 'Geist'", color: 'rgba(28,34,48,.6)' }}>No hemos podido cargar las cifras. Si es la primera vez, falta pegar la migración «UNETE1» en Supabase.</p>}
      {r && (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: movil ? '1fr 1fr' : 'repeat(5, 1fr)', gap: 10 }}>
            <Cifra etiqueta="Apuntados" valor={numero(r.total)} pie={r.fuera_de_fechas ? `${numero(r.fuera_de_fechas)} fuera de fechas` : 'todos dentro de fechas'} />
            <Cifra etiqueta="Elegidos" valor={`${numero(r.elegidos)}/${PLAZAS}`} destacada={r.elegidos > PLAZAS} pie={r.elegidos > PLAZAS ? 'te pasas de las plazas' : `${PLAZAS - r.elegidos > 0 ? PLAZAS - r.elegidos : 0} plazas libres`} oscura />
            <Cifra etiqueta="Elegidos Android" valor={numero(r.elegidos_android)} pie={r.elegidos_android >= OBJETIVO_ANDROID ? `objetivo (${OBJETIVO_ANDROID} o más) cumplido` : `objetivo: ${OBJETIVO_ANDROID} o más`} />
            <Cifra etiqueta="Elegidos iPhone" valor={numero(r.elegidos_iphone)} />
            <Cifra etiqueta="Pendientes" valor={numero(r.por_estado.pendiente ?? 0)} pie={`${numero(r.por_estado['lista de espera'] ?? 0)} en lista de espera · ${numero(r.por_estado.descartado ?? 0)} descartados`} />
          </div>
          <div data-elegidos-por-destino style={{ ...tarjetaGrande, padding: '14px 16px', gap: 10 }}>
            <span style={etiquetaMono}>ELEGIDOS POR DESTINO</span>
            {r.elegidos_por_destino.length === 0 ? <span style={{ font: "400 13px 'Geist'", color: 'rgba(28,34,48,.55)' }}>Aún no has elegido a nadie.</span> : (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {r.elegidos_por_destino.map((d) => <span key={d.destino} data-elegido-destino={d.destino} style={{ height: 30, padding: '0 12px', borderRadius: 999, background: '#F1EADC', display: 'inline-flex', alignItems: 'center', font: "600 12.5px 'Geist'" }}>{d.destino} · {d.n}</span>)}
              </div>
            )}
          </div>
        </>
      )}
      <span style={{ font: `600 10px ${MONO}`, letterSpacing: '.16em', color: 'rgba(28,34,48,.5)', paddingTop: 6 }}>LOS QUE SE HAN APUNTADO, POR FECHA DE IDA</span>
      <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
        <Buscador valor={filtros.q} alCambiar={(v) => poner({ q: v })} />
        <BotonExportar ruta={`/api/admin/inscripciones/csv?${consultaDe('cero', filtros)}`} nombre={nombreDeArchivo} total={lista?.total ?? 0} />
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        <Desplegable dato="destino" etiqueta="Destino" valor={filtros.destino} opciones={destinos} alCambiar={(v) => poner({ destino: v })} />
        <Desplegable dato="mes" etiqueta="Mes de ida" valor={filtros.mes} opciones={[['1', 'Enero'], ['2', 'Febrero']]} alCambiar={(v) => poner({ mes: v })} />
        <Desplegable dato="semana" etiqueta="Semana de ida" valor={filtros.semana} opciones={semanasDeEdicionCero()} alCambiar={(v) => poner({ semana: v })} />
        <Desplegable dato="movil" etiqueta="Móvil" valor={filtros.movil} opciones={[['iPhone', 'iPhone'], ['Android', 'Android']]} alCambiar={(v) => poner({ movil: v })} />
        <Desplegable dato="pais" etiqueta="País" valor={filtros.pais} opciones={(r?.paises ?? []).map((p) => [p, p])} alCambiar={(v) => poner({ pais: v })} />
        <Desplegable dato="como" etiqueta="Cómo nos conoció" valor={filtros.como} opciones={(r?.como ?? []).map((p) => [p, p])} alCambiar={(v) => poner({ como: v })} />
        <Desplegable dato="origen" etiqueta="Origen" valor={filtros.origen} opciones={(r?.origenes ?? []).map((p) => [p, p])} alCambiar={(v) => poner({ origen: v })} />
        <Desplegable dato="estado" etiqueta="Estado" valor={filtros.estado} opciones={ESTADOS} alCambiar={(v) => poner({ estado: v })} />
        <Desplegable dato="fuera" etiqueta="Fuera de fechas" valor={filtros.fuera} opciones={[['si', 'Fuera de fechas: sí'], ['no', 'Fuera de fechas: no']]} alCambiar={(v) => poner({ fuera: v })} />
        {hayFiltro && <button type="button" data-quitar-filtros onClick={() => poner(FILTROS_CERO)} style={pildora(false)}>Quitar filtros</button>}
      </div>
      {aviso && <span data-aviso role="status" style={{ font: "600 12.5px 'Geist'", color: '#2F6B43' }}>{aviso}</span>}
      {lista && <span data-total style={{ font: "600 12.5px 'Geist'", color: 'rgba(28,34,48,.6)' }}>{numero(lista.total)} {lista.total === 1 ? 'persona' : 'personas'} con estos filtros</span>}
      {lista === null && !cargando && <p data-sin-lista style={{ margin: 0, font: "400 14px 'Geist'", color: 'rgba(28,34,48,.6)' }}>No hemos podido cargar la lista.</p>}
      {lista && lista.filas.length === 0 && <p data-lista-vacia style={{ margin: 0, font: "400 14px 'Geist'", color: 'rgba(28,34,48,.6)' }}>Nadie con estos filtros.</p>}
      {lista && lista.filas.length > 0 && !movil && (
        <div data-tabla style={{ flex: 'none', borderRadius: 20, background: '#FFFFFF', border: '1px solid rgba(28,34,48,.08)', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'grid', gridTemplateColumns: COLUMNAS_CERO, gap: 12, padding: '12px 18px', background: '#F7F1E4' }}>
            <span style={MONO_CAB}>PERSONA</span><span style={MONO_CAB}>DESTINO</span><span style={MONO_CAB}>IDA → VUELTA</span><span style={MONO_CAB}>MÓVIL</span><span style={MONO_CAB}>PAÍS</span><span style={MONO_CAB}>CÓMO NOS CONOCIÓ</span><span style={MONO_CAB}>ESTADO</span><span style={MONO_CAB}>NOTAS</span>
          </div>
          {lista.filas.map((f) => <FilaCero key={f.id} f={f} cambiado={cambiado} movil={false} />)}
        </div>
      )}
      {lista && lista.filas.length > 0 && movil && <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>{lista.filas.map((f) => <FilaCero key={f.id} f={f} cambiado={cambiado} movil />)}</div>}
      {lista && <Paginas lista={lista} ir={setPagina} />}
      <span style={{ font: "400 12px 'Geist'", color: 'rgba(28,34,48,.5)' }}>Los contadores y los filtros se calculan en la base de datos. Solo para administradores.</span>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Lista de espera                                                     */
/* ------------------------------------------------------------------ */

const FILTROS_LISTA: Filtros = { q: '', destino: '', cuando: '', movil: '', como: '', origen: '', prioridad: '' }
const COLUMNAS_LISTA = '1.7fr 1.6fr 1fr .7fr 1fr .9fr'

function FilaLista({ f, movil }: { f: Inscripcion; movil: boolean }): ReactNode {
  const destinos = f.destinos.length ? f.destinos.join(', ') : '—'
  const prioridad = f.prioridad && <span data-prioridad style={{ flex: 'none', height: 22, padding: '0 9px', borderRadius: 999, background: '#FBF3E2', border: '1px solid #D8BE84', color: '#6E5018', display: 'inline-flex', alignItems: 'center', font: "700 11px 'Geist'" }}>Prioridad</span>
  if (movil) {
    return (
      <div data-inscripcion={f.id} style={{ padding: 14, borderRadius: 20, background: '#FFFFFF', border: '1px solid rgba(28,34,48,.08)', display: 'flex', flexDirection: 'column', gap: 8, font: "400 13px/1.35 'Geist'" }}>
        <span style={{ display: 'flex', alignItems: 'center', gap: 8, justifyContent: 'space-between' }}><Persona f={f} />{prioridad}</span>
        <span><b>{destinos}</b>{f.otro_destino ? ` · otro: ${f.otro_destino}` : ''}</span>
        <span style={{ color: 'rgba(28,34,48,.65)' }}>{f.cuando ?? '—'} · {f.movil ?? '—'} · {f.como ?? '—'}{f.origen ? ` · origen ${f.origen}` : ''}</span>
      </div>
    )
  }
  return (
    <div data-inscripcion={f.id} style={{ display: 'grid', gridTemplateColumns: COLUMNAS_LISTA, gap: 12, padding: '12px 18px', alignItems: 'start', borderTop: '1px solid rgba(28,34,48,.06)', background: '#FFFFFF', font: "400 13px/1.3 'Geist'" }}>
      <Persona f={f} />
      <span style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}><span style={{ fontWeight: 600 }}>{destinos}</span>{f.otro_destino && <span style={{ fontSize: 12, color: 'rgba(28,34,48,.6)' }}>Otro: {f.otro_destino}</span>}</span>
      <span>{f.cuando ?? '—'}</span>
      <span>{f.movil ?? '—'}</span>
      <span style={{ display: 'flex', flexDirection: 'column', fontSize: 12, color: 'rgba(28,34,48,.65)' }}><span>{f.como ?? '—'}</span>{f.origen && <span>origen: {f.origen}</span>}</span>
      <span>{prioridad}</span>
    </div>
  )
}

export function ListaDeEspera({ movil }: { movil: boolean }): ReactNode {
  const [filtros, setFiltros] = useState<Filtros>(FILTROS_LISTA)
  const [pagina, setPagina] = useState(1)
  const [resumen] = useResumen()
  const [lista, cargando] = useLista('lista', filtros, pagina)
  const poner = (p: Filtros) => {
    setFiltros((f) => ({ ...f, ...p }))
    setPagina(1)
  }
  const r = resumen?.lista
  const destinos: [string, string][] = [...(r?.por_destino ?? []).map((d): [string, string] => [d.destino, d.destino]), ['__otro', 'Otro destino']]
  const hoy = new Date()
  const nombreDeArchivo = `jutrip-lista-de-espera-${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}-${String(hoy.getDate()).padStart(2, '0')}.csv`
  const hayFiltro = Object.values(filtros).some((v) => v)
  return (
    <div data-lista-de-espera style={{ display: 'flex', flexDirection: 'column', gap: movil ? 12 : 14 }}>
      {resumen === undefined && <p style={{ margin: 0, font: "400 14px 'Geist'" }}>Cargando…</p>}
      {resumen === null && <p data-sin-resumen style={{ margin: 0, font: "400 14px 'Geist'", color: 'rgba(28,34,48,.6)' }}>No hemos podido cargar las cifras. Si es la primera vez, falta pegar la migración «UNETE1» en Supabase.</p>}
      {r && (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: movil ? '1fr 1fr' : 'repeat(3, 1fr)', gap: 10 }}>
            <Cifra etiqueta="En la lista" valor={numero(r.total)} oscura />
            <Cifra etiqueta="Con prioridad" valor={numero(r.prioridad)} pie="vienen de Edición Cero" />
            <Cifra etiqueta="Otro destino" valor={numero(r.otro_total)} pie="escriben uno que no está" />
          </div>
          <div data-por-destino style={{ ...tarjetaGrande, padding: '14px 16px', gap: 10 }}>
            <span style={etiquetaMono}>DESTINO QUE LES GUSTARÍA</span>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {r.por_destino.map((d) => <button key={d.destino} type="button" data-destino-cuenta={d.destino} aria-pressed={filtros.destino === d.destino} onClick={() => poner({ destino: filtros.destino === d.destino ? '' : d.destino })} style={{ ...pildora(filtros.destino === d.destino), height: 30, minHeight: 30 }}>{d.destino} · {d.n}</button>)}
              <button type="button" data-destino-cuenta="__otro" aria-pressed={filtros.destino === '__otro'} onClick={() => poner({ destino: filtros.destino === '__otro' ? '' : '__otro' })} style={{ ...pildora(filtros.destino === '__otro'), height: 30, minHeight: 30 }}>Otro destino · {r.otro_total}</button>
            </div>
            {r.otro.length > 0 && (
              <div data-lista-otros style={{ display: 'flex', flexDirection: 'column', gap: 6, paddingTop: 6, borderTop: '1px solid rgba(28,34,48,.08)' }}>
                <span style={etiquetaMono}>LO QUE ESCRIBEN EN «OTRO DESTINO»</span>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {r.otro.map((o) => <span key={o.texto} style={{ height: 26, padding: '0 10px', borderRadius: 999, background: '#F1EADC', display: 'inline-flex', alignItems: 'center', font: "600 12px 'Geist'" }}>{o.texto}{o.n > 1 ? ` · ${o.n}` : ''}</span>)}
                </div>
                {r.otro_total > r.otro.reduce((a, o) => a + o.n, 0) && <span style={{ font: "400 12px 'Geist'", color: 'rgba(28,34,48,.55)' }}>Se enseñan los 200 más repetidos.</span>}
              </div>
            )}
          </div>
        </>
      )}
      <span style={{ font: `600 10px ${MONO}`, letterSpacing: '.16em', color: 'rgba(28,34,48,.5)', paddingTop: 6 }}>LA LISTA DE ESPERA, UNO A UNO</span>
      <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
        <Buscador valor={filtros.q} alCambiar={(v) => poner({ q: v })} />
        <BotonExportar ruta={`/api/admin/inscripciones/csv?${consultaDe('lista', filtros)}`} nombre={nombreDeArchivo} total={lista?.total ?? 0} />
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        <Desplegable dato="destino" etiqueta="Destino que le gustaría" valor={filtros.destino} opciones={destinos} alCambiar={(v) => poner({ destino: v })} />
        <Desplegable dato="cuando" etiqueta="Cuándo viaja" valor={filtros.cuando} opciones={CUANDO} alCambiar={(v) => poner({ cuando: v })} />
        <Desplegable dato="movil" etiqueta="Móvil" valor={filtros.movil} opciones={[['iPhone', 'iPhone'], ['Android', 'Android']]} alCambiar={(v) => poner({ movil: v })} />
        <Desplegable dato="como" etiqueta="Cómo nos conoció" valor={filtros.como} opciones={(r?.como ?? []).map((p) => [p, p])} alCambiar={(v) => poner({ como: v })} />
        <Desplegable dato="origen" etiqueta="Origen" valor={filtros.origen} opciones={(r?.origenes ?? []).map((p) => [p, p])} alCambiar={(v) => poner({ origen: v })} />
        <Desplegable dato="prioridad" etiqueta="Prioridad" valor={filtros.prioridad} opciones={[['si', 'Con prioridad'], ['no', 'Sin prioridad']]} alCambiar={(v) => poner({ prioridad: v })} />
        {hayFiltro && <button type="button" data-quitar-filtros onClick={() => poner(FILTROS_LISTA)} style={pildora(false)}>Quitar filtros</button>}
      </div>
      {lista && <span data-total style={{ font: "600 12.5px 'Geist'", color: 'rgba(28,34,48,.6)' }}>{numero(lista.total)} {lista.total === 1 ? 'persona' : 'personas'} con estos filtros</span>}
      {lista === null && !cargando && <p data-sin-lista style={{ margin: 0, font: "400 14px 'Geist'", color: 'rgba(28,34,48,.6)' }}>No hemos podido cargar la lista.</p>}
      {lista && lista.filas.length === 0 && <p data-lista-vacia style={{ margin: 0, font: "400 14px 'Geist'", color: 'rgba(28,34,48,.6)' }}>Nadie con estos filtros.</p>}
      {lista && lista.filas.length > 0 && !movil && (
        <div data-tabla style={{ flex: 'none', borderRadius: 20, background: '#FFFFFF', border: '1px solid rgba(28,34,48,.08)', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'grid', gridTemplateColumns: COLUMNAS_LISTA, gap: 12, padding: '12px 18px', background: '#F7F1E4' }}>
            <span style={MONO_CAB}>PERSONA</span><span style={MONO_CAB}>DESTINOS</span><span style={MONO_CAB}>CUÁNDO VIAJA</span><span style={MONO_CAB}>MÓVIL</span><span style={MONO_CAB}>CÓMO NOS CONOCIÓ</span><span style={MONO_CAB}>PRIORIDAD</span>
          </div>
          {lista.filas.map((f) => <FilaLista key={f.id} f={f} movil={false} />)}
        </div>
      )}
      {lista && lista.filas.length > 0 && movil && <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>{lista.filas.map((f) => <FilaLista key={f.id} f={f} movil />)}</div>}
      {lista && <Paginas lista={lista} ir={setPagina} />}
      <span style={{ font: "400 12px 'Geist'", color: 'rgba(28,34,48,.5)' }}>Los contadores y los filtros se calculan en la base de datos. Solo para administradores.</span>
    </div>
  )
}

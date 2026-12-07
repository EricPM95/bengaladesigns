import { useEffect, useState, type ReactNode } from 'react'
import { llamar } from '../../../lib/logros'
import { tarjetaBlanca, titulo14, mono10, TINTA } from './comun'
import { BOTON_ORO } from '../../ui/botonesOro'

/**
 * (V96) PANEL › LOGROS Y SONIDOS › EXCLUSIVOS. Copia la forma de «Herramientas» y «Logros»: tarjetas blancas (`tarjetaBlanca`, `titulo14`), el botón dorado de siempre (`BOTON_ORO`) y el interruptor del panel
 * (el mismo `role="switch"` del «Modo viajes de prueba»). Cuatro tarjetas: Viajero fundador, Edición Cero, Primeras huellas y La edición del año (las dos últimas, una sola para todos los destinos).
 * En cada una: «Se puede ganar» (apagado, nadie lo gana nuevo), quién lo tiene por orden (1, 2, 3…) con nombre o correo, fecha y número; en Edición Cero, el botón para darla por correo (el antiguo «Dar Probador»).
 * Abajo, la clasificación: quién tiene más exclusivos.
 * Consultas a Supabase: UNA lectura al abrir la pestaña (`GET /api/admin/exclusivos`: ≤ ~800 filas de 4 columnas y los nombres de quienes salen, ≤ ~60 KB en el peor caso; hoy unas decenas) y una escritura al pulsar un interruptor
 * o dar Edición Cero. Nada en bucle.
 */
interface Persona { orden: number; user_id: string; nombre: string; email: string; fecha: string | null; numero: number | null; de: number | null; destino: string; anio: string }
interface Tarjeta { id: string; nombre: string; linea: string; se_puede_ganar: boolean; total: number; personas: Persona[]; limite: number | null }
interface Puesto { puesto: number; user_id: string; nombre: string; email: string; total: number }
interface Respuesta { ok: boolean; tarjetas: Tarjeta[]; clasificacion: Puesto[]; parcial: boolean }

const gris = 'rgba(28,34,48,.6)'
const fecha = (v: string | null): string => (v ? new Date(v).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' }) : '—')
const dosCifras = (n: number): string => String(n).padStart(2, '0')
const quien = (p: { nombre: string; email: string }): string => p.nombre || p.email || 'Sin nombre'

export function Exclusivos({ movil }: { movil: boolean }): ReactNode {
  const [datos, setDatos] = useState<Respuesta | null | undefined>(undefined)
  const [aviso, setAviso] = useState<string | null>(null)
  const cargar = () => void llamar<Respuesta>('/api/admin/exclusivos').then((r) => setDatos(r && r.ok ? r : null))
  useEffect(cargar, [])
  const cambiar = async (id: string, activo: boolean) => {
    setAviso(null)
    const r = await llamar<{ ok: boolean }>('/api/admin/exclusivos/interruptor', { cuerpo: { id, activo } })
    if (r?.ok) setDatos((d) => (d ? { ...d, tarjetas: d.tarjetas.map((t) => (t.id === id ? { ...t, se_puede_ganar: activo } : t)) } : d))
    else setAviso('No se ha podido guardar. Todo queda como estaba.')
  }
  if (datos === undefined) return <p style={{ margin: 0, font: "400 14px 'Geist'", color: gris }}>Cargando…</p>
  if (datos === null) return <p role="alert" style={{ margin: 0, font: "400 14px 'Geist'", color: 'oklch(0.5 0.19 5)' }}>No se han podido leer los exclusivos. Comprueba que has entrado con tu cuenta de administrador.</p>
  return (
    <>
      {aviso && <p role="status" style={{ margin: 0, font: "500 13px 'Geist'", color: 'oklch(0.55 0.19 5)' }}>{aviso}</p>}
      {datos.tarjetas.map((t) => (
        <TarjetaDeExclusivo key={t.id} t={t} movil={movil} alCambiar={cambiar} alDar={cargar} />
      ))}
      <section data-exclusivos-clasificacion style={tarjetaBlanca}>
        <span style={titulo14}>Clasificación · quién tiene más exclusivos</span>
        {datos.clasificacion.length === 0 && <span style={{ font: "400 13px 'Geist'", color: gris }}>Nadie tiene ninguno todavía.</span>}
        {datos.clasificacion.map((c) => (
          <div key={c.user_id} data-clasificacion-fila={c.puesto} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '8px 12px', borderRadius: 12, background: '#F7F1E4' }}>
            <b style={{ flex: 'none', width: 28, font: "700 13px 'Geist'", color: '#8A6A2C' }}>{c.puesto}</b>
            <span style={{ flex: 1, minWidth: 0, font: "500 13.5px 'Geist'", overflowWrap: 'anywhere' }}>{quien(c)}</span>
            <b style={{ flex: 'none', font: "700 13.5px 'Geist'" }}>{c.total} {c.total === 1 ? 'exclusivo' : 'exclusivos'}</b>
          </div>
        ))}
        {datos.parcial && <span style={{ font: "400 12px/1.4 'Geist'", color: gris }}>Hay muchísimas personas: la clasificación cuenta solo las primeras 200 de cada exclusivo.</span>}
      </section>
    </>
  )
}

function TarjetaDeExclusivo({ t, movil, alCambiar, alDar }: { t: Tarjeta; movil: boolean; alCambiar: (id: string, activo: boolean) => Promise<void>; alDar: () => void }): ReactNode {
  const conDestino = t.id === 'huellas' || t.id === 'anio'
  return (
    <section data-exclusivo-tarjeta={t.id} style={tarjetaBlanca}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 }}>
          <span style={titulo14}>{t.nombre}</span>
          <span style={{ font: "400 12.5px/1.4 'Geist'", color: gris }}>{t.linea}{conDestino ? ' · una sola tarjeta para todos los destinos' : ''}</span>
        </div>
        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 10, minHeight: 44, cursor: 'pointer', font: "600 13px 'Geist'", color: 'rgba(28,34,48,.75)' }}>
          <input type="checkbox" role="switch" data-se-puede-ganar={t.id} checked={t.se_puede_ganar} onChange={(e) => void alCambiar(t.id, e.target.checked)} style={{ width: 40, height: 24, accentColor: '#C99A44' }} />
          Se puede ganar
        </label>
      </div>
      {!t.se_puede_ganar && <span data-apagado={t.id} style={{ font: "500 12.5px/1.4 'Geist'", color: '#8A6A2C' }}>Apagado: nadie lo gana nuevo{conDestino ? ' en ningún destino' : ''}. Quien ya lo tiene, lo conserva.</span>}
      {t.id === 'cero' && <DarEdicionCero movil={movil} limite={t.limite} alDar={alDar} />}
      <span style={mono10('rgba(28,34,48,.5)', '.12em')}>QUIÉN LO TIENE · {t.total}{t.limite ? ` DE ${t.limite}` : ''}</span>
      {t.personas.length === 0 && <span style={{ font: "400 13px 'Geist'", color: gris }}>Nadie lo tiene todavía.</span>}
      <div data-exclusivo-lista={t.id} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        {t.personas.map((p) => (
          <div key={`${p.user_id}-${p.destino}-${p.anio}`} data-exclusivo-fila={p.orden} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 12px', borderRadius: 12, background: '#F7F1E4', flexWrap: 'wrap' }}>
            <b style={{ flex: 'none', width: 28, font: "700 13px 'Geist'", color: '#8A6A2C' }}>{p.orden}</b>
            <span style={{ flex: movil ? '1 1 calc(100% - 40px)' : '1 1 200px', minWidth: 0, font: "500 13.5px 'Geist'", overflowWrap: 'anywhere' }}>{quien(p)}{p.nombre && p.email ? <span style={{ color: gris }}> · {p.email}</span> : null}</span>
            {conDestino && p.destino && <span data-exclusivo-destino style={{ flex: 'none', font: "600 12px 'Geist'", color: TINTA }}>{p.destino}{p.anio ? ` ${p.anio}` : ''}</span>}
            <span style={{ flex: 'none', font: "400 12.5px 'Geist'", color: gris }}>{fecha(p.fecha)}</span>
            <b data-exclusivo-numero style={{ flex: 'none', minWidth: 64, textAlign: 'right', font: "700 12.5px 'Geist Mono',monospace", color: p.numero ? '#8A6A2C' : gris }}>{p.numero ? `Nº ${dosCifras(p.numero)}${p.de ? ` / ${p.de}` : ''}` : '—'}</b>
          </div>
        ))}
      </div>
      {t.total > t.personas.length && <span style={{ font: "400 12px/1.4 'Geist'", color: gris }}>Se enseñan los primeros {t.personas.length} de {t.total}.</span>}
    </section>
  )
}

/** El botón para dar Edición Cero por correo (antes «Dar Probador» en Herramientas). Da el siguiente número. */
function DarEdicionCero({ movil, limite, alDar }: { movil: boolean; limite: number | null; alDar: () => void }): ReactNode {
  const [email, setEmail] = useState('')
  const [resultado, setResultado] = useState<string | null>(null)
  const [ocupado, setOcupado] = useState(false)
  const dar = async () => {
    setOcupado(true)
    const r = await llamar<{ ok: boolean; numero?: number; de?: number | null; ya_lo_tenia?: boolean; error?: string }>('/api/admin/logros/probador', { cuerpo: { email } })
    setOcupado(false)
    if (r?.ok) {
      setResultado(r.ya_lo_tenia ? `Esa cuenta ya tenía Edición Cero (Nº ${dosCifras(r.numero ?? 0)}).` : `Edición Cero dada: Nº ${dosCifras(r.numero ?? 0)}${r.de ? ` / ${r.de}` : ''}.`)
      setEmail('')
      alDar()
    } else setResultado(r?.error ?? 'No se ha podido (¿existe esa cuenta?).')
  }
  return (
    <div data-dar-edicion-cero style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <span style={{ font: "400 12.5px 'Geist'", color: gris }}>Dar Edición Cero por correo: la cuenta recibe el siguiente número{limite ? ` (hasta el ${limite})` : ''}.</span>
      <div style={{ display: 'flex', gap: 10, flexDirection: movil ? 'column' : 'row' }}>
        <input type="email" aria-label="Correo de la cuenta" data-correo-edicion-cero value={email} onChange={(e) => setEmail(e.target.value)} placeholder="correo@example.com" style={{ flex: 1, minHeight: 48, borderRadius: 14, background: '#FFFFFF', border: '1.5px solid rgba(28,34,48,.16)', padding: '0 16px', font: "400 14px 'Geist'", minWidth: 0 }} />
        <button type="button" data-dar-cero disabled={ocupado || !email.trim()} onClick={() => void dar()} style={{ minHeight: 48, padding: '0 22px', borderRadius: 14, border: 'none', ...BOTON_ORO, font: "700 14px 'Geist'", cursor: 'pointer', opacity: ocupado || !email.trim() ? 0.6 : 1 }}>Dar Edición Cero</button>
      </div>
      {resultado && <p data-resultado-cero role="status" style={{ margin: 0, font: "500 13.5px 'Geist'" }}>{resultado}</p>}
    </div>
  )
}

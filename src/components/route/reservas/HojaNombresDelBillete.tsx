import { tonoDePersona } from '../../../lib/ninos'
import { useState } from 'react'
import { inicialDe, nombreDe, type Persona } from '../../../store/useViajeCompartido'
import { normalizarNombre } from '../../../lib/entradasPorPersona'
import { aprenderNombre, reconocer } from '../../../lib/nombresDelBillete'
import { anadirSoloNombre } from '../../../lib/personasSinJutrip'
import { nombreDePila } from '../../../lib/billetesDelGrupo'
import { nombreVisible } from '../../../lib/nombrePersona'
import { esNino } from '../../../lib/quienVa'
import { Avatar } from '../../ajustes/Avatar'
import { BOTON_CLARO, BOTON_ORO } from '../../ui/botonesOro'
import { BotonHoja } from '../../ui/Hoja'
import { HojaOpciones, OpcionTarjeta } from '../../ui/HojaOpciones'
import { useFotosDePerfil } from '../../../hooks/useFotosDePerfil'
import { CaraDePersona } from '../../compartir/CarasDelViaje'
import { HojaAbajo } from './HojaAbajo'

/**
 * (V121b §3, §4 y §5; Design «Casos raros» 7 y 8) «ESTE BILLETE ES DE N PERSONAS»: una fila por nombre del documento. Seguro → su cara y ✓; parecido → «¿Es ALI?» [Sí] [Es otra persona];
 * de nadie → [Añadir al viaje] [No viene con nosotros] y [¿Es alguien del viaje? Elegir]. Con varias tarjetas de embarque, «4 tarjetas de embarque» y cada fila con su IDA o VUELTA y su asiento.
 * Lo que se decide se aprende al pulsar [Guardar]. El mismo nombre en dos tarjetas (ida y vuelta) se decide una sola vez.
 */
export interface NombreDelBillete {
  nombre: string
  /** «IDA» / «VUELTA». */
  trayecto?: string | null
  asiento?: string | null
}

type Decision = { estado: 'seguro' | 'parecido' | 'nadie' | 'no_viene'; personaId: string | null }

const clave = (n: string) => normalizarNombre(n)

/** Lo que se sabe de cada nombre al abrir; una persona no se da a dos nombres distintos. */
export function decisionesDeSalida(filas: readonly NombreDelBillete[], personas: readonly Persona[], recordados: Record<string, string>): Record<string, Decision> {
  const salida: Record<string, Decision> = {}
  const dadas = new Set<string>()
  const unicas = [...new Map(filas.map((f) => [clave(f.nombre), f.nombre])).entries()]
  const vistos = unicas.map(([k, n]) => [k, reconocer(n, personas, recordados)] as const)
  for (const estado of ['seguro', 'parecido', 'nadie'] as const) {
    for (const [k, r] of vistos) {
      if (r.estado !== estado) continue
      const libre = r.persona && !dadas.has(r.persona.id) ? r.persona.id : null
      if (libre) dadas.add(libre)
      salida[k] = libre ? { estado, personaId: libre } : { estado: 'nadie', personaId: null }
    }
  }
  return salida
}

/** ¿Todos seguros? Entonces no hace falta preguntar nada. */
export const todosSeguros = (d: Record<string, Decision>): boolean => Object.values(d).every((x) => x.estado === 'seguro')

export function HojaNombresDelBillete({ filas, personas, yoId, tripId, recordados, kicker, titulo, archivo, cuantas = !titulo, onGuardar, onClose }: {
  filas: NombreDelBillete[]
  personas: Persona[]
  yoId: string | null
  tripId: string | null
  recordados: Record<string, string>
  kicker: string
  titulo?: string
  archivo?: string | null
  /** (V123e §2) «1 persona · 1.webp»: sale con el título de serie (o si se pide). */
  cuantas?: boolean
  /** Una persona por fila (`null`: no viene con nosotros). `delDocumento` y `van`: cuántas personas lleva y cuántas van (para el precio). */
  onGuardar: (ids: (string | null)[], cuenta: { delDocumento: number; van: number }) => void
  onClose: () => void
}) {
  const [nuevas, setNuevas] = useState<Persona[]>([])
  const todas = [...personas, ...nuevas.filter((n) => !personas.some((p) => p.id === n.id))]
  const [decisiones, setDecisiones] = useState<Record<string, Decision>>(() => decisionesDeSalida(filas, personas, recordados))
  const [eligiendo, setEligiendo] = useState<string | null>(null)
  const [elegida, setElegida] = useState<string | null>(null)
  // Las fotos de las caras: solo con «¿Quién es?» abierta (una firma por persona con foto, ≈ 1 KB).
  const fotos = useFotosDePerfil(eligiendo ? todas.map((p) => p.foto) : [])
  const nombres = [...new Set(filas.map((f) => clave(f.nombre)))]
  const decidir = (k: string, d: Decision) => setDecisiones((x) => ({ ...x, [k]: d }))
  const falta = nombres.some((k) => decisiones[k].estado === 'parecido' || decisiones[k].estado === 'nadie')
  const ocupadas = new Set(Object.entries(decisiones).filter(([k, d]) => k !== eligiendo && d.personaId && d.estado === 'seguro').map(([, d]) => d.personaId))
  const libres = todas.filter((p) => !ocupadas.has(p.id))
  const pila = (p: Persona | undefined) => (nombreDePila(p) || nombreDe(p) || 'Alguien').toUpperCase()

  const anadir = (k: string, nombre: string) => {
    const n = anadirSoloNombre(nombreDePila({ nombre }) || nombre)
    if (!n) return
    setNuevas((l) => [...l, { id: n.id, nombre: n.nombre, foto: null, esAdmin: false, sinJutrip: true } as Persona])
    decidir(k, { estado: 'seguro', personaId: n.id })
  }

  const guardar = () => {
    for (const k of nombres) {
      const d = decisiones[k]
      const persona = todas.find((p) => p.id === d.personaId)
      const nombre = filas.find((f) => clave(f.nombre) === k)!.nombre
      if (persona) aprenderNombre(tripId, nombre, persona)
    }
    onGuardar(filas.map((f) => decisiones[clave(f.nombre)].personaId), { delDocumento: nombres.length, van: nombres.filter((k) => decisiones[k].personaId).length })
  }

  const boton = { borderRadius: 12, font: "700 13px 'Geist'" } as const
  const solaDesconocida = filas.length === 1 && decisiones[clave(filas[0]!.nombre)]?.estado === 'nadie' ? filas[0]!.nombre : null
  return (
    <>
      <HojaAbajo titleId="hoja-nombres-del-billete" onClose={onClose} capa={120} pie={solaDesconocida ? undefined : <button type="button" data-nombres-guardar disabled={falta} onClick={guardar} className="h-[54px] w-full" style={{ ...BOTON_ORO, border: 'none', borderRadius: 999, font: "700 16px 'Geist'", opacity: falta ? 0.5 : 1 }}>Guardar</button>}>
        <div data-hoja-nombres-del-billete>
          <span style={{ font: "700 10px 'Geist Mono',monospace", letterSpacing: '.18em', color: '#8E6820' }}>{kicker.toUpperCase()}</span>
          <div className="flex items-center gap-2">
            <h2 id="hoja-nombres-del-billete" data-titulo-de-hoja="1" className="max-w-[calc(100%-3rem)] titulo-de-hoja text-[26px] leading-[1.05] text-text">
              {solaDesconocida ? `¿Quién es ${solaDesconocida}?` : (titulo ?? '¿Quién va en este billete?')}
            </h2>
          </div>
          {(archivo || cuantas) && <p className="mt-2 truncate text-[13px] font-semibold text-text/60" data-nombres-archivo>{[cuantas ? `${nombres.length} ${nombres.length === 1 ? 'persona' : 'personas'}` : null, archivo].filter(Boolean).join(' · ')}</p>}
          {/* (V132f §3, N2) Un solo nombre y de nadie: la hoja pequeña del dibujo. */}
          {solaDesconocida && (
            <div className="mt-2 flex flex-col gap-2.5" data-nombre-fila={0} data-nombre-estado="nadie">
              <p className="m-0 text-[14px] leading-[1.4] text-text/65">Sale en este billete y no está en el viaje.</p>
              {libres.length > 0 && <button type="button" data-nombre-elegir onClick={() => { setElegida(null); setEligiendo(clave(solaDesconocida)) }} className="mt-1.5 border-none min-h-[54px] w-full rounded-[16px] px-3 text-[15px] font-bold" style={BOTON_ORO}>Es alguien del viaje</button>}
              <button type="button" data-nombre-anadir onClick={() => anadir(clave(solaDesconocida), solaDesconocida)} className="min-h-[54px] w-full rounded-[16px] px-3 text-[15px] font-bold" style={BOTON_CLARO}>Añadir al viaje</button>
              <button type="button" data-nombre-no-viene onClick={() => decidir(clave(solaDesconocida), { estado: 'no_viene', personaId: null })} className="h-10 self-center border-none bg-transparent px-4 text-[13px] font-semibold text-text/60">No viene con nosotros</button>
            </div>
          )}
          <div className="mt-3 flex flex-col gap-2">
            {(solaDesconocida ? [] : filas).map((f, i) => {
              const k = clave(f.nombre)
              const d = decisiones[k]
              const p = todas.find((x) => x.id === d.personaId)
              const primera = filas.findIndex((g) => clave(g.nombre) === k) === i
              const dato = [f.trayecto, f.asiento].filter(Boolean).join(' · ')
              return (
                <div key={i} data-nombre-fila={i} data-nombre-estado={d.estado} className="rounded-[16px] px-3.5 py-2.5" style={{ background: '#FFFDF8', border: '1px solid rgba(181,138,46,.3)' }}>
                  <div className="flex items-center gap-3">
                    <Avatar foto={d.estado === 'seguro' ? (p?.foto ?? null) : null} inicial={d.estado === 'seguro' && p ? inicialDe(p as never) || '·' : (f.nombre[0] ?? '·').toUpperCase()} tam={38} fondo={p && d.estado === 'seguro' ? tonoDePersona(p).fondo : '#F3E7CF'} color={p && d.estado === 'seguro' ? tonoDePersona(p).texto : '#6E5018'} />
                    <span className="flex min-w-0 flex-1 flex-col">
                      {dato && <span style={{ font: "700 10.5px 'Geist Mono',monospace", letterSpacing: '.14em', color: '#8E6820' }} data-nombre-dato>{dato}</span>}
                      <span className="truncate" style={{ font: "700 15px 'Geist'", color: d.estado === 'no_viene' ? 'rgba(28,34,48,.45)' : '#1C2230' }}>{d.estado === 'seguro' && p ? (nombreVisible(p.nombre) || 'Alguien') : f.nombre}</span>
                      <span className="truncate" style={{ font: "500 12px 'Geist'", color: d.estado === 'seguro' ? '#8E6820' : 'rgba(28,34,48,.55)' }}>
                        {d.estado === 'seguro' ? `${f.nombre}${d.personaId === yoId ? ' · TÚ' : ''}` : d.estado === 'no_viene' ? 'No viene con nosotros' : d.estado === 'nadie' ? 'No está en el viaje' : ''}
                      </span>
                    </span>
                    {d.estado === 'seguro' && (
                      <button type="button" onClick={() => { setElegida(d.personaId); setEligiendo(k) }} data-nombre-cambiar className="zona-toque flex h-[24px] w-[24px] flex-none items-center justify-center rounded-full border-none" style={{ background: 'linear-gradient(145deg,#E9C77A,#B58A2E)', color: '#4A3510' }} aria-label={`Cambiar quién es ${f.nombre}`}>✓</button>
                    )}
                    {d.estado === 'no_viene' && primera && (
                      <button type="button" onClick={() => decidir(k, { estado: 'nadie', personaId: null })} data-nombre-deshacer className="zona-toque h-8 flex-none px-3" style={{ ...BOTON_CLARO, ...boton }}>Cambiar</button>
                    )}
                  </div>
                  {primera && d.estado === 'parecido' && (
                    <div className="mt-2 flex flex-col gap-1.5">
                      <span style={{ font: "700 13.5px 'Geist'", color: '#B4570F' }} data-nombre-parecido>¿Es {pila(p)}?</span>
                      <span className="flex gap-2">
                        <button type="button" data-nombre-si onClick={() => decidir(k, { estado: 'seguro', personaId: d.personaId })} className="h-10 flex-1 border-none" style={{ ...boton, background: 'var(--azul-noche-degradado)', color: '#FBF3E2' }}>Sí</button>
                        <button type="button" data-nombre-otra onClick={() => { setElegida(null); setEligiendo(k) }} className="h-10 flex-1" style={{ ...BOTON_CLARO, ...boton }}>Es otra persona</button>
                      </span>
                    </div>
                  )}
                  {primera && d.estado === 'nadie' && (
                    <div className="mt-2 flex flex-col gap-2">
                      <span className="flex gap-2">
                        <button type="button" data-nombre-anadir onClick={() => anadir(k, f.nombre)} className="h-10 flex-1 border-none" style={{ ...boton, background: 'var(--azul-noche-degradado)', color: '#FBF3E2' }}>Añadir al viaje</button>
                        <button type="button" data-nombre-no-viene onClick={() => decidir(k, { estado: 'no_viene', personaId: null })} className="h-10 flex-1" style={{ ...BOTON_CLARO, ...boton }}>No viene con nosotros</button>
                      </span>
                      {libres.length > 0 && <button type="button" data-nombre-elegir onClick={() => { setElegida(null); setEligiendo(k) }} className="h-9 self-center px-4" style={{ ...BOTON_CLARO, borderRadius: 999, font: "600 12.5px 'Geist'" }}>¿Es alguien del viaje? Elegir</button>}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      </HojaAbajo>
      {eligiendo && (
        <HojaOpciones onCerrar={() => setEligiendo(null)} etiqueta={filas.find((f) => clave(f.nombre) === eligiendo)!.nombre} titulo="¿Quién es?" datos="quien-es" z={130}>
          {libres.map((p) => (
            <OpcionTarjeta key={p.id} sinCirculo icono={<CaraDePersona persona={p} tam={40} tono={todas.indexOf(p)} foto={p.foto ? (fotos[p.foto] ?? null) : null} />} titulo={nombreVisible(p.nombre) || 'Alguien'} linea={esNino(p) ? 'Niño' : p.sinJutrip ? (p.sinApp ? 'Va sin la app' : 'Sin JUTRIP') : 'Con JUTRIP'} elegida={elegida === p.id} onClick={() => setElegida(p.id)} atributos={{ 'data-quien-es-opcion': p.id }} />
          ))}
          <BotonHoja tipo="principal" disabled={!elegida} datos="quien-es-confirmar" onClick={() => { if (!elegida) return; decidir(eligiendo, { estado: 'seguro', personaId: elegida }); setEligiendo(null) }}>
            {elegida ? `Es ${pila(todas.find((p) => p.id === elegida))}` : 'Elige quién es'}
          </BotonHoja>
        </HojaOpciones>
      )}
    </>
  )
}

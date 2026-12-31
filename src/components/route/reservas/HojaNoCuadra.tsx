import { useState } from 'react'
import { useViajeCompartido, inicialDe, nombreDe, type Persona } from '../../../store/useViajeCompartido'
import { anadirSoloNombre } from '../../../lib/personasSinJutrip'
import { esDeBebe, tonoDePersona } from '../../../lib/ninos'
import { esNino } from '../../../lib/quienVa'
import { nombreVisible } from '../../../lib/nombrePersona'
import { Avatar } from '../../ajustes/Avatar'
import { BOTON_CLARO, BOTON_ORO } from '../../ui/botonesOro'
import { HojaAbajo } from './HojaAbajo'

export type CosaDelPapel = 'entrada' | 'reserva' | 'billete'
const ESTA: Record<CosaDelPapel, string> = { entrada: 'Esta entrada', reserva: 'Esta reserva', billete: 'Este billete' }

interface Peticion {
  personas: number
  marcados: string[]
  cosa: CosaDelPapel
  aplicar: (ids: string[]) => void
}

/** (V133c §2, Design E6-E6E) Un QR para todos y el papel dice otro número de personas. Devuelve cómo pedirla y lo que hay que pintar. */
export function useNoCuadra() {
  const [peticion, setPeticion] = useState<Peticion | null>(null)
  const nodo = peticion ? (
    <HojaNoCuadra
      {...peticion}
      onListo={(ids) => {
        setPeticion(null)
        peticion.aplicar(ids)
      }}
    />
  ) : null
  return { pedir: setPeticion, nodo }
}

function HojaNoCuadra({ personas, marcados, cosa, onListo }: { personas: number; marcados: string[]; cosa: CosaDelPapel; onListo: (ids: string[]) => void }) {
  const gente = useViajeCompartido((s) => s.gente)
  const [ids, setIds] = useState<string[]>(marcados)
  // «Menos marcadas» se decide al abrir: la hoja no cambia de texto mientras se toca.
  const [faltaban] = useState(marcados.length < personas)
  const [abierto, setAbierto] = useState(false)
  const [nombre, setNombre] = useState('')
  const [quien, setQuien] = useState<'adulto' | 'nino' | 'bebe'>('adulto')
  const dif = ids.length - personas
  const tipoDe = (p: Persona) => (esDeBebe(p) ? 'Bebé' : esNino(p) ? 'Niño' : 'Adulto')
  const anadir = () => {
    const nueva = anadirSoloNombre(nombre, quien === 'nino' ? 10 : quien === 'bebe' ? 1 : undefined)
    if (!nueva) return
    setIds((antes) => [...antes, nueva.id])
    setNombre('')
    setQuien('adulto')
    setAbierto(false)
  }
  return (
    <HojaAbajo titleId="hoja-no-cuadra" onClose={() => onListo(ids)} capa={124}>
      <div data-hoja-no-cuadra={personas} className="flex flex-col gap-2.5">
        <h2 id="hoja-no-cuadra" data-titulo-de-hoja="1" className="max-w-[calc(100%-3rem)] titulo-de-hoja text-[25px] leading-[1.05] text-text">
          {ESTA[cosa]} es para {personas} personas
        </h2>
        <p className="m-0 text-[13.5px] text-text/65">
          Tienes marcadas {marcados.length}. {faltaban ? 'Marca a quien va.' : 'Desmarca a quien no va.'}
        </p>
        <span style={{ font: "600 10.5px 'Geist Mono',monospace", letterSpacing: '.2em', color: '#8E6820' }}>¿QUIÉN VA?</span>
        <div className="grid grid-cols-2 gap-2">
          {gente.map((p) => {
            const si = ids.includes(p.id)
            const tono = tonoDePersona(p)
            return (
              <button key={p.id} type="button" role="checkbox" aria-checked={si} data-no-cuadra-persona={p.id} onClick={() => setIds((antes) => (si ? antes.filter((x) => x !== p.id) : [...antes, p.id]))} className="relative flex min-h-[58px] items-center gap-2.5 rounded-[14px] px-2.5 text-left" style={si ? { background: '#FFFDF8', border: '1.5px solid #B58A2E' } : { background: 'rgba(255,253,248,.5)', border: '1px solid rgba(28,34,48,.12)' }}>
                <span style={{ opacity: si ? 1 : 0.5 }}>
                  <Avatar foto={p.foto ?? null} inicial={inicialDe(p) || '·'} tam={32} encuadre={p.encuadre ?? null} fondo={tono.fondo} color={tono.texto} />
                </span>
                <span className="flex min-w-0 flex-col" style={{ opacity: si ? 1 : 0.55 }}>
                  <span className="truncate" style={{ font: "700 14px 'Geist'", color: '#1C2230' }}>{nombreVisible(nombreDe(p) ?? '') || 'Alguien'}</span>
                  <span style={{ font: "700 11.5px 'Geist'", color: '#8E6820' }}>{tipoDe(p)}</span>
                </span>
                <span aria-hidden="true" className="absolute right-2 top-2 flex h-[18px] w-[18px] items-center justify-center rounded-full" style={si ? { background: 'linear-gradient(135deg,#E9CF8E,#B58A2E)', color: '#fff' } : { border: '1.5px solid rgba(28,34,48,.25)' }}>
                  {si && <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>}
                </span>
              </button>
            )
          })}
        </div>
        {faltaban && !abierto && (
          <button type="button" data-no-cuadra-anadir onClick={() => setAbierto(true)} className="flex h-12 items-center gap-2.5 rounded-[14px] bg-transparent px-3 text-left" style={{ border: '1px dashed rgba(181,138,46,.6)', font: "700 14px 'Geist'", color: '#6E4E14' }}>
            <span aria-hidden="true" className="flex h-7 w-7 items-center justify-center rounded-full" style={{ background: 'rgba(181,138,46,.14)' }}>+</span>
            Añadir a alguien al viaje
          </button>
        )}
        {abierto && (
          <div data-no-cuadra-nueva className="flex flex-col gap-2.5 rounded-[16px] p-2.5" style={{ background: '#FFFDF8', border: '1.5px solid rgba(181,138,46,.6)' }}>
            <label className="campo-marmol flex h-[60px] flex-col justify-center gap-0.5 rounded-[14px] px-3.5">
              <span style={{ font: "600 10px 'Geist Mono',monospace", letterSpacing: '.14em', color: 'rgba(28,34,48,.5)' }}>NOMBRE</span>
              <input data-no-cuadra-nombre value={nombre} maxLength={40} autoCapitalize="characters" autoComplete="off" onChange={(e) => setNombre(e.target.value)} placeholder="p. ej. PEPE LÓPEZ" className="w-full bg-transparent text-[16px] font-medium text-text outline-none" />
            </label>
            <div role="radiogroup" aria-label="¿Quién es?" className="grid grid-cols-3 gap-2">
              {(['adulto', 'nino', 'bebe'] as const).map((q) => (
                <button key={q} type="button" role="radio" aria-checked={quien === q} data-no-cuadra-tipo={q} onClick={() => setQuien(q)} className="h-10 rounded-full text-[13px] font-bold" style={quien === q ? { background: 'rgba(233,150,80,.18)', border: '1.5px solid #9A5A20', color: '#9A5A20' } : { background: '#fff', border: '1px solid rgba(28,34,48,.15)', color: 'rgba(28,34,48,.6)' }}>
                  {q === 'adulto' ? 'Adulto' : q === 'nino' ? 'Niño' : 'Bebé'}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" data-no-cuadra-cancelar onClick={() => setAbierto(false)} className="h-11 rounded-[13px] text-[14px] font-bold" style={BOTON_CLARO}>Cancelar</button>
              <button type="button" data-no-cuadra-guardar disabled={!nombre.trim()} onClick={anadir} className="h-11 rounded-[13px] border-none text-[14px] font-bold disabled:opacity-50" style={{ background: '#1C2230', color: '#F3D88F' }}>Guardar</button>
            </div>
          </div>
        )}
        <button type="button" data-no-cuadra-listo disabled={dif !== 0} onClick={() => onListo(ids)} className="mt-1 h-[54px] rounded-[16px] border-none text-[15px] font-bold" style={dif === 0 ? BOTON_ORO : { background: '#ECE6D8', color: 'rgba(28,34,48,.4)' }}>
          {dif === 0 ? `Listo · ${ids.length} de ${personas}` : `Quedan ${ids.length} · ${dif > 0 ? `desmarca ${dif}` : `marca ${-dif}`}`}
        </button>
        {faltaban && dif < 0 && ids.length > 0 && (
          <button type="button" data-no-cuadra-seguir onClick={() => onListo(ids)} className="self-center border-none bg-transparent py-1 underline" style={{ font: "700 13px 'Geist'", color: '#8E6820' }}>
            Seguir con {ids.length}
          </button>
        )}
      </div>
    </HojaAbajo>
  )
}

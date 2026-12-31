import { useState } from 'react'
import { inicialDe, type Persona } from '../../../store/useViajeCompartido'
import type { CodigoDelBillete } from '../../../store/useBilleteStore'
import { tonoDePersona } from '../../../lib/ninos'
import { nombreDePila } from '../../../lib/billetesDelGrupo'
import { nombreVisible } from '../../../lib/nombrePersona'
import { Avatar } from '../../ajustes/Avatar'
import { BOTON_ORO } from '../../ui/botonesOro'
import { ESTILO_TARJETA } from '../../ui/marmol'
import { HojaAbajo } from './HojaAbajo'

/** (V132f §3, dibujo N1) Varios billetes sin ningún nombre reconocible (foto, captura, PDF escaneado): cada uno en pequeño y debajo las caras para tocar. Gratis. Sin consultas. */
export function HojaDeQuienEsCadaUno({ billetes, gente, onGuardar, onClose }: { billetes: readonly { codigo: CodigoDelBillete; sitio: string }[]; gente: readonly Persona[]; onGuardar: (de: Record<number, string>) => void; onClose: () => void }) {
  const [de, setDe] = useState<Record<number, string>>({})
  return (
    <HojaAbajo titleId="hoja-de-quien-es" onClose={onClose} capa={123} pie={<button type="button" data-de-quien-guardar disabled={Object.keys(de).length === 0} onClick={() => onGuardar(de)} className="h-[54px] w-full rounded-2xl border-none text-[16px] font-bold disabled:opacity-40" style={BOTON_ORO}>Guardar</button>}>
      <div data-hoja-de-quien-es className="flex flex-col gap-3">
        <h2 id="hoja-de-quien-es" data-titulo-de-hoja="1" className="max-w-[calc(100%-3rem)] titulo-de-hoja text-[25px] leading-[1.05] text-text">
          ¿De quién es cada uno?
        </h2>
        {billetes.map((b, i) => {
          const src = b.codigo.dibujo ?? b.codigo.imagen ?? b.codigo.tarjeta ?? null
          return (
            <div key={i} data-de-quien-billete={i} className="flex items-center gap-3 p-3" style={{ ...ESTILO_TARJETA, borderRadius: 16 }}>
              {src && <img src={src} alt={`Billete ${i + 1}`} className="h-16 w-16 flex-none rounded-[8px] bg-white object-contain p-0.5" />}
              <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                {b.sitio && <span style={{ font: "600 12.5px 'Geist'", color: 'rgba(28,34,48,.65)' }}>{b.sitio}</span>}
                <div className="flex flex-wrap gap-1.5">
                  {gente.map((p) => {
                    const tono = tonoDePersona(p)
                    const elegida = de[i] === p.id
                    return (
                      <button key={p.id} type="button" data-de-quien-cara={p.id} aria-pressed={elegida} aria-label={p.esYo ? 'TÚ' : nombreVisible(nombreDePila(p))} onClick={() => setDe((antes) => Object.fromEntries([...Object.entries(antes).filter(([k, v]) => v !== p.id && Number(k) !== i), ...(elegida ? [] : [[String(i), p.id]])]))} className="rounded-full border-none bg-transparent p-0.5" style={{ boxShadow: elegida ? '0 0 0 2px #1C2230' : 'none' }}>
                        <Avatar foto={p.foto ?? null} inicial={inicialDe(p) || '·'} tam={32} encuadre={p.encuadre ?? null} fondo={tono.fondo} color={tono.texto} />
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </HojaAbajo>
  )
}

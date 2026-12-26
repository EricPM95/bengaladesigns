import { useState } from 'react'
import type { Medio } from '../../../lib/medioDelTramo'
import { HojaOpciones, OpcionTarjeta } from '../../ui/HojaOpciones'
import { Icono } from '../../ui/Icono'
import { iconoDeMedio } from './BloqueReservas'

/**
 * (V121b §6; V123g; Design «Casos raros» 11, T2-T5) EL MEDIO DE ESE TRAMO, DENTRO de la hoja y justo debajo de las pestañas «Ida | Vuelta»: Avión · Tren · Bus · Otro.
 * [Otro] abre «¿Cómo vas?» (Barco o ferry, Coche, Autocaravana) y la cuarta chapita pasa a decir lo elegido. Nada se guarda al tocar: se guarda con [Guardar].
 */
const CHIPS = [['avion', 'Avión'], ['tren', 'Tren'], ['bus', 'Bus']] as const
const OTROS = [['ferry', 'Barco o ferry', 'Barco', 'barco'], ['coche', 'Coche', 'Coche', 'coche'], ['autocaravana', 'Autocaravana', 'Autocaravana', 'autocaravana']] as const

export function ChipsDeMedio({ medio, kind, onElegir }: { medio: Medio; kind: 'arrival' | 'departure'; onElegir: (medio: Medio) => void }) {
  const [abierta, setAbierta] = useState(false)
  const otro = OTROS.find(([id]) => id === medio)
  const poner = (m: Medio) => {
    setAbierta(false)
    if (m !== medio) onElegir(m)
  }
  const estilo = (activo: boolean) => ({ background: activo ? '#1C2230' : '#FFFDF8', color: activo ? '#F3D88F' : '#1C2230', border: '1px solid rgba(181,138,46,.5)', font: "700 13px 'Geist'" })
  const clase = 'zona-toque flex h-9 min-w-0 flex-auto items-center justify-center gap-1.5 rounded-full px-2'
  return (
    <div className="mt-2.5 flex gap-1.5" data-modo-de-leg={kind} data-modo={medio}>
      {CHIPS.map(([id, texto]) => (
        <button key={id} type="button" onClick={() => poner(id)} aria-pressed={medio === id} data-modo-chip={id} className={clase} style={estilo(medio === id)}>
          <span className="hidden min-[380px]:inline-flex"><Icono nombre={iconoDeMedio(id)} size={14} /></span>
          {texto}
        </button>
      ))}
      <button type="button" onClick={() => setAbierta(true)} aria-pressed={Boolean(otro)} data-modo-chip="otro" className={clase} style={estilo(Boolean(otro))}>
        {otro ? <span className="hidden min-[380px]:inline-flex"><Icono nombre={otro[3]} size={14} /></span> : <span aria-hidden="true">⋯</span>}
        {otro ? otro[2] : 'Otro'}
      </button>
      {abierta && (
        <HojaOpciones onCerrar={() => setAbierta(false)} etiqueta="Otro" titulo="¿Cómo vas?" datos="otro-medio" z={120}>
          {OTROS.map(([id, texto, , icono]) => (
            <OpcionTarjeta key={id} icono={<Icono nombre={icono} size={22} />} titulo={texto} elegida={medio === id} onClick={() => poner(id)} atributos={{ 'data-otro-medio': id === 'ferry' ? 'ferry' : id }} />
          ))}
        </HojaOpciones>
      )}
    </div>
  )
}

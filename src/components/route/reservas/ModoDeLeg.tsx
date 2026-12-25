import { useState } from 'react'
import type { Route } from '../../../lib/types'
import type { LegState } from '../../../lib/reservasLegs'
import { ciudadDeSalida } from '../../../lib/billete'
import { useRouteStore } from '../../../store/useRouteStore'
import { CampoDeHora } from '../../ui/HojaDeHora'
import { HojaOpciones, OpcionTarjeta, ICONOS_OPCION } from '../../ui/HojaOpciones'
import { Icono } from '../../ui/Icono'
import { BOTON_ORO } from '../../ui/botonesOro'
import { iconoDeMedio } from './BloqueReservas'
import { HojaAbajo } from './HojaAbajo'

/**
 * (V121b §6; Design «Casos raros» 11) Cada trayecto con su medio: mientras está vacío, «¿Cómo llegas?» / «¿Cómo vuelves?» con Avión · Tren · Bus · Otro ([Otro]: barco, coche o autocaravana).
 * Tren, bus y barco llevan [Buscar …]; en coche o autocaravana solo se pone la «Hora de salida» (sin billete ni QR).
 */
const CHIPS = [['avion', 'Avión'], ['train', 'Tren'], ['bus', 'Bus']] as const
const DE_MODO: Record<string, string> = { avion: 'avion', tren: 'train', bus: 'bus', ferry: 'ferry', coche: 'own_vehicle' }
const BUSCAR: Record<string, [string, string]> = { tren: ['Buscar trenes', 'tren'], bus: ['Buscar autobuses', 'autobús'], ferry: ['Buscar barcos', 'ferry'] }

export function ModoDeLeg({ route, leg, conTitulo = true, claro = false }: { route: Route; leg: LegState; conTitulo?: boolean; claro?: boolean }) {
  const setLegModo = useRouteStore((s) => s.setLegModo)
  const guardarVuelo = useRouteStore((s) => s.guardarVueloDelAdmin)
  const [otro, setOtro] = useState(false)
  const [horaAbierta, setHoraAbierta] = useState(false)
  const [hora, setHora] = useState<string | null>(leg.time ?? null)
  const actual = DE_MODO[leg.mode] ?? 'avion'
  const elegido = actual === 'ferry' || actual === 'own_vehicle' ? 'otro' : actual
  const ida = leg.kind === 'arrival'
  const ciudad = route.days[0]?.city ?? route.destination
  const [de, a] = ida ? [ciudadDeSalida(route), ciudad] : [ciudad, ciudadDeSalida(route)]
  const buscar = BUSCAR[leg.mode]
  const poner = (m: 'avion' | 'train' | 'bus' | 'ferry' | 'own_vehicle') => {
    if (m !== actual) setLegModo(leg.kind, m)
    setOtro(false)
  }
  const chip = (activo: boolean) => ({ background: activo ? '#1C2230' : '#FFFDF8', color: activo ? '#F3D88F' : '#1C2230', border: '1px solid rgba(181,138,46,.5)', font: "700 13px 'Geist'" })
  return (
    <div className="mt-2 flex flex-col gap-2" data-modo-de-leg={leg.kind} data-modo={leg.mode}>
      {leg.mode === 'coche' ? (
        <button type="button" onClick={() => setHoraAbierta(true)} data-hora-de-salida={leg.kind} className="flex h-12 w-full items-center justify-center rounded-full text-[14.5px] font-semibold btn-claro">
          {leg.time ? `Hora de salida · ${leg.time}` : 'Hora de salida'}
        </button>
      ) : null}
      {(!leg.done || !leg.time) && (
        <>
          {conTitulo && <span className="text-[14px] font-medium">{ida ? '¿Cómo llegas?' : '¿Cómo vuelves?'}</span>}
          <div className="flex gap-1.5">
            {CHIPS.map(([id, texto]) => (
              <button key={id} type="button" onClick={() => poner(id)} aria-pressed={elegido === id} data-modo-chip={id} className="zona-toque flex h-10 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-full px-2" style={chip(elegido === id)}>
                <span className="hidden min-[380px]:inline-flex"><Icono nombre={iconoDeMedio(id === 'train' ? 'tren' : id)} size={14} /></span>
                {texto}
              </button>
            ))}
            <button type="button" onClick={() => setOtro(true)} aria-pressed={elegido === 'otro'} data-modo-chip="otro" className="zona-toque flex h-10 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-full px-2" style={chip(elegido === 'otro')}>
              <span aria-hidden="true" className="hidden min-[380px]:inline">⋯</span>
              Otro
            </button>
          </div>
        </>
      )}
      {buscar && !leg.done && (
        <a href={`https://www.google.com/search?q=${encodeURIComponent(`${buscar[1]} ${de} ${a}`)}`} target="_blank" rel="noopener noreferrer" data-buscar-medio={leg.mode} className={`flex h-12 items-center justify-center gap-2 rounded-full ${claro ? 'btn-claro' : 'btn-champan'} text-[14.5px] font-semibold no-underline`}>
          <Icono nombre="lupa" size={15} />
          {buscar[0]}
        </a>
      )}
      {otro && (
        <HojaOpciones onCerrar={() => setOtro(false)} etiqueta={ida ? 'La ida' : 'La vuelta'} titulo={ida ? '¿Cómo llegas?' : '¿Cómo vuelves?'} datos="otro-medio">
          <OpcionTarjeta icono={ICONOS_OPCION.mapa} titulo="Barco o ferry" elegida={actual === 'ferry'} onClick={() => poner('ferry')} atributos={{ 'data-otro-medio': 'ferry' }} />
          <OpcionTarjeta icono={ICONOS_OPCION.llave} titulo="Coche" elegida={actual === 'own_vehicle'} onClick={() => poner('own_vehicle')} atributos={{ 'data-otro-medio': 'coche' }} />
          <OpcionTarjeta icono={ICONOS_OPCION.mochila} titulo="Autocaravana" onClick={() => poner('own_vehicle')} atributos={{ 'data-otro-medio': 'autocaravana' }} />
        </HojaOpciones>
      )}
      {horaAbierta && (
        <HojaAbajo titleId="hoja-hora-de-salida" onClose={() => setHoraAbierta(false)} capa={110} pie={<button type="button" data-hora-de-salida-guardar disabled={!hora} onClick={() => { if (!hora) return; guardarVuelo(ida ? { arrival: { time: hora }, medio: 'viaje en coche' } : { departure: { time: hora }, medio: 'viaje en coche' }); setHoraAbierta(false) }} className="h-[54px] w-full" style={{ ...BOTON_ORO, border: 'none', borderRadius: 999, font: "700 16px 'Geist'", opacity: hora ? 1 : 0.5 }}>Guardar</button>}>
          <h2 id="hoja-hora-de-salida" data-titulo-de-hoja="1" className="titulo-de-hoja text-[26px] leading-[1.05] text-text">{ida ? 'La ida en coche' : 'La vuelta en coche'}</h2>
          <div className="mt-3">
            <CampoDeHora valor={hora} onChange={(h) => setHora(h)} titulo="Hora de salida" etiqueta="Hora de salida" ejemplo="10:00" quitable={false} datos="salida-en-coche" />
          </div>
        </HojaAbajo>
      )}
    </div>
  )
}

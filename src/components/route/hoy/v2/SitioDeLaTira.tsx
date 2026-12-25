import { useState, type ReactNode } from 'react'
import type { Stop } from '../../../../lib/types'
import { ParadaFoto } from './ParadaFoto'
import { useFotoDeParada } from './useFotoDeParada'

// (V120h) En su propio archivo: la hoja del Visto (que se carga al abrir la app) la usa, y desde HojaDeAyer se traía con ella CambiarPlan, el mapa y Mapbox entero al arranque.
/** Un sitio de la tira: su foto (la del viajero o la de la app), su nombre y, si ya se ha ganado, «Visto: lo has ganado». */
export function SitioDeLaTira({ parada, ciudad, suya, visto, nombre, recompensa = false }: { parada: Stop; ciudad: string; suya: string | null; visto: boolean; nombre: string; /** (V113s) Marcado, pero le falta la foto: lleva la gema azul noche y «Te falta la foto». */ recompensa?: boolean }): ReactNode {
  // (V86c §2) Si la foto no carga (la del viajero, o la guardada en el viaje), se prueba con la de la app (o la del servidor) y, si tampoco, el degradado de color: nunca un cuadro en blanco.
  const [suyaFalla, setSuyaFalla] = useState(false)
  const [appFalla, setAppFalla] = useState(false)
  const usaSuya = Boolean(suya) && !suyaFalla
  const deLaApp = useFotoDeParada(usaSuya ? null : parada, ciudad, null, appFalla)
  const foto = usaSuya ? suya : deLaApp
  return (
    <span data-sitio-sin-marcar={recompensa ? undefined : parada.id} data-sitio-recompensa={recompensa ? parada.id : undefined} data-sitio-visto={visto ? '1' : undefined} className="flex flex-none flex-col gap-[5px]" style={{ width: 92 }}>
      <span className="relative block" style={{ width: 92, height: 92 }}>
        <span className="block overflow-hidden" style={{ width: 92, height: 92, borderRadius: 18, border: usaSuya ? '2px solid #D2B67A' : '2px solid #FFFDF8', boxShadow: '0 8px 14px -8px rgba(28,34,48,.55)', boxSizing: 'border-box' }}>
          <ParadaFoto nombre={nombre} photoUrl={foto} vista size={88} marca={false} carga="eager" alFallar={() => (usaSuya ? setSuyaFalla(true) : setAppFalla(true))} />
        </span>
        {recompensa && (
          <span aria-hidden="true" className="absolute flex items-center justify-center" style={{ right: 6, top: 6, width: 26, height: 26, borderRadius: '50%', background: '#1C2230', border: '2px solid #FFFDF8' }}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#F3D88F" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M6 4h12l3 5-9 11L3 9z" /><path d="M3 9h18M9 4l-2 5 5 11 5-11-2-5" /></svg>
          </span>
        )}
        {usaSuya && <span data-tu-foto className="absolute flex items-center" style={{ left: 6, top: 6, height: 18, padding: '0 7px', borderRadius: 999, background: 'rgba(28,34,48,.7)', color: '#F3D88F', font: "700 9.5px 'Geist'" }}>Tu foto</span>}
        {visto && (
          <span className="absolute flex items-center justify-center" style={{ right: 6, bottom: 6, width: 24, height: 24, borderRadius: '50%', background: '#2B7F45', border: '2px solid #FFFDF8' }}>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
          </span>
        )}
      </span>
      <span style={{ font: "600 11px/1.2 'Geist'", color: '#1C2230' }}>{nombre}</span>
      {visto && <span style={{ font: "600 9.5px/1.2 'Geist'", color: '#2B7F45' }}>Visto: lo has ganado</span>}
      {recompensa && <span data-te-falta-la-foto style={{ font: "600 9.5px/1.2 'Geist'", color: '#9A7228' }}>Te falta la foto</span>}
    </span>
  )
}

import { useBotonDelPase } from '../../../lib/botonDelPase'
import { useEffect, useState, type ReactNode } from 'react'
import { Insignia } from '../dibujos'
import { usePasePintableEnHoy } from '../../../lib/pago'
import { nombreDelPase } from '../../../lib/nombrePase'
import { estadoGuardado, pedirEstado, type EstadoLogros } from '../momentos/api'
import { mismaRespuesta } from '../../../lib/logrosEnCache'
import { logrosActivos } from '../../../lib/logros'
import { useLogrosPantallas } from '../pantallas/useLogrosPantallas'
import { ESTILO_TARJETA } from '../../ui/marmol'
import { coleccionesDelSitio, tituloDeLogros, type TarjetaDeColeccion } from './coleccionesDelSitio'

/**
 * LA PESTAÑA «LOGROS» DE LA FICHA (V103h, Design «Ficha de parada» › «LOGROS»; antes LG1 §1). `useLogrosDeLaFicha` trae lo mismo que la hoja de logros (`/api/logros/estado`) y saca las colecciones del sitio;
 * la pestaña solo sale si hay alguna. `PestanaLogros` pinta «AQUÍ GANAS», una tarjeta por colección (con «+1 gema» o «Ya la tienes», la insignia y «n DE total»; tocarla abre LA MISMA pantalla grande de la
 * colección que desde el botón de logros, con «Estás aquí» en este sitio) y debajo: sin pase (cobro encendido), la tarjeta del pase; si no, «Marca la visita al llegar y las gemas son tuyas».
 */
export interface LogrosDeLaFicha {
  estado: EstadoLogros | null
  tarjetas: TarjetaDeColeccion[]
}

export function useLogrosDeLaFicha(tripId: string | null, nombreDelSitio: string | null): LogrosDeLaFicha {
  // (V14) Sale AL INSTANTE, como las demás pestañas: con lo último que se vio de este viaje (lo guardado en el móvil, o lo que ya cargó la hoja de logros) y lo nuevo llega por detrás: solo cambia lo que cambie.
  const [estado, setEstado] = useState<EstadoLogros | null>(() => (nombreDelSitio && logrosActivos() ? estadoGuardado(tripId) : null))
  useEffect(() => {
    if (!nombreDelSitio || !logrosActivos()) {
      setEstado(null)
      return undefined
    }
    setEstado((prev) => prev ?? estadoGuardado(tripId))
    let vivo = true
    void pedirEstado(tripId).then((e) => {
      if (vivo) setEstado((prev) => (prev && e && mismaRespuesta(prev, e) ? prev : e ?? prev))
    })
    return () => {
      vivo = false
    }
  }, [tripId, nombreDelSitio])
  return { estado, tarjetas: nombreDelSitio ? coleccionesDelSitio(estado, nombreDelSitio) : [] }
}

const SERIF = "'Instrument Serif',serif"
const MONO = "'Geist Mono',monospace"
const PASTILLA = { position: 'relative', zIndex: 1, height: 24, padding: '0 10px', borderRadius: 999, display: 'flex', alignItems: 'center', gap: 4, font: "700 11.5px 'Geist'" } as const

function TarjetaDeColeccionFicha({ t, abrir }: { t: TarjetaDeColeccion; abrir: () => void }): ReactNode {
  // La gema de este sitio: «ya la tienes» si aquí ya consta visto (ningún sitio de la colección queda como «este»).
  const k = t.sitios.findIndex((s) => s.estado === 'este')
  const tuya = k < 0
  return (
    <button type="button" data-logros-coleccion={t.id} data-gema={tuya ? 'tuya' : 'por-ganar'} onClick={abrir} style={{ position: 'relative', minWidth: 0, padding: '14px 10px', border: 'none', borderRadius: 22, ...ESTILO_TARJETA, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, textAlign: 'center', cursor: 'pointer', color: '#1C2230' }}>
      {tuya ? (
        <span data-logros-pastilla style={{ ...PASTILLA, background: '#E3F1E6', border: '1px solid #A9D4B4', color: '#1F6B3A' }}>✓ Ya la tienes</span>
      ) : (
        <span data-logros-pastilla style={{ ...PASTILLA, background: 'linear-gradient(135deg,#F3E2B0,#C99A44)', color: '#3B2A0C', boxShadow: '0 4px 10px -4px rgba(110,80,24,.6)' }}>+1 gema</span>
      )}
      <span aria-hidden="true" style={{ position: 'absolute', left: '50%', top: 46, width: 120, height: 120, marginLeft: -60, borderRadius: '50%', background: 'radial-gradient(circle,rgba(243,216,143,.55),rgba(243,216,143,0) 68%)' }} />
      <span style={{ position: 'relative', width: 104, height: 104, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <span style={{ display: 'flex', ...(t.n === 0 && tuya ? { filter: 'grayscale(.85)', opacity: 0.75 } : {}) }}>
          {/* (V104b) El hueco de ESTE sitio se pinta en la propia pieza (como al ganar la gema) a media luz y con un latido suave; nada de recuadro encima. */}
          <Insignia coleccion={t.id} ganados={t.ganados} completa={t.completa} tam={104} eco={!tuya ? t.sitios[k]?.sitio : undefined} />
        </span>
      </span>
      <span data-logros-nombre style={{ position: 'relative', minHeight: 40, display: 'flex', alignItems: 'center', justifyContent: 'center', font: `400 17px/1.15 ${SERIF}` }}>{t.nombre}</span>
      <span style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 5, padding: '0 6px' }}>
        <span aria-hidden="true" style={{ height: 6, borderRadius: 6, background: 'rgba(28,34,48,.1)', overflow: 'hidden', display: 'block' }}>
          <span style={{ display: 'block', height: '100%', width: `${t.total ? (100 * t.n) / t.total : 0}%`, borderRadius: 6, background: 'linear-gradient(90deg,#D2B67A,#B58A2E)' }} />
        </span>
        <span data-logros-cuenta style={{ font: `600 11px ${MONO}`, color: '#5F6470' }}>{`${t.n} DE ${t.total}`}</span>
      </span>
    </button>
  )
}

const ICONOS_DEL_PASE: ReactNode[] = [
  <svg key="g" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#8E6820" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M6.5 4h11l3.5 5-9 11L3 9zM3 9h18" /></svg>,
  <span key="q" style={{ font: `400 22px/1 ${SERIF}`, color: '#8E6820' }}>?</span>,
  <svg key="m" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#8E6820" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 21a6 6 0 1 0 0-12 6 6 0 0 0 0 12zM8.5 3h7l-1.8 5.4h-3.4z" /></svg>,
]

/** Sin pase (con el cobro encendido): lo que se gana con él y [Ver el Pase X], que lleva a la página del pase. Azul, no dorado (no es una acción de la ficha). */
function TarjetaDelPase({ ciudad }: { ciudad: string }): ReactNode {
  const pase = nombreDelPase(ciudad)
  const boton = useBotonDelPase(ciudad, ciudad)
  return (
    <div data-logros-pase style={{ position: 'relative', overflow: 'hidden', borderRadius: 26, background: 'radial-gradient(120% 90% at 100% 0%,#FFF6DC 0%,#F6E8BE 45%,#EBD29A 100%)', boxShadow: 'inset 0 0 0 1.5px rgba(181,138,46,.75),0 20px 34px -22px rgba(110,80,24,.8)', padding: '20px 18px 18px', display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
        <span style={{ font: `600 10px ${MONO}`, letterSpacing: '.18em', color: '#8E6820', textTransform: 'uppercase' }}>{pase}</span>
        <span style={{ font: `400 27px/1.02 ${SERIF}`, color: '#1C2230' }}>Cada sitio que ves <em style={{ color: '#8E6820' }}>suma</em></span>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {['Gana las gemas de tus colecciones', 'Descubre los emblemas secretos', `Consigue la medalla de ${ciudad}`].map((texto, i) => (
          <span key={texto} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span aria-hidden="true" style={{ flex: 'none', width: 34, height: 34, borderRadius: '50%', background: '#FFFDF8', border: '1px solid rgba(181,138,46,.5)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{ICONOS_DEL_PASE[i]}</span>
            <span style={{ font: "500 14.5px/1.35 'Geist'", color: '#3B2A0C' }}>{texto}</span>
          </span>
        ))}
      </div>
      <button type="button" data-logros-ver-el-pase onClick={boton.abrir} style={{ height: 54, borderRadius: 16, border: 'none', background: '#1C2230', color: '#F3D88F', boxShadow: 'inset 0 0 0 1.3px rgba(243,216,143,.6),0 12px 22px -12px rgba(14,21,48,.8)', font: "700 16px 'Geist'", cursor: 'pointer' }}>{boton.texto}</button>
    </div>
  )
}

export function PestanaLogros({ datos, nombreDelSitio }: { datos: LogrosDeLaFicha; nombreDelSitio: string }): ReactNode {
  const { estado, tarjetas } = datos
  // Con el cobro apagado nunca es «sin»: la tarjeta del pase no sale.
  const estadoPase = usePasePintableEnHoy()
  if (!estado || tarjetas.length === 0) return null
  const titulo = tituloDeLogros(estado.destino, nombreDelSitio, tarjetas.length)
  const corte = /^(.* sumas?n? en )(.+)$/.exec(titulo)
  return (
    <div data-pestana-logros style={{ display: 'flex', flexDirection: 'column', gap: 18, paddingTop: 6 }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 3, padding: '0 4px' }}>
        <span style={{ font: `600 10px ${MONO}`, letterSpacing: '.16em', color: '#8E6820' }}>AQUÍ GANAS</span>
        <span data-logros-titulo style={{ font: `400 28px/1.05 ${SERIF}`, color: '#1C2230' }}>
          {corte ? corte[1] : titulo}
          {corte && <em style={{ color: '#8E6820' }}>{corte[2]}</em>}
        </span>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: tarjetas.length === 1 ? 'minmax(0,1fr)' : 'repeat(2,minmax(0,1fr))', gap: 10 }}>
        {tarjetas.map((t) => (
          <TarjetaDeColeccionFicha key={t.id} t={t} abrir={() => useLogrosPantallas.getState().abrir({ t: 'coleccion', destino: estado.destino, coleccion: t.id, aqui: nombreDelSitio })} />
        ))}
      </div>
      {estadoPase === 'sin' ? (
        <TarjetaDelPase ciudad={estado.ciudad} />
      ) : (
        estadoPase === 'con' && (
          <div data-logros-con-pase style={{ borderRadius: 20, background: '#E8F3EA', padding: '14px 16px', textAlign: 'center', font: "600 14.5px/1.4 'Geist'", color: '#1F6B3A' }}>Marca la visita al llegar y las gemas son tuyas.</div>
        )
      )}
    </div>
  )
}

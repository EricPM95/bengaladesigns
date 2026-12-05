import { useRef, type ReactNode } from 'react'
import { Emblema, Insignia } from '../dibujos'
import { EscudoDorado } from '../dorados/Escudo'
import { FotoDorado } from '../dorados/FotoDorado'
import { CuadradoFecha } from '../../ui/CuadradoFecha'
import { BOTON_CLARO, BOTON_ORO } from '../../ui/botonesOro'
import { FotoDeSitio } from '../../route/hoy/v2/RetoDelDia'
import { lugarCon } from '../../../lib/articulos'
import { displayStopName } from '../../../lib/format'
import type { DatosDelMapa, GemaDelMapa, TrofeoDelMapa } from './api'
import { cuadradoDe, diaYMes, duracion, fechaConDia, gemas as textoGemas, gemaTuya, type EnLaRuta } from './logica'
import { ICONO_ESTRELLA } from './iconos'

/**
 * (V95b §3; Design «Mapa de logros v2», N2-N8) LAS FICHAS DE ABAJO: la gema (tuya o por ganar), el trofeo y el círculo de un Dorado. Los recuadros de color del dibujo son aquí la FOTO real del sitio.
 * Se cierran tocando el mapa o deslizando hacia abajo.
 */
const SERIF = "'Instrument Serif',serif"
const GEIST = "'Geist',system-ui,sans-serif"
const MONO = "'Geist Mono',monospace"

export function Ficha({ tipo, onCerrar, children }: { tipo: string; onCerrar: () => void; children: ReactNode }) {
  const inicio = useRef<number | null>(null)
  return (
    <div
      data-ficha-del-mapa={tipo}
      onTouchStart={(e) => { inicio.current = e.currentTarget.scrollTop <= 0 ? e.touches[0].clientY : null }}
      onTouchEnd={(e) => { if (inicio.current != null && e.changedTouches[0].clientY - inicio.current > 70) onCerrar() }}
      style={{ position: 'absolute', left: 12, right: 12, bottom: 'calc(env(safe-area-inset-bottom,0px) + 12px)', zIndex: 30, maxHeight: 'calc(100% - 70px)', overflowY: 'auto', overscrollBehavior: 'contain', scrollbarWidth: 'none', borderRadius: 26, background: '#FBF6EC', border: '1px solid rgba(181,138,46,.28)', boxShadow: '0 -10px 34px -12px rgba(28,34,48,.45)', padding: '8px 16px 16px', display: 'flex', flexDirection: 'column', gap: 12, color: '#1C2230', fontFamily: GEIST }}
    >
      <span aria-hidden="true" style={{ flex: 'none', alignSelf: 'center', width: 44, height: 4, borderRadius: 999, background: 'rgba(28,34,48,.18)' }} />
      {children}
    </div>
  )
}

export interface AccionesDeGema {
  /** [Añadir a hoy] (null: hoy no se puede). */
  aHoy: (() => void) | null
  /** [Añadir a mi viaje] (null: no se puede). */
  aMiViaje: (() => void) | null
}

export function FichaDeGema({ datos, gema, durante, tripId, enRuta, minutos, reto, acciones, onVerEnHoy, onVerEnDias, onCerrar }: { datos: DatosDelMapa; gema: GemaDelMapa; durante: boolean; tripId: string | null; enRuta: EnLaRuta | null; /** «a 8 min» (null: no se puede contar). */ minutos: number | null; /** La tarjeta «Reto del día» (null si no es la gema del reto). */ reto: string | null; acciones: AccionesDeGema; onVerEnHoy: () => void; onVerEnDias: (e: EnLaRuta) => void; onCerrar: () => void }) {
  const tuya = gemaTuya(gema)
  const ganadas = gema.colecciones.filter((c) => c.ganada)
  const primera = [...ganadas].filter((c) => c.fecha).sort((a, b) => `${a.fecha}${a.hora ?? ''}`.localeCompare(`${b.fecha}${b.hora ?? ''}`))[0] ?? null
  const enElViaje = primera?.trip_id != null && (durante ? primera.trip_id === tripId : true)
  const nombre = displayStopName(gema.nombre)
  const linea = [gema.zona, gema.minutos ? duracion(gema.minutos) : null].filter(Boolean).join(' · ')
  const estado = tuya ? 'tuya' : !durante ? 'falta' : enRuta ? (enRuta.hoy ? 'hoy' : 'en_ruta') : 'fuera'
  return (
    <Ficha tipo={`gema-${estado}`} onCerrar={onCerrar}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
        <FotoDeSitio nombre={gema.nombre} ciudad={datos.ciudad} alto={64} ancho={64} radio={16} />
        <span style={{ minWidth: 0, display: 'flex', flexDirection: 'column', gap: 3 }}>
          <span data-ficha-titulo style={{ font: `400 26px/1.08 ${SERIF}`, textWrap: 'balance' as never }}>{nombre}</span>
          {linea && <span data-ficha-linea style={{ font: `400 13px/1.3 ${GEIST}`, color: 'rgba(28,34,48,.6)' }}>{linea}</span>}
        </span>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <span data-ficha-rotulo style={{ font: `600 10px ${MONO}`, letterSpacing: '.14em', color: '#6F4E37', whiteSpace: 'nowrap' }}>
          {tuya ? `AQUÍ GANASTE ${textoGemas(ganadas.length)}` : `AQUÍ PUEDES GANAR ${textoGemas(gema.colecciones.length)}`}
        </span>
        <span aria-hidden="true" style={{ flex: 1, height: 1, background: 'rgba(181,138,46,.45)' }} />
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {gema.colecciones.map((c) => {
          const col = datos.colecciones.find((x) => x.id === c.id)
          if (!col) return null
          const ganados = datos.gemas.filter((g) => g.colecciones.some((y) => y.id === c.id && y.ganada)).map((g) => g.sitio)
          return (
            <div key={c.id} data-ficha-coleccion={c.id} data-ganada={c.ganada ? '1' : '0'} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 12px', borderRadius: 18, background: '#FFFDF8', border: '1px solid rgba(181,138,46,.35)' }}>
              <span style={{ flex: 'none', width: 60, height: 60, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Insignia coleccion={c.id} ganados={ganados} completa={col.n === col.total} tam={60} />
              </span>
              <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
                <span style={{ font: `400 18px/1.15 ${SERIF}` }}>{col.nombre}</span>
                <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span aria-hidden="true" style={{ flex: 1, height: 5, borderRadius: 999, background: 'rgba(28,34,48,.1)', overflow: 'hidden' }}>
                    <span style={{ display: 'block', height: '100%', width: `${(100 * col.n) / Math.max(1, col.total)}%`, borderRadius: 999, background: 'linear-gradient(90deg,#B58A2E,#E3C77E)' }} />
                  </span>
                  <span data-ficha-cuenta style={{ font: `600 11px ${MONO}`, color: '#8A6A2C', whiteSpace: 'nowrap' }}>{col.n} de {col.total}</span>
                </span>
                {!reto && (
                  <span data-ficha-gema style={{ font: `600 11.5px/1.3 ${GEIST}`, color: '#6F4E37' }}>
                    <span aria-hidden="true">{c.ganada ? '◆ ' : '◇ '}</span>
                    {c.ganada ? 'La gema' : 'Te falta la gema'} {lugarCon('de', nombre)}
                  </span>
                )}
              </span>
            </div>
          )
        })}
      </div>
      {reto && !tuya && (
        <div data-ficha-reto style={{ borderRadius: 16, padding: '12px 14px', background: 'radial-gradient(120% 140% at 0% 0%,#34406A 0%,#232840 48%,#1C2230 100%)', border: '1px solid rgba(243,213,154,.32)', color: '#FFFDF8', display: 'flex', flexDirection: 'column', gap: 4 }}>
          <span style={{ font: `600 10px ${MONO}`, letterSpacing: '.16em', color: '#8FDDA6' }}>RETO DEL DÍA</span>
          <span style={{ font: `400 17px/1.2 ${SERIF}` }}>{reto}</span>
        </div>
      )}
      {tuya && primera?.fecha && (
        <Conseguido rotulo="CONSEGUIDA" fecha={primera.fecha} titulo={fechaConDia(primera.fecha)} linea={[primera.hora ? `A las ${primera.hora}` : null, enElViaje ? 'en tu viaje' : null].filter(Boolean).join(' · ')} />
      )}
      {(estado === 'hoy' || estado === 'en_ruta') && enRuta && (
        <div data-ficha-en-ruta style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 8, borderRadius: 18, background: '#FFFDF8', border: '1px solid rgba(181,138,46,.45)' }}>
          <CuadradoFecha {...(enRuta.hoy ? { semana: 'HOY', numero: Number(enRuta.fecha.slice(8, 10)) } : cuadradoDe(enRuta.fecha))} />
          <span data-ficha-en-ruta-texto style={{ flex: 1, minWidth: 0, font: `700 14px/1.3 ${GEIST}` }}>{enRuta.hoy ? (enRuta.stop.time ? `Hoy, a las ${enRuta.stop.time}` : 'Hoy') : 'En tu ruta'}</span>
          <button type="button" data-ficha-ver={enRuta.hoy ? 'hoy' : 'dias'} onClick={() => (enRuta.hoy ? onVerEnHoy() : onVerEnDias(enRuta))} style={{ ...BOTON_ORO, flex: 'none', height: 44, padding: '0 16px', borderRadius: 14, cursor: 'pointer', font: `700 13.5px ${GEIST}` }}>
            {enRuta.hoy ? 'Ver en HOY ›' : 'Ver en DÍAS ›'}
          </button>
        </div>
      )}
      {estado === 'fuera' && (
        <>
          <span data-ficha-fuera style={{ font: `700 14px/1.3 ${GEIST}`, color: 'rgba(28,34,48,.7)' }}>No está en tu ruta{minutos != null ? ` · a ${minutos} min` : ''}</span>
          {(acciones.aHoy || acciones.aMiViaje) && (
            <div data-ficha-botones style={{ display: 'grid', gridTemplateColumns: acciones.aHoy && acciones.aMiViaje ? '1fr 1fr' : '1fr', gap: 10 }}>
              {acciones.aHoy && (
                <button type="button" data-ficha-anadir="hoy" onClick={acciones.aHoy} style={{ ...BOTON_ORO, minHeight: 48, borderRadius: 15, cursor: 'pointer', font: `700 13.5px ${GEIST}` }}>
                  Añadir a hoy
                </button>
              )}
              {acciones.aMiViaje && (
                <button type="button" data-ficha-anadir="viaje" onClick={acciones.aMiViaje} style={{ ...BOTON_CLARO, minHeight: 48, borderRadius: 15, cursor: 'pointer', font: `700 13.5px ${GEIST}` }}>
                  Añadir a mi viaje
                </button>
              )}
            </div>
          )}
        </>
      )}
    </Ficha>
  )
}

function Conseguido({ rotulo, fecha, titulo, linea }: { rotulo: string; fecha: string; titulo: string; linea?: string }) {
  return (
    <div data-ficha-conseguido style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 10, borderRadius: 18, background: 'linear-gradient(135deg,#FFF4D2,#F1DC9C 70%,#E3C77E)', border: '1px solid rgba(181,138,46,.55)' }}>
      <CuadradoFecha {...cuadradoDe(fecha)} />
      <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
        <span style={{ font: `600 9.5px ${MONO}`, letterSpacing: '.16em', color: '#6F4E37' }}>{rotulo}</span>
        <span data-ficha-fecha style={{ font: `400 20px/1.1 ${SERIF}` }}>{titulo}</span>
        {linea && <span data-ficha-hora style={{ font: `400 12px/1.3 ${GEIST}`, color: 'rgba(28,34,48,.65)' }}>{linea.charAt(0).toUpperCase() + linea.slice(1)}</span>}
      </span>
      <span aria-hidden="true" style={{ flex: 'none', width: 26, height: 26, borderRadius: '50%', background: 'linear-gradient(135deg,#F7E8BA,#B58A2E)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#3A2810" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7" /></svg>
      </span>
    </div>
  )
}

/** El dibujo quieto de un trofeo: la imagen guardada del emblema (o, si faltara, su dibujo sin movimiento) o el escudo del Dorado. */
export function DibujoDeTrofeo({ trofeo, destino, tam }: { trofeo: TrofeoDelMapa; destino: string; tam: number }) {
  if (trofeo.tipo === 'dorado') return <EscudoDorado dibujo={trofeo.dibujo} tam={Math.round(tam * 0.9)} />
  return <TrofeoQuieto id={trofeo.id} destino={destino} tam={tam} />
}

function TrofeoQuieto({ id, destino, tam }: { id: string; destino: string; tam: number }) {
  return (
    <span data-trofeo-quieto={id} style={{ width: tam, height: tam, flex: 'none', display: 'block', position: 'relative' }}>
      <img
        src={`/trofeos/${destino}/${id}.webp`}
        alt=""
        width={tam}
        height={tam}
        draggable={false}
        style={{ display: 'block', width: tam, height: tam }}
        onError={(e) => {
          const img = e.currentTarget
          img.style.display = 'none'
          const otro = img.nextElementSibling as HTMLElement | null
          if (otro) otro.style.display = 'block'
        }}
      />
      <span style={{ display: 'none' }}>
        <Emblema id={id} tam={tam} />
      </span>
    </span>
  )
}

export function FichaDeTrofeo({ trofeo, destino, onCerrar }: { trofeo: TrofeoDelMapa; destino: string; onCerrar: () => void }) {
  return (
    <Ficha tipo={`trofeo-${trofeo.tipo}`} onCerrar={onCerrar}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
        <span style={{ flex: 'none', width: 84, height: 84, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <DibujoDeTrofeo trofeo={trofeo} destino={destino} tam={84} />
        </span>
        <span style={{ minWidth: 0, display: 'flex', flexDirection: 'column', gap: 4 }}>
          <span data-ficha-titulo style={{ font: `400 26px/1.08 ${SERIF}`, textWrap: 'balance' as never }}>{displayStopName(trofeo.titulo)}</span>
          <span data-ficha-linea style={{ font: `400 13px/1.35 ${GEIST}`, color: 'rgba(28,34,48,.65)' }}>{trofeo.linea}</span>
        </span>
      </div>
      {trofeo.tipo === 'dorado' && trofeo.foto && <FotoDorado foto={trofeo.foto} nombre={trofeo.titulo} alto={230} />}
      {trofeo.fecha && <Conseguido rotulo="ENCONTRADO" fecha={trofeo.fecha} titulo={diaYMes(trofeo.fecha)} />}
    </Ficha>
  )
}

export function FichaDeCirculo({ ciudad, distancia, onCerrar }: { ciudad: string; distancia: string | null; onCerrar: () => void }) {
  return (
    <Ficha tipo="circulo" onCerrar={onCerrar}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 14, paddingBottom: 2 }}>
        <span aria-hidden="true" style={{ flex: 'none', width: 52, height: 52, borderRadius: '50%', background: 'linear-gradient(135deg,#F7E8BA,#DDBE78 50%,#B58A2E)', boxShadow: '0 0 0 4px rgba(233,199,122,.35)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#3A2810" strokeWidth="1.9" strokeLinejoin="round"><path d={ICONO_ESTRELLA} /></svg>
        </span>
        <span style={{ minWidth: 0, display: 'flex', flexDirection: 'column', gap: 4 }}>
          <span data-ficha-titulo style={{ font: `400 21px/1.15 ${SERIF}`, textWrap: 'balance' as never }}>Un Dorado de {ciudad} anda cerca</span>
          {distancia && <span data-ficha-distancia style={{ font: `700 12.5px ${GEIST}`, color: '#8A6A2C' }}>{distancia}</span>}
        </span>
      </div>
    </Ficha>
  )
}

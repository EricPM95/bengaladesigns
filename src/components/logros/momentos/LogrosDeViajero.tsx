import { yaLlegoACasa } from '../../../lib/finDelViaje'
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import type { Momento } from '../../../lib/logros'
import { llamar } from '../../../lib/logros'
import { claveColeccionVista, filaDeLaVuelta, filasDeColeccion, type FilaDelServidor, type FilaDeColeccion } from '../../../lib/coleccionCrece'
import { kmGuardadosDe } from '../../../lib/cierreDelViaje'
import { consumirPendientes, pendientesDe } from '../../../lib/logrosDeViajero'
import { hay, poner, resumenYaSalio, viajeCerrado } from '../../../lib/marcasDeCierre'
import { kmAlCerrar } from '../../../lib/vueltaDelViaje'
import { viajesDelPerfil } from '../../../lib/viajesPerfil'
import { todayIso } from '../../../lib/dateRange'
import { sonar } from '../../../lib/sonidos'
import { useRouteStore } from '../../../store/useRouteStore'
import { useSyncStore } from '../../../store/useSyncStore'
import { BOTON_ORO } from '../../ui/botonesOro'
import { Chapa } from '../dibujos'
import { marcarAnimacionVista } from './api'
import { Estrellas, GRIS_TINTA, ORO_OSCURO, PASTILLA_SALTAR_MARMOL, TINTA, TonoMarmol } from './base'
import { ESTILO_TARJETA } from '../../ui/marmol'
import { sonidoDeLaPantalla } from './plan'
import './momentos.css'
import { useMomentosUI } from './useMomentosUI'

/**
 * «¡TU COLECCIÓN CRECE!» (V110d, Eric, 20-dic; Design «Resumenes» D1 y D2; sustituye a «Tus logros de viajero» de la V110a). Sale al final del viaje, DESPUÉS del resumen del viaje, UNA vez por viaje.
 * Una fila por cada logro de viajero que avanza en este viaje (países, destinos, capitales…), que entran una a una: su medalla actual, el texto y una barra que sube en directo con lo que falta para la siguiente. Si la
 * fila gana medalla nueva: la medalla salta, brilla y cae el sello «NUEVO». Justo debajo de la última fila, con el mismo espacio, la vuelta al mundo (solo las idas). Solo [Seguir] queda fijo abajo; si hay muchas filas, se desliza.
 * Los logros de viajero siguen apartándose durante el viaje (`lib/logrosDeViajero.ts`): aquí se cuentan como visto y se enseña su EXP.
 * Consultas a Supabase: UNA carga de la cuenta (~30-60 KB, \`GET /api/logros/coleccion-crece\`), una vez por viaje, solo al salir esta pantalla; más la marca de «animación vista» de lo apartado (una vez).
 */
/* (V112e, Eric: «todos los grandes momentos en mármol») Fondo de mármol con textos en tinta y dorado oscuro. */
const PASO_S = 0.7
const BARRA = 'linear-gradient(135deg,#F3E2B0,#D2B67A 55%,#B58A2E)'

function MarcaNuevo(): ReactNode {
  return (
    <svg className="cdc-nuevo" data-marca-nuevo width="46" height="46" viewBox="0 0 160 160" aria-label="Nuevo" style={{ position: 'absolute', right: -6, bottom: -14, overflow: 'visible' }}>
      <g stroke="#B58A2E" fill="none">
        <circle cx="80" cy="80" r="72" strokeWidth="7" strokeDasharray="12 6" />
        <circle cx="80" cy="80" r="58" strokeWidth="3" />
      </g>
      <text x="80" y="92" textAnchor="middle" fontFamily="Geist Mono, monospace" fontWeight="700" fontSize="31" fill="#8A6A2A">NUEVO</text>
    </svg>
  )
}

function Fila({ f, i }: { f: FilaDeColeccion; i: number }): ReactNode {
  const entra = 0.6 + i * PASO_S
  const estilo = { '--desde': `${f.desde}%`, '--hasta': `${f.hasta}%` } as CSSProperties
  return (
    <div className="cdc-fila" data-fila-coleccion={f.clave} data-nueva={f.nueva ? '1' : '0'} style={{ animation: `cdcPop .55s cubic-bezier(.2,.8,.2,1) ${entra}s both`, display: 'flex', alignItems: 'center', gap: 14, padding: 14, borderRadius: 20, ...ESTILO_TARJETA, border: `1px solid ${f.nueva ? 'rgba(181,138,46,.7)' : 'var(--tarjeta-borde)'}`, flex: 'none' }}>
      <span className={f.nueva ? 'cdc-salto' : undefined} style={{ position: 'relative', flex: 'none', width: 72, height: 72, display: 'flex', alignItems: 'center', justifyContent: 'center', animation: f.nueva ? `cdcSalto .9s cubic-bezier(.2,.8,.2,1) ${entra + 0.5}s both` : undefined }}>
        {f.nueva && <span aria-hidden className="cdc-brillo" style={{ position: 'absolute', inset: -10, borderRadius: '50%', background: 'radial-gradient(circle,rgba(243,213,154,.6),rgba(243,213,154,0) 65%)', animation: `cdcBrillo 2.4s ease-in-out ${entra + 0.5}s infinite` }} />}
        <span style={{ position: 'relative' }}>
          <Chapa logro={f.logro} escalon={f.escalon} tam={66} bloqueado={f.bloqueado} igual />
        </span>
        {f.nueva && (
          <span style={{ position: 'absolute', inset: 0, animation: `cdcMarca .7s cubic-bezier(.2,.8,.2,1) ${entra + 0.9}s both` }} className="cdc-nuevo">
            <MarcaNuevo />
          </span>
        )}
      </span>
      <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 5, textAlign: 'left' }}>
        {f.vuelta && <span style={{ font: "600 10px 'Geist Mono',monospace", letterSpacing: '.16em', textTransform: 'uppercase', color: ORO_OSCURO }}>{f.titulo}</span>}
        {!f.vuelta && <span data-titulo-fila style={{ font: "400 20px/1.1 'Instrument Serif',serif", color: TINTA }}>{f.titulo}</span>}
        <span style={{ display: 'block', height: 6, borderRadius: 3, background: 'rgba(42,35,24,.10)', overflow: 'hidden' }}>
          <span className="cdc-barra" data-barra style={{ ...estilo, display: 'block', height: '100%', width: 'var(--hasta)', borderRadius: 3, background: BARRA, animation: `cdcBarra 1.2s ease-out ${entra + 0.3}s both` }} />
        </span>
        <span data-linea-fila style={{ font: "600 11px 'Geist',system-ui,sans-serif", color: GRIS_TINTA }}>{f.linea}</span>
      </span>
    </div>
  )
}

export default function LogrosDeViajero({ viaje }: { viaje: string }): ReactNode {
  // Lo apartado se LEE al montar (sin efectos de lado: React puede pintar dos veces) y se quita del móvil en el efecto de abajo: salen UNA vez.
  const [apartados] = useState<Momento[]>(() => pendientesDe(viaje))
  const [filas, setFilas] = useState<FilaDeColeccion[] | null>(null)
  const cerrado = useRef(false)
  const exp = apartados.reduce((s, m) => s + (typeof m.exp === 'number' ? m.exp : 0), 0)

  const cerrar = () => {
    if (cerrado.current) return
    cerrado.current = true
    useMomentosUI.getState().cerrarLogrosDeViajero()
  }

  useEffect(() => {
    let vivo = true
    // Una vez por viaje: si ya salió, no vuelve (lo apartado se limpia igual).
    if (hay(claveColeccionVista(viaje))) {
      consumirPendientes(viaje)
      cerrar()
      return
    }
    void (async () => {
      const r = await Promise.race([
        llamar<{ ok?: boolean; filas?: FilaDelServidor[] }>(`/api/logros/coleccion-crece?trip_id=${encodeURIComponent(viaje)}`).catch(() => null),
        new Promise<null>((f) => window.setTimeout(() => f(null), 6000)),
      ])
      if (!vivo) return
      const delServidor = filasDeColeccion(r?.ok ? r.filas : [])
      let vuelta: FilaDeColeccion | null = null
      try {
        const ruta = useRouteStore.getState().route
        const todos = viajesDelPerfil(useSyncStore.getState().savedTrips ?? [], ruta).map((v) => ({ id: v.id, route: v.route, cerrado: viajeCerrado(v.id) || resumenYaSalio(v.id) || yaLlegoACasa(v.route) }))
        vuelta = filaDeLaVuelta(kmGuardadosDe(viaje) ?? kmAlCerrar(todos, viaje, todayIso()))
      } catch {
        vuelta = null
      }
      const todas = vuelta ? [...delServidor, vuelta] : delServidor
      consumirPendientes(viaje)
      if (todas.length === 0) {
        poner(claveColeccionVista(viaje))
        cerrar()
        return
      }
      poner(claveColeccionVista(viaje))
      const claves = apartados.flatMap((m) => (typeof m.clave === 'string' ? [m.clave.split('|')] : [])).map(([destino, logro, escalon = '']) => ({ destino, logro, escalon }))
      if (claves.length > 0) void marcarAnimacionVista(claves, true)
      void sonar(sonidoDeLaPantalla({ tipo: 'viajero', momentos: [apartados[0] ?? ({ tipo: 'viajero', nombre: '', primera_vez: true } as Momento)] }))
      setFilas(todas)
    })()
    return () => {
      vivo = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (!filas) return null
  return (
    <div role="dialog" aria-modal="true" aria-label="Tu colección crece" data-logros-de-viajero data-coleccion-crece className="mo bg-marmol" data-fondo-pantalla="marmol" style={{ position: 'fixed', inset: 0, zIndex: 9000, color: TINTA, fontFamily: "'Geist',system-ui,sans-serif", display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <TonoMarmol.Provider value={true}>
        <Estrellas n={22} />
      </TonoMarmol.Provider>
      <button type="button" data-saltar-coleccion onClick={cerrar} style={{ position: 'absolute', right: 8, top: 'calc(env(safe-area-inset-top,0px) + 14px)', minWidth: 60, height: 44, padding: '0 6px', border: 'none', background: 'transparent', cursor: 'pointer', zIndex: 5 }}>
        <span style={PASTILLA_SALTAR_MARMOL}>Saltar</span>
      </button>
      <div data-lista-coleccion style={{ position: 'relative', flex: 1, minHeight: 0, overflowY: 'auto', WebkitOverflowScrolling: 'touch', padding: 'calc(env(safe-area-inset-top,0px) + 70px) 18px 20px', display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ flex: 'none', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, textAlign: 'center', marginBottom: 6 }}>
          <span style={{ font: "600 11px 'Geist Mono',monospace", letterSpacing: '.18em', textTransform: 'uppercase', color: ORO_OSCURO }}>Nuevos logros de viajero</span>
          <span data-titulo style={{ font: "400 36px/1.05 'Instrument Serif',serif", textWrap: 'balance' as never }}>¡Tu colección crece!</span>
          {exp > 0 && <span data-exp style={{ font: "600 12px 'Geist Mono',monospace", letterSpacing: '.14em', color: ORO_OSCURO }}>+{exp} EXP</span>}
        </div>
        {filas.map((f, i) => (
          <Fila key={f.clave} f={f} i={i} />
        ))}
      </div>
      <div style={{ flex: 'none', padding: '10px 18px calc(env(safe-area-inset-bottom,0px) + 26px)' }}>
        <button type="button" data-logros-de-viajero-seguir onClick={cerrar} style={{ width: '100%', height: 54, border: 'none', borderRadius: 18, ...BOTON_ORO, font: "700 16px 'Geist'", cursor: 'pointer', }}>
          Seguir
        </button>
      </div>
    </div>
  )
}

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useBotonDelPase } from '../../../lib/botonDelPase'
import { abrirPase, usePasePintable } from '../../../lib/pago'
import { nombreDelPase } from '../../../lib/nombrePase'
import { diasQueQuedanParaReclamar } from '../../../lib/reclamar'
import { hay, poner } from '../../../lib/marcasDeCierre'
import { conLimite } from '../../../lib/cargaSegura'
import { modoPruebasActivo } from '../../../store/useModoPruebas'
import { useRouteStore } from '../../../store/useRouteStore'
import { useSyncStore } from '../../../store/useSyncStore'
import { BOTON_ORO } from '../../ui/botonesOro'
import { CruzDeHoja } from '../../ui/CruzDeHoja'
import { ESTILO_TARJETA } from '../../ui/marmol'
import { SiluetaDeEmblema } from '../dibujos/SiluetaDeEmblema'
import { estadoGuardado, pedirEstado, type EstadoLogros } from './api'
import { Estrellas, GRIS_TINTA, ORO_OSCURO, TINTA, TonoMarmol } from './base'
import { claveRecompensasVista, fichasDeRecompensas, hayRecompensas, textoDeDias, tituloDeRecompensas, type Esperan, type TipoDeFicha } from './recompensas'
import './momentos.css'
import { useMomentosUI } from './useMomentosUI'

/**
 * (V113m, Eric, 22-dic; Design «Hasta N recompensas te esperan», A y B) «HASTA N RECOMPENSAS TE ESPERAN»: la ÚLTIMA pantalla al cerrar el viaje, SOLO SIN PASE (resumen del día del último día, si ganó algo → resumen del viaje → la vuelta
 * al mundo → «¡Tu colección crece!» → esta), UNA vez por viaje; si no queda nada por ganar en su ruta, no sale. En mármol: «LO QUE TE ESPERA EN {DESTINO}», el título con el número en dorado, hasta 3 fichas con su pieza apagada
 * (gemas, emblemas ocultos, colecciones…; una cuarta oscura «+N más» con el resto), «Sube tus fotos del viaje y consíguelas con el Pase {destino}.», la pastilla «Tienes N días» (los que quedan de los 30 para reclamar), [Ver el Pase {destino}] (el
 * único dorado) y «Ahora no». Los números salen del servidor (`estado.esperan`: la ruta y lo ganado, nada inventado). Con pase, o con el pase sin saber aún, no se enseña.
 * Consultas a Supabase: ninguna nueva en el caso normal (usa el estado que el resumen del viaje acaba de bajar y dejó guardado); si no está, UNA vez `GET /api/logros/estado` (≈30-60 KB), solo cuando la pantalla va a salir (una vez por viaje).
 */
const ORO_NUMERO = '#B8923F'

function PiezaApagada({ tipo }: { tipo: TipoDeFicha }): ReactNode {
  const gris = '#B9B4AA'
  if (tipo === 'emblemas') return <span style={{ display: 'inline-flex', opacity: 0.55, filter: 'grayscale(.7)' }}><SiluetaDeEmblema k={0} tam={44} /></span>
  if (tipo === 'gemas')
    return (
      <svg data-pieza-apagada="gemas" width="44" height="44" viewBox="0 0 48 48" fill="none" stroke={gris} strokeWidth="1.6" strokeLinejoin="round" aria-hidden="true">
        <path d="M13 8h22l8 11-19 22L5 19z" fill="rgba(185,180,170,.12)" />
        <path d="M5 19h38M17 8l-4 11 11 22M31 8l4 11-11 22M24 8l-7 11M24 8l7 11" />
      </svg>
    )
  if (tipo === 'colecciones')
    return (
      <svg data-pieza-apagada="colecciones" width="44" height="44" viewBox="0 0 48 48" fill="none" stroke={gris} strokeWidth="1.6" strokeLinejoin="round" aria-hidden="true">
        <path d="M17 31l-4 12 7-3 4 5 4-14M31 31l4 12-7-3-4 5" fill="rgba(185,180,170,.12)" />
        <circle cx="24" cy="20" r="13" fill="rgba(185,180,170,.12)" />
        <circle cx="24" cy="20" r="9" />
        <path d="M24 14.5l1.8 3.7 4 .6-2.9 2.8.7 4-3.6-1.9-3.6 1.9.7-4-2.9-2.8 4-.6z" />
      </svg>
    )
  // Dorados, maravillas y Patrimonios (solo salen como ficha cuando hay pocos tipos): una estrella en su círculo, apagada.
  return (
    <svg data-pieza-apagada={tipo} width="44" height="44" viewBox="0 0 48 48" fill="none" stroke={gris} strokeWidth="1.6" strokeLinejoin="round" aria-hidden="true">
      <circle cx="24" cy="24" r="17" fill="rgba(185,180,170,.12)" />
      <path d="M24 12.5l3.4 7 7.6 1.1-5.5 5.4 1.3 7.6L24 30l-6.8 3.6 1.3-7.6L13 20.6l7.6-1.1z" />
    </svg>
  )
}

export default function RecompensasTeEsperan({ viaje }: { viaje: string }): ReactNode {
  const pase = usePasePintable()
  const [datos, setDatos] = useState<{ e: Esperan; dias: number | null; destino: string; guardados: number } | null>(null)
  const cerrado = useRef(false)
  const pedido = useRef(false)
  // «Una vez por viaje»: se apunta AL CERRAR (si salió, o si no había nada que enseñar), no al abrir: React monta dos veces en desarrollo y la 2.ª vez la marca ya estaría puesta.
  const apuntar = useRef(false)

  const cerrar = (): void => {
    if (cerrado.current) return
    cerrado.current = true
    if (apuntar.current) poner(claveRecompensasVista(viaje))
    useMomentosUI.getState().cerrarRecompensas()
  }

  // Con pase: no sale (sin marcar). Sin saber aún si lo hay: se espera un poco y, si no llega, no sale.
  useEffect(() => {
    if (pase === 'con') cerrar()
    if (pase !== 'pendiente') return undefined
    const h = window.setTimeout(cerrar, 6000)
    return () => window.clearTimeout(h)
  }, [pase])

  useEffect(() => {
    if (pase !== 'sin' || pedido.current) return undefined
    pedido.current = true
    let vivo = true
    if (hay(claveRecompensasVista(viaje))) {
      cerrar()
      return undefined
    }
    void (async () => {
      // El estado que el resumen del viaje acaba de bajar (guardado en el móvil); si no trae esto (un servidor viejo o sin guardar), se pide una vez.
      let estado: EstadoLogros | null = estadoGuardado(viaje)
      if (!(estado as { esperan?: Esperan } | null)?.esperan) estado = await conLimite(pedirEstado(viaje), 6000, null as EstadoLogros | null)
      if (!vivo) return
      const e = (estado as { esperan?: Esperan } | null)?.esperan ?? null
      const ruta = useRouteStore.getState().route?.id === viaje ? useRouteStore.getState().route : (useSyncStore.getState().savedTrips?.find((v) => v.route.id === viaje)?.route ?? useRouteStore.getState().route)
      // Los días que quedan de los 30 para reclamar (como mucho 30, aunque se cierre el viaje un día antes de que acabe).
      const bruto = diasQueQuedanParaReclamar(ruta)
      const dias = bruto === null ? null : Math.min(30, bruto)
      apuntar.current = true
      if (!hayRecompensas(e, dias, modoPruebasActivo())) {
        cerrar()
        return
      }
      const destino = estado?.ciudad || String(ruta?.destination ?? '').split(',')[0].trim()
      setDatos({ e, dias, destino, guardados: estado?.guardados ?? 0 })
    })()
    return () => {
      vivo = false
      pedido.current = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pase, viaje])

  // (V121a §5) «Ver el Pase X» mientras toque el libro, «Comprar el Pase X» cuando ya van los precios.
  const botonPase = useBotonDelPase(datos?.destino ?? '')
  if (!datos) return null
  const { e, dias, destino, guardados } = datos
  const { fichas, mas } = fichasDeRecompensas(e)
  const t = tituloDeRecompensas(e.total)
  const pase_ = nombreDelPase(destino)
  const verElPase = (): void => {
    cerrar()
    abrirPase()
  }
  return (
    <div role="dialog" aria-modal="true" aria-label="Recompensas que te esperan" data-recompensas-esperan data-total={e.total} className="mo bg-marmol" data-fondo-pantalla="marmol" style={{ position: 'fixed', inset: 0, zIndex: 9000, color: TINTA, fontFamily: "'Geist',system-ui,sans-serif", display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <TonoMarmol.Provider value={true}>
        <Estrellas n={16} />
      </TonoMarmol.Provider>
      <CruzDeHoja onCerrar={cerrar} estilo={{ top: 'calc(env(safe-area-inset-top,0px) + 6px)' }} datos={{ 'data-recompensas-cruz': '1' }} />
      <div style={{ position: 'relative', flex: 1, minHeight: 0, overflowY: 'auto', padding: 'calc(env(safe-area-inset-top,0px) + 70px) 18px 16px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 18 }}>
        <span data-recompensas-etiqueta style={{ font: "600 11px 'Geist Mono',monospace", letterSpacing: '.2em', textTransform: 'uppercase', color: ORO_OSCURO, textAlign: 'center', animation: 'cdcPop .5s ease-out both' }}>{`Lo que te espera en ${destino}`}</span>
        <h1 data-recompensas-titulo style={{ margin: 0, font: "400 40px/1.08 'Instrument Serif',serif", textAlign: 'center', textWrap: 'balance' as never, maxWidth: 300, animation: 'cdcPop .55s ease-out .1s both' }}>
          {t.antes} <span data-recompensas-n style={{ font: "400 58px/1 'Instrument Serif',serif", color: ORO_NUMERO }}>{t.n}</span> {t.despues}
        </h1>
        <span aria-hidden style={{ display: 'flex', alignItems: 'center', gap: 10, color: ORO_NUMERO, animation: 'cdcPop .5s ease-out .2s both' }}>
          <span style={{ width: 34, height: 1, background: 'currentColor', opacity: 0.6 }} />
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" /></svg>
          <span style={{ width: 34, height: 1, background: 'currentColor', opacity: 0.6 }} />
        </span>
        <div data-recompensas-fichas style={{ display: 'flex', gap: 10, justifyContent: 'center', alignSelf: 'stretch', animation: 'cdcPop .55s ease-out .3s both' }}>
          {fichas.map((f) => (
            <div key={f.tipo} data-ficha-recompensa={f.tipo} style={{ flex: '1 1 0', minWidth: 0, maxWidth: 118, minHeight: 146, padding: '18px 4px 14px', borderRadius: 22, ...ESTILO_TARJETA, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-start', gap: 8, textAlign: 'center' }}>
              <PiezaApagada tipo={f.tipo} />
              <span data-ficha-n style={{ font: "400 30px/1 'Instrument Serif',serif" }}>{f.n}</span>
              <span data-ficha-texto style={{ font: "600 11.5px/1.15 'Geist'", color: GRIS_TINTA, padding: '0 2px', textWrap: 'balance' as never }}>{f.texto}</span>
            </div>
          ))}
          {mas > 0 && (
            <div data-ficha-recompensa="mas" style={{ flex: '1 1 0', minWidth: 0, maxWidth: 118, minHeight: 146, borderRadius: 22, background: 'linear-gradient(160deg,#2A3150,#141826)', color: '#F3D59A', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 4, boxShadow: '0 8px 20px rgba(20,24,38,.28)' }}>
              <span data-ficha-n style={{ font: "400 32px/1 'Instrument Serif',serif" }}>{`+${mas}`}</span>
              <span style={{ font: "600 11.5px 'Geist'", opacity: 0.9 }}>más</span>
            </div>
          )}
        </div>
        <p data-recompensas-texto style={{ margin: 0, font: "400 15px/1.45 'Geist'", textAlign: 'center', maxWidth: 290, color: TINTA, animation: 'cdcPop .5s ease-out .4s both' }}>
          Sube tus fotos del viaje y consíguelas con el <strong data-recompensas-pase style={{ color: '#7A5A18', fontWeight: 600 }}>{pase_}</strong>.
        </p>
        {/* (V117c §3) Los logros de viajero que se guardan 30 días para quien compre el pase. Sin ninguno, no sale. */}
        {guardados > 0 && (
          <span data-recompensas-guardados={guardados} style={{ font: "600 14px 'Geist'", color: '#7A5A18', textAlign: 'center' }}>{`✓ +${guardados} ${guardados === 1 ? 'logro de viajero guardado' : 'logros de viajero guardados'}`}</span>
        )}
        {dias !== null && (
          <span data-recompensas-dias style={{ display: 'inline-flex', alignItems: 'center', gap: 7, height: 34, padding: '0 14px', borderRadius: 999, border: '1px solid rgba(138,106,42,.4)', background: 'rgba(255,253,248,.85)', color: '#7A5A18', font: "600 13px 'Geist'", animation: 'cdcPop .5s ease-out .5s both' }}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>
            {textoDeDias(dias)}
          </span>
        )}
      </div>
      <div style={{ flex: 'none', padding: '10px 18px calc(env(safe-area-inset-bottom,0px) + 18px)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
        <button type="button" data-recompensas-ver-pase onClick={verElPase} style={{ width: '100%', height: 54, border: 'none', borderRadius: 18, ...BOTON_ORO, font: "700 16px 'Geist'", cursor: 'pointer' }}>
          {botonPase.texto}
        </button>
      </div>
    </div>
  )
}

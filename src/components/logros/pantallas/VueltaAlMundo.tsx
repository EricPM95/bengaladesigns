import { origenPublico } from '../../../lib/direccionDeLaApp'
import { useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { BOTON_ORO } from '../../ui/botonesOro'
import { compartirEnlace } from '../../../lib/compartirEnlace'
import { sonar } from '../../../lib/sonidos'
import { AvisoArriba } from '../../ui/AvisoArriba'
import { Chapa } from '../dibujos'
import { Capa, CapaOculta } from './Capa'
import { GloboDeLaVuelta } from './vuelta/GloboDeLaVuelta'
import { reducirMovimiento, usePaisesYTierra } from './mundo/paises'
import { textoKm, METAS, KM_DE_LA_VUELTA, useLaVuelta, type LaVuelta } from '../../../lib/vueltaAlMundo'
import { useLogrosPantallas } from './useLogrosPantallas'
import { useMomentosUI } from '../momentos/useMomentosUI'
import { useMiPerfil } from '../../../store/useMiPerfil'
import { etapaDeLaMeta, metalDeLaMeta, metasPasadas, textoDeLaVuelta } from '../../../lib/vueltaDelViaje'
import { leerPerfilGuardado } from '../../../lib/perfilEnCache'
import './vuelta/vuelta.css'

/**
 * (V83, Design «Perfil Vuelta Mundo» PV2) «LA VUELTA AL MUNDO» EN GRANDE: arriba los km (el número sube hasta el total al abrir) y debajo la bola, que gira sola con los arcos de tus viajes y su luz.
 * Debajo: «Has dado el 65 % de la vuelta al mundo», las 5 metas (las conseguidas en color, las demás en silueta), la tarjeta de la siguiente meta con su barrita, «Tus recorridos» (una fila por recorrido, de más
 * km a menos; un recorrido repetido, una sola fila) y [Compartir]. La cuenta es la de `shared/logros/kilometros.js` (la misma del logro). Se baja SOLO al abrirla (con las costas: unos 84 KB aparte).
 * Cuando la pantalla no se ve, la bola y las luces se paran; con «reducir movimiento», la bola quieta y sin luces.
 */
const FONDO = 'radial-gradient(120% 70% at 50% 28%,#2B3158 0%,#171B30 55%,#0A0D1A 100%)'
const DORADO_CLARO = '#F3D59A'
const COLORES_DE_ORIGEN = ['#F3D59A', '#A9B6DA', '#9FD0C0', '#E8A98F', '#C8B8F0']

/** Unas estrellitas fijas (siempre las mismas) para el cielo del fondo. */
const ESTRELLAS = Array.from({ length: 46 }, (_, i) => {
  const a = Math.sin(i * 12.9898) * 43758.5453
  const b = Math.sin(i * 78.233) * 12345.6789
  const c = Math.sin(i * 39.425) * 98765.4321
  const f = (n: number) => n - Math.floor(n)
  return { x: f(a) * 100, y: f(b) * 100, r: 0.5 + f(c) * 1.1, o: 0.25 + f(a + b) * 0.55 }
})

/** El número sube de 0 al total al abrir (con «reducir movimiento», sale ya puesto). */
function useConteo(total: number, quieto: boolean): number {
  const [valor, setValor] = useState(quieto ? total : 0)
  useEffect(() => {
    if (quieto) {
      setValor(total)
      return undefined
    }
    let raf = 0
    // (P2b, 2) La cuenta empieza en el PRIMER fotograma pintado (como el sonido, que espera al mismo): con un primer pintado pesado, el número ya no salta por delante de lo que se ve.
    let inicio = -1
    const dura = 1400
    const paso = (ahora: number) => {
      if (inicio < 0) inicio = ahora
      const t = Math.min(1, (ahora - inicio) / dura)
      setValor(total * (1 - Math.pow(1 - t, 3)))
      if (t < 1) raf = requestAnimationFrame(paso)
    }
    raf = requestAnimationFrame(paso)
    return () => cancelAnimationFrame(raf)
  }, [total, quieto])
  return valor
}

/** `ejemplo`: (V86b) solo el estudio de sonidos lo usa, para enseñar la pantalla con unos viajes de ejemplo; en la app, la vuelta sale de los viajes de la cuenta. */
export default function VueltaAlMundo({ ejemplo }: { ejemplo?: LaVuelta; pantalla?: unknown } = {}): ReactNode {
  const volver = useLogrosPantallas((s) => s.volver)
  const oculta = useContext(CapaOculta)
  const deLaCuenta = useLaVuelta()
  const vuelta = ejemplo ?? deLaCuenta
  // (V86b) El orden de los países del pasaporte (de lo guardado en el móvil: ninguna consulta nueva) para que cada país lleve el mismo color que en el mapa del pasaporte.
  const ordenDelPasaporte = useMemo(() => leerPerfilGuardado()?.perfil?.pasaporte?.paises_iso ?? [], [])
  const { tierra } = usePaisesYTierra()
  const quieto = useMemo(() => reducirMovimiento(), [])
  const km = useConteo(vuelta.km, quieto)
  // (V83) El número que sube suena (tics y un brillo): el sonido provisional de «La vuelta al mundo» del estudio; con «reducir movimiento» no hay subida y no suena.
  useEffect(() => {
    // Dentro del estudio de sonidos no suena aquí (lo hace sonar él).
    if (!quieto && vuelta.km > 0 && !(window as unknown as { __estudioVisor?: unknown }).__estudioVisor) void sonar('vuelta_mundo')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const [aviso, setAviso] = useState<string | null>(null)
  const avisoTemporizador = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(avisoTemporizador.current), [])

  const entera = vuelta.km >= KM_DE_LA_VUELTA
  const porcentaje = Math.round(vuelta.fraccion * 100)
  const siguiente = vuelta.siguiente
  // El color de cada origen (el mismo origen, el mismo color).
  const coloresDeOrigen = useMemo(() => {
    const mapa = new Map<string, string>()
    for (const r of vuelta.recorridos) if (!mapa.has(r.origen.nombre)) mapa.set(r.origen.nombre, COLORES_DE_ORIGEN[mapa.size % COLORES_DE_ORIGEN.length])
    return mapa
  }, [vuelta.recorridos])

  const compartir = async () => {
    // (V90, Design S1) [Compartir] comparte la IMAGEN (el nombre del viajero, la bola con sus arcos, la medalla de su meta, los km, el % y sus 3 recorridos más largos); si no se puede dibujar, el texto de siempre.
    if (vuelta.km > 0) {
      const nombre = useMiPerfil.getState().nombre?.trim().split(/\s+/)[0] ?? ''
      const meta = metasPasadas(vuelta.km).slice(-1)[0] ?? null
      useMomentosUI.getState().abrirCompartir({ tipo: 'vuelta', datos: { nombre, km: vuelta.km, frase: textoDeLaVuelta(vuelta.km).replace(/^Has dado/, 'He dado').replace(/ de la vuelta$/, ' de la vuelta al mundo'), metaNombre: meta?.nombre ?? null, etapa: etapaDeLaMeta(vuelta.km), metal: metalDeLaMeta(vuelta.km), recorridos: vuelta.recorridos } })
      return
    }
    const texto = entera ? `He dado la vuelta al mundo con mis viajes: ${textoKm(vuelta.km)} km.` : `He dado el ${porcentaje} % de la vuelta al mundo con mis viajes: ${textoKm(vuelta.km)} km.`
    const r = await compartirEnlace({ titulo: 'La vuelta al mundo', texto, url: origenPublico() })
    if (r === 'copiado' || r === 'error') {
      setAviso(r === 'copiado' ? 'Enlace copiado' : 'No hemos podido compartirlo. Vuelve a probar.')
      window.clearTimeout(avisoTemporizador.current)
      avisoTemporizador.current = window.setTimeout(() => setAviso(null), 5000)
    }
  }

  return (
    <Capa etiqueta="La vuelta al mundo" oscura fondo={FONDO}>
      {/* (V93c §1) La X, arriba a la DERECHA y siempre a la vista. */}
      <button type="button" onClick={volver} aria-label="Cerrar" data-cerrar-vuelta className="zona-toque" style={{ position: 'absolute', right: 16, top: 'calc(env(safe-area-inset-top,0px) + 14px)', zIndex: 5, width: 44, height: 44, borderRadius: '50%', background: 'rgba(23,27,48,.9)', border: '1.5px solid rgba(243,213,154,.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0, cursor: 'pointer' }}>
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke={DORADO_CLARO} strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      </button>
      <div data-vuelta-pantalla data-km={Math.round(vuelta.km)} className="relative min-h-0 flex-1 overflow-y-auto" style={{ overscrollBehavior: 'contain' }}>
        <div style={{ position: 'relative', minHeight: '100%' }}>
          <span aria-hidden="true" style={{ position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'hidden' }}>
            {ESTRELLAS.map((s, i) => (
              <span key={i} style={{ position: 'absolute', left: `${s.x}%`, top: `${s.y}%`, width: s.r * 2, height: s.r * 2, borderRadius: '50%', background: '#FFF1C8', opacity: s.o }} />
            ))}
          </span>
        <div style={{ position: 'relative', padding: '14px 16px 36px', maxWidth: 440, margin: '0 auto' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <h2 style={{ margin: 0, flex: 1, minHeight: 44, display: 'block', paddingRight: 56, lineHeight: '44px', font: "400 30px/44px 'Instrument Serif',serif" }}>
              La vuelta al <em style={{ color: DORADO_CLARO }}>mundo</em>
            </h2>
          </div>

          <div style={{ display: 'flex', justifyContent: 'center', marginTop: 14 }}>
            <span data-vuelta-numero data-km-numero={Math.round(vuelta.km)} style={{ font: "400 58px/1 'Instrument Serif',serif", background: 'linear-gradient(180deg,#FFF6D8,#E8C27A 70%,#C99A44)', WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' }}>
              {textoKm(km)}
              <span style={{ font: "600 15px 'Geist Mono',monospace", marginLeft: 6, WebkitTextFillColor: DORADO_CLARO }}> km</span>
            </span>
          </div>

          <div style={{ marginTop: 6, display: 'flex', justifyContent: 'center' }}>
            <GloboDeLaVuelta tierra={tierra} recorridos={vuelta.recorridos} fraccion={vuelta.fraccion} paises={vuelta.paises} ordenDePaises={ordenDelPasaporte} pausada={oculta} reducirMovimiento={quieto} />
          </div>

          <p data-vuelta-porcentaje style={{ margin: '14px 0 0', textAlign: 'center', font: "italic 400 17px/1.3 'Instrument Serif',serif", color: 'rgba(255,253,248,.85)' }}>
            {entera ? (
              <>Has dado la vuelta al mundo <b style={{ fontStyle: 'normal', color: DORADO_CLARO }}>entera</b></>
            ) : (
              <>
                Has dado el <b style={{ fontStyle: 'normal', color: DORADO_CLARO }}>{porcentaje} %</b> de la vuelta al mundo
              </>
            )}
          </p>

          <div data-metas style={{ display: 'grid', gridTemplateColumns: 'repeat(5,1fr)', gap: 4, marginTop: 14 }}>
            {METAS.map((m) => {
              const conseguida = vuelta.km >= m.km
              const esLaSiguiente = siguiente?.km === m.km
              return (
                <span key={m.km} data-meta={m.km} data-conseguida={conseguida ? '1' : '0'} style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2, padding: '6px 0 4px', borderRadius: 16, background: esLaSiguiente ? 'rgba(243,213,154,.1)' : 'transparent', border: `1px solid ${esLaSiguiente ? 'rgba(243,213,154,.5)' : conseguida ? 'rgba(243,213,154,.18)' : 'transparent'}` }} title={m.nombre}>
                  <Chapa logro="vuelta_al_mundo" escalon={m.km} tam={52} bloqueado={!conseguida} />
                  <span style={{ font: "600 9px 'Geist Mono',monospace", color: conseguida ? DORADO_CLARO : 'rgba(255,253,248,.5)' }}>{textoKm(m.km)}</span>
                </span>
              )
            })}
          </div>

          <div data-siguiente-meta style={{ marginTop: 10, padding: '12px 14px', borderRadius: 20, background: 'rgba(255,253,248,.07)', border: '1px solid rgba(243,213,154,.3)', display: 'flex', flexDirection: 'column', gap: 6 }}>
            <span style={{ font: "400 22px/1.05 'Instrument Serif',serif" }}>{siguiente ? siguiente.nombre : 'De la Tierra a la Luna'}</span>
            <span style={{ height: 5, borderRadius: 5, background: 'rgba(255,253,248,.14)', overflow: 'hidden' }}>
              <span style={{ display: 'block', height: '100%', width: `${siguiente ? Math.min(100, (vuelta.km / siguiente.km) * 100) : 100}%`, background: 'linear-gradient(90deg,#E8C27A,#F3D59A)' }} />
            </span>
            <span style={{ font: "500 12.5px 'Geist'", color: 'rgba(255,253,248,.75)' }}>
              {!siguiente ? 'Has llegado a la Luna: todas las metas conseguidas.' : siguiente.km === KM_DE_LA_VUELTA ? `Te faltan ${textoKm(siguiente.faltan)} km para dar la vuelta al mundo` : `Te faltan ${textoKm(siguiente.faltan)} km para «${siguiente.nombre}»`}
            </span>
          </div>

          <section data-tus-recorridos style={{ marginTop: 34, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <h3 style={{ margin: 0, font: "400 24px/1 'Instrument Serif',serif" }}>Tus recorridos</h3>
            {vuelta.recorridos.length === 0 && <p style={{ margin: 0, font: "500 13px/1.4 'Geist'", color: 'rgba(255,253,248,.7)' }}>Tus kilómetros empiezan a sumar en cuanto acabes tu primer viaje.</p>}
            {vuelta.recorridos.map((r) => (
              <div key={r.nombre} data-recorrido={r.nombre} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px', borderRadius: 18, background: 'rgba(255,253,248,.07)', border: '1px solid rgba(243,213,154,.22)' }}>
                <span aria-hidden="true" style={{ width: 10, height: 10, borderRadius: '50%', background: coloresDeOrigen.get(r.origen.nombre), flex: 'none' }} />
                <span style={{ flex: 1, minWidth: 0, font: "600 14px 'Geist'" }}>
                  {r.nombre} · {r.viajes === 1 ? '1 viaje' : `${r.viajes} viajes`}
                </span>
                <span style={{ font: "600 12px 'Geist Mono',monospace", color: DORADO_CLARO, flex: 'none' }}>{textoKm(r.km)} km</span>
              </div>
            ))}
          </section>

          <button type="button" onClick={() => void compartir()} data-compartir-vuelta style={{ ...BOTON_ORO, marginTop: 28, width: '100%', height: 54, borderRadius: 17, font: "700 15.5px 'Geist'", border: 'none', cursor: 'pointer' }}>
            Compartir
          </button>
        </div>
        </div>
      </div>
      {aviso && <AvisoArriba z={95}>{aviso}</AvisoArriba>}
    </Capa>
  )
}

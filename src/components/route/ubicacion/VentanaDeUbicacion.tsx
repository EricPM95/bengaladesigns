import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import type { Route } from '../../../lib/types'
import { useRouteStore } from '../../../store/useRouteStore'
import { useSyncStore } from '../../../store/useSyncStore'
import { todayIso } from '../../../lib/dateRange'
import { diasEntre } from '../../../lib/diaDePrueba'
import { avisosDeUbicacionApagados, marcarHoyPreguntado } from '../../../lib/avisosDeUbicacion'
import { geo } from '../../../lib/ubicacionDelMovil'
import { ubicacionYaActivada } from '../../../lib/ubicacionEnLaCuenta'
import { hayCapaAbierta } from '../../../lib/capasSeguras'
import { seasonCardPending } from '../../../lib/seasonCard'
import { hayCierresPorVer } from '../DateNoticesModal'
import { useRegaloPorEnseñar } from '../regalo/VentanaDelRegalo'
import { ventanaDelRegaloVista } from '../../../lib/regaloDeHoy'
import { useMomentosUI } from '../../logros/momentos/useMomentosUI'
import { FONDO_DE_HOJA } from '../../ui/fondoDeHoja'
import { BOTON_ORO, DORADO } from '../../ui/botonesOro'

/**
 * (V118b) LA VENTANA DE LA UBICACIÓN (Design «Activa tu ubicación · la ventana», A, B y C). Para todos, con y sin pase, y en todos los destinos.
 * Sale UNA vez por viaje, la primera vez que se abre la app (en cualquier pestaña) entre 10 días antes del primer día y el primer día incluido, y solo si la ubicación no está ya permitida
 * (lo dice el navegador o, si no lo sabe, que ya se haya activado alguna vez en JUTRIP). No sale si la persona marcó «No volver a preguntar» (V113w: apaga todos los avisos de ubicación).
 * Orden: fecha especial → cierres → regalo → ubicación; espera además a que no haya ninguna otra ventana. Mientras está a la vista, lo demás espera. 0 consultas a Supabase.
 */
export const DIAS_ANTES_DE_PEDIR_LA_UBICACION = 10
const claveVista = (viaje: string) => `jutrip:ubicacion:ventana:${viaje}`
const vista = (viaje: string): boolean => {
  try {
    return window.localStorage.getItem(claveVista(viaje)) === '1'
  } catch {
    return false
  }
}
const marcarVista = (viaje: string): void => {
  try {
    window.localStorage.setItem(claveVista(viaje), '1')
  } catch {
    /* sin almacenamiento */
  }
}
/** Solo en desarrollo: las pruebas anteriores a la V118b la apagan (`scripts/destino/_enLaApp.mjs`). */
const apagadaEnPruebas = (): boolean => import.meta.env.DEV && (window as unknown as { __sinVentanaDeUbicacion?: boolean }).__sinVentanaDeUbicacion === true

type Sistema = 'iphone' | 'android'
function sistemasQueEnseñar(): Sistema[] {
  const ua = navigator.userAgent
  if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return ['iphone']
  if (/Android/.test(ua)) return ['android']
  return ['iphone', 'android']
}

async function estadoDelPermiso(): Promise<PermissionState | null> {
  try {
    return (await geo.permiso())?.state ?? null
  } catch {
    return null
  }
}

export function VentanaDeUbicacion(): ReactNode {
  const route = useRouteStore((s) => s.route)
  return route ? <Puerta key={route.id ?? 'viaje'} route={route} /> : null
}

function Puerta({ route }: { route: Route }): ReactNode {
  const idGuardado = useSyncStore((s) => s.activeTripId)
  const viaje = route.id ?? idGuardado ?? null
  const simulada = useRouteStore((s) => s.dev_simulated_today_iso)
  const hoy = simulada ?? todayIso()
  const inicio = route.answers?.dateRange?.start ?? null
  const faltan = inicio ? diasEntre(hoy, inicio) : null
  const enPlazo = faltan !== null && faltan >= 0 && faltan <= DIAS_ANTES_DE_PEDIR_LA_UBICACION
  const abierto = useRouteStore((s) => s.openDateNoticeId)
  const regalo = useRegaloPorEnseñar(route)
  const enLaFila = useMomentosUI((s) => s.fila.mostrando !== null)
  const esperaAOtra = seasonCardPending(route) || hayCierresPorVer(route) || Boolean(abierto) || enLaFila
  // El regalo apunta «ya vista» en el móvil sin avisar a nadie: se mira en cada intento, no al pintar.
  const regaloRef = useRef(regalo)
  regaloRef.current = regalo
  const [visible, setVisible] = useState(false)
  const toca = enPlazo && viaje !== null && !esperaAOtra

  useEffect(() => {
    if (!toca || visible || !viaje) return undefined
    let vivo = true
    let reloj = 0
    const intentar = async () => {
      if (!vivo || vista(viaje) || avisosDeUbicacionApagados() || apagadaEnPruebas()) return
      const conRegalo = () => Boolean(regaloRef.current.regalo) && !ventanaDelRegaloVista(regaloRef.current.tripId)
      const ocupada = () => document.visibilityState !== 'visible' || conRegalo() || hayCapaAbierta() || document.querySelector('[data-visto]:not(input):not([data-hoy-aire-fila])') !== null
      if (ocupada()) {
        reloj = window.setTimeout(() => void intentar(), 1500)
        return
      }
      if ((await estadoDelPermiso()) === 'granted' || (await ubicacionYaActivada())) return
      if (!vivo) return
      if (ocupada()) {
        reloj = window.setTimeout(() => void intentar(), 1500)
        return
      }
      marcarVista(viaje)
      useMomentosUI.getState().ponerVentanaDeUbicacion(true)
      setVisible(true)
    }
    // Un respiro: que lo del pase (el regalo) y «Tu primer día» tengan tiempo de salir antes.
    reloj = window.setTimeout(() => void intentar(), 2500)
    return () => {
      vivo = false
      window.clearTimeout(reloj)
    }
  }, [toca, visible, viaje])

  useEffect(() => () => useMomentosUI.getState().ponerVentanaDeUbicacion(false), [])

  if (!visible) return null
  const cerrar = () => {
    // El día 1 ya se ha preguntado: HOY no lo repite hoy (V113w).
    if (faltan === 0 && viaje) marcarHoyPreguntado(viaje, 1)
    setVisible(false)
    useMomentosUI.getState().ponerVentanaDeUbicacion(false)
  }
  return <Ventana onCerrar={cerrar} />
}

const Pin = ({ tam }: { tam: number }) => (
  <svg width={tam} height={tam} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
    <circle cx="12" cy="10" r="3" />
  </svg>
)

const PASOS: Record<Sistema, { nombre: string; texto: ReactNode; icono: ReactNode }> = {
  iphone: {
    nombre: 'iPhone',
    texto: (
      <>
        En Safari, toca <b>aA</b> › Ajustes del sitio web › Ubicación › <b>Permitir</b>
      </>
    ),
    icono: (
      <svg width="17" height="17" viewBox="0 0 24 24" fill="#1C2230" aria-hidden="true">
        <path d="M16.4 12.6c0-2.4 2-3.6 2.1-3.6-1.1-1.7-2.9-1.9-3.5-1.9-1.5-.2-2.9.9-3.7.9-.8 0-1.900-.9-3.200-.8-1.600 0-3.100 1-4 2.400-1.700 3-.4 7.400 1.200 9.800.8 1.200 1.800 2.500 3 2.400 1.200-.1 1.700-.8 3.200-.8s1.900.8 3.200.8c1.300 0 2.100-1.200 2.900-2.400.9-1.400 1.300-2.700 1.300-2.800-.1 0-2.500-1-2.500-4zM14 5.500c.7-.8 1.100-1.900 1-3-.9 0-2.100.6-2.700 1.400-.6.700-1.100 1.800-1 2.900 1 .1 2-.5 2.700-1.300z" />
      </svg>
    ),
  },
  android: {
    nombre: 'Android',
    texto: (
      <>
        En Chrome, toca el candado junto a la dirección › Permisos › Ubicación › <b>Permitir</b>
      </>
    ),
    icono: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="#3F9A5A" aria-hidden="true">
        <path d="M17.6 9.5 19.4 6.4a.4.4 0 0 0-.7-.4l-1.8 3.2a11 11 0 0 0-9.8 0L5.3 6a.4.4 0 0 0-.7.4l1.800 3.100C3.300 11.200 1.300 14.200 1 18h22c-.3-3.800-2.300-6.800-5.400-8.500zM7 15.300a1 1 0 1 1 0-2 1 1 0 0 1 0 2zm10 0a1 1 0 1 1 0-2 1 1 0 0 1 0 2z" />
      </svg>
    ),
  },
}

const ORO: CSSProperties = { ...BOTON_ORO, height: 54, borderRadius: 16, fontSize: 15.5, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, width: '100%' }

function Ventana({ onCerrar }: { onCerrar: () => void }): ReactNode {
  const [fase, setFase] = useState<'pedir' | 'pidiendo' | 'lista' | 'bloqueada'>('pedir')
  const reloj = useRef(0)
  const vivo = useRef(true)
  useEffect(() => {
    vivo.current = true
    const alTeclear = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCerrar()
    }
    window.addEventListener('keydown', alTeclear)
    return () => {
      vivo.current = false
      window.removeEventListener('keydown', alTeclear)
      window.clearTimeout(reloj.current)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const activar = async () => {
    if ((await estadoDelPermiso()) === 'denied') return setFase('bloqueada')
    setFase('pidiendo')
    const desde = Date.now()
    geo.getCurrentPosition(
      () => {
        if (!vivo.current) return
        setFase('lista')
        reloj.current = window.setTimeout(onCerrar, 1500)
      },
      (e) => {
        if (!vivo.current) return
        // Un «no» al instante es que el móvil ya la tenía bloqueada (el aviso no llegó a salir): se explica. Si la persona dijo que no, se cierra sin más.
        if ((e as { code?: number } | undefined)?.code === 1 && Date.now() - desde < 700) setFase('bloqueada')
        else onCerrar()
      },
      { enableHighAccuracy: true, timeout: 12000 },
    )
  }

  const bloqueada = fase === 'bloqueada'
  return (
    <div className="fixed inset-0 z-[84] flex items-center justify-center px-3" role="dialog" aria-modal="true" aria-labelledby="ubicacion-titulo" data-ventana-ubicacion={fase}>
      <div className="trazo-notice-backdrop absolute inset-0" style={{ background: FONDO_DE_HOJA }} onClick={onCerrar} />
      <div className="trazo-notice-panel relative flex max-h-[94dvh] w-full max-w-[390px] flex-col gap-3 overflow-y-auto rounded-[34px] bg-[#F8EFE2] p-4 text-center shadow-[0_30px_70px_-30px_rgba(40,25,5,.45)]">
        <div className="bg-marmol relative flex shrink-0 items-center justify-center overflow-hidden rounded-[24px]" style={{ height: bloqueada ? 200 : 250, boxShadow: '0 10px 20px -14px rgba(60,40,10,.5)', border: '1px solid rgba(185,150,80,.18)' }}>
          {fase !== 'lista' && (
            <>
              <span className="ubicacion-aro" />
              <span className="ubicacion-aro ubicacion-aro-2" />
            </>
          )}
          <span className="relative flex h-[112px] w-[112px] items-center justify-center rounded-full text-[#3E2A0C]" style={{ background: DORADO, boxShadow: '0 14px 24px -10px rgba(90,60,10,.55)' }}>
            <Pin tam={50} />
          </span>
        </div>
        <h2 id="ubicacion-titulo" className="m-0 mt-1 font-display text-[31px] font-normal leading-[1.08] text-[#2A2318] [text-wrap:balance]">
          {bloqueada ? 'Tu ubicación está bloqueada' : 'Tu viaje, en su sitio'}
        </h2>
        <p className="m-0 px-2 text-[14.5px] font-medium leading-[1.5] text-[#5E564A] [text-wrap:pretty]">
          {bloqueada ? 'Para activarla, hazlo desde tu móvil:' : 'En JUTRIP te recomendamos activar tu ubicación para guiarte mejor en tu ruta, guardar tus fotos en su sitio y vivir tu viaje al completo.'}
        </p>
        {bloqueada ? (
          <>
            {sistemasQueEnseñar().map((s) => (
              <div key={s} data-ubicacion-pasos={s} className="flex items-start gap-3 rounded-[18px] bg-[#FFFEFB] p-3 text-left" style={{ border: '1px solid rgba(185,150,80,.2)' }}>
                <span className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-[10px] bg-[#F3E8D4]">{PASOS[s].icono}</span>
                <span className="flex flex-col gap-0.5">
                  <b className="text-[13px] text-[#2A2318]">{PASOS[s].nombre}</b>
                  <span className="text-[12.5px] font-medium leading-[1.45] text-[#5E564A]">{PASOS[s].texto}</span>
                </span>
              </div>
            ))}
            <button type="button" data-ubicacion-entendido onClick={onCerrar} style={{ ...ORO, marginTop: 8 }}>
              Entendido
            </button>
          </>
        ) : fase === 'lista' ? (
          <div role="status" data-ubicacion-lista className="mb-6 mt-4 flex h-[54px] shrink-0 items-center justify-center gap-2 rounded-[16px] text-[15.5px] font-bold" style={{ background: '#E6F1E7', border: '1.5px solid #9CC4A6', color: '#2C6B43' }}>
            ¡Listo! Ya está activada ✓
          </div>
        ) : (
          <div className="mt-4 flex flex-col">
            <button type="button" data-ubicacion-activar onClick={() => void activar()} disabled={fase === 'pidiendo'} style={ORO}>
              <Pin tam={17} />
              Activar ubicación
            </button>
            <button type="button" data-ubicacion-ahora-no onClick={onCerrar} className="mx-auto min-h-11 border-none bg-transparent px-4 text-[13px] font-semibold text-[#8A8172]">
              Ahora no
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

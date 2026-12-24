import { useEffect, useMemo, useState } from 'react'
import type { Route } from '../../../lib/types'
import { useRouteStore } from '../../../store/useRouteStore'
import { useSyncStore } from '../../../store/useSyncStore'
import { todayIso } from '../../../lib/dateRange'
import { useEstadoDelPaseGuardado } from '../../../lib/paseEstado'
import { marcarVentanaDelRegaloVista, regaloDeHoy, ventanaDelRegaloVista } from '../../../lib/regaloDeHoy'
import { seasonCardPending } from '../../../lib/seasonCard'
import { useMomentosUI } from '../../logros/momentos/useMomentosUI'
import { hayCierresPorVer } from '../DateNoticesModal'
import { CruzDeHoja } from '../../ui/CruzDeHoja'
import { FONDO_DE_HOJA } from '../../ui/fondoDeHoja'
import { BOTON_ORO, DORADO } from '../../ui/botonesOro'
import { REGALO } from '../../../../shared/avisos/textosDeNotificaciones.js'

/**
 * (V113j) LA VENTANA DEL REGALO (Design «Fechas especiales», R1 y R2): el regalo dorado que se abre, «UN REGALO PARA TU VIAJE», «Tu primer día con HOY, gratis» (o «Un día con HOY, gratis» si el regalo no es el día 1),
 * el texto con el día, una frase suave y [Ver HOY]. Es de la familia de las ventanas de fechas especiales (`SeasonCard`, `DateNoticesModal`): mismo tamaño, misma sombra de detrás y la misma X.
 *
 * Sale UNA sola vez por viaje (si se cierra o no se hace nada, no vuelve; se guarda en el móvil), desde 3 días antes del viaje, DESPUÉS de la fecha especial y de los cierres, y aunque ya se haya visto la notificación.
 * Solo sale a quien le toca el regalo (cobro puesto, sin pase, prueba sin usar en este viaje): lo decide `regaloDeHoy` con lo último que dijo el servidor, sin preguntar nada nuevo. [Ver HOY] abre la pestaña HOY.
 * Sirve igual para todos los destinos y para las dos formas de crear el viaje.
 */
const RAYOS = Array.from({ length: 30 }, (_, i) => i * 12)
const ESTRELLAS: Array<[number, number, number, number]> = [
  [279, 58, 0.9, 3.9], [292, 91, 0.9, 2.9], [305, 265, 1.5, 3.2], [6, 11, 0.9, 3.4], [73, 170, 0.7, 3.4], [15, 34, 0.9, 2.9], [26, 161, 1.1, 2.5], [179, 181, 1.5, 2.3],
  [41, 13, 0.7, 4.1], [98, 31, 0.7, 4.0], [100, 94, 1.1, 2.1], [96, 194, 1.1, 4.3], [201, 131, 1.1, 3.5], [139, 120, 0.7, 2.9], [180, 62, 0.7, 3.4], [147, 143, 1.1, 3.9],
  [320, 162, 1.1, 3.4], [271, 254, 0.9, 3.2], [212, 26, 0.7, 3.6], [126, 85, 1.5, 4.3], [128, 239, 0.9, 4.4], [55, 228, 1.1, 2.4], [257, 158, 0.9, 2.8], [280, 45, 0.9, 4.4],
]
const DESTELLOS: Array<[number, number, number, number]> = [[84, 150, 7, 1.6], [252, 136, 9, 1.9], [110, 230, 5, 2.2], [232, 222, 6, 2.5], [168, 120, 5, 2.8], [60, 250, 4, 3.1], [282, 250, 5, 3.4]]
const destello = (r: number) => `M0 -${r} L${r / 4} -${r / 4} L${r} 0 L${r / 4} ${r / 4} L0 ${r} L-${r / 4} ${r / 4} L-${r} 0 L-${r / 4} -${r / 4}z`

function EscenaDelRegalo() {
  return (
    <svg width="335" height="330" viewBox="0 0 335 330" className="regalo-escena absolute inset-0 h-full w-full" preserveAspectRatio="xMidYMin slice" aria-hidden="true" data-regalo-escena>
      <defs>
        <linearGradient id="regalo-gb" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#FFF1C4" /><stop offset=".45" stopColor="#E3BE6A" /><stop offset="1" stopColor="#A87A2C" /></linearGradient>
        <linearGradient id="regalo-gr" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#E2486E" /><stop offset="1" stopColor="#8E1E42" /></linearGradient>
        <linearGradient id="regalo-beam" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#FFF1C4" stopOpacity=".75" /><stop offset="1" stopColor="#FFF1C4" stopOpacity="0" /></linearGradient>
        <radialGradient id="regalo-rg" cx="50%" cy="72%" r="55%"><stop offset="0" stopColor="#F3D88F" stopOpacity=".45" /><stop offset="1" stopColor="#F3D88F" stopOpacity="0" /></radialGradient>
      </defs>
      <rect width="335" height="330" fill="url(#regalo-rg)" />
      <g transform="translate(167.5 200)">
        <g style={{ animation: 'fe-spin 50s linear infinite' }}>
          {RAYOS.map((giro) => (
            <rect key={giro} x="-2" y="-200" width="4" height="200" fill="#F3D88F" opacity=".14" transform={`rotate(${giro})`} />
          ))}
        </g>
      </g>
      {ESTRELLAS.map(([x, y, r, d], i) => (
        <circle key={i} cx={x} cy={y} r={r} fill="#FFF6DC" style={{ animation: `fe-tw ${d}s ease-in-out ${(i % 5) * 0.5}s infinite` }} />
      ))}
      <path d="M117.5 210 L57.5 60 L277.5 60 L217.5 210z" fill="url(#regalo-beam)" style={{ animation: 'fe-glowb 3s ease-in-out infinite' }} />
      {DESTELLOS.map(([x, y, r, d], i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          <path d={destello(r)} fill="#FFE7A6" style={{ animation: `fe-tw ${d}s ease-in-out ${i * 0.3}s infinite` }} />
        </g>
      ))}
      <g>
        <ellipse cx="167.5" cy="296" rx="74" ry="10" fill="#000" opacity=".35" />
        <rect x="109.5" y="212" width="116" height="82" rx="8" fill="url(#regalo-gb)" />
        <rect x="155.5" y="212" width="24" height="82" fill="url(#regalo-gr)" />
        <rect x="109.5" y="212" width="116" height="10" fill="#000" opacity=".12" />
      </g>
      <g style={{ transformOrigin: '231.5px 204px', animation: 'regalo-lid 3s ease-in-out infinite' }}>
        <rect x="101.5" y="186" width="132" height="26" rx="6" fill="url(#regalo-gb)" />
        <rect x="155.5" y="186" width="24" height="26" fill="url(#regalo-gr)" />
        <path d="M167.5 186 c-10 -26 -46 -30 -40 -10 c4 12 30 10 40 10z" fill="url(#regalo-gr)" />
        <path d="M167.5 186 c10 -26 46 -30 40 -10 c-4 12 -30 10 -40 10z" fill="url(#regalo-gr)" />
        <circle cx="167.5" cy="186" r="7" fill="#7A1E3A" />
      </g>
    </svg>
  )
}

/** ¿Hay que enseñar ahora la ventana del regalo? (Una sola cuenta: la usa el componente y las pruebas.) */
export function useRegaloPorEnseñar(route: Route) {
  // El viaje de la cuenta; sin cuenta (o antes de guardarlo), el del móvil.
  const idGuardado = useSyncStore((s) => s.activeTripId)
  const tripId = idGuardado ?? route.id ?? null
  const simulada = useRouteStore((s) => s.dev_simulated_today_iso)
  const abierto = useRouteStore((s) => s.openDateNoticeId)
  const pase = useEstadoDelPaseGuardado(tripId)
  const hoyIso = simulada ?? todayIso()
  const regalo = useMemo(() => regaloDeHoy({ route, hoyIso, pase, tripId }), [route, hoyIso, pase, tripId])
  // Va después de la fecha especial y de los cierres (que, si hay, salen primero y esperan su «Entendido»).
  // (V118b) La ventana de la ubicación va detrás del regalo: si ya está abierta, el regalo espera a que se cierre.
  const deUbicacion = useMomentosUI((s) => s.ventanaDeUbicacion)
  const esperaAOtra = seasonCardPending(route) || hayCierresPorVer(route) || Boolean(abierto) || deUbicacion
  return { regalo, tripId, listo: Boolean(regalo) && !esperaAOtra && !ventanaDelRegaloVista(tripId) }
}

export function VentanaDelRegalo({ route }: { route: Route }) {
  const { regalo, tripId, listo } = useRegaloPorEnseñar(route)
  const setMode = useRouteStore((s) => s.setMode)
  const [, repintar] = useState(0)
  const cerrar = (irAHoy: boolean) => {
    marcarVentanaDelRegaloVista(tripId)
    repintar((n) => n + 1) // la marca de «ya vista» está en el móvil; se repinta para que la ventana se vaya al momento
    if (irAHoy) setMode('today')
  }
  useEffect(() => {
    if (!listo) return
    const alTeclear = (e: KeyboardEvent) => {
      if (e.key === 'Escape') cerrar(false)
    }
    window.addEventListener('keydown', alTeclear)
    return () => window.removeEventListener('keydown', alTeclear)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listo])
  if (!listo || !regalo) return null
  const V = REGALO.ventana
  return (
    <div className="fixed inset-0 z-[84] flex items-center justify-center px-4" role="dialog" aria-modal="true" aria-labelledby="regalo-titulo" data-ventana-regalo={regalo.primerDia ? 'primer-dia' : 'otro-dia'} data-regalo-dia={regalo.fecha}>
      <div className="trazo-notice-backdrop absolute inset-0" style={{ background: FONDO_DE_HOJA }} onClick={() => cerrar(false)} />
      <div className="trazo-notice-panel relative w-full max-w-[390px] overflow-hidden rounded-[30px] bg-[#FFFEFB] shadow-[0_30px_70px_-30px_rgba(40,25,5,.45)]">
        <CruzDeHoja onCerrar={() => cerrar(false)} oscura />
        <div className="relative h-[330px] overflow-hidden" style={{ background: 'radial-gradient(120% 90% at 50% 10%,#2E3A5E 0%,#1C2230 50%,#111522 100%)', containerType: 'inline-size' }}>
          <EscenaDelRegalo />
          <div className="absolute inset-x-0 top-[52px] z-[3] flex flex-col gap-[22px] px-[18px]">
            <span data-regalo-etiqueta className="block text-center font-mono text-[9.5px] font-semibold uppercase tracking-[.24em]" style={{ color: 'rgba(255,246,220,.85)' }}>{V.etiqueta}</span>
            <h2
              id="regalo-titulo"
              data-regalo-titulo
              className="m-0 block whitespace-nowrap text-center font-display text-[25px] font-normal italic leading-[1.02]"
              style={{ background: 'linear-gradient(180deg,#FFF6DC 0%,#F3D88F 45%,#C99A3E 100%)', WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent', filter: 'drop-shadow(0 2px 8px rgba(0,0,0,.35))' }}
            >
              {V.antesDeHoy(regalo.primerDia)} <span style={{ WebkitTextFillColor: '#FFFDF8', color: '#FFFDF8', fontStyle: 'normal' }}>HOY</span>, gratis
            </h2>
          </div>
          <div className="absolute inset-x-0 bottom-0 h-[40px]" style={{ background: 'linear-gradient(180deg,rgba(255,254,251,0),#FFFEFB 80%)' }} />
        </div>
        <div className="relative z-[2] flex flex-col gap-3 px-6 pb-6 pt-1.5">
          <span className="flex items-center justify-center gap-2.5" aria-hidden="true">
            <span className="h-px w-10" style={{ background: 'linear-gradient(90deg,transparent,#D9BC7C)' }} />
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#C99A3E" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="m12 3 2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z" /></svg>
            <span className="h-px w-10" style={{ background: 'linear-gradient(90deg,#D9BC7C,transparent)' }} />
          </span>
          <p data-regalo-texto className="m-0 text-center text-[15px] font-medium leading-[1.5] text-[#4A4236] [text-wrap:pretty]">
            {V.cuerpoAntes} <b className="text-[#3E2A0C]">{regalo.dia}</b> {V.cuerpoMedio} <b className="text-[#B58A2E]">HOY</b> {V.cuerpoDespues}
          </p>
          <p data-regalo-suave className="m-0 -mt-1 text-center text-[12px] font-medium leading-[1.45] text-[#9A8F7A] [text-wrap:pretty]">
            {V.suave.split('HOY').map((parte, i, partes) => (
              <span key={i}>
                {parte}
                {i < partes.length - 1 && <b className="text-[#B58A2E]">HOY</b>}
              </span>
            ))}
          </p>
          <button
            type="button"
            data-regalo-ver-hoy
            onClick={() => cerrar(true)}
            className="regalo-boton mt-3 h-[52px] rounded-[18px] text-[15.5px] font-bold transition-transform active:scale-[.98]"
            style={{ ...BOTON_ORO, background: `linear-gradient(105deg,transparent 35%,rgba(255,250,230,.75) 50%,transparent 65%) 0 0/250% 100% no-repeat, ${DORADO}`, animation: 'regalo-shine 4.5s ease-in-out infinite' }}
            autoFocus
          >
            {V.boton}
          </button>
        </div>
      </div>
    </div>
  )
}

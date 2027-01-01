import { useRouteStore } from '../../store/useRouteStore'
import { useTripReadiness } from '../../hooks/useTripReadiness'
import { hasUnresolvedYellowItems } from '../../lib/readiness'
import { usePorRevisarVivas } from '../../store/usePorRevisar'
import type { RouteMode } from '../../lib/types'
import { hayPestanaHoy, modoVisible } from '../../lib/barra'
import type { NombreIcono } from '../../lib/iconos'
import { Icono } from '../ui/Icono'
import { ESTILO_DORADO_PESTANA } from '../ui/marmol'

/** Todas las pestañas, en este orden. Cuáles salen lo decide la versión (src/lib/barra.ts): la gratis no lleva Hoy; la de pago, las cinco. Nunca cambian con el momento del viaje (Tanda 6z3 y 6z6). */
export const PESTANAS: { id: RouteMode; nombre: string; icono: NombreIcono }[] = [
  { id: 'today', nombre: 'Hoy', icono: 'hoy' },
  { id: 'route', nombre: 'Ruta', icono: 'ruta' },
  { id: 'days', nombre: 'Días', icono: 'dias' },
  { id: 'explore', nombre: 'Explorar', icono: 'explorar' },
  { id: 'bookings', nombre: 'Reservas', icono: 'reservas' },
]

/**
 * La barra de abajo (Tanda 6z3, diseño «La barra de abajo»): fija al borde, a todo el ancho, y respeta la zona de abajo del iPhone. Cuatro pestañas en la gratis y cinco en la de pago, con su icono y su nombre debajo; la activa, en una pastilla dorada (V111a, «Mármol y oro»: el menú es una píldora blanca flotante).
 * Reservas lleva su «!» mientras falte algo. Nunca cambia ni se esconde según el momento del viaje. Sustituye a la barra de antes (Presupuesto · Perfil · Reservas) y a las pestañas de arriba.
 */
export function BottomBar({ sinActiva = false, alElegir, enFlujo = false }: { /** (V93c §2) En el Perfil y las pantallas por las que se navega: ninguna pestaña marcada. */ sinActiva?: boolean; /** (V93c §2) Qué hacer al tocar una pestaña (en vez de cambiar la del viaje que ya se ve). */ alElegir?: (pestana: RouteMode) => void; /** (V111e §0) Sin flotar: ocupa su propia franja (solo la pantalla del buscador de alojamientos, que es una web de otro y no se puede dejar pasar por detrás). */ enFlujo?: boolean } = {}) {
  const mode = modoVisible(useRouteStore((state) => state.mode))
  const pestanas = PESTANAS.filter((pestana) => pestana.id !== 'today' || hayPestanaHoy())
  const setMode = useRouteStore((state) => state.setMode)
  const setActiveDayId = useRouteStore((state) => state.setActiveDayId)
  const readiness = useTripReadiness()
  // (V133f §1) También mientras quede algo por revisar de lo leído con el pase.
  const porRevisar = usePorRevisarVivas()
  const reservasAlert = porRevisar.length > 0 || (readiness ? hasUnresolvedYellowItems(readiness.items) : false)

  return (
    <nav
      aria-label="Barra del viaje"
      data-menu-flotante={enFlujo ? undefined : '1'}
      className="relative z-30 w-full shrink-0 px-3 pt-2"
      // (V111e §0) FLOTA de verdad: el menú se mete encima de lo de abajo (margen negativo = su propio alto, sin depender de quién es el padre) y el aire que rodea la píldora deja pasar los toques; la píldora, no.
      style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))', ...(enFlujo ? null : { marginTop: 'calc(-1 * var(--alto-menu))', pointerEvents: 'none' }) }}
    >
      {/* (V111a, Design A, C, D) El menú: una píldora BLANCA flotante, y la pestaña marcada en una pastilla DORADA. */}
      <div className="grid gap-0.5 rounded-[30px] p-1.5" style={{ gridTemplateColumns: `repeat(${pestanas.length}, minmax(0, 1fr))`, background: 'var(--menu-fondo)', boxShadow: 'var(--menu-sombra)', pointerEvents: 'auto' }}>
        {pestanas.map((pestana) => {
          const activa = !sinActiva && mode === pestana.id
          const alerta = pestana.id === 'bookings' && reservasAlert
          return (
            <button
              key={pestana.id}
              type="button"
              aria-current={activa ? 'page' : undefined}
              aria-label={alerta ? 'Reservas (falta algo por reservar)' : pestana.nombre}
              onClick={() => {
                if (alElegir) return alElegir(pestana.id)
                // Al volver a Días desde otra pestaña, los días se ven siempre cerrados (la lista), nunca el que se había abierto.
                if (pestana.id === 'days' && mode !== 'days') setActiveDayId(null)
                setMode(pestana.id)
              }}
              className="relative flex h-14 flex-col items-center justify-center gap-0.5 rounded-[22px]"
              style={activa ? ESTILO_DORADO_PESTANA : { color: 'var(--marmol-icono)' }}
            >
              <span className="flex h-[26px] w-[52px] items-center justify-center">
                <Icono nombre={pestana.icono} size={22} />
              </span>
              <span className="text-[11px]" style={{ fontWeight: activa ? 700 : 500, color: activa ? '#4A3510' : '#5A4A2E' }}>
                {pestana.nombre}
              </span>
              {alerta && (
                <span className="absolute right-[calc(50%-30px)] top-0 h-4 w-4 rounded-full bg-frambuesa text-center text-[10px] font-bold leading-4 text-white" style={{ boxShadow: '0 0 0 2px #fff' }} aria-hidden="true">
                  !
                </span>
              )}
            </button>
          )
        })}
      </div>
    </nav>
  )
}

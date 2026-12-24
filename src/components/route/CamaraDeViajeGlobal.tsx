import { getTodayTripStatus } from '../../lib/todayMode'
import { usePagoActivoEnHoy } from '../../lib/pago'
import { useRouteStore } from '../../store/useRouteStore'
import { BotonCamaraViaje } from './hoy/CamaraViaje'
import { AvisoUbicacionDeHoy } from './hoy/AvisoUbicacionDeHoy'

/**
 * (V5, 4b) LA CÁMARA DE VIAJE EN TODAS LAS PANTALLAS DEL VIAJE (Ruta, Días, Explorar, Reservas y HOY): el mismo botón, en el mismo sitio y con lo mismo que hace en HOY, antes y durante el viaje.
 * Se monta una vez en `RouteScreen`, encima del botón de los logros (los dos miden lo mismo). Con pase, fotos sin límite y con recompensas; sin pase, solo fotos (una por parada, sin logros).
 */
export function CamaraDeViajeGlobal() {
  const route = useRouteStore((s) => s.route)
  const simulada = useRouteStore((s) => s.dev_simulated_today_iso)
  const conAcceso = usePagoActivoEnHoy()
  if (!route) return null
  const estado = getTodayTripStatus(route, simulada ?? undefined)
  const day = estado?.phase === 'during' ? estado.context.day : null
  return (
    <>
      {/* (V117b §1) Con el viaje terminado, la cámara desaparece: lo que falte se reclama con fotos de la galería («Subir mis fotos» y el álbum). */}
      {estado?.phase !== 'after' && <BotonCamaraViaje route={route} fase={estado?.phase ?? null} conAcceso={conAcceso} day={day} />}
      {/* (V113w) Al abrir HOY durante el viaje, con pase o día de prueba y sin permiso de ubicación. */}
      <AvisoUbicacionDeHoy viaje={route.id} dia={day?.dayNumber ?? 1} duranteElViaje={estado?.phase === 'during'} conAcceso={conAcceso} />
    </>
  )
}

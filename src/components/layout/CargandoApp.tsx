import { PantallaDeCarga } from '../ui/PantallaDeCarga'
import { useSyncStore } from '../../store/useSyncStore'

/**
 * (10S10 §8) LA PANTALLA DE CARGA DEL ARRANQUE: mientras la app todavía no sabe si hay un viaje guardado (lee la cuenta y los viajes, y con red lenta tarda) sale el logo sobre el marfil de la marca,
 * NUNCA la pantalla de crear viaje (antes se veía un momento el origen y el destino y luego saltaba al viaje). La quita `cargaInicialHecha` (useSyncStore), que TripSync pone cuando ya decidió dónde abrir.
 */
export function CargandoApp() {
  // (V1, 15-nov) Si el servidor no contesta, lo dice con palabras sencillas y reintenta solo.
  const sinServidor = useSyncStore((s) => s.sinServidor)
  return (
    // (V97d) La MISMA pantalla de carga de toda la app (`PantallaDeCarga`: logo con su estrella, círculo dorado y «CARGANDO…»), a pantalla completa; sale ya, sin esperar medio segundo (es el arranque).
    <div data-cargando-app className="relative h-dvh w-full bg-bg">
      <PantallaDeCarga tono="crema" />
      {sinServidor && (
        <p data-sin-servidor className="absolute inset-x-0 bottom-24 z-10 mx-auto max-w-[280px] px-6 text-center text-[13px] font-medium" style={{ color: 'rgba(28,34,48,.7)' }}>
          No llegamos al servidor. Reintentando…
        </p>
      )}
    </div>
  )
}

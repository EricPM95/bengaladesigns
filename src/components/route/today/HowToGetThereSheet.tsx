import { buildAppleMapsUrlFromHere, buildGoogleMapsUrlFromHere } from '../../../lib/mapsLinks'
import { HojaOpciones, ICONOS_OPCION, OpcionTarjeta } from '../../ui/HojaOpciones'

interface HowToGetThereSheetProps {
  open: boolean
  onClose: () => void
  destination: string
}

/** Variante de OpenInMapsSheet.tsx para Modo Hoy: origen = ubicación actual del dispositivo, no un lugar con nombre. (V93a: el aspecto de las hojas de opciones.) */
export function HowToGetThereSheet({ open, onClose, destination }: HowToGetThereSheetProps) {
  if (!open) return null
  return (
    <HojaOpciones titulo={`Cómo llegar a ${destination}`} onCerrar={onClose} datos="como-llegar" z={96}>
      <OpcionTarjeta icono={ICONOS_OPCION.mapa} titulo="Abrir en Apple Maps" flecha datos="apple-maps" href={buildAppleMapsUrlFromHere(destination)} onClick={onClose} />
      <OpcionTarjeta icono={ICONOS_OPCION.pin} titulo="Abrir en Google Maps" flecha datos="google-maps" href={buildGoogleMapsUrlFromHere(destination)} onClick={onClose} />
    </HojaOpciones>
  )
}

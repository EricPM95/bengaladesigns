import type { Coordinates } from '../../../lib/types'
import { useZonaTuristica } from '../../../lib/useZonaTuristica'
import { MealCard, type LineaDeComida } from './TrazoCards'

interface MealTimeAccordionProps {
  /** Nombre del destino — usado para resolver el nombre de zona turístico (useZonaTuristica). */
  destino: string
  /** Ciudad del día — fallback de zona mientras nada ha resuelto todavía o si las coordenadas son de plantilla/mock. */
  city: string
  /** Coordenadas de la parada tras la que cae esta franja — ancla tanto para geocodificar el barrio como para "Rápido y cerca" dentro de MealDetailSheet. */
  coordinates: Coordinates
  /** Barrio curado a mano (ver MealSlot.curatedZone) — cuando existe, se usa tal cual en vez de geocodificar en vivo (alimenta la búsqueda de restaurantes, ver useZonaTuristica). */
  curatedZone?: string | null
  /** Texto legible curado a mano para el TÍTULO (ver MealSlot.curatedZoneDisplay, Regla E — "en el Centro Histórico") — solo para mostrar, nunca para buscar. */
  curatedZoneDisplay?: string | null
  franja: 'comida' | 'cena'
  /** Hora que el viajero ha reservado en el restaurante («21:00»). La franja de la comida no se enseña nunca. */
  reservedTime?: string | null
  /** Texto propio en lugar de "Recomendaciones de restaurantes cerca" (día con excursión de medio día). */
  subtitle?: string | null
  /** El restaurante que ha elegido el viajero para esta comida o cena: sustituye a las recomendaciones. */
  chosenName?: string | null
  /** Cómo llegar, en líneas («17 min en coche desde el Jardín de Cactus»); sin dato, sin línea. */
  lineas?: LineaDeComida[]
  /** La nota de la reserva del restaurante. */
  nota?: string | null
  /** (V114c) «Tu cena queda a 49 min»: el restaurante elegido queda a más de ~20 min andando de la parada de antes. */
  lejos?: string | null
  /** "Cambiar": abre el mapa de restaurantes de la zona. */
  onChange?: () => void
  /** (6-nov, RETOQUES_TARJETAS §5) Sin restaurante: [Ver restaurantes] abre EXPLORAR › Comer, cerca de la zona de esa comida. */
  onVerRestaurantes?: () => void
  /** Cómo llegar al restaurante elegido (abre Google Maps o Apple Maps). */
  onIr?: () => void
}

/**
 * La comida y la cena en el día (V130o): el texto de la tarjeta. La zona del título se resuelve aquí (useZonaTuristica, barato y con caché). La tarjeta no se toca entera: solo sus botones.
 */
export function MealTimeAccordion({ destino, city, coordinates, curatedZone, curatedZoneDisplay, franja, reservedTime, subtitle, chosenName = null, lineas = [], nota = null, lejos = null, onChange, onVerRestaurantes, onIr }: MealTimeAccordionProps) {
  const { zonaMostrada } = useZonaTuristica(destino, city, coordinates, curatedZone)
  const franjaLabel = franja === 'cena' ? 'Hora de cenar' : 'Hora de comer'
  // Regla E: con zona curada, el texto ya viene formateado ("en el Centro Histórico"); solo en el fallback geocodificado hace falta anteponerle "en".
  const zoneText = curatedZoneDisplay ?? (zonaMostrada ? `en ${zonaMostrada}` : null)
  const cena = franja === 'cena'
  if (chosenName) {
    return <MealCard cena={cena} reservedTime={reservedTime ?? null} name={chosenName} sub={nota} lineas={lineas} lejos={lejos} accion="Cambiar de restaurante" onAccion={onChange} onIr={onIr} />
  }
  return (
    <MealCard
      cena={cena}
      reservedTime={reservedTime ?? null}
      name={zoneText ? `${franjaLabel} ${zoneText}` : franjaLabel}
      sub={subtitle ?? 'Te recomendamos restaurantes a pocos minutos.'}
      accion="Ver restaurantes"
      onAccion={onChange ?? onVerRestaurantes}
    />
  )
}

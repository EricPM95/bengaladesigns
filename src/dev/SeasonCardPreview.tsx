import type { Route } from '../lib/types'
import { SeasonCard } from '../components/route/SeasonCard'

/**
 * Solo en desarrollo (`?tarjeta=navidad|semana_santa|cumpleanos|lz_navidad|lz_carnaval|lz_virgen`): la tarjeta especial sola, con el texto de ejemplo del motor, para revisarla
 * y hacer las capturas (PROMPT_TARJETA_TEMPORADA, Tanda 10M; V113i: las de Lanzarote).
 */
interface Ejemplo { destino: string; season: string; icon: string; title: string; text: string; linea?: string }
const EJEMPLOS: Record<string, Ejemplo> = {
  navidad: { destino: 'Roma, Italia', season: 'navidad', icon: 'roma_navidad', title: 'Navidad en Roma', text: '¡Vas a vivir Roma en Navidad! Uno de los momentos más bonitos del año para recorrerla. Te hemos preparado la mejor ruta para que disfrutes cada rincón de la ciudad.' },
  semana_santa: { destino: 'Roma, Italia', season: 'semana_santa', icon: 'roma_semana_santa', title: 'Semana Santa en Roma', text: '¡Vas a vivir Roma en Semana Santa! Uno de los momentos más especiales del año en la ciudad. Te hemos preparado la mejor ruta para que lo vivas todo.' },
  cumpleanos: { destino: 'Roma, Italia', season: 'cumpleanos_ciudad', icon: 'roma_cumpleanos', title: 'El cumpleaños de Roma', linea: '21 de abril · Hemos preparado tu viaje para este día', text: '¡Estás en Roma el día de su cumpleaños! El 21 de abril la ciudad celebra su fundación, hace más de 2.700 años. Te hemos preparado la mejor ruta para que lo disfrutes.' },
  lz_navidad: { destino: 'Lanzarote', season: 'navidad', icon: 'lanzarote_navidad', title: 'Navidad en Lanzarote', text: '¡Vas a vivir Lanzarote en Navidad! Te hemos preparado la mejor ruta para que disfrutes la isla en estas fechas.' },
  lz_carnaval: { destino: 'Lanzarote', season: 'carnaval', icon: 'lanzarote_carnaval', title: 'Carnaval en Lanzarote', text: '¡Llegas en pleno Carnaval! Arrecife se llena de música, disfraces y desfiles. Te hemos preparado la mejor ruta para que lo vivas.' },
  lz_virgen: { destino: 'Lanzarote', season: 'virgen_volcanes', icon: 'lanzarote_virgen_volcanes', title: 'La Virgen de los Volcanes', linea: '15 de septiembre · Hemos preparado tu viaje para este día', text: '¡Estás en Lanzarote en su gran fiesta! Cada 15 de septiembre la isla celebra a la Virgen de los Volcanes, que según la tradición detuvo la lava en 1736. Te hemos preparado la mejor ruta para que lo vivas.' },
}

export function SeasonCardPreview({ season }: { season: string }) {
  const e = EJEMPLOS[season] ?? EJEMPLOS.navidad
  const route = {
    destination: e.destino,
    seasonNote: { season: e.season, title: e.title, text: e.text, icon: e.icon, ...(e.linea ? { linea: e.linea } : {}) },
    seasonNoteDismissed: false,
  } as unknown as Route
  return (
    <div className="min-h-screen bg-bg">
      <SeasonCard route={route} />
    </div>
  )
}

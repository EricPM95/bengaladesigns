import { useState, type ReactNode } from 'react'
import type { Coordinates, Route, Stop } from '../../lib/types'
import { ICONO_DESCANSO, lineaDelBloque, nombreDelDescanso } from '../../lib/descanso'
import { direccionDelAlojamiento, enlaceComoLlegarAlojamiento, puntoDelAlojamiento } from '../../lib/direccionAlojamiento'
import { restaurantesAbiertos, restaurantesMasCercanos } from '../../lib/hoyComer'
import { urlComoLlegar } from '../../lib/hoyParada'
import { hasRealCoordinates } from '../../lib/distanceMock'
import { displayStopName } from '../../lib/format'
import { useDestinationPool } from '../../lib/useDestinationPool'
import { esDestinoDeCoche } from '../../lib/experienceCategoryBank'
import { HojaOpciones, ICONOS_OPCION, OpcionTarjeta } from '../ui/HojaOpciones'
import { BuscarMasEnGoogleMaps, CorazonDeLista } from '../ui/CorazonDeLista'
import { HojaDelMenu } from '../ui/MenuHoja'
import { ICONOS } from '../../lib/iconos'

/**
 * (V93a; Design «Anadir Descanso», D3) EL BLOQUE DEL DESCANSO: un solo estilo para todos (claro con borde discontinuo); cambia solo el icono (taza, cama, árbol, sombrilla) y el texto.
 * A la derecha, dos círculos blancos iguales: [Ir] y [···]. [Ir] en el café abre los cafés y heladerías cercanos; en el alojamiento, solo si está guardado.
 */

export const NAVEGAR: string = ICONOS.comoIr
export const CIRCULO_BLANCO = { background: '#FFFDF8', border: '1.5px solid rgba(181,138,46,.75)', color: '#4A3510' }

export function CirculoDelDescanso({ stop, tam = 38 }: { stop: Pick<Stop, 'descanso'>; tam?: number }) {
  return (
    <span data-descanso-icono={stop.descanso?.tipo} aria-hidden="true" className="flex flex-none items-center justify-center rounded-full" style={{ width: tam, height: tam, background: 'linear-gradient(135deg,#F9EFCB,#EAD6A0 55%,#D8BD7C)', border: '1px solid rgba(181,138,46,.4)', color: '#5A3E0C' }}>
      <svg width={Math.round(tam / 2)} height={Math.round(tam / 2)} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d={ICONO_DESCANSO[stop.descanso?.tipo ?? 'cafe']} />
      </svg>
    </span>
  )
}

type ParadaDeDescanso = Pick<Stop, 'descanso' | 'coordinates' | 'name'>

/** Qué hace [Ir]: abrir los cafés cercanos, o un enlace de «cómo llegar». Null = no hay a dónde ir y el botón no sale. */
export function destinoDeIr(stop: ParadaDeDescanso, route: Route, ubicacion: Coordinates | null): { cafes: true } | { href: string } | null {
  const d = stop.descanso
  if (!d) return null
  if (d.tipo === 'cafe') return { cafes: true }
  const enCoche = esDestinoDeCoche(route.destination)
  if (d.tipo === 'alojamiento') {
    if (!d.conHotel) return null
    const href = enlaceComoLlegarAlojamiento(direccionDelAlojamiento(route), route.destination, puntoDelAlojamiento(route), enCoche ? 'driving' : 'transit')
    return href ? { href } : null
  }
  return hasRealCoordinates(stop.coordinates) ? { href: urlComoLlegar(stop.coordinates, ubicacion, enCoche) } : null
}

/** [Ir]: el mismo en DÍAS (círculo) y en HOY (botón claro). `children` es lo que se ve dentro. */
export function BotonIr({ stop, route, dateIso, horaMin, ubicacion, className, style, children }: { stop: ParadaDeDescanso; route: Route; dateIso: string | null; /** La hora para saber qué está abierto. */ horaMin: number; ubicacion: Coordinates | null; className: string; style: React.CSSProperties; children: ReactNode }) {
  const [cafes, setCafes] = useState(false)
  const destino = destinoDeIr(stop, route, ubicacion)
  if (!destino) return null
  if ('href' in destino)
    return (
      <a href={destino.href} target="_blank" rel="noopener noreferrer" data-descanso-ir={stop.descanso?.tipo} aria-label="Ir" onClick={(e) => e.stopPropagation()} className={`${className} no-underline`} style={style}>
        {children}
      </a>
    )
  return (
    <>
      <button type="button" data-descanso-ir="cafe" aria-label="Ir" onClick={(e) => { e.stopPropagation(); setCafes(true) }} className={className} style={style}>
        {children}
      </button>
      {cafes && <HojaCafesCerca destino={route.destination} origen={ubicacion ?? (hasRealCoordinates(stop.coordinates) ? stop.coordinates : null)} dateIso={dateIso ?? new Date().toISOString().slice(0, 10)} horaMin={horaMin} onCerrar={() => setCafes(false)} />}
    </>
  )
}

/** Los cafés y heladerías más cercanos (los de nuestros datos, abiertos a esa hora) y, siempre, la búsqueda en el mapa. */
export function HojaCafesCerca({ destino, origen, dateIso, horaMin, onCerrar }: { destino: string; origen: Coordinates | null; dateIso: string; horaMin: number; onCerrar: () => void }) {
  const enCoche = esDestinoDeCoche(destino)
  // /api/destination-places: una vez por destino y sesión (cacheado en el móvil); es el mismo catálogo de EXPLORAR. No pregunta nada nuevo a Supabase.
  const { places, resolved } = useDestinationPool(destino, true)
  const de = (sub: string) => {
    const abiertos = restaurantesAbiertos({ restaurantes: places, origen, dateIso, ahoraMin: horaMin, enCoche, sub, limite: 5, maxMin: 600 })
    return abiertos.length > 0 ? abiertos : restaurantesMasCercanos({ restaurantes: places, origen, dateIso, ahoraMin: horaMin, enCoche, sub, limite: 5 })
  }
  const lista = resolved ? [...de('cafe'), ...de('gelato')].sort((a, b) => a.metros - b.metros).slice(0, 5) : []
  const busqueda = `https://www.google.com/maps/search/?${new URLSearchParams({ api: '1', query: `cafés y heladerías cerca de ${origen ? `${origen.lat},${origen.lng}` : destino}` }).toString()}`
  return (
    <HojaOpciones titulo="Cafés y heladerías" onCerrar={onCerrar} datos="cafes-cerca" z={96}>
      {lista.map((r) => (
        <OpcionTarjeta
          key={r.nombre}
          icono={ICONO_DESCANSO.cafe}
          titulo={displayStopName(r.nombre)}
          linea={[r.tipo, origen ? `a ${Math.max(1, r.minutos)} min${enCoche ? ' en coche' : ''}` : null, r.revisaHorario ? 'Revisa el horario' : r.abreMin != null ? `Abre a las ${Math.floor(r.abreMin / 60)}:${String(r.abreMin % 60).padStart(2, '0')}` : null].filter(Boolean).join(' · ')}
          flecha
          derecha={<CorazonDeLista destino={destino} nombre={r.nombre} />}
          datos="cafe-cerca"
          href={urlComoLlegar(r.coordinates, null, enCoche)}
          onClick={onCerrar}
        />
      ))}
      <BuscarMasEnGoogleMaps href={busqueda} datos="cafes-mapa" onClick={onCerrar} />
    </HojaOpciones>
  )
}

/** El bloque en DÍAS. */
export function BloqueDescanso({ stop, route, dateIso, horaMin, soloLectura, onCambiar, onQuitar }: { stop: Pick<Stop, 'descanso' | 'coordinates' | 'name' | 'durationMinutes'>; route: Route; dateIso: string | null; horaMin: number; soloLectura: boolean; onCambiar: () => void; onQuitar: () => void }) {
  const [menu, setMenu] = useState(false)
  const nombre = stop.descanso?.tipo === 'alojamiento' && !stop.descanso.conHotel ? nombreDelDescanso('alojamiento') : stop.name
  return (
    <div data-bloque-descanso={stop.descanso?.tipo} className="flex items-center gap-3 rounded-[18px] px-3 py-2.5" style={{ background: '#F6EBD0', border: '1.5px dashed rgba(181,138,46,.7)', color: '#1C2230' }}>
      <CirculoDelDescanso stop={stop} />
      <span className="flex min-w-0 flex-1 flex-col gap-px">
        <b data-descanso-titulo className="line-clamp-2" style={{ font: "400 20px/1.1 'Instrument Serif',serif" }}>{nombre}</b>
        <span data-descanso-linea style={{ font: "500 12px 'Geist'", color: 'rgba(28,34,48,.6)' }}>{lineaDelBloque(stop)}</span>
      </span>
      <BotonIr stop={stop} route={route} dateIso={dateIso} horaMin={horaMin} ubicacion={null} className="zona-toque flex h-8 w-8 flex-none items-center justify-center rounded-full" style={CIRCULO_BLANCO}>
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d={NAVEGAR} />
        </svg>
      </BotonIr>
      {!soloLectura && (
        <button type="button" onClick={(e) => { e.stopPropagation(); setMenu(true) }} data-descanso-menu data-edit-tool="1" aria-label="Opciones del descanso" className="zona-toque flex h-8 w-8 flex-none items-center justify-center rounded-full text-[13px] font-bold leading-none" style={CIRCULO_BLANCO}>
          ···
        </button>
      )}
      {menu && (
        <HojaDelMenu etiqueta="Descanso" titulo={nombre} onCerrar={() => setMenu(false)} datos="descanso-menu">
          <OpcionTarjeta icono={ICONOS_OPCION.cambiar} titulo="Cambiar el descanso" linea="Otro sitio u otro rato" flecha datos="cambiar-descanso" onClick={() => { setMenu(false); onCambiar() }} />
          <OpcionTarjeta tono="rojo" peligro icono={ICONOS_OPCION.papelera} titulo="Quitar el descanso" linea="Sale de tu día. Puedes deshacerlo" flecha datos="quitar-descanso" onClick={() => { setMenu(false); onQuitar() }} />
        </HojaDelMenu>
      )}
    </div>
  )
}

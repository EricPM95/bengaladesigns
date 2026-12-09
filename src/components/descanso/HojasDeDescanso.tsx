import { useEffect, useMemo, useState } from 'react'
import type { Coordinates, DayPlan, Route, Stop, TipoDescanso } from '../../lib/types'
import { catalogoDeDescanso, DURACIONES, ICONO_DESCANSO, minutosHasta, paradaDeDescanso, opsDeQuitarDescanso, planearEnHueco, sitiosCerca, textoDuracion, type CatalogoDeDescanso, type DatosDelDescanso, type PlanDeHueco, type SitioDeDescanso } from '../../lib/descanso'
import { aplicarOps, type Op } from '../../lib/hoyCambiarPlan'
import type { NombreComida } from '../../lib/lineaDelDia'
import { DESCANSO } from '../../lib/textosCompanero'
import { useVoz } from '../../lib/useVoz'
import { segunGrupo } from '../../lib/viajaEnGrupo'
import { puntoDelAlojamiento } from '../../lib/direccionAlojamiento'
import { alojamientoCubierto, estanciasDelViaje } from '../../lib/tuAlojamiento'
import { esDestinoDeCoche } from '../../lib/experienceCategoryBank'
import { useRouteStore } from '../../store/useRouteStore'
import { HojaOpciones, ICONOS_OPCION, OpcionTarjeta } from '../ui/HojaOpciones'
import { BOTON_ORO } from '../ui/botonesOro'
import { HojaPropuesta, useContexto } from '../route/hoy/v2/CambiarPlan'

/**
 * (V93a; Design «Anadir Descanso», D2, D2b, D2d y D2e) LAS HOJAS DEL DESCANSO, las mismas en DÍAS y en HOY:
 *  · «Añadir» (el hueco entre dos paradas de DÍAS): «Añadir parada» o «Tomarse un descanso».
 *  · «Un descanso»: tres opciones como mucho (café, alojamiento y parque o playa), «Cerca de ti», «¿Cuánto rato?» y [Añadir el descanso].
 *  · El flujo: si alguna parada cambia de hora más de 15 min o deja de caber, antes sale la hoja de propuesta de siempre (`HojaPropuesta`).
 */

export function HojaAnadirEnHueco({ onParada, onDescanso, onCerrar }: { onParada: () => void; onDescanso: () => void; onCerrar: () => void }) {
  return (
    <HojaOpciones etiqueta="Entre dos paradas" titulo="Añadir" onCerrar={onCerrar} datos="anadir-en-hueco" foto={null}>
      <OpcionTarjeta icono={ICONOS_OPCION.mas} titulo="Añadir parada" linea="Elige un sitio para este hueco." flecha datos="anadir-parada" onClick={onParada} />
      <OpcionTarjeta icono={ICONO_DESCANSO.cafe} titulo="Tomarse un descanso" linea="Para un rato y coge fuerzas." flecha datos="tomarse-descanso" onClick={onDescanso} />
    </HojaOpciones>
  )
}

/** El alojamiento guardado de la estancia de ese día: su nombre (o null) y su punto, si está puesto en el mapa. */
export function useHotelDelDia(route: Route, day: DayPlan): { hotel: string | null; punto: Coordinates | null } {
  const selections = useRouteStore((s) => s.accommodationSelections)
  return useMemo(() => {
    const estancias = estanciasDelViaje(route)
    const i = route.days.findIndex((d) => d.id === day.id)
    const empiezan = estancias.filter((e) => route.days.findIndex((d) => d.id === e.segmentDayId) <= i)
    const estancia = empiezan[empiezan.length - 1] ?? estancias[0] ?? null
    if (!estancia || !alojamientoCubierto({ selections, segmentDayId: estancia.segmentDayId })) return { hotel: null, punto: null }
    const hotel = ((selections[estancia.segmentDayId] as { name?: string } | null | undefined)?.name ?? '').trim() || null
    // El punto del mapa que se guarda con el viaje es el de la primera estancia.
    return { hotel, punto: estancia.segmentDayId === estancias[0]?.segmentDayId ? puntoDelAlojamiento(route) : null }
  }, [route, day.id, selections])
}

const aTantos = (min: number | null, enCoche: boolean): string => (min == null ? '' : `a ${min} min${enCoche ? ' en coche' : ''}`)

export function HojaUnDescanso({ route, day, desde, inicial, prefill, onElegir, onCerrar }: { route: Route; day: DayPlan; /** (V94b) La hoja ya rellena (las horas de calor). */ prefill?: { tipo: TipoDescanso; minutos: number }; /** Desde dónde se cuentan los minutos. */ desde: Coordinates | null; /** Al cambiar un descanso: lo que tenía. */ inicial?: Stop | null; onElegir: (d: DatosDelDescanso) => void; onCerrar: () => void }) {
  const enCoche = esDestinoDeCoche(route.destination)
  const { hotel, punto } = useHotelDelDia(route, day)
  const [catalogo, setCatalogo] = useState<CatalogoDeDescanso | null>(null)
  useEffect(() => {
    let vivo = true
    void catalogoDeDescanso(route.destination).then((c) => vivo && setCatalogo(c))
    return () => {
      vivo = false
    }
  }, [route.destination])
  const voz = useVoz()
  const [tipo, setTipo] = useState<TipoDescanso>(inicial?.descanso?.tipo ?? prefill?.tipo ?? 'cafe')
  const [sitioId, setSitioId] = useState<string | null>(inicial?.descanso?.sitio?.id ?? null)
  const [minutos, setMinutos] = useState<number>(inicial?.durationMinutes ?? prefill?.minutos ?? 30)
  const cerca = useMemo(() => sitiosCerca(catalogo, desde, enCoche), [catalogo, desde?.lat, desde?.lng, enCoche]) // eslint-disable-line react-hooks/exhaustive-deps
  // El sitio elegido (si ya no está entre los 3 de cerca —al cambiar un descanso—, se añade a la lista).
  const guardado = sitioId ? (catalogo?.sitios.find((s) => s.id === sitioId) ?? null) : null
  const lista = guardado && !cerca.some((c) => c.sitio.id === guardado.id) ? [...cerca.slice(0, 2), { sitio: guardado, min: minutosHasta(desde, guardado.coordinates, enCoche) }] : cerca
  const elegido: SitioDeDescanso | null = guardado ?? lista[0]?.sitio ?? null
  const tercera = catalogo?.tercera_opcion ?? null
  const deTercera = lista.find((c) => c.sitio.id === elegido?.id) ?? null
  const minHotel = punto ? minutosHasta(desde, punto, enCoche) : null
  // (V94a, guía §4.3) Las líneas de la guía, con su versión de grupo.
  const lineaHotel = hotel ? `${segunGrupo('Relajaos el tiempo que necesitéis', 'Relájate el tiempo que necesites')}. ${hotel}${minHotel != null ? `, ${aTantos(minHotel, enCoche)}` : ''}.` : DESCANSO.alojamiento(voz)
  const lineaTercera = `${tercera === 'playa' ? DESCANSO.playa : DESCANSO.sombra(voz)}${elegido ? ` ${elegido.nombre}${deTercera?.min != null ? `, ${aTantos(deTercera.min, enCoche)}` : ''}.` : ''}`
  const esDeSitio = tipo === 'parque' || tipo === 'playa'
  const listo = !esDeSitio || Boolean(elegido)
  return (
    <HojaOpciones titulo="Un descanso" onCerrar={onCerrar} datos="un-descanso">
      <OpcionTarjeta icono={ICONO_DESCANSO.cafe} titulo="Un café o una pausa" linea={DESCANSO.cafe(voz)} elegida={tipo === 'cafe'} datos="cafe" onClick={() => setTipo('cafe')} />
      <OpcionTarjeta icono={ICONO_DESCANSO.alojamiento} titulo="Descansar en el alojamiento" linea={lineaHotel} elegida={tipo === 'alojamiento'} datos="alojamiento" onClick={() => setTipo('alojamiento')} />
      {tercera && lista.length > 0 && <OpcionTarjeta icono={ICONO_DESCANSO[tercera]} titulo={tercera === 'playa' ? 'La playa' : 'Un parque o un jardín'} linea={lineaTercera} elegida={esDeSitio} datos={tercera} onClick={() => setTipo(tercera)} />}
      {esDeSitio && lista.length > 0 && (
        <div data-descanso-cerca className="flex flex-col rounded-2xl bg-white px-3 py-1" style={{ border: '1px solid rgba(181,138,46,.3)' }}>
          <span className="pt-1.5 uppercase" style={{ font: "600 9.5px 'Geist Mono',monospace", letterSpacing: '.14em', color: '#8A6A2C' }}>Cerca de ti</span>
          {lista.map((c, i) => (
            <button key={c.sitio.id} type="button" onClick={() => setSitioId(c.sitio.id)} data-descanso-sitio={c.sitio.id} aria-pressed={elegido?.id === c.sitio.id} className="flex min-h-11 items-center gap-2 text-left" style={{ borderTop: i ? '1px solid rgba(28,34,48,.08)' : 'none' }}>
              <span className="min-w-0 flex-1 truncate" style={{ font: "600 14px 'Geist'" }}>
                {elegido?.id === c.sitio.id && <span aria-hidden="true" style={{ color: '#8A6A2C' }}>✓ </span>}
                {c.sitio.nombre}
              </span>
              {i === 0 && <span data-descanso-mas-cerca className="flex-none rounded-full px-2 py-0.5 uppercase" style={{ font: "700 10px 'Geist Mono',monospace", background: '#1C2230', color: '#F3D88F' }}>Más cerca</span>}
              {c.min != null && <span className="flex-none" style={{ font: "500 12.5px 'Geist Mono',monospace", color: 'rgba(28,34,48,.7)' }}>{c.min} min</span>}
            </button>
          ))}
        </div>
      )}
      <span style={{ font: "700 14px 'Geist'", color: '#1C2A52' }}>¿Cuánto rato?</span>
      <div className="grid grid-cols-4 gap-2">
        {DURACIONES.map((m) => (
          <button key={m} type="button" onClick={() => setMinutos(m)} data-descanso-rato={m} aria-pressed={minutos === m} className="flex h-[46px] items-center justify-center whitespace-nowrap rounded-[14px]" style={{ font: "700 13.5px 'Geist'", background: minutos === m ? '#1C2230' : '#FFFDF8', color: minutos === m ? '#F3D88F' : '#1C2230', border: minutos === m ? '1px solid #1C2230' : '1px solid rgba(28,34,48,.14)' }}>
            {textoDuracion(m)}
            {minutos === m ? ' ✓' : ''}
          </button>
        ))}
      </div>
      <button type="button" disabled={!listo} onClick={() => onElegir({ tipo, minutos, sitio: esDeSitio ? elegido : null, hotel, puntoHotel: punto, desde })} data-descanso-anadir className="flex h-[54px] flex-none items-center justify-center rounded-2xl text-[15px] font-bold" style={BOTON_ORO}>
        {inicial ? 'Guardar el descanso' : 'Añadir el descanso'}
      </button>
    </HojaOpciones>
  )
}

export interface HuecoDeDescanso {
  /** El puesto en `day.stops` donde entra. */
  indice: number
  antesDe?: NombreComida | null
  comidas?: { lunch?: number | null; dinner?: number | null }
}

export interface PlanAplicable extends PlanDeHueco {
  /** Todas las operaciones (con las de quitar el descanso anterior, al cambiarlo). */
  ops: Op[]
}

/**
 * «Un descanso» de principio a fin: elegir → (si cambian las horas) la propuesta → `onHecho`. Lo usan DÍAS, «¿Qué hago ahora?» y «¿Cómo vais?».
 * `cambiando`: el descanso que se cambia (sale el viejo y entra el nuevo en su hueco).
 */
export function FlujoDeDescanso({ route, day, hueco, cambiando, ahoraMin, desde, prefill, aLaHora, tituloDePropuesta, introDePropuesta, onHecho, onCerrar }: { route: Route; day: DayPlan; hueco: HuecoDeDescanso; cambiando?: string | null; /** (V94b) La hoja ya rellena. */ prefill?: { tipo: TipoDescanso; minutos: number }; /** (V94b) El descanso es para más tarde: a qué hora y en qué hueco, según lo que dure. Antes de guardar SIEMPRE se enseña cómo queda. */ aLaHora?: (minutos: number) => { inicio: number; indice: number }; tituloDePropuesta?: string; introDePropuesta?: (intro: string) => string; /** Desde HOY: la hora de ahora. */ ahoraMin?: number | null; /** La ubicación útil (HOY); sin ella, la parada de antes. */ desde?: Coordinates | null; onHecho: (p: PlanAplicable) => void; onCerrar: () => void }) {
  const enCoche = esDestinoDeCoche(route.destination)
  const ctx = useContexto(route, enCoche)
  const [plan, setPlan] = useState<PlanAplicable | null>(null)
  const anterior = cambiando ? (day.stops.find((s) => s.id === cambiando) ?? null) : null
  // Al cambiar, se calcula sobre el día SIN el descanso viejo.
  const base = useMemo(() => {
    if (!cambiando) return { route, day, hueco, previas: [] as Op[] }
    const previas = opsDeQuitarDescanso(day, cambiando, hueco.comidas)
    const sinEl = aplicarOps({ ...route, days: route.days.map((d) => (d.id === day.id ? day : d)) }, previas, 'adelante')
    return { route: sinEl, day: sinEl.days.find((d) => d.id === day.id) as DayPlan, hueco: { indice: day.stops.findIndex((s) => s.id === cambiando) }, previas }
  }, [route, day, hueco, cambiando])
  const puesto = base.hueco.indice
  const deAntes = [...base.day.stops.slice(0, puesto)].reverse().find((s) => !s.saltada && !s.descanso?.sinSitio) ?? base.day.stops.slice(puesto).find((s) => !s.saltada && !s.descanso?.sinSitio) ?? null
  const punto = desde ?? deAntes?.coordinates ?? null
  const elegir = (d: DatosDelDescanso) => {
    const parada = paradaDeDescanso({ ...d, desde: deAntes?.coordinates ?? punto })
    const luego = aLaHora?.(d.minutos) ?? null
    const p = planearEnHueco({ route: base.route, day: base.day, indice: luego ? luego.indice : puesto, antesDe: (base.hueco as HuecoDeDescanso).antesDe, comidas: (base.hueco as HuecoDeDescanso).comidas, stop: parada, ctx, ahoraMin, inicioFijo: luego?.inicio ?? null })
    const propuesta = introDePropuesta ? { ...p.propuesta, intro: introDePropuesta(p.propuesta.intro) } : p.propuesta
    const listo: PlanAplicable = { ...p, propuesta, ops: [...base.previas, ...p.propuesta.ops] }
    if (p.preguntar || luego) setPlan(listo)
    else onHecho(listo)
  }
  if (plan) return <HojaPropuesta titulo={tituloDePropuesta ?? 'Un descanso'} propuestas={[plan.propuesta]} indice={0} onOtra={() => undefined} onAplicar={() => onHecho(plan)} onCerrar={onCerrar} />
  return <HojaUnDescanso route={route} day={day} desde={punto} inicial={anterior} prefill={prefill} onElegir={elegir} onCerrar={onCerrar} />
}

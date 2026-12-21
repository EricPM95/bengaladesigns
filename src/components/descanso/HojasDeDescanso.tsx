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
import { BOTON_CLARO } from '../ui/botonesOro'
import { nombreDelPase } from '../../lib/nombrePase'
import { usePasePintable } from '../../lib/pago'
import { HojaV2 } from '../route/hoy/v2/HojasV2'
import { EnlaceDejarlo } from '../route/hoy/piezas'
import { TarjetaDelSitio, TarjetasDeCambios, Titulo, useContexto } from '../route/hoy/v2/CambiarPlan'
import { ESTILO_ICONO_MARMOL } from '../ui/marmol'

/**
 * (V93a; Design «Anadir Descanso», D2, D2b, D2d y D2e) LAS HOJAS DEL DESCANSO, las mismas en DÍAS y en HOY:
 *  · «Añadir» (el hueco entre dos paradas de DÍAS): «Añadir parada» o «Tomarse un descanso».
 *  · «Un descanso»: tres opciones como mucho (café, alojamiento y parque o playa), «Cerca de ti», «¿Cuánto rato?» y [Añadir el descanso].
 *  · El flujo: si alguna parada cambia de hora más de 15 min o deja de caber, antes sale la hoja de propuesta de siempre (`HojaPropuesta`).
 */

export function HojaAnadirEnHueco({ onParada, onDescanso, onCerrar }: { onParada: () => void; onDescanso: () => void; onCerrar: () => void }) {
  return (
    <HojaOpciones etiqueta="Entre dos paradas" titulo="Añadir" onCerrar={onCerrar} datos="anadir-en-hueco">
      <OpcionTarjeta icono={ICONOS_OPCION.mas} titulo="Añadir parada" linea="Elige un lugar para visitar" flecha datos="anadir-parada" onClick={onParada} />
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
    <HojaOpciones titulo="¿Cómo quieres descansar?" onCerrar={onCerrar} datos="un-descanso">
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
      <span className="uppercase" style={{ font: "600 10.5px 'Geist Mono',monospace", letterSpacing: '.16em', color: '#6F4E37' }}>¿Cuánto rato?</span>
      <div className="grid grid-cols-4 gap-2">
        {DURACIONES.map((m) => (
          <button key={m} type="button" onClick={() => setMinutos(m)} data-descanso-rato={m} aria-pressed={minutos === m} className="flex h-[46px] items-center justify-center whitespace-nowrap rounded-2xl" style={{ font: "700 13.5px 'Geist'", background: minutos === m ? 'var(--azul-noche-degradado)' : '#FFFDF9', color: minutos === m ? '#F3D88F' : '#1C2230', border: minutos === m ? '1px solid #1C2230' : '1px solid rgba(181,138,46,.14)', boxShadow: minutos === m ? '0 10px 18px -12px rgba(14,21,48,.7)' : '0 1px 2px rgba(28,34,48,.05), 0 10px 18px -14px rgba(28,34,48,.3)' }}>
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

/** (V104d) Las operaciones listas para aplicar de un plan. */
function aplicable(p: PlanDeHueco, previas: Op[], introDe?: (intro: string) => string): PlanAplicable {
  const propuesta = introDe ? { ...p.propuesta, intro: introDe(p.propuesta.intro) } : p.propuesta
  return { ...p, propuesta, ops: [...previas, ...p.propuesta.ops] }
}

/** (V104d; Design «Anadir Descanso» E1, E2 y E3) El rato que ya ha dicho que sí a la hora de enseñar «cómo queda»: con pase y sin pase no es lo mismo. */
interface FaseDeDescanso {
  /** Solo añadir el descanso: lo de después va más tarde; nada cambia de día y nada se quita. */
  solo: PlanAplicable
  /** Con el pase, ordenando el día: lo que no cabe pasa a otro día. */
  orden: PlanAplicable
}


/** (V104d, E3) La tarjetita del pase sale como mucho UNA vez al día (se apunta en el móvil al enseñarla). */
const claveDelPaseDeHoy = (viaje: string): string => `jutrip:descanso-pase:${viaje}:${new Date().toISOString().slice(0, 10)}`
const yaSalioElPaseHoy = (viaje: string): boolean => {
  try {
    return localStorage.getItem(claveDelPaseDeHoy(viaje)) != null
  } catch {
    return false
  }
}

/**
 * (V104d; Design «Anadir Descanso» E1, E2 y E3) LO QUE SALE DESPUÉS DE ELEGIR EL DESCANSO. Título «¿Cómo quieres descansar?»; arriba, una tarjeta con el icono del descanso, «Café de 13:00 a 13:30» y una línea:
 *  · E1 (todo cabe): «Tu tarde sigue igual, solo 40 min más tarde», «DESPUÉS SIGUES CON» + la tarjeta del primer sitio (foto real, cuándo y su cuadrado de fecha), [Descansar de … a …] y [Dejarlo como está].
 *  · E3 (SIN pase y el día ya no cuadra): como E1 con «Tu día acabará sobre las 22:30»; solo si con el pase habría que mover algo a otro día, la tarjeta pequeña del pase (una vez al día).
 *  · E2 (CON pase y no cabe todo): «El resto de tu tarde, 3 h más tarde», tarjetas SOLO de lo que pasa a otro día, la franja verde si algo de después se queda igual, [Descansar y ordenar mi día], [Solo añadir el descanso] y «Dejarlo como está».
 * Sin pase NUNCA cambia nada de día ni se quita nada: el descanso entra a su hora y lo de después se corre. Sin consultas.
 */
export function HojaDespuesDelDescanso({ route, fase, conPase, titulo, introPropia, onAplicar, onCerrar }: { route: Route; fase: FaseDeDescanso; conPase: boolean; titulo?: string; /** HOY («Así queda tu tarde»): el texto de arriba es el que le han preparado, no el de E1, E2 y E3. */ introPropia?: boolean; onAplicar: (p: PlanAplicable) => void; onCerrar: () => void }) {
  const caso: 'e1' | 'e2' | 'e3' = conPase ? (fase.orden.cabe ? 'e1' : 'e2') : fase.solo.cabe ? 'e1' : 'e3'
  const plan = caso === 'e2' ? fase.orden : fase.solo
  const tipo = plan.stop.descanso?.tipo ?? 'cafe'
  // E3: con el pase habría que mover algo a otro día, y hoy todavía no se ha dicho.
  const [conTarjetaDelPase] = useState(() => caso === 'e3' && fase.orden.mueve && !yaSalioElPaseHoy(route.id))
  useEffect(() => {
    if (!conTarjetaDelPase) return
    try {
      localStorage.setItem(claveDelPaseDeHoy(route.id), '1')
    } catch {
      /* sin espacio: sale otra vez, no pasa nada */
    }
  }, [conTarjetaDelPase, route.id])
  const texto = introPropia ? plan.propuesta.intro : plan.textos.intro
  const tarjetas = caso === 'e2' ? (fase.orden.propuesta.tarjetasDia ?? []) : []
  return (
    <HojaV2 onCerrar={onCerrar} etiqueta={titulo ?? '¿Cómo quieres descansar?'} fondo="#FBF3E2">
      <div data-descanso-despues={caso} className="flex flex-col gap-3">
        <Titulo texto={titulo ?? '¿Cómo quieres descansar?'} onCerrar={onCerrar} />
        <div data-descanso-resumen className="flex items-center gap-3 rounded-[20px] px-3.5 py-3" style={{ background: 'linear-gradient(180deg,#FFFCF2,#FBF1DA)', border: '1.5px solid rgba(181,138,46,.55)' }}>
          <span aria-hidden="true" className="flex h-11 w-11 flex-none items-center justify-center" style={{ borderRadius: '50%', ...ESTILO_ICONO_MARMOL }}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
              <path d={ICONO_DESCANSO[tipo]} />
            </svg>
          </span>
          <span className="flex min-w-0 flex-1 flex-col gap-1">
            <span data-descanso-encabezado style={{ font: "400 21px/1.12 'Instrument Serif',serif" }}>{plan.textos.encabezado}</span>
            {texto && <span data-descanso-intro className="text-[13.5px] font-medium leading-[1.35] text-[#1C2230]/85">{texto}</span>}
          </span>
        </div>
        {caso !== 'e2' && plan.siguiente && (
          <>
            <span className="uppercase" style={{ font: "600 10px 'Geist Mono',monospace", letterSpacing: '.16em', color: 'rgba(28,34,48,.55)' }}>Después sigues con</span>
            <div data-descanso-siguiente="1"><TarjetaDelSitio t={plan.siguiente} sinFranja /></div>
          </>
        )}
        {caso === 'e2' && tarjetas.length > 0 && (
          <>
            <span className="uppercase" style={{ font: "600 10px 'Geist Mono',monospace", letterSpacing: '.16em', color: 'rgba(28,34,48,.55)' }}>{tarjetas.every((t) => t.aPendientes) ? 'Va a lugares pendientes' : tarjetas.some((t) => t.aPendientes || t.quitar) ? 'Sale de este día' : 'Pasa a otro día'}</span>
            <TarjetasDeCambios tarjetas={tarjetas} franja={fase.orden.propuesta.franja ?? null} />
          </>
        )}
        {conTarjetaDelPase && (
          <div data-descanso-pase="1" className="flex items-center gap-3 rounded-2xl px-3.5 py-3 text-[13.5px] font-medium leading-[1.35] text-white" style={{ background: 'linear-gradient(160deg,#1C2230,#2A3350)' }}>
            <span aria-hidden="true" className="flex h-[30px] w-[30px] flex-none items-center justify-center rounded-full" style={{ border: '1.5px solid rgba(243,216,143,.7)', color: '#F3D88F' }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3" />
              </svg>
            </span>
            <span>
              Con el <strong style={{ color: '#F3D88F' }}>{nombreDelPase(route.destination)}</strong>, ordenamos tu día para que te dé tiempo a todo.
            </span>
          </div>
        )}
        {caso === 'e2' ? (
          <>
            <button type="button" onClick={() => onAplicar(fase.orden)} data-propuesta-aplicar data-descanso-ordenar className="flex min-h-[52px] items-center justify-center rounded-2xl px-3 text-center text-[15px] font-bold" style={BOTON_ORO}>
              Descansar y ordenar mi día
            </button>
            <button type="button" onClick={() => onAplicar(fase.solo)} data-descanso-solo className="flex min-h-12 items-center justify-center rounded-2xl px-3 text-center text-[14.5px] font-bold" style={BOTON_CLARO}>
              Solo añadir el descanso
            </button>
            <EnlaceDejarlo onClick={onCerrar} datos={{ 'data-propuesta-dejar': '1' }} />
          </>
        ) : (
          <div data-dos-botones className="grid grid-cols-2 gap-2.5">
            <button type="button" onClick={() => onAplicar(fase.solo)} data-propuesta-aplicar className="flex min-h-[52px] items-center justify-center rounded-2xl px-3 text-center text-[15px] font-bold" style={BOTON_ORO}>
              {plan.propuesta.boton ?? 'Descansar'}
            </button>
            <button type="button" onClick={onCerrar} data-propuesta-dejar="1" className="flex min-h-[52px] items-center justify-center rounded-2xl px-3 text-center text-[15px] font-bold" style={BOTON_CLARO}>
              Dejarlo como está
            </button>
          </div>
        )}
      </div>
    </HojaV2>
  )
}

/**
 * «Un descanso» de principio a fin: elegir → (si cambian las horas o algo no cabe) cómo queda (E1, E2 o E3) → `onHecho`. Lo usan DÍAS, «¿Qué hago ahora?» y «¿Cómo vais?».
 * `cambiando`: el descanso que se cambia (sale el viejo y entra el nuevo en su hueco).
 * (V104d) Sin pase solo se añade (lo de después se corre; nada cambia de día); con pase, si no cabe todo, se ofrece ordenar el día o solo añadir el descanso.
 */
export function FlujoDeDescanso({ route, day, hueco, cambiando, ahoraMin, desde, prefill, aLaHora, tituloDePropuesta, introDePropuesta, onHecho, onCerrar }: { route: Route; day: DayPlan; hueco: HuecoDeDescanso; cambiando?: string | null; /** (V94b) La hoja ya rellena. */ prefill?: { tipo: TipoDescanso; minutos: number }; /** (V94b) El descanso es para más tarde: a qué hora y en qué hueco, según lo que dure. Antes de guardar SIEMPRE se enseña cómo queda. */ aLaHora?: (minutos: number) => { inicio: number; indice: number }; tituloDePropuesta?: string; introDePropuesta?: (intro: string) => string; /** Desde HOY: la hora de ahora. */ ahoraMin?: number | null; /** La ubicación útil (HOY); sin ella, la parada de antes. */ desde?: Coordinates | null; onHecho: (p: PlanAplicable) => void; onCerrar: () => void }) {
  const enCoche = esDestinoDeCoche(route.destination)
  const ctx = useContexto(route, enCoche)
  const conPase = usePasePintable() === 'con'
  const [fase, setFase] = useState<FaseDeDescanso | null>(null)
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
    const pedido = { route: base.route, day: base.day, indice: luego ? luego.indice : puesto, antesDe: (base.hueco as HuecoDeDescanso).antesDe, comidas: (base.hueco as HuecoDeDescanso).comidas, stop: parada, ctx, ahoraMin, inicioFijo: luego?.inicio ?? null }
    const orden = aplicable(planearEnHueco(pedido), base.previas, introDePropuesta)
    const solo = aplicable(planearEnHueco({ ...pedido, soloAnadir: true }), base.previas, introDePropuesta)
    // Lo que se guardaría sin preguntar: con pase y sin sitio, lo ordenado; en el resto, solo añadir.
    const queSeGuarda = conPase && !orden.cabe ? orden : solo
    if (queSeGuarda.preguntar || luego) setFase({ solo, orden })
    else onHecho(queSeGuarda)
  }
  if (fase) return <HojaDespuesDelDescanso route={base.route} fase={fase} conPase={conPase} titulo={tituloDePropuesta} introPropia={Boolean(introDePropuesta)} onAplicar={onHecho} onCerrar={onCerrar} />
  return <HojaUnDescanso route={route} day={day} desde={punto} inicial={anterior} prefill={prefill} onElegir={elegir} onCerrar={onCerrar} />
}

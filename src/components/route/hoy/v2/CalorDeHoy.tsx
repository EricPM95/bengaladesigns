import { useEffect, useState } from 'react'
import type { Coordinates, DayPlan, Route } from '../../../../lib/types'
import type { HourlyRain } from '../../../../lib/rainForecast'
import { apuntarCalor, calorDeHoy, hayAlgoFijoEn, inicioDelDescanso, inicioTrasComer } from '../../../../lib/calorDeHoy'
import { aHora, claseDe, minDe } from '../../../../lib/hoyCambiarPlan'
import { aplicarPropuesta } from '../../../../lib/hoyCambiarPlanAplicar'
import { catalogoDeDescanso, minutosHasta, posicionesDeComidas, type CatalogoDeDescanso } from '../../../../lib/descanso'
import { esFamilia } from '../../../../lib/cuentaDelViaje'
import { esDestinoDeCoche } from '../../../../lib/experienceCategoryBank'
import { sugerenciasDelCompanero } from '../../../../lib/sugerenciasCompanero'
import { esDiaDeExcursion } from '../../../../lib/tituloDelDia'
import { CALOR } from '../../../../lib/textosCompanero'
import { FlujoDeDescanso, useHotelDelDia } from '../../../descanso/HojasDeDescanso'
import { AvisoDelCompanero, avisoCerrado, cerrarAvisoDelDia } from './AvisosHoy'
import { TarjetaDelCalor } from './TarjetaDelTiempo'
import { useContexto } from './CambiarPlan'

/** Antes de comer: desde las 11:00 y hasta tres cuartos de hora después de la hora de la comida. */
const DESDE_QUE_HORA = 11 * 60
const MARGEN_TRAS_COMER = 45
/** A más de esto, el alojamiento ya no compensa: se propone un sitio a la sombra. */
const ALOJAMIENTO_LEJOS_MIN = 30
/** Para llegar a lo que tiene hora después de descansar: con una entrada que empieza justo al acabar el descanso tampoco se propone. */
const MARGEN_PARA_LLEGAR = 30

/**
 * (V94b §4; guía §3.12; Design «HOY horas de calor», C1 a C3) El bloque del sol, arriba en la zona de avisos: una vez al día, antes de comer, con 30 °C o más a mediodía. [Sí, descansamos] abre «Un descanso» ya relleno
 * (alojamiento y 2 h, 3 h en familia) y antes de guardar enseña «Así queda tu tarde». Nunca con una entrada o una excursión en esas horas, ni si el día ya tiene un descanso.
 */
export function CalorDeHoy({ route, day, dateIso, prevision, ahoraMin, ubicacion, desde, entradas }: { route: Route; day: DayPlan; dateIso: string; prevision: HourlyRain | null; ahoraMin: number; ubicacion: Coordinates | null; /** Desde dónde se cuentan los minutos si no hay ubicación (la parada de ahora). */ desde: Coordinates | null; /** Las entradas con hora de hoy. */ entradas: { time?: string | null }[] }) {
  const enCoche = esDestinoDeCoche(route.destination)
  const ctx = useContexto(route, enCoche)
  const { hotel, punto } = useHotelDelDia(route, day)
  const [catalogo, setCatalogo] = useState<CatalogoDeDescanso | null>(null)
  const [abierta, setAbierta] = useState(false)
  const [, repintar] = useState(0)
  const calor = calorDeHoy(prevision)
  useEffect(() => {
    if (!calor) return
    let vivo = true
    void catalogoDeDescanso(route.destination).then((c) => vivo && setCatalogo(c))
    return () => {
      vivo = false
    }
  }, [Boolean(calor), route.destination]) // eslint-disable-line react-hooks/exhaustive-deps

  const familia = esFamilia(route)
  const minutos = familia ? 180 : 120
  const dia = `${route.id}:${dateIso}`
  const comida = day.meals.find((m) => m.mealTime === 'lunch') ?? null
  const comidaMin = minDe(comida?.time) ?? 14 * 60
  const empiezaA = (pico: number, m: number) => inicioTrasComer(inicioDelDescanso(pico, m), m, comida ? comidaMin : null, ahoraMin)
  const inicio = calor ? empiezaA(calor.horaPico, minutos) : 0
  // Lo fijo se mira desde las horas de calor (aunque la comida retrase el descanso) hasta que este acaba.
  const desdeElCalor = calor ? Math.min(inicio, inicioDelDescanso(calor.horaPico, minutos)) : 0
  const fijas = ctx.fijasDe(day)
  const conHora = [
    ...day.stops.filter((s) => !s.saltada && !s.checkedInAt && (claseDe(s, fijas, ctx.datos) === 'fija' || s.isFreeTour)).map((s) => ({ inicio: ctx.horaFijaMin?.(s) ?? minDe(s.time) ?? -1, minutos: s.durationMinutes || 60 })),
    ...entradas.map((e) => ({ inicio: minDe(e.time) ?? -1, minutos: 60 })),
  ].filter((f) => f.inicio >= 0)
  const yaDescansa = day.stops.some((s) => s.descanso && !s.saltada)
  const toca = Boolean(calor) && sugerenciasDelCompanero() && !esDiaDeExcursion(day) && !yaDescansa && ahoraMin >= DESDE_QUE_HORA && ahoraMin < comidaMin + MARGEN_TRAS_COMER && !hayAlgoFijoEn(conHora, desdeElCalor, inicio + minutos - desdeElCalor + MARGEN_PARA_LLEGAR) && !avisoCerrado(dia, 'calor')

  const origen = ubicacion ?? desde
  const minHotel = punto ? minutosHasta(origen, punto, enCoche) : null
  const sinAlojamiento = !hotel || (minHotel != null && minHotel > ALOJAMIENTO_LEJOS_MIN)
  const frase = !calor ? '' : sinAlojamiento ? CALOR.sombra(calor.grados) : familia ? CALOR.ninos(calor.grados) : CALOR.normal(calor.grados)
  const cerrar = () => {
    cerrarAvisoDelDia(dia, 'calor')
    repintar((n) => n + 1)
  }

  /** Dónde entra: antes de la primera parada por hacer que no habrá acabado cuando empiece el descanso (y siempre detrás de la comida). */
  const huecoPara = (desdeMin: number): number => {
    let i = day.stops.findIndex((s) => !s.saltada && !s.checkedInAt && (minDe(s.time) ?? 0) + (s.durationMinutes || 45) > desdeMin + 20)
    if (i < 0) i = day.stops.length
    const lunch = posicionesDeComidas(day).lunch
    if (comida && comidaMin < desdeMin && typeof lunch === 'number') i = Math.max(i, Math.min(lunch + 1, day.stops.length))
    return i
  }
  const restaurante = comida?.chosenRestaurant?.name ?? comida?.recommendedRestaurant?.name ?? null

  return (
    <>
      {toca && !abierta && (
        <AvisoDelCompanero id="calor" tipo="calor" viaje={route.id} dateIso={dateIso}>
          <Apunta viaje={route.id} fecha={dateIso} />
          <TarjetaDelCalor frase={frase} boton={{ texto: CALOR.boton, onClick: () => setAbierta(true), datos: { 'data-calor-si': '1' } }} onCerrar={cerrar} datos={{ 'data-hoy-calor': sinAlojamiento ? 'sombra' : familia ? 'ninos' : 'normal' }} />
        </AvisoDelCompanero>
      )}
      {abierta && (
        <FlujoDeDescanso
          route={route}
          day={day}
          hueco={{ indice: huecoPara(inicio) }}
          ahoraMin={ahoraMin}
          desde={origen}
          prefill={{ tipo: sinAlojamiento ? (catalogo?.tercera_opcion === 'parque' ? 'parque' : 'cafe') : 'alojamiento', minutos }}
          aLaHora={(m) => {
            const a = empiezaA(calor?.horaPico ?? 15, m)
            return { inicio: a, indice: huecoPara(a) }
          }}
          tituloDePropuesta="Así queda tu tarde"
          introDePropuesta={(intro) => {
            const sin = intro.replace(/^Así queda tu (tarde|mañana|noche): /, '')
            const antes = restaurante && comidaMin >= ahoraMin - 60 ? `comes en ${restaurante} a las ${aHora(comidaMin, false)}, ` : ''
            const texto = `${antes}${sin}`
            return texto.charAt(0).toUpperCase() + texto.slice(1)
          }}
          onHecho={(plan) => {
            aplicarPropuesta(route.id, dateIso, { ...plan.propuesta, ops: plan.ops, avisoTexto: `Descanso añadido a las ${aHora(minDe(plan.stop.time) ?? inicio, false)}` })
            setAbierta(false)
            cerrar()
          }}
          onCerrar={() => setAbierta(false)}
        />
      )}
    </>
  )
}

/** Cuando la propuesta se ve de verdad, se apunta: ese día ya no se propone otro descanso. */
function Apunta({ viaje, fecha }: { viaje: string; fecha: string }) {
  useEffect(() => apuntarCalor(viaje, fecha), [viaje, fecha])
  return null
}

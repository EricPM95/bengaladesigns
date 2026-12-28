import { lineaDeCierre } from '../../../lib/lineaDeCierre'
import { useState, type ReactNode } from 'react'
import { HojaTuEntrada } from './HojaTuEntrada'
import { CarasPequenas } from '../reservas/ReservaEnGrupo'
import { useCarasDeLaParada } from '../../../hooks/useCarasDeLaParada'
import { usePermisosDelViaje } from '../../../hooks/usePermisosDelViaje'
import type { MockStopDetail } from '../../../lib/mockDayDetail'
import { displayStopName, formatDuration } from '../../../lib/format'
import { etiquetaDeHora, nombreSinHora, type HoraDeParada } from '../../../lib/nombreDeParada'
import type { HorarioDeParada } from '../../../lib/horarioDeParada'
import { horarioDeLaTarjeta } from '../../../lib/etiquetaHorario'
import { CERRADO_ESTE_DIA } from '../../../lib/placeHoursOnDate'
import { tagLabel, visibleTags } from '../../../lib/tagColors'
import { etiquetasDeParada } from '../../../lib/etiquetasDeParada'
import { KIND_ICON, stopKindOf } from '../../../lib/stopKind'
import { BreakCard } from './BreakCard'
import { EntradaEdgeTab, useBotonEntrada } from '../reservas/EntradaEdgeTab'
import { OnTheWayCard, TrazoCard, type CardMeta } from './TrazoCards'
import { useEtiquetaBarrio } from '../../ui/EtiquetaBarrio'
import { useRouteStore } from '../../../store/useRouteStore'
import { normaDeParada, useCambiosMarcados } from '../../../store/useCambiosMarcados'

interface StopAccordionProps {
  /** El número de su pin en el mapa (ver stopNumbersOf) — null en lo que no lleva número. */
  number: number | null
  stop: MockStopDetail
  onOpen: () => void
  /** La pestañita naranja de entrada: abre la ficha directamente en su pestaña «Entradas». */
  onOpenEntradas?: () => void
  /** Menú "···" (Cambiar/Quitar/Mover/Cambiar hora) — fuera del botón de abrir para que no lo dispare, ver StopMenu.tsx. */
  menu?: ReactNode
  /** Hora de inicio calculada para esta parada concreta ("09:00") — distinta de `stop.hours` (horario de apertura del lugar). */
  startTime?: string
  /** La ha añadido el viajero: lleva "Añadida por ti". */
  addedByUser?: boolean
  /** Día libre: lo único en rojo es esto ("Hoy cierra" / "Cerrado a esa hora"); undefined = día nuestro. */
  freeDayWarning?: string | null
  /** El número, en el color del día (como su pin): relleno claro y número fuerte. */
  numberColors?: { bg: string; text: string }
  /** Un aviso en rojo de la parada (un día movido a otra fecha: «Hoy cierra»…). */
  tripWarning?: string | null
  /** Su horario ese día (la tarjeta enseña solo «9:00–19:15»; la última entrada va en la ficha), de src/lib/horarioDeParada.ts; null/undefined = sin horario (plazas, fuentes, calles). */
  horario?: HorarioDeParada | null
  /** (10S10, apartado 2) El aviso de horario de la parada, ya calculado con su hora de ahora (src/lib/avisoDeHorario.ts); null/undefined = ninguno. */
  avisoHorario?: string | null
  /** (10S10, apartado 3) La hora de la parada (inicio, puesta de sol, si va detrás de la cena): decide si sale la etiqueta pequeña de la hora que el nombre ya no lleva. */
  horaDeParada?: HoraDeParada
  /** (V63 §11) El sitio no tiene horario y no cierra (plaza, mirador, barrio, pueblo): la tarjeta dice «Abierto siempre». */
  abiertoSiempre?: boolean
  /** (V103k) Con el pase (o con el cobro apagado) sale la línea naranja de cierre; sin él, nunca. */
  conPase?: boolean
  /** (V103k) A qué hora (minutos) se calcula que se llega; null = sin horas en el día. */
  llegadaMin?: number | null
}

/** El motivo corto de "Por fuera", en la línea de la tarjeta. */
const OUTSIDE_SHORT: Record<string, string> = {
  cerrado: CERRADO_ESTE_DIA,
  no_cabe: 'para llegar a todo',
}

/**
 * Una parada del día (diseño "Trazo Itinerario"): la tarjeta única, con la franja del color de su
 * tipo. El mirador del atardecer va en melocotón y lo nocturno en azul noche. "De paso" no lleva
 * tarjeta ni número: una fila discreta con la hora. Al pulsar abre la ficha a pantalla completa
 * (StopDetailSheet). Sin texto descriptivo (decisión del usuario, 2026-09-28): hora, nombre, foto, horario,
 * duración, por dentro / por fuera con su motivo corto, avisos en rojo y etiquetas. El "Por qué aquí" va en la ficha.
 */
export function StopAccordion({ number, stop, onOpen, onOpenEntradas, menu, startTime, addedByUser = false, freeDayWarning, numberColors, tripWarning, horario, avisoHorario, horaDeParada, abiertoSiempre, conPase = false, llegadaMin = null }: StopAccordionProps) {
  const freeDay = freeDayWarning !== undefined
  // La etiqueta de barrio («Trastevere», en lila; Tanda 6y4): la de la zona del lugar en los datos del destino.
  const barrio = useEtiquetaBarrio(useRouteStore((state) => state.route?.destination), stop.name)
  // El botón redondo de la entrada (Tanda 10N4): frambuesa si te falta, verde con ✓ si la tienes. Sin palabras; las etiquetas de la tarjeta le dejan su sitio.
  // (Tanda 10N8 §8b-i) Todo sitio con entradas para comprar lleva su botón, también si se ve por fuera (el Castillo de Sant'Angelo se visita siempre «por fuera» en la ruta y no lo tenía, y se puede reservar).
  // (V130g §5) Una parada «Solo por fuera» conserva su botón (se le pregunta como a las demás): desde él se reserva, se dice «Ya la tengo» o «Quiero entrar».
  const botonEntrada = useBotonEntrada({ ...stop, porFuera: false })
  // (V113x, F) Quien va a esta parada con entrada: solo caras, sin nombres.
  const carasDeQuienVa = useCarasDeLaParada(stop)
  // (V113g) El botón rojo de una entrada que aún no tienes (y que nadie del grupo tiene) abre «Tu entrada»: Reservar · Ya la tengo · Solo lo veré por fuera (o «Quiero entrar»). Con la de alguien del grupo o ya reservada, la ficha de siempre.
  const [hojaEntrada, setHojaEntrada] = useState(false)
  const { puedeEditar } = usePermisosDelViaje()
  // (10N5) Al abrir un aviso de «ha cambiado el viaje», lo que cambió sale marcado: «Movida» o «Nueva».
  const marcaDeCambio = useCambiosMarcados((state) => state.marcas[normaDeParada(stop.name)])
  // Una pausa con nombre (el desayuno romano): se pinta como la comida, sin ficha.
  if (stop.isBreak) return <BreakCard stop={stop} startTime={startTime} menu={menu} onOpen={onOpen} />
  // Lo de paso no es una parada: "Por el camino: …" entre dos paradas, con su foto pequeña y su ficha al tocar
  // (calles, plazas, fuentes, ruinas que se ven desde la acera). Un monumento que ese día no se visita sale
  // "Por fuera" con su motivo (PROMPT_RUTAS_CURADAS B2).
  if (stop.passThrough) {
    return <OnTheWayCard name={displayStopName(stop.name)} onOpen={onOpen} menu={menu} />
  }

  // «Llegada a {sitio}» (Tanda 5): su propia tarjeta, con el texto de llegada (cuánto antes, por qué, dónde se entra) y sin foto.
  if (stop.isArrival) {
    return (
      <TrazoCard
        kind="monumento"
        number={number}
        numberColors={numberColors}
        name={displayStopName(stop.name)}
        sub={stop.arrivalText ?? null}
        meta={stop.durationMinutes > 0 ? [{ icon: 'hour', text: formatDuration(stop.durationMinutes) }] : []}
        noPhoto
        onOpen={onOpen}
        menu={menu}
      />
    )
  }
  const kind = stopKindOf({ name: stop.name, tags: stop.tags, categoryLabel: stop.category, isNightExperience: stop.isNightExperience, isSunset: stop.isSunset, isNightView: stop.isNightView, isFreeWalk: stop.isFreeWalk })
  const variant = kind === 'noche' ? 'night' : kind === 'atardecer' ? 'sunset' : 'normal'

  // La tarjeta, más limpia (PROMPT_UI_REPASO 11): la hora, el nombre, una línea con el horario y el tiempo de visita, y las
  // etiquetas. «Reserva…» va en la ficha (Entradas) y «Por dentro / Por fuera» también (Resumen). En la tarjeta solo se
  // queda lo rojo, cuando hay un problema («Hoy cierra», «Cerrado a esa hora»…).
  const meta: CardMeta[] = []
  // (V63 §11) De los avisos calculados, solo «Cerrado este día» (un dato): «Cerrado a esa hora» y parecidos ya no salen en DÍAS.
  const soloElDato = (texto?: string | null) => (texto === CERRADO_ESTE_DIA ? texto : null)
  // El horario de ese día, en pequeño (Tanda 6z5): «Abre 9:00 – 19:15 · Última entrada 18:15»; cerrado, «Cerrado hoy» en rojo. Plazas, fuentes y
  // calles (sin horario en los datos) no llevan nada. Por fuera solo se dice si está cerrado. (Un paseo libre no tiene horario: es la calle.)
  // La parada que se queda en su día cerrada (no hay otro día en el viaje; Tanda 7, punto 15).
  const cerradoEsteDia = Boolean(stop.closedThisDay)
  // (V103k) Sin pase, ninguna marca de cierre en la tarjeta (el horario se ve como dato). Con pase, la línea naranja: «Cerrado ese día» o «Puede que llegues con el sitio cerrado».
  const cerradaEseDia = cerradoEsteDia || Boolean(horario?.cerrado) || Boolean(soloElDato(tripWarning) || soloElDato(freeDayWarning) || soloElDato(stop.hoursWarning))
  const seVisita = stop.visitMode !== 'fuera' && !stop.isNightExperience && !stop.isFreeWalk && !stop.isFreeTour
  const cierre = conPase && seVisita ? lineaDeCierre(horario, cerradaEseDia, llegadaMin) : null
  // (Tanda 11, punto 4: el mirador que sustituye al Tempietto cerrado no está «cerrado»: es un mirador abierto; sin aviso en rojo.)
  // (V63 §11, Eric 25-nov) Primero el tiempo de visita y, a su lado, el horario de ese día («⏳ 15 min · 🕘 9:00–19:00»; con dos tramos, «7:45–13:30 · 16:30–20:00»); lo que no tiene horario (plazas, miradores, barrios, pueblos), «Abierto siempre»; sin dato, nada.
  // «A esta hora ya ha cerrado», «A esta hora no abre» y «Cerrado a esa hora» ya NO salen en DÍAS (no se recalculaban y liaban): «Cerrado este día» se queda (es un dato).
  if (cerradoEsteDia && !cierre) meta.push({ icon: 'clock', text: CERRADO_ESTE_DIA })
  else if (stop.durationMinutes > 0) meta.push({ icon: 'hour', text: formatDuration(stop.durationMinutes) })
  const muestraHorario = !cerradoEsteDia && !(cierre && horario?.cerrado) && !stop.isNightExperience && !stop.isFreeWalk && stop.outsideKind !== 'al_lado' && (stop.visitMode !== 'fuera' || (Boolean(horario?.cerrado) && !['cerrado', 'ya_cerrado', 'no_abre'].includes(stop.outsideKind ?? '')))
  if (horario && muestraHorario) meta.push({ icon: 'clock', text: horarioDeLaTarjeta(horario, ' · ') ?? horario.texto })
  else if (!horario && abiertoSiempre && muestraHorario) meta.push({ icon: 'clock', text: 'Abierto siempre', bien: true })
  // (V103k) Sin la línea naranja (sin pase), un sitio cerrado ese día lo sigue diciendo como dato, en gris y una sola vez, aunque solo lo sepa el aviso del motor.
  if (cerradaEseDia && !cierre && seVisita && !meta.some((item) => item.text === CERRADO_ESTE_DIA)) meta.push({ icon: 'clock', text: CERRADO_ESTE_DIA })
  // Por fuera porque cierra: el motivo, en rojo (si cierra ese día ya lo dice «Cerrado hoy», una sola vez). (Por falta de tiempo no es un problema: va en la ficha.)
  if (stop.visitMode === 'fuera' && !cerradoEsteDia) {
    const closed = stop.outsideKind === 'cerrado'
    // (Tanda 11, punto 4: UN solo aviso que dice por qué —«Hoy está cerrado: lo ves por fuera», «A esta hora ya ha cerrado»…—; la línea del horario no repite el cierre.)
    const short = stop.outsideKind === 'cerrado' && stop.outsideReason ? stop.outsideReason : (OUTSIDE_SHORT[stop.outsideKind ?? ''] ?? null)
    if (closed && short) meta.push({ text: short, warn: true })
  }
  // (V38B) Por fuera porque el viaje ya lo lleva por dentro otro día: la tarjeta lo dice claro («Por fuera · ya lo ves por dentro el día 2»), sin rojo (no es un problema).
  if (stop.visitMode === 'fuera' && !cerradoEsteDia && /^ya lo ves por dentro el día \d+/i.test(stop.outsideReason ?? '')) meta.push({ text: `Por fuera · ${stop.outsideReason}` })
  // De temporada: puede que aún no haya abierto.
  if (!freeDay && stop.seasonNotice) meta.push({ text: stop.seasonNotice, warn: true })
  // «Añadida por ti», fuera de la tarjeta (PROMPT_UI_REPASO_2, 5).
  void addedByUser

  // Ronda 7, Issue A: la categoría genérica solo cuando no hay tags curados reales.
  // (Sin «Opcional» ni los niveles del motor — PARA_CODE_UI_DIAS, 2. «Paseo libre» sí: es una etiqueta para el viajero, decidida el 1-oct.)
  const shownTags = visibleTags(etiquetasDeParada(stop.name, stop.tags))
  const tags: { label: string; kind: typeof kind; green?: boolean; ojo?: boolean }[] = stop.isFreeWalk
    ? [{ label: 'Paseo libre', kind }]
    : shownTags.length > 0
      ? shownTags.slice(0, 2).map((tag) => ({ label: tagLabel(tag), kind: stopKindOf({ name: '', tags: [tag] }) }))
      : stop.category
        ? [{ label: stop.category, kind }]
        : []
  // Las etiquetas solo dicen qué es el sitio (Plaza, Iglesia, Mercadillo de Navidad…); «Revisita» se queda y «Por tu
  // experiencia» ya no sale en ninguna parada (PARA_CODE_NAVONA 2).
  // «Opcional» (PROMPT_QUITAR_RITMOS): hay una sola ruta y el viajero la aligera quitando paradas; estas son las primeras.
  // Junto a un imprescindible y cerrado a esa hora: se ve por fuera, con su etiqueta y sin el aviso en rojo (paso 5.4).
  if (stop.visitMode === 'fuera' && stop.outsideKind === 'al_lado' && !stop.porFuera) tags.push({ label: 'Por fuera', kind })
  // (V113g) «Por fuera» con su ojo: el viajero ha decidido verla sin entrar (desde RESERVAS o desde aquí; es la misma marca).
  if (stop.porFuera) tags.push({ label: 'Por fuera', kind, ojo: true })
  // Una entrada reservada: las dos marcas (PARA_CODE_RESERVAS, 6).
  // (Nunca en una nocturna: ver de noche lo que viste de día no es repetir. PARA_CODE_TARDE_VATICANO, 4.)
  if (stop.isRevisit && !stop.isNightExperience) tags.push({ label: 'Revisita', kind })
  // (10S10, apartado 3) La hora que el nombre ya no lleva («Sin gente a primera hora», «Iluminado», «Al atardecer»): solo si la hora de la parada lo cumple; se quita sola si se mueve.
  const etiquetaHora = horaDeParada ? etiquetaDeHora(nombreSinHora(stop.nightViewTitle ?? stop.name).marca, horaDeParada) : null
  if (etiquetaHora) tags.unshift({ label: etiquetaHora, kind })
  if (marcaDeCambio) tags.unshift({ label: marcaDeCambio === 'nueva' ? 'Nueva' : 'Movida', kind, green: marcaDeCambio === 'nueva' })

  return (
    <>
    <TrazoCard
      kind={kind}
      variant={variant}
      number={number}
      numberColors={numberColors}
      // Tanda 6b: sin hora por parada; solo la fija (reserva, turno, Free Tour). La franja lleva su hora en la cabecera.
      name={displayStopName(stop.nightViewTitle ?? stop.name)}
      aviso={avisoHorario}
      cierre={cierre}
      meta={meta}
      caras={carasDeQuienVa.length > 0 ? <CarasPequenas gente={carasDeQuienVa} /> : null}
      tags={tags}
      barrio={stop.isFreeTour ? null : barrio}
      edgeTab={<EntradaEdgeTab estado={botonEntrada} onOpenEntradas={botonEntrada?.estado === 'falta' && botonEntrada.cuantos === 0 ? () => setHojaEntrada(true) : (onOpenEntradas ?? onOpen)} />}
      conBotonEntrada={botonEntrada != null}
      photoUrl={stop.photoUrl}
      // (Tanda 6f: sin foto —ni propia ni de su barrio— la tarjeta va sin recuadro de foto, nunca con el recuadro vacío.)
      noPhoto={!stop.photoUrl}
      iconPath={stop.isFreeTour || stop.isFreeWalk ? KIND_ICON.free : undefined}
      onOpen={onOpen}
      menu={menu}
    />
    {/* Fuera de la tarjeta: los toques de la hoja no llegan a la tarjeta que abre la ficha. */}
    {hojaEntrada && <HojaTuEntrada stop={stop} puedeEditar={puedeEditar} onReservar={onOpenEntradas ?? onOpen} onCerrar={() => setHojaEntrada(false)} />}
    </>
  )
}

import { useEffect, useState } from 'react'
import type { DayPlan } from '../../../../lib/types'
import { contraer, elSitio } from '../../../../lib/articulos'
import { conSuEntradaReservada } from '../../../../lib/bookings'
import { huecoDeAhora, planearEnHueco } from '../../../../lib/descanso'
import { useDestinationExcursions } from '../../../../lib/destinationExcursions'
import { displayStopName } from '../../../../lib/format'
import { stopDeCandidato, type Propuesta } from '../../../../lib/hoyCambiarPlan'
import { aplicarPropuesta } from '../../../../lib/hoyCambiarPlanAplicar'
import { apuntarGanchos, elegirVariante, ganchoLibre, nombrar, RETO_A_PUNTO } from '../../../../lib/textosCompanero'
import { useVoz } from '../../../../lib/useVoz'
import { useRouteStore } from '../../../../store/useRouteStore'
import { AvisoDelCompanero } from './AvisosHoy'
import { HojaPropuesta, useContexto } from './CambiarPlan'
import { AlbumDeColeccion, TarjetaDeReto } from './RetoDelDia'
import { cerrarRetoAPunto, useRetoAPunto, type ArgsRetoAPunto, type RetoAPunto as Punto } from './useRetoAPunto'

/**
 * (V94a, guía §3.10) El reto «a punto», arriba, en la zona de avisos: la misma tarjeta del Reto del día, con la frase del compañero, su cruz y [Añadir a hoy] (claro).
 * [Añadir a hoy] lo pone como lo siguiente; si mueve el día más de 15 min, antes la propuesta («Así queda tu tarde»). Un sitio que ya está hoy en la ruta no lleva botón.
 */
export function RetoAPuntoArriba({ day, llegadoA, ...a }: ArgsRetoAPunto & { day: DayPlan; llegadoA: string | null }) {
  const { punto } = useRetoAPunto(a)
  const [propuesta, setPropuesta] = useState<Propuesta | null>(null)
  const [album, setAlbum] = useState(false)
  return (
    <>
      {punto && (
        <AvisoDelCompanero id="reto-a-punto" tipo="reto" viaje={a.route.id} dateIso={a.dateIso}>
          <Tarjeta punto={punto} day={day} llegadoA={llegadoA} a={a} onProponer={setPropuesta} onAbrir={() => setAlbum(true)} />
        </AvisoDelCompanero>
      )}
      {album && punto && <AlbumDeColeccion reto={punto.reto} ciudad={a.route.destination} onCerrar={() => setAlbum(false)} />}
      {propuesta && <HojaPropuesta titulo={a.ahoraMin >= 14 * 60 ? 'Así queda tu tarde' : 'Así queda tu día'} propuestas={[propuesta]} indice={0} onOtra={() => undefined} onAplicar={(p) => { aplicarPropuesta(a.route.id, a.dateIso, p); setPropuesta(null) }} onCerrar={() => setPropuesta(null)} />}
    </>
  )
}

function Tarjeta({ punto, day, llegadoA, a, onProponer, onAbrir }: { punto: Punto; day: DayPlan; llegadoA: string | null; a: ArgsRetoAPunto; onProponer: (p: Propuesta) => void; onAbrir: () => void }) {
  const voz = useVoz()
  const ctx = useContexto(a.route, a.enCoche)
  const ganchos = useDestinationExcursions(a.route.destination).ganchos
  const momento = `reto:${a.dateIso}`
  const gancho = ganchoLibre(a.route.id, momento, punto.lugar.name, ganchos[punto.lugar.name])
  useEffect(() => {
    if (gancho) apuntarGanchos(a.route.id, momento, [punto.lugar.name])
  }, [a.route.id, momento, gancho, punto.lugar.name])
  const sitio = nombrar(elSitio(displayStopName(punto.sitio.nombre)), gancho)
  const frase = contraer(elegirVariante(a.route.id, momento, RETO_A_PUNTO.frases(voz, punto.reto.nombre, sitio, punto.min, punto.lugar.duration_min)).texto)
  const anadir = () => {
    const l = punto.lugar
    const stop = stopDeCandidato({ nombre: l.name, coordinates: l.coordinates, duracionMin: l.duration_min ?? 45, metros: 0, logro: true, lugar: l as { photoUrl?: string; category_label?: string } })
    const plan = planearEnHueco({ route: a.route, day, indice: huecoDeAhora(day, llegadoA), stop: conSuEntradaReservada(a.route, useRouteStore.getState().reservations, { ...stop, addedByUser: true }), ctx, ahoraMin: a.ahoraMin })
    const p = { ...plan.propuesta, avisoTexto: `${displayStopName(l.name)}, en tu día` }
    if (plan.preguntar) onProponer(p)
    else aplicarPropuesta(a.route.id, a.dateIso, p)
  }
  return (
    <div data-hoy-reto-a-punto={punto.reto.coleccion} className="flex flex-none flex-col">
      <TarjetaDeReto reto={punto.reto} ancho="completa" onAbrir={onAbrir} frase={frase} textoBoton={RETO_A_PUNTO.anadir} onAnadir={punto.sitio.estado === 'hoy' ? undefined : anadir} onCerrar={() => cerrarRetoAPunto(a.route.id, a.dateIso)} />
    </div>
  )
}

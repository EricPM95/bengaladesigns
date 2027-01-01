import { useEffect } from 'react'
import { usePaseParaDocumentos, usePasePintableEnHoy } from '../../../lib/pago'
import { claveDeLeg } from '../../../lib/vuelosDelGrupo'
import { usePorRevisar, usePorRevisarVivas } from '../../../store/usePorRevisar'
import { useDocumentosDeEntrada } from '../../../store/useDocumentosDeEntrada'
import { useRouteStore } from '../../../store/useRouteStore'
import { useSyncStore } from '../../../store/useSyncStore'
import { useViajeCompartido } from '../../../store/useViajeCompartido'
import { HojaDeQuienEsEste } from './CodigosSueltos'
import { HojaPapelNoCuadra } from './HojaPapelNoCuadra'

const claveSinPase = (trip: string) => `trazo:sinpase:v1:${trip}`

/**
 * (V133f §1) Vive en toda la ruta y no pinta nada salvo la pregunta que se toca en la campana.
 * Solo relee cuando este móvil ha visto el viaje SIN pase y ahora lo tiene (pase o día de prueba): así lo ya leído al subirlo no se vuelve a leer.
 */
export function RelecturaConElPase() {
  const trip = useSyncStore((s) => s.activeTripId)
  const pase = usePaseParaDocumentos()
  const prueba = usePasePintableEnHoy()
  const docsTrip = useDocumentosDeEntrada((s) => s.tripId)
  const hayDocs = useDocumentosDeEntrada((s) => s.docs.length > 0)
  const cuantaGente = useViajeCompartido((s) => s.gente.length)
  const abre = pase === 'con' || prueba === 'con'

  useEffect(() => {
    if (!trip) return
    usePorRevisar.getState().cargar(trip)
    if (pase === 'sin') window.localStorage.setItem(claveSinPase(trip), '1')
    if (!abre) return
    if (!window.localStorage.getItem(claveSinPase(trip)) || docsTrip !== trip || !hayDocs || cuantaGente === 0) return
    void import('../../../lib/releerAhora').then((m) => m.releerConElPase(trip))
  }, [trip, pase, abre, docsTrip, hayDocs, cuantaGente])

  return <Pregunta />
}

function Pregunta() {
  const abierta = usePorRevisar((s) => s.abierta)
  const cosa = usePorRevisarVivas().find((c) => c.id === abierta) ?? null
  const docs = useDocumentosDeEntrada((s) => s.docs)
  const gente = useViajeCompartido((s) => s.gente)
  if (!cosa) return null
  const cerrar = () => usePorRevisar.getState().abrir(null)
  if (cosa.clase === 'no_cuadra') {
    return <HojaPapelNoCuadra datos="relectura" titulo={cosa.titulo ?? 'Este papel no cuadra'} gris={cosa.texto} principal={{ texto: 'Entendido', onClick: () => usePorRevisar.getState().resolver(cosa.id) }} onClose={cerrar} />
  }
  const fila = docs.find((d) => d.tipo === cosa.tipo && d.refId === `suelto:${cosa.refId}` && d.clave === cosa.clave)
  if (!fila?.codigo) return null
  const transporte = ['vuelo', 'tren', 'bus', 'ferry'].includes(cosa.tipo)
  const suya = (id: string) => docs.find((d) => d.tipo === fila.tipo && d.refId === cosa.refId && d.clave === id)
  const guardar = (personaId: string) => {
    const trip = useSyncStore.getState().activeTripId
    if (!trip) return cerrar()
    const previo = suya(personaId)
    const docsStore = useDocumentosDeEntrada.getState()
    // La que ya tenía esa persona se queda sin dueño (como en «¿De quién es?»).
    if (previo?.codigo) docsStore.poner(trip, { tipo: fila.tipo, refId: fila.refId, clave: `${fila.clave}:de:${personaId}`, subidoPor: previo.subidoPor, para: [], nombre: null, localizador: null, personas: null, codigo: previo.codigo })
    docsStore.poner(trip, { tipo: fila.tipo, refId: cosa.refId, clave: personaId, subidoPor: previo?.subidoPor ?? fila.subidoPor, para: previo?.para ?? [], nombre: previo?.nombre ?? null, localizador: previo?.localizador ?? fila.localizador, personas: previo?.personas ?? null, codigo: fila.codigo, datos: previo?.datos })
    docsStore.quitar(trip, fila)
    sumarALaReserva(cosa.tipo, cosa.refId, personaId)
    usePorRevisar.getState().resolver(cosa.id)
  }
  return (
    <HojaDeQuienEsEste
      codigo={fila.codigo}
      que={transporte ? 'billete' : 'entrada'}
      gente={gente}
      duenoId={null}
      nombreLeido={fila.nombre}
      tiene={(id) => Boolean(suya(id)?.codigo)}
      titulo={useRouteStore.getState().reservations.find((r) => r.refId === cosa.refId || r.id === cosa.refId)?.name ?? (cosa.refId === 'departure' ? 'La vuelta' : 'La ida')}
      onGuardar={(id) => guardar(id)}
      onClose={cerrar}
    />
  )
}

/** Quien recibe su billete o entrada va en esa reserva. */
function sumarALaReserva(tipo: string, refId: string, personaId: string) {
  const s = useRouteStore.getState()
  if (['vuelo', 'tren', 'bus', 'ferry'].includes(tipo) && (refId === 'arrival' || refId === 'departure')) {
    const clave = claveDeLeg(refId)
    const lista = s.route?.cuentasEntre?.[clave]
    if (lista && !lista.includes(personaId)) s.setCuentasEntre(clave, [...lista, personaId])
    s.setQuienVaEn(clave, { [personaId]: new Date().toISOString() })
    return
  }
  useRouteStore.setState((x) => ({ reservations: x.reservations.map((r) => ((r.refId === refId || r.id === refId) && r.paraQuien && !r.paraQuien.includes(personaId) ? { ...r, paraQuien: [...r.paraQuien, personaId] } : r)) }))
}

import { D_QR } from '../reservas/BotonesDeReserva'
import { useRef, useState } from 'react'
import type { Route } from '../../../lib/types'
import type { MitadDelViaje } from '../../../lib/escalasYUnion'
import { subirTarjetaDeEscala, useTarjetasDelVuelo } from '../../../hooks/useTarjetasDelVuelo'
import { useBilletesDeExcursiones } from '../../../hooks/useBilleteExcursion'
import { diaEntero } from '../../../lib/billete'
import { estadoDelPaseParaDocumentos } from '../../../lib/pago'
import { abrirAvisoPase } from '../../../lib/avisoPase'
import { HojaOpciones, ICONOS_OPCION, OpcionTarjeta } from '../../ui/HojaOpciones'
import { CodigoPantallaCompleta } from '../reservas/TarjetaBillete'
import { AnadirDocumentoDeHoy } from '../reservas/FlujoDelBillete'
import { claveDocumentoDeMedio } from '../reservas/BotonesDeReserva'
import { useEsLaReserva } from '../reservas/EsLaReserva'

const QR = D_QR

/**
 * (V105b) «Tus tarjetas de embarque»: una fila por vuelo (la hoja de MENÚ de siempre, `HojaOpciones`). La que está guardada se abre en grande; la que falta se añade aquí mismo, por el camino de siempre
 * (el vuelo de siempre, como en HOY; una escala, con su foto o PDF). Sin pase, añadir enseña el pase.
 */
export function HojaTarjetasDelVuelo({ route, kind, destino, dia, onCerrar }: { route: Route; kind: MitadDelViaje; destino: string; /** La fecha ISO de ese día, para la tarjeta en grande. */ dia: string | null; onCerrar: () => void }) {
  const { tarjetas } = useTarjetasDelVuelo(route, kind, destino)
  const excursiones = useBilletesDeExcursiones()
  const archivo = useRef<HTMLInputElement>(null)
  const claveElegida = useRef<string | null>(null)
  const [ampliada, setAmpliada] = useState<number | null>(null)
  const [vezAnadir, setVezAnadir] = useState(0)
  const [leyendo, setLeyendo] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const reserva = useEsLaReserva(kind)
  const anadir = (clave: string | null) => {
    if (!clave) return setVezAnadir((v) => v + 1)
    if (estadoDelPaseParaDocumentos() === 'sin') return abrirAvisoPase(claveDocumentoDeMedio('avion'), { destino: route.destination })
    claveElegida.current = clave
    archivo.current?.click()
  }
  const alElegir = async (fichero: File | undefined) => {
    const clave = claveElegida.current
    if (!fichero || !clave) return
    setLeyendo(clave)
    setError(null)
    // (V126b §1) La reserva no es la tarjeta de este vuelo.
    const { leerTarjetaEnElMovil } = await import('../../../lib/billeteLeer')
    const r = await leerTarjetaEnElMovil(fichero)
    if (r && reserva.parar(fichero, r.conCodigo ? r.codigo.texto : null)) {
      setLeyendo(null)
      if (archivo.current) archivo.current.value = ''
      return
    }
    const rango = route.answers.dateRange
    setError(await subirTarjetaDeEscala(fichero, clave, { anio: rango ? Number(rango.start.slice(0, 4)) : undefined, tripId: excursiones.tripId, yoId: excursiones.yoId }))
    setLeyendo(null)
    if (archivo.current) archivo.current.value = ''
  }
  const abierta = ampliada == null ? null : tarjetas[ampliada]
  return (
    <>
      {reserva.nodos}
      <HojaOpciones etiqueta={kind === 'arrival' ? 'Ida' : 'Vuelta'} titulo="Tus tarjetas de embarque" onCerrar={onCerrar} datos="tarjetas-del-vuelo" z={94}>
        <input ref={archivo} type="file" accept="application/pdf,image/*" hidden data-tarjetas-archivo onChange={(e) => void alElegir(e.target.files?.[0])} />
        {tarjetas.map((t, i) => {
          const horas = [t.vuelo.salida, t.vuelo.llegada].map((h) => h ?? '--:--').join(' – ')
          const estado = leyendo && leyendo === t.claveDeEscala ? 'Leyendo tu billete…' : t.codigo ? 'Guardada' : 'Añádela'
          return <OpcionTarjeta key={t.vuelo.clave} icono={t.codigo ? QR : ICONOS_OPCION.mas} titulo={t.titulo} linea={`${horas} · ${estado}`} flecha onClick={() => (t.codigo ? setAmpliada(i) : anadir(t.claveDeEscala))} datos={`tarjeta-vuelo-${i}`} atributos={{ 'data-tarjeta-guardada': t.codigo ? '1' : '0' }} />
        })}
        {error && (
          <span role="status" data-tarjetas-error className="block text-center text-[12.5px] leading-snug text-accent-red">
            {error}
          </span>
        )}
      </HojaOpciones>
      {vezAnadir > 0 && <AnadirDocumentoDeHoy key={vezAnadir} route={route} kind={kind} mode="avion" />}
      {abierta?.codigo && <CodigoPantallaCompleta codigo={abierta.codigo} titulo={abierta.titulo} cuando={[diaEntero(dia), abierta.vuelo.salida].filter(Boolean).join(' · ')} pie={[abierta.vuelo.compania, abierta.vuelo.codigo].filter(Boolean).join(' ')} onClose={() => setAmpliada(null)} />}
    </>
  )
}

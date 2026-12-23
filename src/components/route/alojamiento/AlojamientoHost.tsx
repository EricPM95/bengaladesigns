import { useEffect } from 'react'
import { useRouteStore } from '../../../store/useRouteStore'
import { quitarConDeshacer } from '../../../store/useAddFlowStore'
import { useAlojamientoUi } from '../../../store/useAlojamientoUi'
import { useDestinationExcursions } from '../../../lib/destinationExcursions'
import { estanciasDelViaje } from '../../../lib/tuAlojamiento'
import { alojamientosDelViaje, esClaveExtra, fechasDelHotel, lugarDelHotel, nuevaClaveExtra } from '../../../lib/alojamientosDelViaje'
import { quitarAlojamiento } from '../../../lib/quitarAlojamiento'
import { PantallaAlojamiento } from './PantallaAlojamiento'
import { HojaTuAlojamiento } from './HojaTuAlojamiento'
import { useAddFlowStore } from '../../../store/useAddFlowStore'
import { usePermisosDelViaje } from '../../../hooks/usePermisosDelViaje'
import { alCambiarElVuelo } from '../../../lib/adaptarVuelos'
import { revisarLaZonaDelAlojamiento } from '../../../lib/zonaDelAlojamiento'
import { HojaZonaDelAlojamiento } from './HojaZonaDelAlojamiento'
import { useBilleteStore } from '../../../store/useBilleteStore'
import { useSyncStore } from '../../../store/useSyncStore'

/**
 * Lo que abren todos los botones de alojamiento de la app (Tanda 6z): la pantalla del mapa y la hoja «Tu alojamiento». Se monta una sola vez con la ruta; quien quiere abrirlas lo pide
 * a `useAlojamientoUi` (RESERVAS, el «Hoteles» de EXPLORAR, el primer día de cada destino…). Al guardar o eliminar, las dos se cierran.
 */
export function AlojamientoHost() {
  const route = useRouteStore((state) => state.route)
  const selections = useRouteStore((state) => state.accommodationSelections)
  const setHotel = useRouteStore((state) => state.setAccommodationHotel)
  const setZona = useRouteStore((state) => state.setAccommodationZone)
  const setDireccion = useRouteStore((state) => state.setAccommodationAddress)
  const setPunto = useRouteStore((state) => state.setAccommodationPoint)
  const setCuentasEntre = useRouteStore((state) => state.setCuentasEntre)
  const setPagadoPorDe = useRouteStore((state) => state.setPagadoPorDe)
  const mapa = useAlojamientoUi((state) => state.mapa)
  const hoja = useAlojamientoUi((state) => state.hoja)
  const cerrarMapa = useAlojamientoUi((state) => state.cerrarMapa)
  const cerrarHoja = useAlojamientoUi((state) => state.cerrarHoja)
  const abrirTuAlojamiento = useAlojamientoUi((state) => state.abrirTuAlojamiento)
  const info = useDestinationExcursions(route?.destination)
  const tripId = useSyncStore((state) => state.activeTripId)
  const { esAdmin, nombreAdmin } = usePermisosDelViaje()
  // Tanda 10N3 §2.7: guardar el alojamiento es solo del administrador. Quien mira (puede editar o solo recomienda) busca en el mapa y ya: no hay «mandarle la idea». Si algún botón le abre la hoja, se cierra con la línea de siempre.
  useEffect(() => {
    if (esAdmin || !hoja) return
    cerrarHoja()
    useAddFlowStore.setState({ toast: { message: `Esto lo cambia ${nombreAdmin || 'el dueño del viaje'}`, previous: null, id: Date.now() } })
  }, [esAdmin, hoja, cerrarHoja, nombreAdmin])
  // (V64 §6) La hoja «Tu alojamiento está en Monti» vive aquí: la abre quien guarda la dirección (esta hoja, el mapa de RESERVAS o la reserva leída) con `revisarLaZonaDelAlojamiento`.
  if (!route || (!mapa && !hoja)) return <HojaZonaDelAlojamiento />

  const estancias = estanciasDelViaje(route)
  // (V109b) Un alojamiento que no es el primero (`extra:<id>`) no tiene estancia propia: toma la ciudad del viaje.
  const estanciaDe = (segmentDayId: string | null) => (segmentDayId && esClaveExtra(segmentDayId) ? { segmentDayId, city: estancias[0]?.city ?? route.days[0]?.city ?? route.destination, noches: 0 } : (estancias.find((estancia) => estancia.segmentDayId === segmentDayId) ?? estancias[0] ?? null))
  const ciudadMapa = estanciaDe(mapa?.segmentDayId ?? null)?.city ?? route.days[0]?.city ?? route.destination
  const estanciaHoja = hoja ? estanciaDe(hoja.segmentDayId) : null
  const rangoViaje = route.answers.dateRange ?? null
  const esExtraHoja = Boolean(estanciaHoja && esClaveExtra(estanciaHoja.segmentDayId))
  const hotelDeLaHoja = estanciaHoja ? (selections[estanciaHoja.segmentDayId] ?? null) : null
  const lugarHoja = estanciaHoja ? lugarDelHotel(route, estanciaHoja.segmentDayId, hotelDeLaHoja) : null
  const nochesHoja = hoja?.nuevo ?? (hotelDeLaHoja ? fechasDelHotel(hotelDeLaHoja, rangoViaje) : { entrada: rangoViaje?.start ?? null, salida: rangoViaje?.end ?? null })
  const otrasNoches = alojamientosDelViaje(route, selections)
    .filter((a) => estanciaHoja && a.clave !== estanciaHoja.segmentDayId)
    .flatMap((a) => a.nochesIso)

  return (
    <>
      {mapa && <PantallaAlojamiento route={route} ciudad={ciudadMapa} mapa={info.mapaAlojamiento} onTengo={esAdmin ? () => abrirTuAlojamiento(mapa.segmentDayId) : undefined} onClose={cerrarMapa} />}
      {hoja && estanciaHoja && (
        <HojaTuAlojamiento
          key={estanciaHoja.segmentDayId}
          ciudad={estanciaHoja.city}
          noches={estanciaHoja.noches}
          actual={selections[estanciaHoja.segmentDayId] ?? null}
          zonas={info.zonasAlojamiento}
          zonaActual={route.accommodationZone ?? null}
          direccionActual={lugarHoja?.direccion ?? null}
          puntoActual={lugarHoja?.punto ?? null}
          conMapa
          localizadorActual={useBilleteStore.getState().tripId === tripId ? (useBilleteStore.getState().datos.alojamientos?.[estanciaHoja.segmentDayId]?.localizador ?? null) : null}
          abrirMasDatos={Boolean(hoja.masDatos)}
          leida={hoja.leida ?? null}
          esExtra={esExtraHoja}
          conNoches={Boolean(rangoViaje?.start && rangoViaje.end)}
          estanciaInicial={nochesHoja}
          rangoDelViaje={rangoViaje}
          otrasNoches={otrasNoches}
          para={route.cuentasEntre?.[`aloj-${estanciaHoja.segmentDayId}`] ?? null}
          pagado={route.pagadoPorDe?.[`aloj-${estanciaHoja.segmentDayId}`] ?? null}
          textoGuardar="Guardar el alojamiento"
          onGuardar={(hotelPuesto, d, siguiente) => {
            const seg = estanciaHoja.segmentDayId
            // (V114d) El nº de reserva de «Más datos» es PRIVADO de quien lo escribe (en su móvil, no en el viaje compartido).
            if (d.localizador !== undefined) useBilleteStore.getState().ponerAlojamiento(tripId, seg, d.localizador)
            // (V110b) [+ Otro hotel]: tras guardar este, se abre la ficha del siguiente con las noches que faltan. Sin ventana extra al guardar.
            const luego = () => {
              if (siguiente) abrirTuAlojamiento(nuevaClaveExtra(), siguiente)
            }
            // (10N10) Sin nombre pero con precio: el alojamiento lleva el nombre de la zona, para no perder el precio.
            const nombreDeZona = info.zonasAlojamiento.find((z) => z.id === d.zona)?.nombre
            const hotel = hotelPuesto ?? (d.precio && nombreDeZona ? { name: nombreDeZona, precio: d.precio } : null)
            // (V109b) El punto y la dirección de un alojamiento que no es el primero viajan dentro de él (`lugar`); los del primero, en el viaje, como siempre.
            if (esClaveExtra(seg)) {
              const punto = d.punto !== undefined ? d.punto : (lugarHoja?.punto ?? null)
              const lugar = punto ? { lat: punto.lat, lng: punto.lng, direccion: (d.direccion ?? punto.direccion).slice(0, 160) } : d.direccion ? { lat: 0, lng: 0, direccion: d.direccion.slice(0, 160) } : null
              setHotel(seg, hotel ? { ...hotel, lugar } : null)
              if (!d.solo) {
                setCuentasEntre(`aloj-${seg}`, d.para.length === d.todos.length ? null : d.para)
                setPagadoPorDe(`aloj-${seg}`, d.pagado)
              }
              cerrarHoja()
              cerrarMapa()
              luego()
              return
            }
            setHotel(seg, hotel)
            // (10N11) La dirección del hotel se guarda con el viaje (solo con pase): la leen «Cómo llegar a tu alojamiento» en RESERVAS, DÍAS y HOY.
            if (d.direccion !== (route.accommodationAddress ?? null)) setDireccion(d.direccion)
            // (V45) El punto del mapa viaja dentro del viaje (sin consulta nueva). Solo si el viajero lo ha tocado.
            if (d.punto !== undefined) setPunto(d.punto)
            // (V64 §6) ¿La dirección guardada cae en otra zona que la elegida? (La zona que acaba de elegir en esta misma hoja manda: si la cambió, `route` aún trae la de antes.)
            if (d.direccion && d.direccion !== (route.accommodationAddress ?? null) && !(d.zona && d.zona !== (route.accommodationZone ?? null))) void revisarLaZonaDelAlojamiento({ direccion: d.direccion, punto: d.punto ?? route.accommodationPoint ?? null })
            if (d.zona !== (route.accommodationZone ?? null) && d.zona) {
              setZona(d.zona)
              void alCambiarElVuelo({ que: 'zona', mitad: null })
            }
            if (!d.solo) {
              const lista = d.para.length === d.todos.length ? null : d.para
              setCuentasEntre(`aloj-${seg}`, lista)
              setPagadoPorDe(`aloj-${seg}`, d.pagado)
            }
            cerrarHoja()
            cerrarMapa()
            luego()
          }}
          onEliminar={() => {
            if (!esAdmin) {
              cerrarHoja()
              return
            }
            quitarConDeshacer('Alojamiento quitado del viaje', () => quitarAlojamiento(estanciaHoja.segmentDayId))
            cerrarHoja()
          }}
          onClose={cerrarHoja}
        />
      )}
      <HojaZonaDelAlojamiento />
    </>
  )
}

import { avisarFallo } from '../../../lib/avisoDeFallo'
import type { Importe } from '../../../lib/dinero'
import { avisarDeOtro } from '../reservas/VuelosDelGrupo'
import { esOtroNombre } from '../../../lib/reservaEnGrupo'
import { comoSeCompro, compradoJunto } from '../../../lib/mismaReserva'
import { useEffect, useState } from 'react'
import { reservaVacia } from '../../../lib/reservaAlojamiento'
import { TEXTO_SIN_PERMISO } from '../../../lib/sinPermiso'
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
import { useViajeCompartido, nombreDe } from '../../../store/useViajeCompartido'
import { useDocumentosDeEntrada } from '../../../store/useDocumentosDeEntrada'
import { alGuardarQuienSeAloja, claveDeAlojamiento, datosDeAlojamiento, laQueSeAcorta, quienesVan, REF_HOTEL_PROPIO } from '../../../lib/reservaCompartida'
import { precioSuyo } from '../../../lib/vuelosDelGrupo'
import { precioDeAlojamiento } from '../../../lib/tuAlojamiento'
import { filaDeReserva, HojaAcortarHost, ponerFilaDeReserva, useAcortar } from '../reservas/CompartidoAlojCoche'
import { avisarVuelo, HojaLoPagasteTu } from '../reservas/VuelosDelGrupo'
import { precioEnVista } from '../../../lib/moneda'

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
  const { esAdmin, puedeEditar } = usePermisosDelViaje()
  const gente = useViajeCompartido((s) => s.gente)
  const docs = useDocumentosDeEntrada((s) => (s.tripId === tripId ? s.docs : null)) ?? []
  const yoId = gente.find((p) => p.esYo)?.id ?? null
  // (V120d, caso 4) «¿Lo pagaste tú?»: quien se marca ahora y ya había puesto lo que le costó.
  const [porPagar, setPorPagar] = useState<{ ref: string; id: string } | null>(null)
  const idsDe = (ref: string) => quienesVan(route, claveDeAlojamiento(ref), gente.map((p) => p.id), (id) => datosDeAlojamiento(docs, ref, id))
  // (V120d §2) Quien no puede cambiar el viaje pone SU alojamiento (en su fila), salvo que quiera cambiar uno en el que ya está.
  const seg0 = hoja?.segmentDayId ?? route?.days[0]?.id ?? ''
  // (V120b) Quien tiene «Puede editar» cambia el alojamiento del viaje como el administrador; quien solo recomienda, únicamente el suyo.
  const propio = !esAdmin && Boolean(hoja) && (seg0 === REF_HOTEL_PROPIO || (!puedeEditar && !(yoId && selections[seg0] && idsDe(seg0).includes(yoId))))
  // Cambiar el alojamiento del viaje es del administrador y de «Puede editar» (V120b). Si algún botón le abre a otra persona la hoja de un hotel en el que está, se cierra con la línea de siempre.
  useEffect(() => {
    if (puedeEditar || propio || !hoja) return
    cerrarHoja()
    useAddFlowStore.setState({ toast: { message: TEXTO_SIN_PERMISO, previous: null, id: Date.now() } })
  }, [puedeEditar, propio, hoja, cerrarHoja])
  // (V64 §6) La hoja «Tu alojamiento está en Monti» vive aquí: la abre quien guarda la dirección (esta hoja, el mapa de RESERVAS o la reserva leída) con `revisarLaZonaDelAlojamiento`.
  const personaPorPagar = porPagar ? gente.find((p) => p.id === porPagar.id) : undefined
  const precioPorPagar = porPagar ? filaDeReserva('alojamiento', porPagar.ref, porPagar.id)?.datos?.precio : null
  const siempre = (
    <>
      <HojaZonaDelAlojamiento />
      <HojaAcortarHost />
      {porPagar && precioPorPagar && (
        <HojaLoPagasteTu
          cosa="alojamiento"
          persona={personaPorPagar}
          precio={precioPorPagar}
          onClose={() => setPorPagar(null)}
          onNo={() => setPorPagar(null)}
          onSi={() => {
            const { ref, id } = porPagar
            const en = new Date().toISOString()
            useRouteStore.getState().setQuienVaEn(claveDeAlojamiento(ref), { [id]: en })
            const deshacer = ponerFilaDeReserva('alojamiento', ref, id, { respuesta: { va: true, en }, pagadoPor: yoId ? [yoId] : null, para: [id], sumado: precioDeAlojamiento(useRouteStore.getState().accommodationSelections[ref]) ? { por: yoId, en } : null })
            avisarVuelo(`Sumados los ${precioEnVista(precioPorPagar)} de ${(nombreDe(personaPorPagar) || 'Alguien').toUpperCase()}`, deshacer)
            setPorPagar(null)
          }}
        />
      )}
    </>
  )
  if (!route || (!mapa && !hoja)) return siempre

  /** (V129q §1) Entra (o vuelve) en la reserva que ya está. Juntos: el precio se reparte otra vez; comprado aparte: el suyo, en su cuenta. */
  const unirseAlQueYaEsta = async (otro: { clave: string; hotel: { reserva?: { localizador?: string | null } | null } }, quienes: readonly string[], precio: Importe | number | null | undefined, localizador: string | null) => {
    const clave = claveDeAlojamiento(otro.clave)
    const estan = idsDe(otro.clave)
    const nuevos = (quienes.length > 0 ? quienes : yoId ? [yoId] : []).filter((id) => !estan.includes(id))
    const jefe = gente.find((p) => estan.includes(p.id) && p.esAdmin) ?? gente.find((p) => estan.includes(p.id))
    const de = (nombreDe(jefe) || 'el grupo').toUpperCase()
    const juntos = await compradoJunto(comoSeCompro({ mio: localizador, suyo: otro.hotel.reserva?.localizador }), Boolean(precio) && nuevos.length > 0, de)
    const en = new Date().toISOString()
    if (nuevos.length > 0) {
      // Lo mío va en MI fila (como [Sí, me alojo]): una marca en la ruta se leería como «ERIC te ha añadido».
      useRouteStore.getState().setQuienVaEn(clave, Object.fromEntries(nuevos.filter((id) => id !== yoId).map((id) => [id, en])))
      if (puedeEditar) setCuentasEntre(clave, [...estan, ...nuevos])
      for (const id of nuevos) ponerFilaDeReserva('alojamiento', otro.clave, id, { respuesta: { va: true, en }, ...(!juntos && precio && id === yoId ? { precio: precio as never, pagadoPor: [id], para: [id] } : {}) })
    }
    // (V129w §8) Ya estaba y yo ya voy: la frase de todas las reservas.
    if (nuevos.length === 0 && yoId && estan.includes(yoId)) return avisarFallo('Esta reserva ya estaba en tu viaje.')
    avisarDeOtro(yoId && !quienes.includes(yoId) ? 'Ese alojamiento ya estaba: no se repite' : `Ya estás en el alojamiento de ${de}${!juntos && precio ? ` · Tu reserva, comprada aparte: ${precioEnVista(precio as never)}` : ''}`)
  }

  const estancias = estanciasDelViaje(route)
  // (V109b) Un alojamiento que no es el primero (`extra:<id>`) no tiene estancia propia: toma la ciudad del viaje.
  const estanciaDe = (segmentDayId: string | null) => (segmentDayId && (esClaveExtra(segmentDayId) || segmentDayId === REF_HOTEL_PROPIO) ? { segmentDayId, city: estancias[0]?.city ?? route.days[0]?.city ?? route.destination, noches: 0 } : (estancias.find((estancia) => estancia.segmentDayId === segmentDayId) ?? estancias[0] ?? null))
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

  // (V120d) Lo que sale marcado en «¿Quién se aloja aquí?»: quien está (sin quien puso su propio precio); en una ficha nueva, todos (o solo quien se diga).
  const segHoja = propio ? REF_HOTEL_PROPIO : (estanciaHoja?.segmentDayId ?? '')
  const miFila = propio && yoId ? datosDeAlojamiento(docs, REF_HOTEL_PROPIO, yoId) : null
  const miHotel = miFila?.hotel ?? null
  const actualDeHoja = propio ? (miHotel ? { name: miHotel.nombre, precio: miFila?.precio ?? null, estancia: miHotel.entrada && miHotel.salida ? { entrada: miHotel.entrada, salida: miHotel.salida } : null, reserva: null } : null) : (selections[segHoja] ?? null)
  const paraHoja = propio ? (yoId ? [yoId] : null) : (hoja?.para ?? (selections[segHoja] ? idsDe(segHoja).filter((id) => !precioSuyo(datosDeAlojamiento(docs, segHoja, id))) : null))
  /** Guarda quién se aloja y quién pagó. */
  const guardarGente = (seg: string, d: { para: string[]; todos: string[]; pagado: string[] | null }, nuevo: boolean) => {
    const clave = claveDeAlojamiento(seg)
    const r = alGuardarQuienSeAloja({ route, clave, ids: d.todos, antes: paraHoja ?? d.todos, marcadas: d.para, datosDe: (id) => datosDeAlojamiento(docs, seg, id), nuevo, ahora: new Date().toISOString() })
    setCuentasEntre(clave, r.lista)
    useRouteStore.getState().setQuienVaEn(clave, r.cambios)
    setPagadoPorDe(clave, d.pagado)
    // (V121b) Desmarcar a quien «lo pagué yo» deshace la suma: vuelve a ser lo suyo, pagado por ella.
    for (const id of Object.keys(r.cambios)) {
      const fila = datosDeAlojamiento(docs, seg, id)
      if (!r.lista.includes(id) && fila?.sumado) ponerFilaDeReserva('alojamiento', seg, id, { sumado: null, pagadoPor: [id], para: [id] })
    }
    if (r.preguntar[0]) setPorPagar({ ref: seg, id: r.preguntar[0] })
    return r.lista
  }
  /** (V120d §3) «¿Te fuiste antes?»: ya tenía otro hotel esas noches y este acaba el mismo día o después. */
  const preguntarSiSeFue = (seg: string, hotel: { name: string; estancia?: { entrada: string; salida: string } | null }, quienes: string[]) => {
    const fechas = fechasDelHotel(hotel, rangoViaje)
    const viejas = alojamientosDelViaje(route, selections).filter((a) => a.clave !== seg)
    const vieja = laQueSeAcorta({ clave: seg, nombre: hotel.name, ids: quienes, inicio: fechas.entrada, fin: fechas.salida }, viejas.map((a) => ({ clave: a.clave, nombre: a.hotel.name ?? 'tu alojamiento', ids: idsDe(a.clave), inicio: a.entrada, fin: a.salida })), yoId, gente.length >= 2)
    if (!vieja || !fechas.entrada) return
    const dia = Number(fechas.entrada.slice(8, 10))
    const salida = fechas.entrada
    useAcortar.getState().pedir({
      titulo: '¿Te fuiste antes?',
      cosa: `el ${vieja.nombre.replace(/^el /i, '')}`,
      noches: 'esas noches',
      si: `Sí, salí el ${dia}`,
      aviso: `${vieja.nombre} acortado al ${dia}`,
      icono: 'M3 18V8M3 14h18v4M21 14v-2a3 3 0 0 0-3-3h-8v5',
      hacer: () => {
        const h = useRouteStore.getState().accommodationSelections[vieja.clave]
        if (h && vieja.inicio) setHotel(vieja.clave, { ...h, estancia: { entrada: vieja.inicio, salida } })
      },
    })
  }

  return (
    <>
      {mapa && <PantallaAlojamiento route={route} ciudad={ciudadMapa} mapa={info.mapaAlojamiento} onTengo={puedeEditar ? () => abrirTuAlojamiento(mapa.segmentDayId) : undefined} onClose={cerrarMapa} />}
      {hoja && estanciaHoja && (
        <HojaTuAlojamiento
          key={segHoja}
          refReserva={segHoja}
          ciudad={estanciaHoja.city}
          noches={estanciaHoja.noches}
          actual={actualDeHoja}
          soloMio={propio}
          zonas={info.zonasAlojamiento}
          zonaActual={route.accommodationZone ?? null}
          direccionActual={propio ? (miHotel?.direccion ?? null) : (lugarHoja?.direccion ?? null)}
          puntoActual={propio ? null : (lugarHoja?.punto ?? null)}
          conMapa
          localizadorActual={propio ? (miHotel?.localizador ?? null) : (selections[estanciaHoja.segmentDayId]?.reserva?.localizador ?? (useBilleteStore.getState().tripId === tripId ? (useBilleteStore.getState().datos.alojamientos?.[estanciaHoja.segmentDayId]?.localizador ?? null) : null))}
          abrirMasDatos={Boolean(hoja.masDatos)}
          leida={hoja.leida ?? null}
          esExtra={esExtraHoja || propio}
          conNoches={Boolean(rangoViaje?.start && rangoViaje.end)}
          estanciaInicial={nochesHoja}
          rangoDelViaje={rangoViaje}
          otrasNoches={otrasNoches}
          para={paraHoja}
          pagado={route.pagadoPorDe?.[`aloj-${estanciaHoja.segmentDayId}`] ?? null}
          textoGuardar="Guardar el alojamiento"
          onGuardar={(hotelPuesto, d, siguiente) => {
            const seg = estanciaHoja.segmentDayId
            // (V129q §1) Mismo hotel y mismas fechas que uno que ya está: es la MISMA reserva, nunca dos.
            if (!selections[seg] && hotelPuesto?.name && yoId) {
              const f = fechasDelHotel(hotelPuesto, rangoViaje)
              const otro = alojamientosDelViaje(route, selections).find((a) => a.clave !== seg && a.hotel.name && !esOtroNombre(hotelPuesto.name, a.hotel.name) && a.entrada === f.entrada && a.salida === f.salida)
              if (otro) {
                void unirseAlQueYaEsta(otro, propio ? [yoId] : d.para, d.precio, d.localizador ?? null)
                cerrarHoja()
                cerrarMapa()
                return
              }
            }
            if (propio) {
              const nombre = hotelPuesto?.name
              if (nombre && yoId) {
                const f = fechasDelHotel(hotelPuesto, rangoViaje)
                ponerFilaDeReserva('alojamiento', REF_HOTEL_PROPIO, yoId, { hotel: { nombre, entrada: f.entrada, salida: f.salida, direccion: d.direccion, localizador: d.localizador ?? null }, precio: d.precio, pagadoPor: d.precio ? [yoId] : null, para: [yoId] })
              }
              cerrarHoja()
              cerrarMapa()
              return
            }
            // (V120d §1) El localizador lo ven todos los que se alojan: va dentro de la reserva del hotel.
            const conLoc = (h: typeof hotelPuesto) => (h ? { ...h, puestoPor: h.puestoPor ?? (selections[seg] ? null : yoId), reserva: d.localizador ? { ...(h.reserva ?? reservaVacia()), localizador: d.localizador } : h.reserva } : null)
            if (d.localizador !== undefined) useBilleteStore.getState().ponerAlojamiento(tripId, seg, d.localizador)
            const nuevo = !selections[seg]
            const fechasAntes = selections[seg] ? fechasDelHotel(selections[seg]!, rangoViaje) : null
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
              setHotel(seg, hotel ? conLoc({ ...hotel, lugar }) : null)
              const quienes = d.solo ? d.todos : guardarGente(seg, d, nuevo)
              if (hotel && !siguiente && (nuevo || JSON.stringify(fechasAntes) !== JSON.stringify(fechasDelHotel(hotel, rangoViaje)))) preguntarSiSeFue(seg, hotel, quienes)
              cerrarHoja()
              cerrarMapa()
              luego()
              return
            }
            setHotel(seg, conLoc(hotel))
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
            const quienes = d.solo ? d.todos : guardarGente(seg, d, nuevo)
            if (hotel && !siguiente && (nuevo || JSON.stringify(fechasAntes) !== JSON.stringify(fechasDelHotel(hotel, rangoViaje)))) preguntarSiSeFue(seg, hotel, quienes)
            cerrarHoja()
            cerrarMapa()
            luego()
          }}
          // (V119b) La papelera de quien no administra solo quita lo suyo: en el hotel de todos, su hoja no lleva «Eliminar».
          onEliminar={!esAdmin && !propio ? undefined : () => {
            if (propio && yoId) useDocumentosDeEntrada.getState().quitar(tripId, { tipo: 'alojamiento', refId: REF_HOTEL_PROPIO, clave: yoId })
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
      {siempre}
    </>
  )
}

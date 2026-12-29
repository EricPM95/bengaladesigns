import { useRouteStore } from '../../../store/useRouteStore'
import { useMisReservas } from '../../../store/useMisReservas'
import { useLoSuyo } from '../../../store/useLoSuyo'
import { useSyncStore } from '../../../store/useSyncStore'
import { useDocumentosDeEntrada } from '../../../store/useDocumentosDeEntrada'
import { useViajeCompartido } from '../../../store/useViajeCompartido'
import { usePermisosDelViaje } from '../../../hooks/usePermisosDelViaje'
import { leerImporte, precioGuardado, type Importe } from '../../../lib/dinero'
import type { LineaPresupuesto } from '../../../lib/presupuesto'
import { puedeCambiarElPrecio } from '../../../lib/lineasDelPresupuesto'
import { gastosDeVuelos } from '../../../lib/vuelosDelGrupo'
import { loSumado, sinLoSumado } from '../../../lib/precioSumado'
import { segurosDeLaRuta, unirSeguros } from '../../../lib/seguros'
import { nombreVisible } from '../../../lib/nombrePersona'
import { tripModes } from '../../../lib/arrivalReturn'
import { ponerFilaDeReserva } from '../reservas/CompartidoAlojCoche'
import { HojaPrecio } from '../reservas/HojaPrecio'
import { legWord } from '../../../lib/reservasLegs'
import { cuentaDelViaje, nombreDeLaCuentaComun } from '../../../lib/cuentaDelViaje'
import { modoDelDinero } from '../../../lib/modoDinero'
import { InterruptorMiCuenta } from './InterruptorMiCuenta'

/**
 * (V123a §4) TOCAR UNA LÍNEA QUE VIENE DE UNA RESERVA abre la ventanita del precio de RESERVAS (`HojaPrecio`) y guarda en el mismo sitio que RESERVAS.
 * Sin permiso, la misma ventanita bloqueada.
 */
export function PrecioDeLaLinea({ linea, pagan, onClose }: { linea: LineaPresupuesto; /** Quién lo pagó según las cuentas (ids). */ pagan: readonly string[] | null; onClose: () => void }) {
  const route = useRouteStore((s) => s.route)
  const reservations = useRouteStore((s) => s.reservations)
  const hoteles = useRouteStore((s) => s.accommodationSelections)
  const transportes = useRouteStore((s) => s.transportBookings)
  const insurance = useRouteStore((s) => s.insuranceBooking)
  const coche = useRouteStore((s) => s.rentalVehicleBooking)
  const otrosCoches = useRouteStore((s) => s.otrosCoches)
  const esim = useRouteStore((s) => s.esimPrecios)
  const misReservas = useMisReservas((s) => s.lista)
  const loSuyo = useLoSuyo((s) => s.mio)
  const tripId = useSyncStore((s) => s.activeTripId)
  const docs = useDocumentosDeEntrada((s) => s.docs)
  const gente = useViajeCompartido((s) => s.gente)
  const permisos = usePermisosDelViaje()
  if (!route) return null

  const enGrupo = gente.length >= 2
  const yo = gente.find((p) => p.esYo) ?? null
  const mira = { yoId: enGrupo ? (yo?.id ?? null) : null, esAdmin: permisos.esAdmin, puedeEditar: permisos.puedeEditar }
  const adminId = gente.find((p) => p.esAdmin)?.id ?? null
  const nombre = (id: string) => nombreVisible(gente.find((p) => p.id === id)?.nombre ?? route.salieron?.[id]?.nombre) || 'Alguien'

  type Reserva = { titulo: string; etiqueta?: string; inicial: Importe | null; puestoPor?: string | null; soloDe?: string | null; guardar: (precio: Importe | null) => void }
  const reserva = ((): Reserva | null => {
    const abrir = linea.abrir
    const id = linea.id
    // Lo de quien compró aparte (su billete, su alojamiento): solo suyo.
    const aparte = gastosDeVuelos(docs).find((g) => id === `vuelo-aparte-${g.leg}-${g.personaId}`)
    if (aparte) {
      const aloj = aparte.leg.startsWith('aloj-')
      const coche = aparte.leg.startsWith('coche-')
      return {
        titulo: aloj ? 'Tu alojamiento' : coche ? 'Tu coche' : linea.nombre,
        etiqueta: 'Lo que te costó',
        inicial: aparte.precio,
        soloDe: aparte.personaId,
        guardar: (p) => {
          const datos = { precio: p, pagadoPor: p ? [aparte.personaId] : null, para: p ? [aparte.personaId] : null, sumado: null }
          if (aloj) return void ponerFilaDeReserva('alojamiento', aparte.leg.slice(5), aparte.personaId, datos)
          if (coche) {
            const ref = aparte.leg.slice(6)
            const suyo = docs.find((d) => d.tipo === 'coche' && d.refId === ref && d.clave === aparte.personaId)?.datos?.cocheSuyo
            if (suyo) ponerFilaDeReserva('coche', ref, aparte.personaId, { ...datos, para: [aparte.personaId], cocheSuyo: { ...suyo, precio: p } })
            return
          }
          const previo = docs.find((d) => d.refId === aparte.leg && d.clave === aparte.personaId && d.tipo !== 'alojamiento' && d.datos?.precio)
          if (previo) useDocumentosDeEntrada.getState().poner(tripId, { ...previo, datos: { ...previo.datos, ...datos } })
        },
      }
    }
    if (id.startsWith('seguro-doc-')) {
      const persona = id.slice('seguro-doc-'.length)
      const fila = docs.find((d) => d.tipo === 'seguro' && d.refId === 'suyo' && d.clave === persona)
      const seguro = fila?.datos?.seguro
      if (!fila || !seguro) return null
      return { titulo: 'Seguro de viaje', inicial: precioGuardado(seguro), puestoPor: persona, soloDe: persona, guardar: (p) => useDocumentosDeEntrada.getState().poner(tripId, { ...fila, datos: { ...fila.datos, seguro: { ...seguro, precio: p } } }) }
    }
    if (id === 'mi-ida' || id === 'mi-vuelta') {
      const lado = id === 'mi-ida' ? 'ida' : 'vuelta'
      const tramo = loSuyo.vuelo?.[lado]
      if (!tramo) return null
      return { titulo: linea.nombre, inicial: tramo.precio ?? null, soloDe: mira.yoId, guardar: (p) => useLoSuyo.getState().ponerVuelo({ ...loSuyo.vuelo!, [lado]: { ...tramo, precio: p } }) }
    }
    if (id === 'mi-aloj') {
      const mio = loSuyo.alojamiento
      return mio ? { titulo: mio.name, inicial: mio.precio ?? null, soloDe: mira.yoId, guardar: (p) => useLoSuyo.getState().ponerAlojamiento({ ...mio, precio: p }) } : null
    }
    switch (abrir.tipo) {
      case 'llegada':
      case 'vuelta': {
        const kind = abrir.tipo === 'llegada' ? 'arrival' : 'departure'
        const unSoloPrecio = !(route.arrivalPrecio && route.departurePrecio)
        const modos = tripModes(route)
        // Lo sumado va en la línea de la ida (o en la de la vuelta si no hay ida).
        const llevaLoSumado = kind === 'arrival' || !route.arrivalPrecio
        return {
          titulo: unSoloPrecio ? `Precio del ${legWord(modos[kind]).noun}` : kind === 'arrival' ? 'Billete de ida' : 'Billete de vuelta',
          etiqueta: unSoloPrecio ? '¿Cuánto ha costado en total?' : undefined,
          inicial: linea.precio,
          guardar: (p) => useRouteStore.getState().setLegPrecio(kind, llevaLoSumado ? sinLoSumado(p, loSumado(gastosDeVuelos(docs), p?.currency)) : p),
        }
      }
      case 'alojamiento': {
        const hotel = hoteles[abrir.segmentDayId]
        if (!hotel) return null
        return {
          titulo: hotel.name || 'Alojamiento',
          inicial: linea.precio,
          puestoPor: hotel.puestoPor,
          guardar: (p) => useRouteStore.getState().setAccommodationHotel(abrir.segmentDayId, { ...hotel, precio: sinLoSumado(p, loSumado(gastosDeVuelos(docs), p?.currency, `aloj-${abrir.segmentDayId}`)), totalPrice: null } as typeof hotel),
        }
      }
      case 'transporte': {
        const b = transportes[abrir.dayId]
        return b ? { titulo: b.operator, inicial: precioGuardado(b), guardar: (precio) => useRouteStore.getState().setTransportBooking(abrir.dayId, { ...b, precio }) } : null
      }
      case 'seguro': {
        const lista = segurosDeLaRuta(insurance)
        const i = abrir.indice ?? 0
        const s = lista[i]
        return s ? { titulo: 'Seguro de viaje', inicial: precioGuardado(s), puestoPor: s.puestoPor, guardar: (precio) => useRouteStore.getState().setInsuranceBooking(unirSeguros(lista.map((x, n) => (n === i ? { ...x, precio } : x)))) } : null
      }
      case 'coche': {
        const i = abrir.indice ?? 0
        const c = i === 0 ? coche : otrosCoches[i - 1]
        return c ? { titulo: 'Coche de alquiler', inicial: precioGuardado(c), puestoPor: c.puestoPor, guardar: (precio) => useRouteStore.getState().cambiarCocheEn(i, { ...c, precio }) } : null
      }
      case 'esim':
        // La eSIM de la ruta es del administrador: cada uno la suya.
        return { titulo: linea.nombre, inicial: leerImporte(esim[abrir.pais]), soloDe: enGrupo ? adminId : null, guardar: (precio) => useRouteStore.getState().setEsimPrecio(abrir.pais, precio) }
      case 'reserva': {
        const mia = permisos.esInvitado ? misReservas.find((r) => r.id === abrir.reservationId) : undefined
        if (mia) return { titulo: mia.name, inicial: leerImporte(mia.precio), soloDe: mira.yoId, guardar: (precio) => useMisReservas.getState().anadir({ ...mia, precio }) }
        const r = reservations.find((x) => x.id === abrir.reservationId)
        if (r) return { titulo: r.name, inicial: leerImporte(r.precio), guardar: (precio) => useRouteStore.setState((st) => ({ reservations: st.reservations.map((x) => (x.id === r.id ? { ...x, precio } : x)) })) }
        // La entrada que reservó otro invitado vive en lo suyo: solo ella la cambia.
        const de = useLoSuyo.getState().entradas.find((g) => g.reservas.some((x) => x.id === abrir.reservationId))
        const suya = de?.reservas.find((x) => x.id === abrir.reservationId)
        return suya && de ? { titulo: suya.name, inicial: leerImporte(suya.precio), soloDe: de.userId, guardar: () => undefined } : null
      }
      default:
        return null
    }
  })()
  if (!reserva) return null

  const entre = linea.entre?.length ? linea.entre : gente.map((p) => p.id)
  const puede = puedeCambiarElPrecio(mira, { puestoPor: reserva.puestoPor, soloDe: reserva.soloDe, entre })
  const quienPago = pagan?.length ? pagan : reserva.soloDe ? [reserva.soloDe] : (route.pagadoPorDe?.[linea.id] ?? (adminId ? [adminId] : []))
  // (V124g §1) «Mi cuenta»: solo lo toca quien lo pagó (él solo) y puede guardar en el viaje. Lo que ya es solo mío sale en «Mi cuenta», sin cambio.
  const cuenta = enGrupo ? cuentaDelViaje(gente.length, route.answers?.companion) : 'solo'
  const pagadores = linea.pagan?.length ? linea.pagan : quienPago
  const loPagueYo = Boolean(mira.yoId) && pagadores.length === 1 && pagadores[0] === mira.yoId
  const soloMia = Boolean(linea.personal)
  const interruptor = cuenta === 'solo' || modoDelDinero(route) === 'junto' || linea.compartido?.gastoId || linea.id.startsWith('mi-') || linea.id.startsWith('seguro-doc-') ? null : (
    <InterruptorMiCuenta
      valor={soloMia || linea.miCuenta ? 'mia' : 'comun'}
      nombreComun={nombreDeLaCuentaComun()}
      bloqueado={soloMia || !loPagueYo || !(permisos.esAdmin || permisos.puedeEditar)}
      sinPermiso={!soloMia && puede && !(loPagueYo && (permisos.esAdmin || permisos.puedeEditar))}
      onCambio={(v) => useRouteStore.getState().setEnMiCuenta(linea.id, v === 'mia' ? mira.yoId : null)}
    />
  )
  return (
    <HojaPrecio
      arriba={interruptor}
      titulo={reserva.titulo}
      etiqueta={reserva.etiqueta}
      inicial={reserva.inicial}
      bloqueada={puede ? undefined : { quienes: enGrupo ? entre.map(nombre).join(', ') : '', pago: enGrupo ? quienPago.map(nombre).join(', ') : '' }}
      onGuardar={(p) => reserva.guardar(p)}
      onClose={onClose}
    />
  )
}

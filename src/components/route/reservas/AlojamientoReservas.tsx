import { precioEnVista, useMonedaViajero } from '../../../lib/moneda'
import { D_FILAS, ListaFinaDeDatos, TextoDeFilaConDocumento, type FilaFina } from './FilasDeDatos'
import { MasDatosPlegable } from './BilletesEnGrupo'
import { CarasDeLaReserva } from './ReservaEnGrupo'
import { numerosDeHabitacion, precioDeMiParte, quienesDeLaReserva, subtituloDeGrupo, textosDeLaReserva } from '../../../lib/reservaEnGrupo'
import { useEffect, useState } from 'react'
import { useSubirReservaStore } from '../../../store/useSubirReservaStore'
import type { Route } from '../../../lib/types'
import type { DestinationExcursions } from '../../../lib/destinationExcursions'
import { useRouteStore } from '../../../store/useRouteStore'
import { cambiarConDeshacer, quitarConDeshacer } from '../../../store/useAddFlowStore'
import { useAlojamientoUi } from '../../../store/useAlojamientoUi'
import { estanciasDelViaje, precioDeAlojamiento, zonaDeAlojamientoElegida } from '../../../lib/tuAlojamiento'
import { CabeceraBloque, ICONOS } from './BloqueReservas'
import { BloqueClaro } from './PiezasDesignReservas'
import { ReservaPlegable } from './ReservaPlegable'
import { IconoDeDocumento, LapizDeReserva, PapeleraRoja } from './BotonesDeReserva'
import { queEliminarAlojamiento } from '../../../lib/queEliminar'
import { Icono } from '../../ui/Icono'
import { useLoSuyo } from '../../../store/useLoSuyo'
import { useEntradasDelGrupo } from '../../../hooks/useEntradasDelGrupo'
import { nombreDe, useViajeCompartido } from '../../../store/useViajeCompartido'
import { entreEfectivo, idsConLoSuyo } from '../../../lib/loSuyo'
import { HojaAbajo, ojoStyle } from './HojaAbajo'
import { TimeListWheel } from '../../ui/TimeListWheel'
import type { EnCambioDeVuelo } from '../../../lib/cambioDeVuelo'
import { BotonComoLlegarAlojamiento } from '../alojamiento/BotonComoLlegarAlojamiento'
import { ReservaDelAlojamiento } from './ReservaDelAlojamiento'
import { revisarLaZonaDelAlojamiento } from '../../../lib/zonaDelAlojamiento'
import { AvisoDeDocumentoDeReserva } from './BotonesDeReserva'
import { MapaDelAlojamiento, MapaPequenoDelAlojamiento } from './MapaDelAlojamiento'
import { reservaConDatos } from '../../../lib/reservaAlojamiento'
import { ajustesDeNoches, alojamientosDelViaje, avisosDeAlojamiento, cuentaDeNoches, fechasCortas, fechasDelHotel, fechasParaUnoNuevo, lugarDelHotel, nochesDeFechas, nuevaClaveExtra, type AlojamientoDelViaje } from '../../../lib/alojamientosDelViaje'
import { quitarAlojamiento } from '../../../lib/quitarAlojamiento'

/** La hoja de la zona (Tanda 6v): las zonas del destino en una rueda, como la de la hora, y [Guardar]. */
export function HojaZona({ zonas, actual, onGuardar, onClose }: { zonas: DestinationExcursions['zonasAlojamiento']; actual: string | null; onGuardar: (id: string) => void; onClose: () => void }) {
  const [id, setId] = useState(() => (zonas.some((zona) => zona.id === actual) ? (actual as string) : (zonas[0]?.id ?? '')))
  const elegida = zonas.find((zona) => zona.id === id) ?? zonas[0]
  return (
    <HojaAbajo titleId="hoja-zona" onClose={onClose}>
      <p className="max-w-[calc(100%-2.5rem)] text-text/50" style={ojoStyle}>
        Alojamiento
      </p>
      <h2 data-titulo-de-hoja="1" id="hoja-zona" className="mt-1 max-w-[calc(100%-3rem)] titulo-de-hoja text-[23px] leading-none text-text">
        ¿En qué zona te alojas?
      </h2>
      <div className="mt-4">
        <TimeListWheel
          tipo="lista"
          label="Zona del alojamiento"
          items={zonas.map((zona) => zona.nombre)}
          value={elegida?.nombre ?? ''}
          onChange={(nombre) => setId(zonas.find((zona) => zona.nombre === nombre)?.id ?? id)}
        />
        <p className="mt-2 min-h-[18px] text-center text-[12px] text-text/55">{elegida?.sub ?? ''}</p>
      </div>
      <button type="button" onClick={() => elegida && onGuardar(elegida.id)} className="mt-3 h-12 w-full rounded-full btn-champan text-[15px] font-semibold transition-transform active:scale-[.98]">
        Guardar
      </button>
    </HojaAbajo>
  )
}

/**
 * El bloque «Alojamiento» de RESERVAS (Tanda 6s, 6v y 6z). Cerrado, como «Llegada y vuelta» y «Entradas y Free Tour»: el icono, el título y una línea que dice cómo va («Falta», «✓ Hotel Artemide», de pago
 * «✓ Hotel Artemide · Monti» o «✓ Hotel Artemide · Falta la zona») con su flecha.
 *
 * Abierto, sin alojamiento: «¿Ya tienes alojamiento?» con [Añadir mi alojamiento] (la hoja «Tu alojamiento») y «¿Aún no?» con [Buscar alojamiento] (el mapa a pantalla completa). Con alojamiento: su nombre, las
 * noches del viaje, el precio si lo dijo, [Cambiar] y [Eliminar]. De pago, además, «¿En qué zona te alojas?» con su campo y su rueda (siempre a la vista; «Aún no lo sé» sigue contando «Falta»).
 * Poner el alojamiento es gratis en las dos versiones; la zona, solo de pago. El alojamiento solo informa: la zona (de pago) es lo que orienta la ruta. Se guarda con el viaje, uno por destino.
 */
export function AlojamientoReservas({
  route,
  info,
  pago,
  abierto,
}: {
  route: Route
  info: DestinationExcursions
  pago: boolean
  abierto: boolean
  onToggle: () => void
  /** (Se conserva por el panel: la zona se elige en la hoja y el rehacer lo lanza `AlojamientoHost`.) */
  onCambioDeVuelo?: EnCambioDeVuelo
}) {
  useMonedaViajero() // (10N7) se repinta al cambiar la moneda
  const zona = useRouteStore((state) => state.route?.accommodationZone ?? null)
  const direccion = useRouteStore((state) => state.route?.accommodationAddress ?? null)
  const selections = useRouteStore((state) => state.accommodationSelections)
  const abrirMapa = useAlojamientoUi((state) => state.abrirMapa)
  const abrirTuAlojamiento = useAlojamientoUi((state) => state.abrirTuAlojamiento)
  // (V107b) La puerta «Subir reserva» del alojamiento: se abre con [Añadir mi alojamiento] o con «+ Añadir otra reserva › Alojamiento» (cuando aún no hay ninguno). [Añadir a mano] abre la hoja «Tu alojamiento» de siempre.
  // (V109b) Con un alojamiento ya puesto, «+ Añadir otra reserva › Alojamiento» abre una ficha VACÍA de otro alojamiento (con las noches que faltan).
  const [puertaAloj, setPuertaAloj] = useState(false)
  const puertaPedida = useSubirReservaStore((state) => state.puertaPedida)
  const estancia = estanciasDelViaje(route)[0] ?? null
  const segmentDayId = estancia?.segmentDayId ?? route.days[0]?.id ?? ''
  const zonas = info.zonasAlojamiento
  const elegida = zonas.find((candidate) => candidate.id === zona) ?? null
  const zonaHecha = alojamientoHecho(elegida?.id)
  const rango = route.answers.dateRange
  const lista = alojamientosDelViaje(route, selections)
  // (V113v §2) Con grupo, «dos alojamientos» es que la MISMA persona duerma en dos sitios la misma noche (cada hotel dice para quién es: `cuentasEntre['aloj-<clave>']`).
  const gente = useViajeCompartido((state) => state.gente)
  const grupoLoSuyo = useLoSuyo((s) => s.grupo)
  const cuentasEntre = useRouteStore((state) => state.route?.cuentasEntre)
  const hayGrupo = gente.length >= 2
  const adminId = gente.find((p) => p.esAdmin)?.id ?? null
  const yoId = gente.find((p) => p.esYo)?.id ?? null
  const idsDe = (clave: string) => quienesDeLaReserva(cuentasEntre?.[`aloj-${clave}`] ?? null, gente.map((p) => p.id), idsConLoSuyo(grupoLoSuyo, 'alojamiento'), adminId)
  const cuenta = cuentaDeNoches(route, lista, hayGrupo ? (a) => idsDe(a.clave) : undefined)
  const avisos = avisosDeAlojamiento(cuenta, hayGrupo ? (id) => { const p = gente.find((x) => x.id === id); return p?.esYo ? 'Tú' : (nombreDe(p).trim().split(/\s+/)[0] || 'Alguien') } : undefined)
  const hayAlgo = lista.length > 0 || zonaHecha
  // (V109e §6) [Ajustar]: el hotel anterior acaba cuando empieza el siguiente; el aviso de abajo lleva [Deshacer] (devuelve las noches como estaban).
  const ajustarNoches = () => {
    const cambios = ajustesDeNoches(lista)
    if (cambios.length === 0) return
    cambiarConDeshacer('Alojamientos ajustados', () => {
      for (const c of cambios) {
        const h = useRouteStore.getState().accommodationSelections[c.clave]
        if (h) useRouteStore.getState().setAccommodationHotel(c.clave, { ...h, estancia: c.estancia })
      }
    })
  }
  /** (10S9 §1) Al entrar: abierto si falta algo, cerrado si está «Listo». El viajero lo puede cerrar SIEMPRE (y abrir) con la cabecera; su gesto manda hasta que cambie lo que falta o el panel pida abrirlo. */
  const [desplegadoUsuario, setDesplegadoUsuario] = useState<boolean | null>(null)
  useEffect(() => setDesplegadoUsuario(null), [abierto])
  const desplegado = desplegadoUsuario ?? abierto // (10S10 §5) cerrado al entrar siempre
  const alternarBloque = () => setDesplegadoUsuario(!desplegado)
  useEffect(() => {
    if (puertaPedida?.bloque !== 'alojamiento') return
    useSubirReservaStore.getState().limpiarPuerta()
    setDesplegadoUsuario(true)
    if (lista.length > 0) {
      // (V109b) Ya hay un alojamiento: «Añadir otra reserva › Alojamiento» abre uno NUEVO, vacío, con las noches que faltan (o todo el viaje).
      abrirTuAlojamiento(nuevaClaveExtra(), fechasParaUnoNuevo(route, lista))
    } else setPuertaAloj(true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [puertaPedida])
  // La ficha de un alojamiento que solo tiene la zona (con pase): se pinta como siempre, con el nombre de la zona.
  const fichasBase: AlojamientoDelViaje[] = lista.length > 0 ? lista : zonaHecha ? [{ clave: segmentDayId, hotel: { name: '', precio: null }, esExtra: false, ...(() => { const f = fechasDelHotel({}, rango); const nn = nochesDeFechas(f.entrada, f.salida); return { entrada: f.entrada, salida: f.salida, noches: nn.length, nochesIso: nn } })() }] : []

  const fichas = fichasBase
  // (V113v, Design D) Dos reservas en el mismo hotel: «Habitación 1» y «Habitación 2».
  const habitaciones = numerosDeHabitacion(fichas.map((a) => ({ clave: a.clave, nombre: a.hotel.name ?? '' })))
  return (
    <>
      <BloqueClaro bloque="aloj">
        {hayAlgo ? (
          <>
            {/* (10S8 §5, A1/A2) La cabecera clara: icono, título y el estado SIN línea de texto debajo. (V109b) El estado cuenta las noches: «Listo», «Falta 1 noche», «Faltan 2 noches» o «Revisa las noches». */}
            <div data-aloj-cabecera>
              <CabeceraBloque icono={ICONOS.hotel} titulo="Alojamiento" datos="alojamiento" onClick={alternarBloque} estado={cuenta.texto ?? 'Listo'} hecho={cuenta.estado === 'listo' || cuenta.estado === 'sin'} abierto={desplegado} className="px-0.5" naranja={cuenta.estado === 'falta' || cuenta.estado === 'revisa'} />
            </div>
            {/* (V105c) Un bloque cerrado enseña solo la cabecera. */}
            {desplegado && (
              <>
                {/* (V109b, Design «Varios alojamientos» B) Las franjas naranjas (como mucho 2). Avisan, nunca prohíben. */}
                {avisos.length > 0 && (
                  <div className="flex flex-col gap-2" data-alojamiento-avisos>
                    {avisos.map((a) => (
                      <div key={`${a.clase}-${a.clave ?? a.texto}`} data-alojamiento-aviso={a.clase} className="flex items-center gap-2.5 rounded-[14px] px-3 py-2.5" style={{ background: '#FDEBD8', border: '1px solid rgba(180,87,15,.25)' }}>
                        <Icono nombre="alerta" size={16} style={{ color: '#B4570F', flex: 'none' }} />
                        <span className="min-w-0 flex-1 text-[13.5px] font-semibold leading-snug" style={{ color: '#6A3206' }}>{a.texto}</span>
                        {a.boton === 'Añadir' ? (
                          <span className="flex flex-none flex-col items-center gap-1">
                            {/* (V110b, Design B) [+ Añadir] es un botón naranja pequeño; debajo, el enlace para buscar hotel para esas noches (con un hotel guardado ya no sale «¿Aún no? · Buscar alojamiento»). */}
                            <button
                              type="button"
                              data-alojamiento-aviso-boton={a.boton}
                              onClick={() => abrirTuAlojamiento(nuevaClaveExtra(), a.nuevo ?? null)}
                              className="zona-toque flex h-9 flex-none items-center gap-1 rounded-full border-none px-3.5 text-[13.5px] font-bold text-white"
                              style={{ background: '#B4570F' }}
                            >
                              <span aria-hidden="true">+</span> Añadir
                            </button>
                            <button type="button" data-alojamiento-aviso-buscar onClick={() => abrirMapa(segmentDayId)} className="zona-toque border-none bg-transparent p-0 text-[12px] font-semibold underline underline-offset-2" style={{ color: '#B4570F' }}>
                              Buscar alojamiento
                            </button>
                          </span>
                        ) : (
                          <button
                            type="button"
                            data-alojamiento-aviso-boton={a.boton}
                            onClick={() => abrirTuAlojamiento(a.clave ?? null)}
                            className="zona-toque flex-none border-none bg-transparent p-0 text-[13px] font-bold underline underline-offset-2"
                            style={{ color: '#B4570F' }}
                          >
                            {a.boton}
                          </button>
                        )}
                        {a.ajustar && (
                          <button type="button" data-alojamiento-aviso-boton="Ajustar" onClick={ajustarNoches} className="zona-toque flex-none border-none bg-transparent p-0 text-[13px] font-bold underline underline-offset-2" style={{ color: '#B4570F' }}>
                            Ajustar
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
                {/* (V113z) CADA UNO VE SOLO LO SUYO: el hotel en el que no duermo no sale. */}
                {fichas.filter((a) => !hayGrupo || !yoId || idsDe(a.clave).includes(yoId)).map((a) => (
                  <FichaDeAlojamiento key={a.clave} a={a} habitacion={habitaciones[a.clave]} route={route} pago={pago} elegida={elegida} zonaHecha={zonaHecha} direccionDelViaje={direccion} puerta={a.clave === segmentDayId && puertaAloj ? { onTerminado: () => setPuertaAloj(false), onMano: () => abrirTuAlojamiento(segmentDayId) } : undefined} />
                ))}
              </>
            )}
          </>
        ) : (
          <>
            <CabeceraBloque icono={ICONOS.hotel} titulo="Alojamiento" datos="alojamiento" onClick={alternarBloque} estado="Falta" hecho={false} abierto={desplegado} className="px-0.5" />
            {puertaAloj && <ReservaDelAlojamiento puerta={{ onTerminado: () => setPuertaAloj(false), onMano: () => abrirTuAlojamiento(segmentDayId) }} hotel={{ name: '', precio: null }} segmentDayId={segmentDayId} nombreMostrado={null} conPase={pago} direccionDelViaje={direccion} año={rango?.start ? Number(rango.start.slice(0, 4)) : undefined}>{() => null}</ReservaDelAlojamiento>}
            {desplegado && (
              <div className="flex flex-col gap-3.5">
                <div className="flex flex-col gap-2.5">
                  <span className="text-[14px] font-medium">¿Ya tienes alojamiento?</span>
                  <button
                    type="button"
                    onClick={() => setPuertaAloj(true)}
                    data-anadir-alojamiento
                    className="flex h-12 w-full items-center justify-center rounded-full border border-text/20 bg-white text-[14.5px] font-semibold text-text transition-transform active:scale-[.98]"
                  >
                    Añadir mi alojamiento
                  </button>
                  <span className="mt-1 text-[14px] font-medium">¿Aún no?</span>
                  <button
                    type="button"
                    onClick={() => abrirMapa(segmentDayId)}
                    data-activo-invitado
                    className="flex h-12 w-full items-center justify-center gap-2 rounded-full btn-champan text-[14.5px] font-semibold transition-transform active:scale-[.98]"
                  >
                    <Icono nombre={ICONOS.lupa} size={15} />
                    Buscar alojamiento
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </BloqueClaro>
    </>
  )
}

/**
 * (V109b) UNA FICHA DE ALOJAMIENTO de RESERVAS, para cada hotel del viaje (el primero y los demás): la tarjeta cerrada con su franja amarilla de fechas («21 → 23 dic») y la pastilla de noches («2 noches»);
 * abierta, lo que ya tenía (datos, mapa, «Cómo llegar», reserva). El lápiz abre su hoja y la papelera lo quita. «Cómo llegar» y la dirección son gratis (Eric, V109b).
 */
function FichaDeAlojamiento({ a, route, pago, elegida, zonaHecha, direccionDelViaje, puerta, habitacion }: { habitacion?: number; a: AlojamientoDelViaje; route: Route; pago: boolean; elegida: { id: string; nombre: string } | null; zonaHecha: boolean; direccionDelViaje: string | null; puerta?: { onTerminado: () => void; onMano: () => void } }) {
  const clave = a.clave
  const esExtra = a.esExtra
  const hotelGuardado = useRouteStore((state) => state.accommodationSelections[clave]) ?? null
  const hotel = hotelGuardado
  const setPunto = useRouteStore((state) => state.setAccommodationPoint)
  const setDireccionRuta = useRouteStore((state) => state.setAccommodationAddress)
  const setHotel = useRouteStore((state) => state.setAccommodationHotel)
  const [cambiandoPunto, setCambiandoPunto] = useState(false)
  const abrirTuAlojamiento = useAlojamientoUi((state) => state.abrirTuAlojamiento)
  const grupoLoSuyo = useLoSuyo((s) => s.grupo)
  const g = useEntradasDelGrupo()
  const cuentasEntre = useRouteStore((state) => state.route?.cuentasEntre)
  const precio = precioDeAlojamiento(hotel)
  const lugar = lugarDelHotel(route, clave, hotel)
  const punto = lugar.punto
  const rango = route.answers.dateRange
  const nombreHotel = hotel?.name && !(pago && elegida && !esExtra && hotel.name === elegida.nombre) ? hotel.name : null
  const conReserva = reservaConDatos(hotel?.reserva)
  void conReserva
  // «En este alojamiento · Tú y Viajes»: a quién cubre (solo el administrador, en un viaje con más gente).
  const adminId = g.gente.find((p) => p.esAdmin)?.id ?? null
  const todos = g.gente.map((p) => p.id)
  const efectivo = entreEfectivo(cuentasEntre?.[`aloj-${clave}`] ?? null, todos, idsConLoSuyo(grupoLoSuyo, 'alojamiento'), adminId)
  const quienes = g.gente.filter((p) => efectivo.includes(p.id))
  // (V113v) Los textos de la tarjeta en grupo: «✓ Tu reserva · 4 personas», «Reserva de Luis», «HOTEL DE LUIS», «Tu parte».
  const hayGrupo = g.gente.length >= 2
  const textos = textosDeLaReserva({ tipo: 'alojamiento', quienes: quienes.map((p) => ({ id: p.id, nombre: nombreDe(p) || '', esYo: p.esYo, esAdmin: p.esAdmin })), hayGrupo })
  const pilaDe = (p: (typeof quienes)[number]) => (nombreDe(p).trim().split(/\s+/)[0] || (p.esYo ? 'Tú' : 'Alguien'))
  const subtitulo = hayGrupo && habitacion ? subtituloDeGrupo(`Habitación ${habitacion}`, quienes.map(pilaDe)) : null
  const precioMostrado = precioDeMiParte(precio, quienes.length, textos.mia, hayGrupo)
  const nombresQuienes = (() => {
    const n = quienes.map((p) => (p.esYo ? 'Tú' : nombreDe(p) || 'Alguien'))
    return n.length <= 1 ? (n[0] ?? '') : `${n.slice(0, -1).join(', ')} y ${n[n.length - 1]}`
  })()
  const zonaCorta = elegida ? elegida.nombre.replace(/\s*\(.*\)\s*$/, '').trim() : ''
  // (V109b §3) Las fechas en formato corto, que siempre cabe: «21 → 24 dic», nunca cortado con «…».
  const fechas = fechasCortas(a.entrada, a.salida)

  return (
    <ReservaDelAlojamiento puerta={puerta} hotel={hotel ?? { name: '', precio: null }} segmentDayId={clave} nombreMostrado={nombreHotel} conPase={pago} direccionDelViaje={esExtra ? null : direccionDelViaje} año={rango?.start ? Number(rango.start.slice(0, 4)) : undefined}>
      {({ reserva, localizador, esAdmin, abrirDatos, botonAnadir, subirOtra }) => {
        const dirTexto = esExtra ? lugar.direccion : (reserva?.direccion ?? direccionDelViaje)
        const zonaCajaTexto = pago && !esExtra && elegida && zonaCorta ? zonaCorta : null
        return (
          <ReservaPlegable
            datos="aloj"
            atributos={{ 'data-alojamiento-clave': clave }}
            nombreDatos={{ 'data-alojamiento-nombre': '' }}
            foto={null}
            sinMiniatura
            icono="cama"
            nombre={nombreHotel ?? (esExtra ? (hotel?.name || 'Tu alojamiento') : (elegida?.nombre ?? 'Tu alojamiento'))}
            linea={fechas}
            lunas={{ entrada: a.entrada, salida: a.salida, noches: a.noches, horas: { entrada: reserva?.horaEntrada ?? null, salida: reserva?.horaSalida ?? null }, rotulo: hayGrupo ? textos.rotuloDeBloque : undefined, subtitulo, textoAbajo: hayGrupo ? <TextoDeFilaConDocumento tipo="alojamiento" rotulo={textos.rotuloDeFila} detalle={textos.detalle} /> : reserva ? <TextoDeFilaConDocumento tipo="alojamiento" detalle={localizador ? `Localizador ${localizador}` : null} /> : 'Datos del alojamiento' }}
            iconos={(abrir) => (
              <>
                {/* (V45 §1 y §3) El icono de la reserva junto al lápiz: gris con «+» si falta, dorado si está (al tocarlo, sus datos). */}
                {esAdmin && hotel && <IconoDeDocumento hay={Boolean(reserva)} tipo="reserva" onAbrir={abrirDatos} onAnadir={abrir} datos="aloj" />}
                <LapizDeReserva onClick={() => abrirTuAlojamiento(clave)} etiqueta="Cambiar el alojamiento" datos="aloj-arriba" />
                {hotel && <PapeleraRoja etiqueta="Quitar el alojamiento" que={queEliminarAlojamiento()} datos="alojamiento" onClick={() => quitarConDeshacer('Alojamiento quitado del viaje', () => quitarAlojamiento(clave))} />}
              </>
            )}
            siempre={<AvisoDeDocumentoDeReserva clave={`aloj:${clave}`} documento="documento_alojamiento" onSubir={subirOtra} onEscribir={abrirDatos} />}
          >
            <div className="flex flex-col gap-3" data-alojamiento-caja data-tu-zona={pago && elegida && !esExtra ? '' : undefined} data-hotel-puesto={hotel ? '' : undefined}>
              {/* (V113v) Las fechas, las horas y las noches ya se ven en grande: la lista NO las repite. Dirección, localizador, teléfono y, la última, el precio («Tu parte · 120 €» en grupo). Con 2 o más personas va plegada en «Más datos»; solo, abierta. */}
              {(() => {
                const filas: (FilaFina | null)[] = [
                  dirTexto ? { clave: 'direccion', rotulo: 'Dirección', valor: dirTexto, d: D_FILAS.estacion } : null,
                  localizador ? { clave: 'localizador', rotulo: 'Nº de reserva', valor: localizador, d: D_LOCALIZADOR } : null,
                  reserva?.telefono ? { clave: 'telefono', rotulo: 'Teléfono', valor: reserva.telefono, d: D_TELEFONO, onClick: () => llamar(reserva.telefono as string) } : null,
                  reserva?.habitacion ? { clave: 'habitacion', rotulo: 'Habitación', valor: reserva.habitacion, d: D_FILAS.llave } : null,
                  zonaCajaTexto ? { clave: 'zona', rotulo: 'Zona', valor: zonaCajaTexto, d: D_ZONA } : null,
                  precioMostrado !== null ? { clave: 'precio', rotulo: textos.rotuloDePrecio, valor: precioEnVista(precioMostrado), eur: true } : null,
                ]
                const hayFilas = filas.some(Boolean)
                if (!hayFilas) return !punto && !dirTexto ? <span className="text-[13px] text-text/55">Para quién es y cuánto ha costado.</span> : null
                const lista = <ListaFinaDeDatos datos="aloj" filas={filas} />
                return <div data-rejilla-datos="aloj">{hayGrupo ? <MasDatosPlegable resumen="Dirección, nº de reserva…">{lista}</MasDatosPlegable> : lista}</div>
              })()}
              {/* (V113v) «EN ESTE ALOJAMIENTO» con las caras (también quien no usa Jutrip); en el bloque de otra persona, solo las caras. */}
              {hayGrupo && quienes.length > 0 && (
                <span data-en-este-alojamiento>
                  <CarasDeLaReserva gente={quienes} titulo={textos.mia ? 'EN ESTE ALOJAMIENTO' : null} datos="aloj" />
                  <span hidden data-en-este-alojamiento-nombres>
                    {nombresQuienes}
                  </span>
                </span>
              )}
              {/* (V109b §1) El mapa pequeño y la dirección, gratis: con o sin pase. */}
              {punto && (
                <div data-alojamiento-mapa-tarjeta>
                  <MapaPequenoDelAlojamiento punto={punto} puedeCambiar={esAdmin} onCambiar={() => setCambiandoPunto(true)} />
                </div>
              )}
              {/* (V105a) Con pase y sin dirección ni zona no se sabe desde dónde se sale. */}
              {pago && hotel && !esExtra && !direccionDelViaje && !punto && !zonaHecha && !reserva?.direccion && (
                <button type="button" onClick={() => abrirTuAlojamiento(clave)} data-alojamiento-falta-direccion className="zona-toque border-none bg-transparent p-0 text-left text-[13px] leading-snug text-text/65">
                  Añade la dirección y te diremos a qué hora salir cada día
                </button>
              )}
              {(esExtra ? lugar.direccion : direccionDelViaje) && <BotonComoLlegarAlojamiento direccion={esExtra ? lugar.direccion : direccionDelViaje} punto={esExtra ? punto : undefined} variante="design" />}
              {hotel && botonAnadir}
            </div>
            {cambiandoPunto && (
              <MapaDelAlojamiento
                inicial={punto}
                onVolver={() => setCambiandoPunto(false)}
                onElegido={(p) => {
                  if (esExtra) setHotel(clave, hotel ? { ...hotel, lugar: { lat: p.lat, lng: p.lng, direccion: p.direccion } } : null)
                  else {
                    setPunto(p)
                    setDireccionRuta(p.direccion)
                    // (V64 §6) ¿Cae en otra zona que la elegida?
                    void revisarLaZonaDelAlojamiento({ direccion: p.direccion, punto: p })
                  }
                  setCambiandoPunto(false)
                }}
              />
            )}
          </ReservaPlegable>
        )
      }}
    </ReservaDelAlojamiento>
  )
}

// (V64) Los trazos de las cajas de dato (los de Design D5a).
const D_ZONA = 'M12 21s-6-5.5-6-10a6 6 0 0 1 12 0c0 4.5-6 10-6 10zM12 8.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z'
const D_TELEFONO = 'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A15 15 0 0 1 3 6a2 2 0 0 1 2-2'
const D_LOCALIZADOR = 'M3 9a2 2 0 0 0 0 6v3a1 1 0 0 0 1 1h16a1 1 0 0 0 1-1v-3a2 2 0 0 1 0-6V6a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1zM14 5v14'
/** Tocar el teléfono llama (el móvil abre su marcador). */
const llamar = (telefono: string) => {
  window.location.href = `tel:${telefono.replace(/[^\d+]/g, '')}`
}

/** (10S8 §5) «26 – 29 de noviembre» (mismo mes) o «28 de octubre – 2 de noviembre». */
export function rangoDeFechas(desde: string, hasta: string): string {
  const a = new Date(`${desde}T12:00:00`)
  const b = new Date(`${hasta}T12:00:00`)
  const mes = (f: Date) => new Intl.DateTimeFormat('es-ES', { month: 'long' }).format(f)
  return a.getMonth() === b.getMonth() && a.getFullYear() === b.getFullYear() ? `${a.getDate()} – ${b.getDate()} de ${mes(b)}` : `${a.getDate()} de ${mes(a)} – ${b.getDate()} de ${mes(b)}`
}

/** ¿Está hecha la zona del alojamiento? Con una zona elegida («Aún no lo sé» no cuenta). */
export const alojamientoHecho = zonaDeAlojamientoElegida

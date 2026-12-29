import { MasDatosPlegable } from './BilletesEnGrupo'
import { yaCompartes } from '../../../lib/yaVas'
import { quienLoCompro } from '../../../lib/vuelosDelGrupo'
import { preguntaQuitarMiAlojamiento, preguntaQuitarMiSitio } from '../../../lib/queEliminar'
import { LineaActualizadoConPapel } from '../../ui/LineaActualizadoConPapel'
import { precioEnVista, useMonedaViajero } from '../../../lib/moneda'
import { D_FILAS, ListaFinaDeDatos, TextoDeFilaConDocumento, type FilaFina } from './FilasDeDatos'
import { CarasPequenas } from './ReservaEnGrupo'
import { precioDeMiParte, textosDeLaReserva } from '../../../lib/reservaEnGrupo'
import { useEffect, useState } from 'react'
import { claveDeAlojamiento, datosDeAlojamiento, enOtroSitio, haDichoQueNoA, hotelesPropios, laVeo, quienesVan, sinNingunSitio, REF_HOTEL_PROPIO, type SitioConGente } from '../../../lib/reservaCompartida'
import { FilaDeArchivo, LineaDeOtroSitio, ponerFilaDeReserva, useDocsDelViaje } from './CompartidoAlojCoche'
import { avisarAlta, avisarDeOtro, avisarVuelo, HojaLoQueTeCosto, TarjetaDePregunta } from './VuelosDelGrupo'
import type { DocumentoGuardado, HotelPropio } from '../../../lib/entradasPorPersona'
import { useSubirReservaStore } from '../../../store/useSubirReservaStore'
import type { Route } from '../../../lib/types'
import type { DestinationExcursions } from '../../../lib/destinationExcursions'
import { useRouteStore } from '../../../store/useRouteStore'
import { cambiarConDeshacer, quitarConDeshacer } from '../../../store/useAddFlowStore'
import { useAlojamientoUi } from '../../../store/useAlojamientoUi'
import { useDocumentosDeEntrada } from '../../../store/useDocumentosDeEntrada'
import { useSyncStore } from '../../../store/useSyncStore'
import { estanciasDelViaje, precioDeAlojamiento, zonaDeAlojamientoElegida } from '../../../lib/tuAlojamiento'
import { CabeceraBloque, ICONOS } from './BloqueReservas'
import { BloqueClaro } from './PiezasDesignReservas'
import { ReservaPlegable } from './ReservaPlegable'
import { VisorDeDocumento } from './DocumentoDeReserva'
import { IconoDeDocumento, LapizDeReserva, PapeleraRoja, SoloParaMirarLaReserva } from './BotonesDeReserva'
import { queEliminarAlojamiento } from '../../../lib/queEliminar'
import { Icono } from '../../ui/Icono'
import { useLoSuyo } from '../../../store/useLoSuyo'
import { useEntradasDelGrupo } from '../../../hooks/useEntradasDelGrupo'
import { usePermisosDelViaje } from '../../../hooks/usePermisosDelViaje'
import { usePuedoBorrarLaReserva } from '../../../hooks/usePuedoBorrarLaReserva'
import { nombreDe, useViajeCompartido, type Persona } from '../../../store/useViajeCompartido'
import { idsConLoSuyo } from '../../../lib/loSuyo'
import { HojaAbajo, ojoStyle } from './HojaAbajo'
import { TimeListWheel } from '../../ui/TimeListWheel'
import type { EnCambioDeVuelo } from '../../../lib/cambioDeVuelo'
import { ReservaDelAlojamiento } from './ReservaDelAlojamiento'
import { FilaConComoLlegar } from './FilaConComoLlegar'
import { AvisoDeDocumentoDeReserva } from './BotonesDeReserva'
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
  const [claveDePuerta, setClaveDePuerta] = useState<string | null>(null)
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
  // (V120d) Quién se aloja en cada hotel: la lista del viaje y lo que cada persona ha contestado (manda lo último).
  const docs = useDocsDelViaje()
  const conLoSuyo = idsConLoSuyo(grupoLoSuyo, 'alojamiento')
  const hayGrupo = gente.length >= 2
  const adminId = gente.find((p) => p.esAdmin)?.id ?? null
  const yoId = gente.find((p) => p.esYo)?.id ?? null
  const soyAdmin = Boolean(yoId) && yoId === adminId
  const { puedeEditar } = usePermisosDelViaje()
  const todosIds = gente.map((p) => p.id).filter((id) => !conLoSuyo.has(id))
  const idsDe = (clave: string) => quienesVan(route, claveDeAlojamiento(clave), todosIds, (id) => datosDeAlojamiento(docs, clave, id))
  const [costo, setCosto] = useState<string | null>(null)
  const cuenta = cuentaDeNoches(route, lista, hayGrupo ? (a) => idsDe(a.clave) : undefined)
  const avisos = avisosDeAlojamiento(cuenta, hayGrupo ? (id) => { const p = gente.find((x) => x.id === id); return p?.esYo ? 'TÚ' : (nombreDe(p).trim().split(/\s+/)[0] || 'Alguien') } : undefined)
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
    // (V129j §3) Un papel que llega de otro bloque se lee SIEMPRE: con un hotel ya puesto, su lectura rellena una ficha nueva (antes se abría vacía).
    if (useSubirReservaStore.getState().pendiente?.bloque === 'alojamiento' && lista.length > 0) {
      setClaveDePuerta(nuevaClaveExtra())
    } else if (lista.length > 0) {
      // (V109b) Ya hay un alojamiento: «Añadir otra reserva › Alojamiento» abre uno NUEVO, vacío, con las noches que faltan (o todo el viaje).
      abrirTuAlojamiento(nuevaClaveExtra(), fechasParaUnoNuevo(route, lista))
    } else setPuertaAloj(true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [puertaPedida])
  // La ficha de un alojamiento que solo tiene la zona (con pase): se pinta como siempre, con el nombre de la zona.
  const fichasBase: AlojamientoDelViaje[] = lista.length > 0 ? lista : zonaHecha ? [{ clave: segmentDayId, hotel: { name: '', precio: null }, esExtra: false, ...(() => { const f = fechasDelHotel({}, rango); const nn = nochesDeFechas(f.entrada, f.salida); return { entrada: f.entrada, salida: f.salida, noches: nn.length, nochesIso: nn } })() }] : []

  const fichas = fichasBase
  // (V120d §1) Solo ves un alojamiento si te alojas en él o lo pusiste tú.
  const visibles = fichas.filter((a) => laVeo({ hayGrupo, yoId, quienes: idsDe(a.clave), puestoPor: a.hotel.puestoPor, soyAdmin }))
  const propios = hotelesPropios(docs)
  const miHotel = propios.find((p) => p.personaId === yoId) ?? null
  const sitios: SitioConGente[] = [
    ...lista.map((a) => ({ clave: a.clave, nombre: a.hotel.name || 'otro alojamiento', ids: idsDe(a.clave), nochesIso: a.nochesIso })),
    ...propios.map((p) => ({ clave: `suyo-${p.personaId}`, nombre: p.hotel.nombre, ids: [p.personaId], nochesIso: nochesDeFechas(p.hotel.entrada, p.hotel.salida) })),
  ]
  const sinSitio = hayGrupo && lista.length > 0 ? sinNingunSitio(todosIds, sitios) : []
  const dijoQueNo = (id: string, clave: string) => haDichoQueNoA(route, claveDeAlojamiento(clave), id, datosDeAlojamiento(docs, clave, id))
  const persona = (id: string): Persona | undefined => gente.find((p) => p.id === id)
  const mayus = (id: string | null) => (nombreDe(persona(id ?? '')) || 'Alguien del viaje').toUpperCase()
  // (§2) «¿Te alojas en el mismo sitio que ERIC?»: quien no está en ninguno, como mucho 2 hoteles.
  const preguntas = yoId && sinSitio.includes(yoId) ? lista.filter((a) => idsDe(a.clave).length > 0 && !dijoQueNo(yoId, a.clave)).slice(0, 2) : []
  // (§2) «PEPE · Aún no tiene alojamiento», solo para quien administra; tras su [No], nada.
  const sinHotel = soyAdmin ? sinSitio.filter((id) => id !== yoId && !lista.some((a) => dijoQueNo(id, a.clave) || route.preguntasQuitadas?.includes(`${claveDeAlojamiento(a.clave)}:${id}`))) : []
  const meUno = (a: AlojamientoDelViaje) => {
    if (!yoId) return
    ponerFilaDeReserva('alojamiento', a.clave, yoId, { respuesta: { va: true, en: new Date().toISOString() } })
    const de = mayus(idsDe(a.clave).includes(adminId ?? '') ? adminId : (idsDe(a.clave)[0] ?? null))
    avisarAlta(yaCompartes('alojamiento', de), { texto: 'Poner lo que te costó', hacer: () => setCosto(a.clave) })
  }
  const noMeAlojo = (a: AlojamientoDelViaje) => {
    if (!yoId) return
    ponerFilaDeReserva('alojamiento', a.clave, yoId, { respuesta: { va: false, en: new Date().toISOString() } })
    // (V131a §10) Acaba de contestar una pregunta de Sí o No: solo se informa, sin [Deshacer].
    avisarDeOtro('Apuntado: te alojas en otro sitio')
  }
  const seAlojaAqui = (a: AlojamientoDelViaje, id: string) => {
    const en = new Date().toISOString()
    const clave = claveDeAlojamiento(a.clave)
    useRouteStore.getState().setQuienVaEn(clave, { [id]: en })
    ponerFilaDeReserva('alojamiento', a.clave, id, { respuesta: { va: true, en } })
    avisarAlta(`${mayus(id)} se aloja en ${a.hotel.name || 'tu alojamiento'}`)
  }
  // (V122) La papelera de quien no administra ni puso el hotel solo lo quita a él: deja de alojarse ahí; el hotel sigue para los demás. Con «Puede editar», además sale de la cuenta.
  const salirDelAlojamiento = (a: AlojamientoDelViaje) => {
    if (!yoId) return
    // (V129b §1) Al momento y con [Deshacer], también con «Recomendar»: mi fila dice que no voy.
    const clave = claveDeAlojamiento(a.clave)
    const antes = useRouteStore.getState().route?.cuentasEntre?.[clave] ?? null
    const devolver = ponerFilaDeReserva('alojamiento', a.clave, yoId, { respuesta: { va: false, en: new Date().toISOString() } })
    const quedan = idsDe(a.clave).filter((id) => id !== yoId)
    const reparte = puedeEditar && quedan.length > 0
    if (reparte) useRouteStore.getState().setCuentasEntre(clave, quedan)
    avisarVuelo('Te has quitado del alojamiento', () => {
      devolver()
      if (reparte) useRouteStore.getState().setCuentasEntre(clave, antes)
    })
  }
  const tarjetasDePersonas = (a: AlojamientoDelViaje) =>
    sinHotel.map((id) => (
      <TarjetaDePregunta
        key={id}
        datos={{ 'data-sin-alojamiento': id }}
        titulo={mayus(id)}
        linea="Aún no tiene alojamiento"
        si={{ texto: 'Se aloja aquí', hacer: () => seAlojaAqui(a, id) }}
        // (V129g §3) Con la app, lo pondrá ella: la tarjeta se va. Sin la app, se abre la hoja.
        no={{ texto: 'Su alojamiento', hacer: () => (persona(id)?.sinJutrip ? abrirTuAlojamiento(nuevaClaveExtra(), { entrada: a.entrada, salida: a.salida }, false, null, [id]) : useRouteStore.getState().quitarPregunta(claveDeAlojamiento(a.clave), id)) }}
      />
    ))
  const tarjetasDeLaPregunta = preguntas.map((a) => {
    // (V129v §3) Solo quien compró la reserva.
    const dueno = persona(quienLoCompro(route, claveDeAlojamiento(a.clave), idsDe(a.clave), adminId ?? null) ?? idsDe(a.clave)[0])
    return (
      <TarjetaDePregunta
        key={a.clave}
        datos={{ 'data-pregunta-alojamiento': a.clave }}
        titulo={`¿Te alojas en el mismo sitio que ${mayus(dueno?.id ?? null)}?`}
        linea={[a.hotel.name || 'Alojamiento', fechasCortas(a.entrada, a.salida)].filter(Boolean).join(' · ')}
        si={{ texto: 'Sí', hacer: () => meUno(a) }}
        no={{ texto: 'No', hacer: () => noMeAlojo(a) }}
      />
    )
  })
  const fichaPropia = miHotel ? <SoloParaMirarLaReserva.Provider value={false}><FichaPropia hotel={miHotel.hotel} docs={docs} datos={datosDeAlojamiento(docs, REF_HOTEL_PROPIO, yoId!)} otros={enOtroSitio({ clave: `suyo-${yoId}`, nombre: miHotel.hotel.nombre, ids: [yoId!], nochesIso: nochesDeFechas(miHotel.hotel.entrada, miHotel.hotel.salida) }, sitios, yoId)} persona={persona} yoId={yoId!} /></SoloParaMirarLaReserva.Provider> : null
  return (
    <>
      <BloqueClaro bloque="aloj">
        {costo && yoId && (
          <HojaLoQueTeCosto
            cosa="alojamiento"
            inicial={datosDeAlojamiento(docs, costo, yoId)?.precio ?? null}
            onClose={() => setCosto(null)}
            onGuardar={(p) => void ponerFilaDeReserva('alojamiento', costo, yoId, { precio: p, pagadoPor: p ? [yoId] : null, para: p ? [yoId] : null, sumado: null })}
          />
        )}
        {(hayAlgo && visibles.length > 0) || miHotel !== null ? (
          <>
            {/* (10S8 §5, A1/A2) La cabecera clara: icono, título y el estado SIN línea de texto debajo. (V109b) El estado cuenta las noches: «Listo», «Falta 1 noche», «Faltan 2 noches» o «Revisa las noches». */}
            <div data-aloj-cabecera>
              <CabeceraBloque icono={ICONOS.hotel} titulo="Alojamiento" datos="alojamiento" onClick={alternarBloque} estado={cuenta.texto ?? (miHotel ? 'Listo' : 'Falta')} hecho={cuenta.estado === 'listo' || (cuenta.estado === 'sin' && miHotel !== null)} abierto={desplegado} className="px-0.5" naranja={cuenta.estado === 'falta' || cuenta.estado === 'revisa'} />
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
                        {a.ajustar && puedeEditar && (
                          <button type="button" data-alojamiento-aviso-boton="Ajustar" onClick={ajustarNoches} className="zona-toque flex-none border-none bg-transparent p-0 text-[13px] font-bold underline underline-offset-2" style={{ color: '#B4570F' }}>
                            Ajustar
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
                {tarjetasDeLaPregunta}
                {visibles.map((a, i) => (
                  <div key={a.clave} className="flex flex-col gap-2">
                    <FichaDeAlojamiento a={a} ids={idsDe(a.clave)} onSalir={() => salirDelAlojamiento(a)} docs={docs} onCosto={() => setCosto(a.clave)} route={route} pago={pago} elegida={elegida} direccionDelViaje={direccion} puerta={a.clave === segmentDayId && puertaAloj ? { onTerminado: () => setPuertaAloj(false), onMano: () => abrirTuAlojamiento(segmentDayId) } : undefined} />
                    {hayGrupo && enOtroSitio({ clave: a.clave, nombre: a.hotel.name ?? '', ids: idsDe(a.clave), nochesIso: a.nochesIso }, sitios, yoId).map((o) => <LineaDeOtroSitio key={o.nombre} gente={gente.filter((p) => o.ids.includes(p.id))} sitio={o.nombre} />)}
                    {i === 0 && tarjetasDePersonas(a)}
                  </div>
                ))}
                {fichaPropia}
              </>
            )}
          </>
        ) : (
          <>
            <CabeceraBloque icono={ICONOS.hotel} titulo="Alojamiento" datos="alojamiento" onClick={alternarBloque} estado="Falta" hecho={false} abierto={desplegado} className="px-0.5" />
            {puertaAloj && <ReservaDelAlojamiento puerta={{ onTerminado: () => setPuertaAloj(false), onMano: () => abrirTuAlojamiento(segmentDayId) }} hotel={{ name: '', precio: null }} segmentDayId={segmentDayId} nombreMostrado={null} conPase={pago} direccionDelViaje={direccion} año={rango?.start ? Number(rango.start.slice(0, 4)) : undefined}>{() => null}</ReservaDelAlojamiento>}
            {desplegado && (
              <div className="flex flex-col gap-3.5">
                {tarjetasDeLaPregunta}
                <div className="flex flex-col gap-2.5">
                  <span className="text-[14px] font-medium">¿Ya tienes alojamiento?</span>
                  <button
                    type="button"
                    onClick={() => setPuertaAloj(true)}
                    data-anadir-alojamiento
                    className="flex h-12 w-full items-center justify-center gap-2 rounded-full text-[14.5px] font-semibold transition-transform active:scale-[.98] btn-claro"
                  >
                    <Icono nombre={ICONOS.hotel} size={15} />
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
      {claveDePuerta && <ReservaDelAlojamiento puerta={{ onTerminado: () => setClaveDePuerta(null), onMano: () => abrirTuAlojamiento(claveDePuerta) }} hotel={{ name: '', precio: null }} segmentDayId={claveDePuerta} nombreMostrado={null} conPase={pago} direccionDelViaje={direccion} año={rango?.start ? Number(rango.start.slice(0, 4)) : undefined}>{() => null}</ReservaDelAlojamiento>}
    </>
  )
}

/**
 * (V109b) UNA FICHA DE ALOJAMIENTO de RESERVAS, para cada hotel del viaje (el primero y los demás): la tarjeta cerrada con su franja amarilla de fechas («21 → 23 dic») y la pastilla de noches («2 noches»);
 * abierta, lo que ya tenía (datos, mapa, «Cómo llegar», reserva). El lápiz abre su hoja y la papelera lo quita. «Cómo llegar» y la dirección son gratis (Eric, V109b).
 */
function FichaDeAlojamiento({ a, ids, onSalir, docs, onCosto, route, pago, elegida, direccionDelViaje, puerta }: { ids: string[]; onSalir: () => void; docs: readonly DocumentoGuardado[]; onCosto: () => void; a: AlojamientoDelViaje; route: Route; pago: boolean; elegida: { id: string; nombre: string } | null; direccionDelViaje: string | null; puerta?: { onTerminado: () => void; onMano: () => void } }) {
  const clave = a.clave
  const esExtra = a.esExtra
  const hotelGuardado = useRouteStore((state) => state.accommodationSelections[clave]) ?? null
  const hotel = hotelGuardado
  const abrirTuAlojamiento = useAlojamientoUi((state) => state.abrirTuAlojamiento)
  const g = useEntradasDelGrupo()
  const puedoBorrar = usePuedoBorrarLaReserva()
  const precio = precioDeAlojamiento(hotel)
  const lugar = lugarDelHotel(route, clave, hotel)
  const punto = lugar.punto
  const rango = route.answers.dateRange
  const nombreHotel = hotel?.name && !(pago && elegida && !esExtra && hotel.name === elegida.nombre) ? hotel.name : null
  const conReserva = reservaConDatos(hotel?.reserva)
  void conReserva
  const quienes = g.gente.filter((p) => ids.includes(p.id))
  // (V120d) Los textos de la tarjeta en grupo: «✓ Tu reserva» con las caras, «Reserva de Luis», «HOTEL DE LUIS».
  const yoId = g.gente.find((p) => p.esYo)?.id ?? null
  const mio = yoId ? datosDeAlojamiento(docs, clave, yoId) : null
  const hayGrupo = g.gente.length >= 2
  // (V129b §1) La papelera: «Para todos» solo administrador o «Puede editar» (o si el hotel es solo mío); los demás, solo lo suyo.
  const { puedeEditar: puedoEditarElViaje } = usePermisosDelViaje()
  const puedoEditarZona = puedoEditarElViaje
  const papeleraDelHotel = (borrar: () => void) => {
    const voy = hayGrupo && Boolean(yoId) && ids.includes(yoId as string)
    const quedanMas = ids.some((id) => id !== yoId)
    if (puedoEditarElViaje || (puedoBorrar(hotel?.puestoPor) && (!voy || !quedanMas)))
      return <PapeleraRoja etiqueta="Quitar el alojamiento" que={queEliminarAlojamiento()} datos="alojamiento" onClick={borrar} soloLoMio={voy && quedanMas ? { pregunta: preguntaQuitarMiSitio(), boton: 'Solo el mío', onSolo: onSalir } : undefined} />
    // Quitarme es cosa mía: sale aunque el bloque sea de solo mirar.
    return voy ? <SoloParaMirarLaReserva.Provider value={false}><PapeleraRoja etiqueta="Quitar mi alojamiento" pregunta={preguntaQuitarMiAlojamiento()} que="tu alojamiento" datos="alojamiento" onClick={onSalir} /></SoloParaMirarLaReserva.Provider> : null
  }
  const [viendoArchivo, setViendoArchivo] = useState<string | null>(null)
  const textos = textosDeLaReserva({ tipo: 'alojamiento', quienes: quienes.map((p) => ({ id: p.id, nombre: nombreDe(p) || '', esYo: p.esYo, esAdmin: p.esAdmin })), hayGrupo })
  const precioMostrado = precioDeMiParte(precio, quienes.length, textos.mia, hayGrupo)
  const zonaCorta = elegida ? elegida.nombre.replace(/\s*\(.*\)\s*$/, '').trim() : ''
  // (V109b §3) Las fechas en formato corto, que siempre cabe: «21 → 24 dic», nunca cortado con «…».
  const fechas = fechasCortas(a.entrada, a.salida)

  return (
    <ReservaDelAlojamiento puerta={puerta} hotel={hotel ?? { name: '', precio: null }} segmentDayId={clave} nombreMostrado={nombreHotel} conPase={pago} direccionDelViaje={esExtra ? null : direccionDelViaje} año={rango?.start ? Number(rango.start.slice(0, 4)) : undefined}>
      {({ reserva, localizador, puedeCambiar, abrirDatos, botonAnadir, subirOtra }) => {
        const dirTexto = esExtra ? lugar.direccion : (reserva?.direccion ?? direccionDelViaje)
        // (V129w §3) La zona elegida es del viaje: la ven todos, tengan o no pase.
        const zonaCajaTexto = !esExtra && elegida && zonaCorta && (pago || useRouteStore.getState().route?.accommodationZone === elegida.id) ? zonaCorta : null
        const hayArchivo = docs.some((d) => d.tipo === 'alojamiento' && d.refId === clave && d.datos?.archivo)
        const archivoDelHotel = docs.find((d) => d.tipo === 'alojamiento' && d.refId === clave && d.datos?.archivo)?.datos?.archivo ?? null
        const botonAnadirSale = Boolean(hotel && !hayArchivo && botonAnadir)
        return (
          <>
          <ReservaPlegable
            datos="aloj"
            atributos={{ 'data-alojamiento-clave': clave }}
            nombreDatos={{ 'data-alojamiento-nombre': '' }}
            foto={null}
            sinMiniatura
            icono="cama"
            nombre={nombreHotel ?? (esExtra ? (hotel?.name || 'Tu alojamiento') : (elegida?.nombre ?? 'Tu alojamiento'))}
            linea={fechas}
            lunas={{ sinFila: !hotel, sinNada: !(hayGrupo && mio?.respuesta?.va && !mio.sumado) && !dirTexto && !localizador && !reserva?.telefono && !zonaCajaTexto && precioMostrado === null && !hayArchivo, entrada: a.entrada, salida: a.salida, noches: a.noches, horas: { entrada: reserva?.horaEntrada ?? null, salida: reserva?.horaSalida ?? null }, rotulo: hayGrupo ? textos.rotuloDeBloque : undefined, textoAbajo: hayGrupo ? <TextoDeFilaConDocumento tipo="alojamiento" rotulo={textos.rotuloDeFila} caras={<CarasPequenas gente={quienes} tam={24} />} /> : reserva ? <TextoDeFilaConDocumento tipo="alojamiento" detalle={localizador ? `Localizador ${localizador}` : null} /> : 'Datos del alojamiento' }}
            iconos={() => (
              <>
                {/* (V45 §1 y §3) El icono de la reserva junto al lápiz: gris con «+» si falta, dorado si está (al tocarlo, sus datos). */}
                {puedeCambiar && hotel && <IconoDeDocumento hay={hayArchivo} tipo="reserva" onAbrir={archivoDelHotel ? () => setViendoArchivo(archivoDelHotel.url) : abrirDatos} directo onAnadir={subirOtra} datos="aloj" />}
                {viendoArchivo && <VisorDeDocumento url={viendoArchivo} titulo="La reserva" onClose={() => setViendoArchivo(null)} />}
                <LapizDeReserva onClick={() => abrirTuAlojamiento(clave)} etiqueta="Cambiar el alojamiento" datos="aloj-arriba" />
                {hotel && papeleraDelHotel(() => quitarConDeshacer('Alojamiento quitado del viaje', () => quitarAlojamiento(clave)))}
                {/* (V129z §5) La tarjeta que es solo la zona también se puede quitar. */}
                {!hotel && puedoEditarZona && <PapeleraRoja etiqueta="Quitar la zona" que="la zona de tu alojamiento" datos="alojamiento" onClick={() => useRouteStore.getState().setAccommodationZone(null)} />}
              </>
            )}
            siempre={hotel && <AvisoDeDocumentoDeReserva clave={`aloj:${clave}`} documento="documento_alojamiento" onSubir={subirOtra} onEscribir={abrirDatos} />}
          >
            <div className="flex flex-col gap-3" data-alojamiento-caja data-tu-zona={pago && elegida && !esExtra ? '' : undefined} data-hotel-puesto={hotel ? '' : undefined}>
              {/* (V113v) Las fechas, las horas y las noches ya se ven en grande: la lista NO las repite. Dirección, localizador, teléfono y, la última, el precio («Tu parte · 120 €» en grupo). Con 2 o más personas va plegada en «Más datos»; solo, abierta. */}
              <div className="bloques-del-billete">
              <FilaDeArchivo docs={docs} tipo="alojamiento" refId={clave} />
              </div>
              {/* (V120d, caso 3) Quien se une después pone aquí lo que le costó, sin mezclar dinero. */}
              {hayGrupo && mio?.respuesta?.va && !mio.sumado && (
                <button type="button" onClick={onCosto} data-lo-que-te-costo className="zona-toque border-none bg-transparent p-0 text-left text-[13.5px] font-semibold underline underline-offset-2" style={{ color: '#6E5018' }}>
                  {mio.precio ? `Lo que te costó · ${precioEnVista(mio.precio)}` : 'Poner lo que te costó'}
                </button>
              )}
              {/* (V129o ampliación §3) Ya subida, la reserva sale en su sitio y el botón no. */}
              {botonAnadirSale && botonAnadir}
              {/* (V129u §4) «Más datos», plegado y el último; sin ningún dato, no sale. */}
              <div className="bloques-del-billete">
              {(() => {
                const filas: (FilaFina | null)[] = [
                                    localizador ? { clave: 'localizador', rotulo: 'Localizador', valor: localizador, d: D_LOCALIZADOR } : null,
                  reserva?.telefono ? { clave: 'telefono', rotulo: 'Teléfono', valor: reserva.telefono, d: D_TELEFONO, onClick: () => llamar(reserva.telefono as string) } : null,
                  zonaCajaTexto ? { clave: 'zona', rotulo: 'Zona', valor: zonaCajaTexto, d: D_ZONA } : null,
                  precioMostrado !== null ? { clave: 'precio', rotulo: textos.rotuloDePrecio, valor: precioEnVista(precioMostrado), eur: true } : null,
                ]
                if (!filas.some(Boolean) && !dirTexto) return null
                return (
                  <MasDatosPlegable resumen={[...(dirTexto ? ['Dirección'] : []), ...filas.flatMap((f) => (f ? [f.rotulo] : []))].join(', ')}>
                  <div data-rejilla-datos="aloj">
                    {/* (V129e §4) La dirección con su «cómo llegar». El mapa y cambiarla, dentro de la hoja (el lápiz). */}
                    {dirTexto && <FilaConComoLlegar clave="direccion" rotulo="Dirección" lugar={dirTexto} punto={esExtra || punto?.direccion === dirTexto ? punto : undefined} sinRaya />}
                    {filas.some(Boolean) && (
                      <div style={{ borderTop: dirTexto ? '1px dotted rgba(181,138,46,.35)' : undefined }}>
                        <ListaFinaDeDatos datos="aloj" filas={filas} />
                      </div>
                    )}
                  </div>
                  </MasDatosPlegable>
                )
              })()}
              </div>
            </div>
          </ReservaPlegable>
          <LineaActualizadoConPapel clave={`alojamiento:${clave}`} />
          </>
        )
      }}
    </ReservaDelAlojamiento>
  )
}

/** (V120d) El alojamiento de quien no puede cambiar el viaje: su propia reserva, con su lápiz y su papelera. */
function FichaPropia({ hotel, docs, datos, otros, persona, yoId }: { hotel: HotelPropio; docs: readonly DocumentoGuardado[]; datos: DocumentoGuardado['datos']; otros: { nombre: string; ids: string[] }[]; persona: (id: string) => Persona | undefined; yoId: string }) {
  const abrir = () => useAlojamientoUi.getState().abrirTuAlojamiento(REF_HOTEL_PROPIO)
  const filas: (FilaFina | null)[] = [
    hotel.direccion ? { clave: 'direccion', rotulo: 'Dirección', valor: hotel.direccion, d: D_FILAS.estacion } : null,
    hotel.localizador ? { clave: 'localizador', rotulo: 'Localizador', valor: hotel.localizador, d: D_LOCALIZADOR } : null,
    datos?.precio ? { clave: 'precio', rotulo: 'Precio', valor: precioEnVista(datos.precio), eur: true } : null,
  ]
  const yo = persona(yoId)
  return (
    <div className="flex flex-col gap-2" data-alojamiento-propio>
      <ReservaPlegable
        datos="aloj"
        atributos={{ 'data-alojamiento-clave': REF_HOTEL_PROPIO }}
        nombreDatos={{ 'data-alojamiento-nombre': '' }}
        foto={null}
        sinMiniatura
        icono="cama"
        nombre={hotel.nombre}
        linea={fechasCortas(hotel.entrada, hotel.salida)}
        lunas={{ entrada: hotel.entrada, salida: hotel.salida, noches: nochesDeFechas(hotel.entrada, hotel.salida).length, horas: { entrada: null, salida: null }, rotulo: 'TU ALOJAMIENTO', textoAbajo: <TextoDeFilaConDocumento tipo="alojamiento" caras={yo ? <CarasPequenas gente={[yo]} tam={24} /> : null} /> }}
        iconos={
          <>
            <LapizDeReserva onClick={abrir} etiqueta="Cambiar el alojamiento" datos="aloj-arriba" />
            <PapeleraRoja etiqueta="Quitar el alojamiento" que={queEliminarAlojamiento()} datos="alojamiento" onClick={() => useDocumentosDeEntrada.getState().quitar(useSyncStore.getState().activeTripId, { tipo: 'alojamiento', refId: REF_HOTEL_PROPIO, clave: yoId })} />
          </>
        }
      >
        <div className="bloques-del-billete" data-alojamiento-caja data-hotel-puesto="">
          <FilaDeArchivo docs={docs} tipo="alojamiento" refId={REF_HOTEL_PROPIO} />
          {filas.some(Boolean) && (
            <MasDatosPlegable resumen={filas.flatMap((f) => (f ? [f.rotulo] : [])).join(', ')}>
              <ListaFinaDeDatos datos="aloj" filas={filas} />
            </MasDatosPlegable>
          )}
        </div>
      </ReservaPlegable>
      {otros.map((o) => (
        <LineaDeOtroSitio key={o.nombre} gente={o.ids.map(persona).filter((p): p is Persona => Boolean(p))} sitio={o.nombre} />
      ))}
    </div>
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

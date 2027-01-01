import { tonoDePersona } from '../../../lib/ninos'
import { cosaDe, yaVasEn } from '../../../lib/yaVas'
import { localizadorDeLaTarjeta } from '../../../lib/localizador'
import { leerReservaParaLaHoja, volverSiEsLaMisma } from './LlegadaYVuelta'
import { textoDelAviso } from '../../../../shared/avisos/textos.js'
import { faltanDelTramo } from '../../../lib/billetesDelGrupo'
import { useEffect, useState, type ReactNode } from 'react'
import { PLURAL_DE_MEDIO } from '../../../lib/medioDelTramo'
import type { Route } from '../../../lib/types'
import { puntoCorto, tripModes, type ArrivalInfo } from '../../../lib/arrivalReturn'
import { legOf, legWord, type LegState } from '../../../lib/reservasLegs'
import { useBilletesDelTramo, type BilletesDelTramo } from '../../../hooks/useBilletesDelTramo'
import { usePermisosDelViaje } from '../../../hooks/usePermisosDelViaje'
import { useDocumentosDeEntrada } from '../../../store/useDocumentosDeEntrada'
import { useRouteStore } from '../../../store/useRouteStore'
import { useAddFlowStore } from '../../../store/useAddFlowStore'
import { inicialDe, nombreDe, useViajeCompartido, type Persona } from '../../../store/useViajeCompartido'
import { useSyncStore } from '../../../store/useSyncStore'
import type { BilleteGuardado } from '../../../store/useBilleteStore'
import { alGuardarQuienVa, claveDeLeg, conOtroVuelo, esDelVuelo, haDichoQueNo, listaDelVuelo, mandaEnElAparte, mismoVuelo, otrosVuelosDe, vaAparte, type Leg, type OtroVuelo } from '../../../lib/vuelosDelGrupo'
import { quienLoCompro } from '../../../lib/vuelosDelGrupo'
import { preguntaQuitarLoMio, preguntaQuitarTramo } from '../../../lib/queEliminar'
import { vaEnLaClave } from '../../../lib/reservaCompartida'
import { grupoDelTramo, chapitaDelGrupo } from '../../../lib/billetesDelGrupo'
import type { DatosDeUnBillete, DocumentoGuardado, VueloAparte } from '../../../lib/entradasPorPersona'
import { ciudadDeSalida, diaEntero, trayectoDeLaMitad } from '../../../lib/billete'
import { fechaLarga } from '../../../lib/fechaLarga'
import type { DatosBilleteLeido } from '../../../lib/billeteLeer'
import { ladoDesdeBillete } from '../../../lib/billeteAplicar'
import { precioEnVista } from '../../../lib/moneda'
import { usePrecioEditable } from '../../../lib/useMoneda'
import type { Importe } from '../../../lib/dinero'
import { marcarDicho, primeraVez } from '../../../lib/avisosUnaVez'
import { Avatar } from '../../ajustes/Avatar'
import { BOTON_CLARO, BOTON_ORO } from '../../ui/botonesOro'
import { ESTILO_TARJETA } from '../../ui/marmol'
import { CampoPrecio } from '../../ui/CampoPrecio'
import { iconoDeMedio } from './BloqueReservas'
import { HojaAbajo } from './HojaAbajo'
import { HojaDelVuelo, type LadoDeHoja, type LadoGuardado } from './HojaDelVuelo'
import { useDineroDeReserva } from './DineroDeReserva'
import { CodigoPantallaCompleta, TarjetaBillete } from './TarjetaBillete'
import { LosDeCadaUno } from './BilletesEnGrupo'
import { useSubirBilleteDeOtro } from './SubirBilleteDeOtro'

/**
 * (V120c) VUELOS, TRENES, AUTOBUSES Y FERRIS: LOS CASOS RAROS en RESERVAS › Llegada y vuelta.
 * Las tarjetas «Aún no tiene vuelo» y «¿Vas en el mismo vuelo que…?», las líneas de «otro vuelo», el vuelo aparte de una persona, «¿Cuánto te costó tu billete?», «¿Lo pagaste tú?» y sus avisos con [Deshacer].
 * CONSULTAS A SUPABASE: ninguna propia; cada toque es el `upsert` de 1 fila de `documentos_de_entrada` (≈ 1 KB, ≈ 5 KB con código) de `useDocumentosDeEntrada`; las filas se leen con la sincronización de siempre.
 */

const ahora = () => new Date().toISOString()
const AZUL = '#1C2230'

const tipoDe = (leg: LegState) => (leg.mode === 'tren' ? 'tren' : leg.mode === 'bus' ? 'bus' : leg.mode === 'ferry' ? 'ferry' : 'vuelo') as DocumentoGuardado['tipo']
const filaDe = (tripId: string, kind: Leg, personaId: string): DocumentoGuardado | null => {
  const s = useDocumentosDeEntrada.getState()
  return (s.tripId === tripId ? s.docs : []).find((d) => d.refId === kind && d.clave === personaId && ['vuelo', 'tren', 'bus', 'ferry'].includes(d.tipo)) ?? null
}

/** Cambia la fila de una persona y devuelve cómo dejarla como estaba. */
export function cambiarFila(tripId: string, leg: LegState, personaId: string, datos: Partial<DatosDeUnBillete>, extra: Partial<Pick<DocumentoGuardado, 'codigo' | 'localizador'>> = {}): () => void {
  const previo = filaDe(tripId, leg.kind, personaId)
  const yoId = useViajeCompartido.getState().gente.find((p) => p.esYo)?.id ?? personaId
  const clave = { tipo: previo?.tipo ?? tipoDe(leg), refId: leg.kind, clave: personaId }
  useDocumentosDeEntrada.getState().poner(tripId, {
    ...(previo ?? { ...clave, para: [], nombre: null, localizador: null, personas: null, codigo: null }),
    // (V123d) La base de datos solo admite la fila si va firmada por quien la escribe.
    subidoPor: yoId,
    ...extra,
    datos: { ...(previo?.datos ?? {}), ...datos },
  })
  return () => {
    if (previo) useDocumentosDeEntrada.getState().poner(tripId, { ...previo, subidoPor: yoId })
    else useDocumentosDeEntrada.getState().quitar(tripId, clave)
  }
}

/** EL aviso de siempre, abajo, con [Deshacer] (y, si hace falta, un segundo botón). */
export function avisarVuelo(mensaje: string, deshacer: () => void, accion?: { texto: string; hacer: () => void }): void {
  useAddFlowStore.setState({ toast: { message: mensaje, previous: useRouteStore.getState().route, previousReservations: useRouteStore.getState().reservations, id: Date.now(), alDeshacer: deshacer, accion, entero: true } })
}

/** (V125g §1) Se AÑADE a alguien: nunca lleva [Deshacer] (se quita desde RESERVAS). Abajo, con su segundo botón si lo hay. */
export function avisarAlta(mensaje: string, accion?: { texto: string; hacer: () => void }): void {
  useAddFlowStore.setState({ toast: { message: mensaje, previous: null, id: Date.now(), accion, plazoMs: 4000, entero: true } })
}

/** (V125g §1) Lo que ha hecho OTRA persona y me llega: solo texto, sin ningún botón, arriba (V45), 5 s. */
export function avisarDeOtro(mensaje: string): void {
  useAddFlowStore.setState({ toast: { message: mensaje, previous: null, id: Date.now(), plazoMs: 5000, arriba: true } })
}

export const Cara = ({ p, tam = 36 }: { p: Persona | undefined; tam?: number }) => <Avatar foto={p?.foto ?? null} inicial={inicialDe(p as never) || '·'} tam={tam} fondo={p ? tonoDePersona(p).fondo : '#F3E7CF'} color={p ? tonoDePersona(p).texto : '#6E5018'} />
export const nombre = (p: Persona | undefined): string => (nombreDe(p) || 'Alguien del viaje').toUpperCase()

/** (V129z §3) ¿He entrado por mi cuenta (mi propia respuesta de «sí voy», de esa marca o posterior)? */
const meUniYo = (fila: DocumentoGuardado | undefined, yoId: string, marca: string): boolean => Boolean(fila && fila.subidoPor === yoId && fila.datos?.respuesta?.va && fila.datos.respuesta.en >= marca)

/** La tarjeta de las dos preguntas: la misma forma y el mismo estilo. */
export function TarjetaDePregunta({ titulo, linea, si, no, datos }: { titulo: string; linea: ReactNode; si: { texto: string; hacer: () => void }; no: { texto: string; hacer: () => void }; datos: Record<string, string> }) {
  return (
    <div className="mx-3.5 mb-3 px-3.5 py-3" {...datos} style={{ borderRadius: 22, background: 'linear-gradient(160deg,#FFFDF8,#FBF3E2)', border: '1.5px solid rgba(181,138,46,.45)' }}>
      {/* (V123g) Sin caras: el nombre ya está escrito en la frase. */}
      <div className="flex items-center gap-3">
        <span className="flex min-w-0 flex-col">
          <span style={{ font: "700 15px 'Geist'", color: AZUL }}>{titulo}</span>
          <span style={{ font: "600 12.5px 'Geist'", color: '#8E6820' }}>{linea}</span>
        </span>
      </div>
      <div className="mt-3 flex gap-2">
        <button type="button" onClick={si.hacer} data-pregunta-si className="h-11 flex-1 rounded-[14px] border-none text-[14.5px] font-bold" style={{ background: 'var(--azul-noche-degradado)', color: '#FBF3E2' }}>{si.texto}</button>
        <button type="button" onClick={no.hacer} data-pregunta-no className="h-11 flex-1 rounded-[14px] text-[14.5px] font-bold btn-claro" >{no.texto}</button>
      </div>
    </div>
  )
}

/** «¿Cuánto te costó tu billete?» (quien se unió con su billete comprado aparte). */
export function HojaLoQueTeCosto({ inicial, onGuardar, onClose, cosa = 'billete' }: { cosa?: 'billete' | 'alojamiento'; inicial: Importe | null; onGuardar: (p: Importe | null) => void; onClose: () => void }) {
  const precio = usePrecioEditable(inicial)
  return (
    <HojaAbajo titleId="hoja-lo-que-costo" onClose={onClose} capa={120} pie={<button type="button" data-costo-guardar onClick={() => { onGuardar(precio.importe); onClose() }} className="h-[54px] w-full" style={{ ...BOTON_ORO, border: 'none', borderRadius: 999, font: "700 16px 'Geist'" }}>Guardar</button>}>
      <h2 id="hoja-lo-que-costo" data-titulo-de-hoja="1" className="max-w-[calc(100%-3rem)] titulo-de-hoja text-[25px] leading-[1.05] text-text">¿Cuánto te costó tu {cosa}?</h2>
      <div className="mt-4" data-lo-que-costo><CampoPrecio estado={precio} etiqueta="Lo que te costó" ayuda="" /></div>
    </HojaAbajo>
  )
}

export function HojaLoPagasteTu({ persona, precio, onSi, onNo, onClose, cosa = 'billete' }: { cosa?: 'billete' | 'alojamiento'; persona: Persona | undefined; precio: Importe; onSi: () => void; onNo: () => void; onClose: () => void }) {
  return (
    <HojaAbajo titleId="hoja-lo-pagaste" onClose={onClose} capa={120}>
      <Cara p={persona} tam={44} />
      <h2 id="hoja-lo-pagaste" data-titulo-de-hoja="1" className="mt-2 titulo-de-hoja text-[25px] leading-[1.05] text-text">¿Lo pagaste tú?</h2>
      <p className="mt-2 text-[14.5px] text-text/70">{nombre(persona)} ya puso lo que le costó su {cosa}: <strong>{precioEnVista(precio)}</strong>.</p>
      <div className="mt-4 grid grid-cols-2 gap-2.5">
        <button type="button" data-lo-pague-si onClick={onSi} className="min-h-[54px] px-3" style={{ ...BOTON_ORO, border: 'none', borderRadius: 16, font: "700 14.5px 'Geist'" }}>Sí, lo pagué yo</button>
        <button type="button" data-lo-pague-no onClick={onNo} className="min-h-[54px] px-3" style={{ ...BOTON_CLARO, borderRadius: 16, font: "700 14.5px 'Geist'" }}>No, lo pagó {nombre(persona)}</button>
      </div>
    </HojaAbajo>
  )
}

interface Aparte {
  leg: Leg
  personaId: string
  leido?: DatosBilleteLeido | null
}

/** La hoja «Vuelo de ABUELA» (o «Tu vuelo» cuando voy aparte): la de siempre, vacía, y guarda en la fila de cada uno de los que van en él. */
function HojaVueloAparte({ route, info, aparte, onClose }: { route: Route; info: ArrivalInfo; aparte: Aparte; onClose: () => void }) {
  const tripId = useSyncStore((s) => s.activeTripId)
  const gente = useViajeCompartido((s) => s.gente)
  const yoId = gente.find((p) => p.esYo)?.id ?? null
  const persona = gente.find((p) => p.id === aparte.personaId)
  const mia = aparte.personaId === yoId
  const ida = legOf(route, info, 'arrival')
  const vuelta = legOf(route, info, 'departure')
  const ciudadFuera = ciudadDeSalida(route)
  const previa = tripId ? filaDe(tripId, aparte.leg, aparte.personaId) : null
  const dinero = useDineroDeReserva({ para: previa?.datos?.para ?? [aparte.personaId], precio: previa?.datos?.precio ?? null, pagado: previa?.datos?.pagadoPor ?? (yoId ? [yoId] : null), marcarTodos: false })
  const lado = (leg: LegState): LadoDeHoja => {
    const fila = tripId ? filaDe(tripId, leg.kind, aparte.personaId) : null
    const d = fila?.datos
    const v = d?.vuelo
    const l = aparte.leido && aparte.leg === leg.kind ? ladoDesdeBillete(leg, aparte.leido, ciudadFuera) : null
    return {
      activo: leg.mode !== 'coche',
      tocado: Boolean(l),
      hora: l?.hora ?? v?.hora ?? null,
      punto: l?.punto ?? v?.punto ?? null,
      fecha: leg.dateIso,
      hecho: Boolean(v),
      dias: leg.dateIso ? [{ iso: leg.dateIso, texto: fechaLarga(leg.dateIso) }] : [],
      diasFijos: true,
      puntos: leg.points.map(puntoCorto),
      etiquetaPunto: leg.mode === 'avion' ? 'Aeropuerto' : leg.mode === 'ferry' ? 'Puerto' : 'Estación',
      puntoObligatorio: leg.hasButtons,
      llega: leg.kind === 'arrival',
      extras: leg.mode === 'coche' ? undefined : {
        etiquetaCodigo: legWord(leg.mode).refLabel,
        etiquetaCompania: legWord(leg.mode).companiaLabel,
        nombre: legWord(leg.mode).noun,
        codigo: l?.codigo ?? v?.codigo ?? '',
        compania: l?.compania ?? v?.compania ?? '',
        otroPunto: l?.otroPunto ?? v?.otroPunto ?? '',
        otroPuntoPorDefecto: ciudadFuera,
        otraHora: l?.otraHora ?? v?.otraHora ?? null,
        privados: { codigo: l && aparte.leido?.codigo ? aparte.leido.codigo : (fila?.codigo ?? null), localizador: l?.localizador ?? fila?.localizador ?? '', terminal: l?.terminal ?? d?.terminal ?? '', asiento: l?.asiento ?? d?.asiento ?? '', coche: l?.coche ?? d?.coche ?? '', embarque: d?.embarque ?? null, puerta: d?.puerta ?? '', equipaje: d?.equipaje ?? '', altura: l?.altura ?? d?.altura ?? '' },
        conCoche: leg.mode === 'tren' || leg.mode === 'bus',
        icono: iconoDeMedio(leg.mode),
      },
    }
  }
  const noun = legWord((ida.mode !== 'coche' ? ida : vuelta).mode).noun
  const Noun = noun.charAt(0).toUpperCase() + noun.slice(1)
  const docsAqui = useDocumentosDeEntrada((s) => (s.tripId === tripId ? s.docs : SIN_DOCS))
  // (V123d §2) Las personas de este vuelo aparte no están «ocupadas» por él; las demás con vuelo de ese tramo, sí.
  const ocupadasEn = (leg: LegState): string[] => {
    const datosDe = (id: string) => docsAqui.find((d) => d.refId === leg.kind && d.clave === id)?.datos
    const ids = gente.map((p) => p.id)
    const comunPuesto = leg.done && leg.mode !== 'coche'
    const elMio = otrosVuelosDe(comunPuesto ? route : null, leg.kind, docsAqui, ids).find((o) => o.ids.includes(aparte.personaId))?.ids ?? []
    return conOtroVuelo({ route: comunPuesto ? route : null, leg: leg.kind, ids, datosDe, destino: [...elMio, aparte.personaId], comunPuesto })
  }
  const guardar = (gIda: LadoGuardado, gVuelta: LadoGuardado) => {
    if (!tripId) return
    const todosMarcados = dinero.solo ? [aparte.personaId] : dinero.paraIds
    const limpio = (t: string | null | undefined) => (t ?? '').trim() || null
    let precioPuesto = false
    let unido: { leg: LegState; comun: string } | null = null
    const deshacer: (() => void)[] = []
    for (const [leg, g] of [[ida, gIda], [vuelta, gVuelta]] as const) {
      if (leg.mode === 'coche' || !g.puesto) continue
      const ocupadas = ocupadasEn(leg)
      const marcados = todosMarcados.filter((id) => !ocupadas.includes(id))
      const codigo = limpio(g.codigo)?.replace(/\s+/g, '').toUpperCase() ?? null
      const igual = leg.done && mismoVuelo({ codigo, hora: g.hora }, { codigo: leg.codigo, hora: leg.time })
      const vuelo: VueloAparte = { compania: limpio(g.compania), codigo, hora: g.hora, otraHora: g.otraHora, otroPunto: limpio(g.otroPunto), punto: g.punto }
      const nuevoPrecio = precioPuesto ? null : dinero.precio.importe
      precioPuesto = precioPuesto || Boolean(nuevoPrecio)
      for (const id of marcados) {
        const titular = id === aparte.personaId
        const dePersona: Partial<DatosDeUnBillete> = {
          // El mismo vuelo que el del grupo: entra en él; si no, va aparte.
          respuesta: { va: Boolean(igual), en: ahora() },
          vuelo: igual ? null : vuelo,
          otroVuelo: !igual,
          creadoPor: yoId,
          numero: codigo,
          hora: g.hora,
          ...(titular ? { asiento: limpio(g.asiento), terminal: limpio(g.terminal), coche: limpio(g.coche), embarque: limpio(g.embarque), puerta: limpio(g.puerta), equipaje: limpio(g.equipaje), altura: limpio(g.altura), precio: nuevoPrecio, pagadoPor: nuevoPrecio ? dinero.pagadoIds : null, para: nuevoPrecio ? marcados : null, sumado: null } : {}),
        }
        deshacer.push(cambiarFila(tripId, leg, id, dePersona, titular ? { localizador: limpio(g.localizador), ...(g.codigoTarjeta !== undefined ? { codigo: g.codigoTarjeta } : aparte.leido?.codigo && aparte.leg === leg.kind ? { codigo: aparte.leido.codigo } : {}) } : {}))
      }
      if (igual) unido = { leg, comun: leg.codigo ?? '' }
    }
    if (unido) avisarAlta(mia ? `Ya vas en el ${noun} ${unido.comun}` : `${nombre(persona)} va en este ${noun}`)
  }
  return (
    <HojaDelVuelo
      titulo={mia ? `Tu ${noun}` : `${Noun} de ${nombre(persona)}`}
      textoGuardar={aparte.leido ? 'Guardar' : `Guardar el ${noun}`}
      datos="aparte"
      titular={aparte.personaId}
      conVuelo
      // (V129j §2) El botón junto a la X, también en el vuelo de una persona.
      leerReserva={async (archivo) => {
        const r = await leerReservaParaLaHoja({ route, ida, vuelta, ciudadFuera }, archivo)
        // (V129v) Es la reserva del grupo y yo me había quitado: vuelvo a entrar.
        if (r.d && mia && (await volverSiEsLaMisma(route, r.res, yoId, archivo, onClose))) return {}
        return r.res
      }}
      ladoInicial={aparte.leg === 'arrival' ? 'ida' : 'vuelta'}
      lados={{ ida: lado(ida), vuelta: lado(vuelta) }}
      grupo={{
        solo: dinero.solo,
        quien: (l) => dinero.bloque('vuelo', tipoDe(ida.mode !== 'coche' ? ida : vuelta) as never, undefined, { ids: ocupadasEn(l === 'ida' ? ida : vuelta), nota: `Ya tiene su ${noun}` }, 'quien'),
        marcados: (l) => dinero.paraIds.filter((id) => !ocupadasEn(l === 'ida' ? ida : vuelta).includes(id)),
        ocupadas: (l) => ocupadasEn(l === 'ida' ? ida : vuelta),
        marcar: (id) => { if (!dinero.paraIds.includes(id)) dinero.setPara([...dinero.paraIds, id]) },
        fijar: (ids) => dinero.setPara(ids),
      }}
      extra={(l) => dinero.bloque('vuelo', tipoDe(ida.mode !== 'coche' ? ida : vuelta) as never, undefined, { ids: ocupadasEn(l === 'ida' ? ida : vuelta), nota: `Ya tiene su ${noun}` }, 'dinero')}
      onClose={onClose}
      onGuardar={(a, b) => { guardar(a, b); onClose() }}
    />
  )
}

/** El billete de un vuelo aparte (mío, o el que yo le puse a alguien). */
function BloqueAparte({ route, leg, uso, grupo, ciudad, onEditar }: { route: Route; leg: LegState; uso: BilletesDelTramo; grupo: OtroVuelo; ciudad: string; onEditar: (personaId: string) => void }) {
  const tripId = useSyncStore((s) => s.activeTripId)
  const todas = useDocumentosDeEntrada((s) => s.docs)
  const [ampliado, setAmpliado] = useState(false)
  const yoId = uso.yoId
  const voy = Boolean(yoId && grupo.ids.includes(yoId))
  const titular = voy ? yoId! : grupo.ids[0]
  const docs = todas.filter((d) => d.refId === leg.kind && grupo.ids.includes(d.clave)).map((d) => ({ ...d, datos: { ...d.datos, otroVuelo: false } }))
  const fila = docs.find((d) => d.clave === titular) ?? null
  const gente = uso.gente.filter((p) => grupo.ids.includes(p.id))
  const g = grupoDelTramo(docs, gente, yoId, grupo.ids)
  const usoAqui: BilletesDelTramo = { ...uso, grupo: g }
  const v = grupo.vuelo
  const punto = leg.points.find((p) => puntoCorto(p) === v.punto) ?? leg.point
  const sinteticoLeg: LegState = { ...leg, time: v.hora ?? null, codigo: v.codigo ?? null, compania: v.compania ?? null, point: punto, otroPunto: v.otroPunto ?? null, otraHora: v.otraHora ?? null, done: true }
  const sub = useSubirBilleteDeOtro({ route, leg: sinteticoLeg, uso: usoAqui })
  const d: DatosDeUnBillete = fila?.datos ?? {}
  const billete: BilleteGuardado | null = fila ? { horaRoma: v.hora ?? null, localizador: fila.localizador, terminal: d.terminal ?? null, asiento: d.asiento ?? null, coche: d.coche ?? null, embarque: d.embarque ?? null, puerta: d.puerta ?? null, equipaje: d.equipaje ?? null, altura: d.altura ?? null, codigo: fila.codigo ?? null, codigoFuera: null, dueno: titular, actualizado: fila.actualizado } : null
  const esIda = leg.kind === 'arrival'
  const ciudadFuera = ciudadDeSalida(route)
  const fecha = leg.dateIso ? fechaLarga(leg.dateIso).replace(/^./, (c) => c.toUpperCase()) : `Día ${leg.dayNumber}`
  const trayecto = trayectoDeLaMitad({ kind: esIda ? 'llegada' : 'vuelta', ciudadFuera, otroPunto: sinteticoLeg.otroPunto, ciudadRoma: ciudad, puntoRoma: punto })
  const noun = legWord(leg.mode).noun
  const comunPuesto = Boolean(leg.time)
  const quitarA = (ids: readonly string[]) => {
    if (!tripId) return
    // Sin vuelo del grupo, quitarse no es «no voy en el del grupo»: la fila queda sin respuesta.
    for (const id of ids) cambiarFila(tripId, leg, id, { vuelo: null, otroVuelo: false, respuesta: comunPuesto ? { va: false, en: ahora() } : null, precio: null, pagadoPor: null, para: null, sumado: null })
  }
  // (V123d §1 y §3) Lo cambia y lo quita quien lo puso, con el permiso que sea; los demás solo se quitan a sí mismos y tocan su billete.
  const soyAdmin = Boolean(uso.gente.find((p) => p.esYo)?.esAdmin)
  const manda = mandaEnElAparte({ yoId, puestoPor: docs.find((d) => d.datos?.creadoPor)?.datos?.creadoPor, ids: grupo.ids, genteIds: uso.gente.map((p) => p.id), soyAdmin, sinApp: new Set(uso.gente.filter((p) => p.sinJutrip).map((p) => p.id)) })
  const soloYo = () => { if (yoId) quitarA([yoId]) }
  const papelera = manda
    ? voy && grupo.ids.length > 1
      ? { soloLoMio: { pregunta: preguntaQuitarTramo(leg.mode), boton: 'Solo el mío' as const, onSolo: soloYo } }
      : undefined
    : voy
      ? { onClick: soloYo, pregunta: preguntaQuitarLoMio(leg.mode, esIda, false) }
      : { oculta: true }
  const nombreBloque = voy ? undefined : `${noun.toUpperCase()} DE ${nombre(uso.gente.find((p) => p.id === titular))}`
  return (
    <div data-vuelo-aparte={leg.kind} data-vuelo-aparte-de={titular}>
      <TarjetaBillete
        leg={sinteticoLeg}
        clave={`aparte-${leg.kind}-${titular}`}
        rotulo={nombreBloque}
        trayecto={trayecto}
        fecha={fecha}
        billete={billete}
        duracion={null}
        horaFuera={sinteticoLeg.otraHora}
        onCambiar={() => { if (manda) onEditar(titular); else if (yoId) sub.cambiarDe(yoId) }}
        onDatos={() => { if (manda) onEditar(titular); else if (yoId) sub.cambiarDe(yoId) }}
        onAnadirTarjeta={() => { if (manda) onEditar(titular); else if (yoId) sub.anadirDe(yoId) }}
        onQuitar={() => quitarA(grupo.ids)}
        papelera={papelera}
        onAmpliar={() => setAmpliado(true)}
        miQr={docs.some((d) => d.clave === yoId && d.refId === leg.kind && Boolean(d.codigo?.dibujo || d.codigo?.imagen))}
        enGrupo={{ chapita: chapitaDelGrupo(g), plegarDatos: g.hayGrupo, resumenDatos: '', billetes: { puestos: g.conBillete, total: g.total, faltan: faltanDelTramo(g, usoAqui.yoId) }, localizador: [g.yo, ...g.losDemas].map((x) => localizadorDeLaTarjeta(x?.doc)).find(Boolean) ?? null, lista: <LosDeCadaUno grupo={g} uso={usoAqui} localizador={[g.yo, ...g.losDemas].map((x) => localizadorDeLaTarjeta(x?.doc)).find(Boolean)} datos={leg.kind} onAnadirDe={sub.anadirDe} onCambiarDe={sub.cambiarDe} onInvitar={() => undefined} /> }}
      />
      {sub.nodos}
      {ampliado && fila?.codigo && <CodigoPantallaCompleta codigo={fila.codigo} rotulo={voy ? 'Tu billete' : `Billete de ${nombre(uso.gente.find((p) => p.id === titular))}`} titulo={[v.codigo, ciudad].filter(Boolean).join(' · ')} cuando={[diaEntero(leg.dateIso), esIda ? v.otraHora : v.hora].filter(Boolean).join(' · ')} pie="" datos={[]} quienId={titular} onClose={() => setAmpliado(false)} />}
    </div>
  )
}

type Opcion = { clave: string; ids: string[]; vuelo: VueloAparte; otro?: OtroVuelo }

/** Todo lo de los casos raros de UNA mitad. `comun`: el billete del vuelo del grupo (o «Falta…»). `vacio`: lo que ve quien no va en él y aún no tiene el suyo. */
export function useCasosDeVuelo(route: Route, info: ArrivalInfo, ciudad: string) {
  const tripId = useSyncStore((s) => s.activeTripId)
  const usoIda = useBilletesDelTramo(route, 'arrival')
  const usoVuelta = useBilletesDelTramo(route, 'departure')
  const docs = useDocumentosDeEntrada((s) => (s.tripId === tripId ? s.docs : SIN_DOCS))
  const { puedeEditar, soloRecomienda } = usePermisosDelViaje()
  const [aparte, setAparte] = useState<Aparte | null>(null)
  const [costo, setCosto] = useState<Leg | null>(null)
  const [ocultas, setOcultas] = useState<string[]>([])
  const gente = usoIda.gente
  const yoId = usoIda.yoId
  const yo = gente.find((p) => p.id === yoId)
  const enGrupo = gente.length > 1 && Boolean(yoId) && Boolean(tripId)
  const datosDe = (kind: Leg) => (id: string) => docs.find((d) => d.refId === kind && d.clave === id)?.datos
  const comunPuesto = (kind: Leg) => Boolean(kind === 'arrival' ? route.arrivalFlightTime : route.departureFlightTime)
  /** (V123d §3) Sin vuelo del grupo, quien tiene el suyo aparte lo ve como suyo (las marcas del que se quitó ya no cuentan). */
  const rutaDe = (kind: Leg) => (comunPuesto(kind) ? route : null)
  const vanDe = (kind: Leg) => gente.filter((p) => esDelVuelo(rutaDe(kind), kind, p.id, datosDe(kind)(p.id)))
  const ids = gente.map((p) => p.id)

  /** ¿Voy yo en el vuelo del grupo de esta mitad? */
  const voy = (kind: Leg) => !enGrupo || esDelVuelo(rutaDe(kind), kind, yoId!, datosDe(kind)(yoId!))

  const textoDelVuelo = (leg: LegState, v: VueloAparte) => {
    const punto = leg.points.find((p) => puntoCorto(p) === v.punto) ?? leg.point
    const t = trayectoDeLaMitad({ kind: leg.kind === 'arrival' ? 'llegada' : 'vuelta', ciudadFuera: ciudadDeSalida(route), otroPunto: v.otroPunto ?? null, ciudadRoma: ciudad, puntoRoma: punto })
    return [t, v.codigo, leg.kind === 'arrival' ? (v.otraHora ?? v.hora) : v.hora].filter(Boolean).join(' · ')
  }
  const comunDe = (leg: LegState): VueloAparte => ({ codigo: leg.codigo, hora: leg.time, otraHora: leg.otraHora, otroPunto: leg.otroPunto, punto: leg.point ? puntoCorto(leg.point) : null })

  const apuntarEn = (leg: LegState, id: string, otro?: OtroVuelo) =>
    cambiarFila(tripId!, leg, id, otro
      ? { respuesta: { va: false, en: ahora() }, vuelo: otro.vuelo, otroVuelo: true, ...(id === yoId ? { creadoPor: yoId } : {}), numero: otro.vuelo.codigo ?? null, hora: otro.vuelo.hora ?? null }
      : { respuesta: { va: true, en: ahora() }, vuelo: null, otroVuelo: false })
  /** (V123g) [Sí] a la ida y la vuelta a la vez: un solo aviso, un solo [Deshacer]. */
  const unirseALosDos = (pares: [LegState, Opcion][]) => {
    if (!tripId || !yoId) return
    pares.forEach(([leg, o]) => apuntarEn(leg, yoId, o.otro))
    const [leg, o] = pares[0]
    const jefe = vanDe(leg.kind).find((p) => p.esAdmin) ?? vanDe(leg.kind)[0]
    const de = nombre(gente.find((p) => p.id === (o.otro ? o.ids[0] : jefe?.id)))
    const plural = pares[0][0].mode === pares[1][0].mode ? PLURAL_DE_MEDIO[leg.mode] : 'trayectos'
    const dueno = o.otro ? o.ids[0] : quienLoCompro(rutaDe(leg.kind), claveDeLeg(leg.kind), ids, gente.find((p) => p.esAdmin)?.id ?? null)
    avisarAlta(yaVasEn(cosaDe(plural, false, true), dueno === yoId, de), o.otro ? undefined : { texto: 'Poner lo que te costó', hacer: () => setCosto(leg.kind) })
  }
  const unirse = (leg: LegState, id: string, otro?: OtroVuelo) => {
    if (!tripId) return
    const quien = gente.find((p) => p.id === id)
    const noun = legWord(leg.mode).noun
    const jefe = vanDe(leg.kind).find((p) => p.esAdmin) ?? vanDe(leg.kind)[0]
    apuntarEn(leg, id, otro)
    if (id === yoId) {
      const de = nombre(gente.find((p) => p.id === (otro ? otro.ids[0] : jefe?.id)))
      const dueno = otro ? otro.ids[0] : quienLoCompro(rutaDe(leg.kind), claveDeLeg(leg.kind), ids, gente.find((p) => p.esAdmin)?.id ?? null)
      avisarAlta(yaVasEn(cosaDe(noun), dueno === yoId, de), otro ? undefined : { texto: 'Poner lo que te costó', hacer: () => setCosto(leg.kind) })
    } else avisarAlta(`${nombre(quien)} va en ${voy(leg.kind) ? 'tu' : 'este'} ${noun}`)
  }
  const decirNo = (leg: LegState) => {
    if (!tripId || !yoId) return
    cambiarFila(tripId, leg, yoId, { respuesta: { va: false, en: ahora() } })
    // (V131a §10) Sin [Deshacer]: acaba de contestar una pregunta.
    avisarDeOtro(`No vas en ese ${legWord(leg.mode).noun}`)
  }

  /** «¿Vas en el mismo vuelo que…?»: los vuelos de otros a los que me puedo apuntar en ese tramo (a quien no tiene vuelo y otro ya sí). */
  const opcionesDe = (leg: LegState): Opcion[] => {
    const kind = leg.kind
    if (leg.mode === 'coche' || !enGrupo || !tripId || voy(kind)) return []
    const otros = otrosVuelosDe(rutaDe(kind), kind, docs, ids)
    if (otros.some((o) => o.ids.includes(yoId!)) || haDichoQueNo(route, kind, yoId!, datosDe(kind)(yoId!))) return []
    const comunes = vanDe(kind).map((p) => p.id)
    const opciones: Opcion[] = []
    if (leg.done && comunes.length > 0) opciones.push({ clave: 'comun', ids: comunes, vuelo: comunDe(leg) })
    for (const o of otros) opciones.push({ ...o, otro: o })
    return opciones.filter((o) => !ocultas.includes(`${kind}|${o.clave}`))
  }
  const quienes = (o: Opcion, kind: LegState['kind']): string => {
    const jefe = gente.find((p) => o.ids.includes(p.id) && p.esAdmin) ?? gente.find((p) => p.id === o.ids[0])
    // (V129v §3) Solo quien compró la reserva del grupo; en un vuelo aparte, quien manda en él.
    const compro = o.otro ? jefe?.id : quienLoCompro(route, claveDeLeg(kind), o.ids, gente.find((p) => p.esAdmin)?.id ?? null)
    return nombre(gente.find((p) => p.id === compro) ?? jefe)
  }
  const noQuiero = (leg: LegState, o: Opcion) => (o.otro ? setOcultas((a) => [...a, `${leg.kind}|${o.clave}`]) : decirNo(leg))

  /** (V123g) Los mismos van en la ida y en la vuelta: UNA sola tarjeta con las dos líneas; [Sí] apunta en los dos. `claves`: las preguntas que ya no salen sueltas. */
  const juntas = (ida: LegState, vuelta: LegState): { nodos: ReactNode; claves: Set<string> } => {
    const claves = new Set<string>()
    const igualesQue = (a: Opcion) => [...a.ids].sort().join()
    const deVuelta = opcionesDe(vuelta)
    const nodos = opcionesDe(ida).slice(0, 2).map((a) => {
      const b = deVuelta.find((o) => igualesQue(o) === igualesQue(a) && !claves.has(`departure|${o.clave}`))
      if (!b) return null
      claves.add(`arrival|${a.clave}`)
      claves.add(`departure|${b.clave}`)
      const plural = ida.mode === vuelta.mode ? PLURAL_DE_MEDIO[ida.mode] : 'trayectos'
      return (
        <TarjetaDePregunta
          key={a.clave}
          datos={{ 'data-mismos-vuelos': '' }}
          titulo={`¿Vas en los mismos ${plural} que ${quienes(a, ida.kind)}?`}
          linea={<><span className="block">Ida · {textoDelVuelo(ida, a.vuelo)}</span><span className="block">Vuelta · {textoDelVuelo(vuelta, b.vuelo)}</span></>}
          si={{ texto: 'Sí', hacer: () => unirseALosDos([[ida, a], [vuelta, b]]) }}
          no={{ texto: 'No', hacer: () => { noQuiero(ida, a); noQuiero(vuelta, b) } }}
        />
      )
    })
    return { nodos, claves }
  }

  const vista = (leg: LegState, comun: ReactNode, vacio: ReactNode, yaPreguntadas: ReadonlySet<string> = new Set()): ReactNode => {
    const kind = leg.kind
    if (leg.mode === 'coche' || !enGrupo || !tripId) return comun
    const uso = kind === 'arrival' ? usoIda : usoVuelta
    const otros = otrosVuelosDe(rutaDe(kind), kind, docs, ids)
    const enComun = voy(kind)
    const mio = otros.find((o) => o.ids.includes(yoId!)) ?? null
    const noun = legWord(leg.mode).noun
    const sustantivo = kind === 'arrival' ? 'ida' : 'vuelta'
    // Los bloques: mi vuelo aparte y los que yo he puesto (o, si administro, los de quien va sin la app).
    const bloques = otros.filter((o) => o === mio || o.ids.some((id) => datosDe(kind)(id)?.creadoPor === yoId || (Boolean(yo?.esAdmin) && Boolean(gente.find((p) => p.id === id)?.sinJutrip))))
    // Las líneas: el resto de vuelos en los que no voy.
    const lineas: { clave: string; ids: string[]; vuelo: VueloAparte }[] = otros.filter((o) => !bloques.includes(o))
    const comunes = vanDe(kind).map((p) => p.id)
    if (!enComun && mio && leg.done && comunes.length > 0) lineas.push({ clave: 'comun', ids: comunes, vuelo: comunDe(leg) })
    const sinVuelo = puedeEditar && leg.done
      ? gente.filter((p) => p.id !== yoId && !comunes.includes(p.id) && !route.preguntasQuitadas?.includes(`${claveDeLeg(kind)}:${p.id}`) && !vaAparte(route, kind, p.id, datosDe(kind)(p.id)) && (!haDichoQueNo(route, kind, p.id, datosDe(kind)(p.id)) || Boolean(datosDe(kind)(p.id)?.seBajo)))
      : []
    const preguntas = opcionesDe(leg).filter((o) => !yaPreguntadas.has(`${kind}|${o.clave}`)).slice(0, 2)
    return (
      <>
        {enComun ? comun : (
          <>
            {preguntas.map((o) => (
              <TarjetaDePregunta
                key={o.clave}
                datos={{ 'data-mismo-vuelo': kind }}
                titulo={`¿Vas en el mismo ${noun} que ${quienes(o, leg.kind)}?`}
                linea={textoDelVuelo(leg, o.vuelo)}
                si={{ texto: 'Sí', hacer: () => unirse(leg, yoId!, o.otro) }}
                no={{ texto: 'No', hacer: () => noQuiero(leg, o) }}
              />
            ))}
            {!mio && vacio}
          </>
        )}
        {bloques.map((o) => <BloqueAparte key={o.clave} route={route} leg={leg} uso={uso} grupo={o} ciudad={ciudad} onEditar={(id) => setAparte({ leg: kind, personaId: id })} />)}
        {lineas.map((o) => (
          <div key={o.clave} data-linea-otro-vuelo={kind} className="mx-3.5 mb-3 flex items-center gap-2 px-3 py-2" style={{ ...ESTILO_TARJETA, borderRadius: 14 }}>
            <span className="flex flex-none -space-x-1.5">{o.ids.slice(0, 3).map((id) => <Cara key={id} p={gente.find((p) => p.id === id)} tam={24} />)}</span>
            <span className="min-w-0 flex-1 text-[13px] text-text/70">
              {kind === 'arrival' ? (o.ids.length > 1 ? 'Llegan' : 'Llega') : o.ids.length > 1 ? 'Salen' : 'Sale'} en otro {noun}
              {[o.vuelo.hora, o.vuelo.punto].filter(Boolean).map((t) => ` · ${t}`).join('')}
            </span>
          </div>
        ))}
        {sinVuelo.map((p) => (
          <TarjetaDePregunta
            key={p.id}
            datos={{ 'data-sin-vuelo': kind, 'data-sin-vuelo-de': p.id }}
            titulo={nombre(p)}
            linea={`Aún no tiene ${noun} de ${sustantivo}`}
            si={{ texto: 'Va en este', hacer: () => unirse(leg, p.id) }}
            // (V129g §3) Con la app, lo pondrá ella: la tarjeta se va. Sin la app, se abre la hoja.
            no={{ texto: `Su ${noun}`, hacer: () => (p.sinJutrip ? setAparte({ leg: kind, personaId: p.id }) : useRouteStore.getState().quitarPregunta(claveDeLeg(kind), p.id)) }}
          />
        ))}
      </>
    )
  }

  /** La hoja «Tu vuelo» de quien no va en el del grupo. Devuelve false si voy en él (entonces sigue la de siempre). */
  const abrirMio = (kind: Leg, leido: DatosBilleteLeido | null = null): boolean => {
    // (V123d §3) Con «Recomendar» y sin vuelo del grupo, el que pone es el suyo.
    if (!enGrupo || (voy(kind) && !(soloRecomienda && !comunPuesto(kind)))) return false
    // (V129k §3) Volver a subir la reserva de un vuelo que ya está (mismo número y día): se entra en ESE vuelo, nunca hay dos.
    const sinEspacios = (v: string | null | undefined) => (v ?? '').replace(/\s/g, '').toUpperCase()
    const leg = legOf(route, info, kind)
    const numeroDelGrupo = kind === 'arrival' ? route.arrivalCodigo : route.departureCodigo
    if (leido?.numero && comunPuesto(kind) && sinEspacios(leido.numero) === sinEspacios(numeroDelGrupo) && (!leido.fecha || !leg.dateIso || leido.fecha === leg.dateIso)) {
      unirse(leg, yoId!)
      // Otro localizador y sin más nombres en el papel: comprado aparte, con su precio en la cuenta de cada uno.
      const esMio = quienLoCompro(rutaDe(kind), claveDeLeg(kind), ids, gente.find((p) => p.esAdmin)?.id ?? null) === yoId
      const jefe = vanDe(kind).find((p) => p.esAdmin) ?? vanDe(kind)[0]
      const suyo = jefe && tripId ? (filaDe(tripId, kind, jefe.id)?.localizador ?? '') : ''
      if (tripId && leido.total && (leido.pasajeros?.length ?? 0) <= 1 && suyo && leido.localizador && sinEspacios(suyo) !== sinEspacios(leido.localizador)) {
        const importe = leido.total
        cambiarFila(tripId, leg, yoId!, { precio: importe, pagadoPor: [yoId!] }, { localizador: leido.localizador })
        avisarDeOtro(`${yaVasEn(cosaDe(legWord(leg.mode).noun), esMio, nombre(jefe))} · Tu billete, comprado aparte: ${precioEnVista(importe)}`)
      } else {
        // (V129q §1) El aviso de haber entrado en ese vuelo, también arriba.
        avisarDeOtro(yaVasEn(cosaDe(legWord(leg.mode).noun), esMio, nombre(jefe)))
      }
      return true
    }
    setAparte({ leg: kind, personaId: yoId!, leido })
    return true
  }
  /** ¿Tengo mi vuelo (el del grupo o uno aparte) en esta mitad? */
  const tengo = (leg: LegState) => (voy(leg.kind) ? leg.done : Boolean(datosDe(leg.kind)(yoId!)?.vuelo || datosDe(leg.kind)(yoId!)?.otroVuelo))

  const legCosto = costo ? legOf(route, info, costo) : null
  const nodos = (
    <>
      {aparte && <HojaVueloAparte key={`${aparte.leg}-${aparte.personaId}`} route={route} info={info} aparte={aparte} onClose={() => setAparte(null)} />}
      {legCosto && tripId && yoId && (
        <HojaLoQueTeCosto
          inicial={filaDe(tripId, legCosto.kind, yoId)?.datos?.precio ?? null}
          onClose={() => setCosto(null)}
          onGuardar={(p) => void cambiarFila(tripId, legCosto, yoId, { precio: p, pagadoPor: p ? [yoId] : null, para: p ? [yoId] : null, sumado: null })}
        />
      )}
    </>
  )
  /** (V121a §3) Mi vuelo aparte, para DÍAS: el mismo bloque de RESERVAS. null = aún no tengo el mío. */
  const miBloque = (leg: LegState): ReactNode => {
    const mio = otrosVuelosDe(rutaDe(leg.kind), leg.kind, docs, ids).find((o) => o.ids.includes(yoId!))
    return mio ? <BloqueAparte route={route} leg={leg} uso={leg.kind === 'arrival' ? usoIda : usoVuelta} grupo={mio} ciudad={ciudad} onEditar={(id) => setAparte({ leg: leg.kind, personaId: id })} /> : null
  }
  return { juntas, vista, abrirMio, tengo, voy, nodos, miBloque }
}

const SIN_DOCS: DocumentoGuardado[] = []

/**
 * Lo que le llega a QUIEN AFECTA, una vez: «ERIC te ha añadido a su vuelo VY400» y «ERIC ha marcado que pagó tu billete». Montado una sola vez (RouteView).
 * Sin consultas: mira la ruta y las filas que ya se sincronizan.
 */
export function AvisosDeVuelosDelGrupo() {
  const route = useRouteStore((s) => s.route)
  const gente = useViajeCompartido((s) => s.gente)
  const tripId = useSyncStore((s) => s.activeTripId)
  const docs = useDocumentosDeEntrada((s) => (s.tripId === tripId ? s.docs : SIN_DOCS))
  const yoId = gente.find((p) => p.esYo)?.id ?? null
  // (V123d §2 y §3) Datos ya mal: el administrador, con el vuelo del grupo puesto y contado en él, metido además por otro en el suyo: se queda en el del grupo (1 upsert, una vez).
  useEffect(() => {
    if (!route || !tripId || !yoId || !gente.find((p) => p.id === yoId)?.esAdmin) return
    for (const kind of ['arrival', 'departure'] as const) {
      if (!(kind === 'arrival' ? route.arrivalFlightTime : route.departureFlightTime)) continue
      const lista = listaDelVuelo(route, kind)
      const fila = docs.find((d) => d.refId === kind && d.clave === yoId && d.datos?.vuelo)
      const por = fila?.datos?.creadoPor
      if (!fila || !por || por === yoId || (lista && !lista.includes(yoId))) continue
      useDocumentosDeEntrada.getState().poner(tripId, { ...fila, subidoPor: yoId, datos: { ...fila.datos, vuelo: null, otroVuelo: false, respuesta: { va: true, en: ahora() }, creadoPor: yoId, numero: null, hora: null } })
    }
  }, [route, gente, tripId, yoId, docs])
  useEffect(() => {
    if (!route || !tripId || !yoId || gente.length < 2) return
    const admin = gente.find((p) => p.esAdmin)
    if (admin?.id === yoId) return
    const reciente = (iso: string) => Date.now() - Date.parse(iso) < 7 * 86_400_000
    // (V120d) «ERIC te ha añadido a su alojamiento» (con la marca de quien guarda el viaje).
    for (const [clave, marcas] of Object.entries(route.quienVaEn ?? {})) {
      const en = clave.startsWith('aloj-') ? marcas[yoId] : undefined
      if (!en || !reciente(en) || meUniYo(docs.find((d) => d.tipo === 'alojamiento' && d.refId === clave.slice(5) && d.clave === yoId), yoId, en) || !vaEnLaClave(route, clave, yoId, docs.find((d) => d.tipo === 'alojamiento' && d.refId === clave.slice(5) && d.clave === yoId)?.datos) || !primeraVez(route.id, 'vuelos', `alta:${clave}:${en}`)) continue
      avisarDeOtro(textoDelAviso({ tipo: 'reserva_grupo', payload: { caso: 'anadido', quien: nombreDe(admin) || '', cosa: 'alojamiento' } }))
      return
    }
    for (const kind of ['arrival', 'departure'] as const) {
      const clave = claveDeLeg(kind)
      const en = route.quienVaEn?.[clave]?.[yoId]
      const hora = kind === 'arrival' ? route.arrivalFlightTime : route.departureFlightTime
      const datos = docs.find((d) => d.refId === kind && d.clave === yoId)?.datos
      if (en && hora && reciente(en) && !meUniYo(docs.find((d) => d.refId === kind && d.clave === yoId), yoId, en) && route.cuentasEntre?.[clave]?.includes(yoId) && esDelVuelo(route, kind, yoId, datos) && primeraVez(route.id, 'vuelos', `alta:${clave}:${en}`)) {
        const modo = tripModes(route)[kind]
        const noun = legWord(modo).noun
        // (V129g §3) El mismo texto que la campana: «ERIC te ha añadido al vuelo de ida a Roma».
        avisarDeOtro(textoDelAviso({ tipo: 'reserva_grupo', payload: { caso: 'anadido', quien: nombreDe(admin) || '', cosa: noun, cual: kind === 'arrival' ? 'ida' : 'vuelta', destino: route.destination } }))
        return
      }
      const s = datos?.sumado
      if (s && s.por !== yoId && reciente(s.en) && primeraVez(route.id, 'vuelos', `pagado:${clave}:${s.en}`)) {
        avisarDeOtro(`${nombre(gente.find((p) => p.id === s.por) ?? admin)} ha marcado que pagó tu billete`)
        return
      }
    }
  }, [route, gente, tripId, yoId, docs])
  return null
}

/** «Sí, lo pagué yo», al guardar la hoja: su gasto pasa a ser mío, con su [Deshacer]. */
export function pagarSuBillete(tripId: string, leg: LegState, personaId: string) {
  const { gente } = useViajeCompartido.getState()
  const yoId = gente.find((p) => p.esYo)?.id ?? null
  const precio = filaDe(tripId, leg.kind, personaId)?.datos?.precio
  if (!precio) return
  // (V123a §1) Solo se suma a un precio del grupo que exista: sin él, sigue siendo su billete (pagado por mí) con su línea.
  const ruta = useRouteStore.getState().route
  const sumado = ruta?.arrivalPrecio ?? ruta?.departurePrecio ? { por: yoId, en: ahora() } : null
  const volver = cambiarFila(tripId, leg, personaId, { pagadoPor: yoId ? [yoId] : null, para: [personaId], sumado })
  // (V121b) Y queda dentro de quien compró junto: su parte va con el vuelo del grupo y, si luego se la desmarca, «va aparte».
  const st = useRouteStore.getState()
  const clave = claveDeLeg(leg.kind)
  const antesLista = st.route?.cuentasEntre?.[clave] ?? null
  if (antesLista && !antesLista.includes(personaId)) st.setCuentasEntre(clave, [...antesLista, personaId])
  const deshacer = () => {
    volver()
    if (antesLista) useRouteStore.getState().setCuentasEntre(clave, antesLista)
  }
  avisarVuelo(`${sumado ? 'Sumados' : 'Apuntados'} los ${precioEnVista(precio)} de ${nombre(gente.find((p) => p.id === personaId))}`, deshacer)
}

/** Al guardar el vuelo del grupo: apunta quién va en cada mitad y devuelve de quién hay un billete pagado aparte que ahora se ha marcado. */
export function guardarQuienVa(entrada: { route: Route; tripId: string | null; legs: { kind: Leg; nuevo: boolean }[]; ids: string[]; antes: string[]; marcadas: string[] }): { kind: Leg; id: string }[] {
  const { route, tripId, legs, ids, antes, marcadas } = entrada
  const st = useRouteStore.getState()
  const yoId = useViajeCompartido.getState().gente.find((p) => p.esYo)?.id ?? null
  const en = ahora()
  const preguntar: { kind: Leg; id: string }[] = []
  for (const { kind, nuevo } of legs) {
    const datosDe = (id: string) => (tripId ? filaDe(tripId, kind, id)?.datos : null)
    const r = alGuardarQuienVa({ route, leg: kind, ids, antes, marcadas, datosDe, nuevo, ahora: en })
    const clave = claveDeLeg(kind)
    st.setCuentasEntre(clave, r.lista)
    st.setQuienVaEn(clave, r.cambios)
    // (V121b, cambia V120c) Desmarcar a quien «lo pagué yo» deshace la suma: vuelve a ser SU billete, pagado por ella.
    for (const id of Object.keys(r.cambios)) {
      if (!tripId || r.lista.includes(id) || !datosDe(id)?.sumado) continue
      const fila = filaDe(tripId, kind, id)
      if (fila) useDocumentosDeEntrada.getState().poner(tripId, { ...fila, subidoPor: yoId ?? fila.subidoPor, datos: { ...fila.datos, sumado: null, pagadoPor: [id], para: [id] } })
    }
    if (yoId && r.cambios[yoId]) marcarDicho(route.id, 'vuelos', `alta:${clave}:${en}`)
    r.preguntar.forEach((id) => preguntar.push({ kind, id }))
  }
  return preguntar
}

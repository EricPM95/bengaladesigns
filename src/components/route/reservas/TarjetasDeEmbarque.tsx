import { desviarSiNoEsDeAqui, bloqueDeMedio } from '../../../lib/queEsElPapel'
import { createPortal } from 'react-dom'
import { duenoDePagina } from '../../../lib/nombrePorPagina'
import { personaDelTrozo, repartirPorElPapel } from '../../../lib/duenosDeCodigos'
import { FilasSinDueno, HojaDeQuienEsEste, useCodigosSueltos } from './CodigosSueltos'
import { LeyendoConQr } from './LeyendoConQr'
import { copiarLocalizador, localizadorDeLaTarjeta } from '../../../lib/localizador'
import type { DatosBilleteLeido } from '../../../lib/billeteLeer'
import { usePaseParaDocumentos } from '../../../lib/pago'
import { useEffect, useRef, useState, type MutableRefObject, type ReactNode } from 'react'
import type { CodigoDelBillete } from '../../../store/useBilleteStore'
import { useDocumentosDeEntrada } from '../../../store/useDocumentosDeEntrada'
import { useSyncStore } from '../../../store/useSyncStore'
import { inicialDe, useViajeCompartido } from '../../../store/useViajeCompartido'
import { tonoDePersona } from '../../../lib/ninos'
import { Avatar } from '../../ajustes/Avatar'
import { HojaTarjetaSuelta } from './TarjetaSuelta'
import { usePermisosDelViaje } from '../../../hooks/usePermisosDelViaje'
import { acertarPersona, leerApodos, nombreDeBCBP, nombreDePila } from '../../../lib/billetesDelGrupo'
import { leerBCBP, type CodigoBillete } from '../../../lib/billeteLeer'
import { duenoDeLaTarjeta, revisarTarjetaDelVuelo, TITULO_NO_ES_DE_TU_VIAJE, TITULO_TARJETA_NO_ES_DE_TU_VIAJE, type LineaDeNoCuadra } from '../../../lib/papelDelViaje'
import { HojaPapelNoCuadra } from './HojaPapelNoCuadra'
import { useRouteStore } from '../../../store/useRouteStore'
import { ciudadDeSalida } from '../../../lib/billete'
import { HojaValeParaTodos } from './LasEntradas'
import { useNoCuadra } from './HojaNoCuadra'
import { personasDelPapel } from '../../../lib/personasDelPapel'
import { tipoDelTramo } from '../../../lib/espejoDeBilletes'
import type { TipoDeTransporteCompartido } from '../../../lib/entradasPorPersona'
import { HojaNoSaleEnLaReserva } from './HojaNoSaleEnLaReserva'
import { useRutaEnCodigos } from '../../../lib/codigosDeAeropuerto'
import { ESTILO_TARJETA } from '../../ui/marmol'
import { nombreVisible } from '../../../lib/nombrePersona'
import { BOTON_CLARO } from '../../ui/botonesOro'
import { Asterisco } from '../../ui/MarcaDeCampo'
import { D_QR, PapeleraRoja } from './BotonesDeReserva'
import { CodigoPantallaCompleta } from './TarjetaBillete'
import { useComprobarTarjeta, type ContextoDeTarjeta } from './ComprobarTarjeta'
import { useEsLaReserva } from './EsLaReserva'
import { DERECHA_DEL_CORTE, FilaTicket } from './FilaTicket'
import { useAddFlowStore } from '../../../store/useAddFlowStore'
import { asignarTarjetas } from '../../../lib/asignarTarjetas'
import { TEXTO_TARJETA_MOVIDA } from './SubirTarjetas'

export const ROTULO_CAMPO = { font: "600 10px 'Geist Mono',monospace", letterSpacing: '.14em', textTransform: 'uppercase' as const, color: 'rgba(28,34,48,.5)' }

/** Una casilla blanca con su rótulo pequeño dentro (Design «Vuelo con escala»). */
export function Casilla({ rotulo, valor, onChange, ejemplo, max = 60, dato, obligatoria = false, fija = false, mayusculas = false }: { /** (V129y §1) Asiento, coche, terminal y puerta: siempre en mayúscula. */ mayusculas?: boolean; rotulo: string; valor: string; onChange: (v: string) => void; ejemplo: string; max?: number; dato?: Record<string, string>; /** (V111c) Con *: hace falta para guardar. */ obligatoria?: boolean; /** Solo se lee. */ fija?: boolean }) {
  return (
    <label className="flex h-[60px] min-w-0 flex-1 flex-col justify-center gap-0.5 rounded-[18px] campo-marmol px-3.5">
      <span className="whitespace-nowrap" style={ROTULO_CAMPO}>{rotulo}{obligatoria && <Asterisco />}</span>
      <input value={valor} readOnly={fija} onChange={(e) => onChange(mayusculas ? e.target.value.toUpperCase() : e.target.value)} autoCapitalize={mayusculas ? 'characters' : undefined} maxLength={max} autoComplete="off" aria-label={rotulo} placeholder={ejemplo} {...dato} className="w-full min-w-0 bg-transparent text-[15.5px] font-medium text-text outline-none placeholder:text-[13.5px] placeholder:font-normal placeholder:text-text/35" />
    </label>
  )
}

export interface DatosDeTarjeta {
  asiento: string
  equipaje: string
  coche: string
  codigo: CodigoDelBillete | null
  /** Menos de 2 años: «Va en brazos», sin asiento. */
  enBrazos?: boolean
  /** (V132e §2) Solo en tren. */
  pisoArriba?: boolean
  /** (V132f §2) De qué archivo de la reserva salió: al quitar ese archivo, se va su billete. */
  deArchivo?: string
}

interface Props {
  /** (V132h §2) El aeropuerto del destino elegido en la hoja. */
  puntoDestino?: string | null
  /** Avión: «Tarjeta de embarque» y su código se lee y se comprueba. Si no, «Billete». */
  avion: boolean
  /** «vuelo», «tren», «autobús», «ferry». */
  medio: string
  conCoche: boolean
  /** Las personas marcadas en «¿Quién va?». */
  marcados: readonly string[]
  /** La persona cuya tarjeta es «la de la hoja» (yo, o la del vuelo aparte). */
  titularId: string
  datosDe: (id: string) => DatosDeTarjeta
  poner: (id: string, cambios: Partial<DatosDeTarjeta>) => void
  /** La papelera confirmada borra en el momento, sin esperar a [Guardar]. */
  quitarYa: (id: string) => void
  /** La cabecera de la tarjeta en grande: el trayecto, el día y los datos del vuelo (lo mismo que abre el icono del billete). */
  grande: { titulo: string; cuando: string; vuelta: boolean; datos: { rotulo: string; valor: string }[] }
  /** La tarjeta aceptada: de ella sale el localizador si está vacío. */
  alLeer: (codigo: CodigoDelBillete) => void
  contexto: ContextoDeTarjeta
  /** (V125e §5) Con pase: todo lo impreso en la tarjeta que se acaba de subir. */
  alLeerTodo?: (datos: DatosBilleteLeido, id: string) => void
  /** (V127b §1) El localizador de la reserva (el de «Más datos»): el de una tarjeta solo se enseña si es otro. */
  localizadorReserva?: string
  /** Marcar a alguien en «¿Quién va?» (sin esto, no se pregunta). */
  marcar?: (id: string) => void
  /** Quien ya tiene su propio vuelo de ese tramo. */
  ocupadas?: readonly string[]
  /** (V132b) Tren, autobús y ferry: hay «La reserva» subida (los billetes salen de ella). */
  hayReserva?: boolean
  /** (V132b) Tren, autobús y ferry: la reserva recién subida se reparte, cada código a su persona. */
  repartirRef?: MutableRefObject<((archivo: File) => void) | null>
  /** (V132e §1) La reserva SUELTA de tren, autobús o ferry: sus filas van a su reserva, no a la llegada ni a la vuelta. */
  guardadoEn?: { tipo: TipoDeTransporteCompartido; refId: string }
  /** (V133a) La reserva suelta NUEVA aún no tiene id: quien la guarda llama aquí con él para guardar los códigos sin dueño. */
  sueltosRef?: MutableRefObject<((refId: string) => void) | null>
  /** (V132e §3) «No va»: sale de «¿Quién va?» de este trayecto. Sin esto, no se pregunta. */
  desmarcar?: (id: string) => void
  /** (V133c §2) Deja «¿Quién va?» tal cual estos (la hoja «no cuadra» de bus y ferry). */
  fijarQuienVa?: (ids: string[]) => void
}

const ORO_SUAVE = 'rgba(181,138,46,.55)'
const CAJA = { background: '#FFFDF8', border: `1px solid ${ORO_SUAVE}` } as const

function IconoQr({ tam }: { tam: number }) {
  return (
    <svg width={tam} height={tam} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={D_QR} />
    </svg>
  )
}

/**
 * (V123f §1, Design «Hoja del vuelo · nuevo orden») LAS TARJETAS DE EMBARQUE (o billetes) de quienes van: con una sola persona, una tarjeta; con varias, una fila por persona (la tuya con borde dorado) que se despliega al tocarla.
 * Al subir una se lee su código en el móvil (sin IA) y va sola a la fila de su dueño. Nada se guarda hasta pulsar [Guardar] en la hoja. CONSULTAS A SUPABASE: ninguna.
 */
export function TarjetasDeEmbarque({ puntoDestino = null, localizadorReserva, avion, medio, conCoche, marcados, titularId, datosDe, poner, quitarYa, alLeer, alLeerTodo, contexto, marcar, ocupadas = [], grande, hayReserva = false, repartirRef, sueltosRef, guardadoEn, desmarcar, fijarQuienVa }: Props) {
  const noCuadra = useNoCuadra()
  const tipoFila = guardadoEn?.tipo ?? tipoDelTramo(contexto.kind)
  const refFila: string = guardadoEn?.refId ?? contexto.kind
  /** (V132e §3) Quien va en «¿Quién va?» y no sale en el papel: se pregunta de uno en uno. */
  const [noSalen, setNoSalen] = useState<string[]>([])
  // (V132f) El archivo de «La reserva» que se está repartiendo (null: lo subido desde una fila).
  const deArchivo = useRef<string | null>(null)
  const ponerDelArchivo = (id: string, cambios: Partial<DatosDeTarjeta>) => poner(id, deArchivo.current ? { ...cambios, deArchivo: deArchivo.current } : cambios)
  /** (V133a §2) Los códigos sin dueño y la hoja «¿De quién es…?». */
  const sueltos = useCodigosSueltos(tipoFila, refFila)
  const [dequien, setDequien] = useState<{ persona: string } | { suelto: string } | null>(null)
  const enBus = medio === 'autobús' || medio === 'ferry'
  // (V132h §2) En avión, las filas dicen «BCN → FCO», con tarjeta o sin ella.
  const rutaCorta = useRutaEnCodigos(grande.titulo, useRouteStore((s) => s.route?.destination ?? ''), avion, puntoDestino)
  const gente = useViajeCompartido((s) => s.gente)
  const tripId = useSyncStore((s) => s.activeTripId)
  const rol = usePermisosDelViaje().rol
  const docs = useDocumentosDeEntrada((s) => s.docs)
  const yo = gente.find((p) => p.esYo) ?? null
  const [abierta, setAbierta] = useState<string | null>(null)
  const [leyendo, setLeyendo] = useState<string | null>(null)
  const [variasALaVez, setVariasALaVez] = useState(false)
  const [aviso, setAviso] = useState<string | null>(null)
  const [noVale, setNoVale] = useState<LineaDeNoCuadra[] | null>(null)
  const [viendo, setViendo] = useState<string | null>(null)
  const [sueltas, setSueltas] = useState<{ cola: { codigo: CodigoBillete; nombre: string | null }[]; total: number; fuera: number; eligiendo: boolean } | null>(null)
  // (V124b §1) Un solo código de tren, autobús o ferry y varias personas: «¿Es la misma para todos?».
  const [deTodos, setDeTodos] = useState<{ fila: string; codigo: CodigoDelBillete } | null>(null)
  const [pendiente, setPendiente] = useState<{ id: string; cambios: Partial<DatosDeTarjeta> } | null>(null)
  const archivo = useRef<HTMLInputElement>(null)
  const desde = useRef(titularId)
  const reserva = useEsLaReserva()
  const persona = (id: string) => gente.find((p) => p.id === id) ?? null
  const nombreDe = (id: string) => nombreVisible(nombreDePila(persona(id))) || (id === titularId && !persona(id) ? '' : 'Alguien')
  const esTitular = (id: string) => id === titularId
  // (V120b) Con «Recomendar», solo lo suyo.
  const puedeEditar = (id: string) => id === titularId || id === yo?.id || rol !== 'recomendar'
  const puedeQuitar = (id: string) => {
    const fila = docs.find((d) => d.tipo === tipoFila && d.refId === refFila && d.clave === id)
    // (V127a §5) Su dueño, quien la subió, el administrador y «Puede editar».
    return id === yo?.id || !yo || Boolean(yo.esAdmin) || fila?.subidoPor === yo.id || rol !== 'recomendar'
  }
  const orden = (id: string) => (id === yo?.id ? -1 : gente.findIndex((p) => p.id === id))
  const filas = [...marcados].sort((a, b) => orden(a) - orden(b))

  const aceptar = (destino: string, cambios: Partial<DatosDeTarjeta>) => {
    if (marcados.includes(destino)) {
      if (!puedeEditar(destino)) return setAviso(`Esa tarjeta es de ${nombreDe(destino)}: la puede subir desde su móvil.`)
      poner(destino, cambios)
      if (cambios.codigo) alLeer(cambios.codigo)
      return
    }
    if (ocupadas.includes(destino)) return setAviso(`${nombreDe(destino)} ya tiene su ${medio}.`)
    if (marcar && puedeEditar(destino)) return setPendiente({ id: destino, cambios })
    setAviso(`Esa tarjeta es de ${nombreDe(destino)}: la puede subir desde su móvil.`)
  }
  const tarjeta = useComprobarTarjeta(avion ? { ...contexto, van: marcados } : null, (id, codigo) => {
    const asiento = leerBCBP(codigo.texto ?? null)?.asiento
    aceptar(id, { codigo, ...(asiento ? { asiento } : {}) })
  })

  const paraSueltos = () => ({ yoId: yo?.id ?? titularId, para: [...marcados] })
  /** Con la reserva ya conocida se guardan al momento; si es nueva, al guardar la hoja. */
  const guardarSueltos = (nuevos: { codigo: CodigoDelBillete; nombre: string | null }[]) => {
    sueltos.anadir(nuevos)
    if (refFila) sueltos.guardar(paraSueltos())
  }
  useEffect(() => {
    if (!sueltosRef) return
    sueltosRef.current = (refId) => sueltos.guardar({ ...paraSueltos(), refDeLaReserva: refId })
    return () => { sueltosRef.current = null }
  })
  const tocar = (id: string) => (filas.length > 1 && puedeEditar(id) ? setDequien({ persona: id }) : setViendo(id))
  /** (V133a §2) Pasar un código a otra persona (si ya tenía, se intercambian) o dar dueño a uno suelto. */
  const asignar = (destino: string, nueva: boolean) => {
    if (!dequien || !puedeEditar(destino)) return setDequien(null)
    if (nueva || !marcados.includes(destino)) marcar?.(destino)
    const delDestino = datosDe(destino).codigo
    const conSuAsiento = (codigo: CodigoDelBillete) => {
      const asiento = leerBCBP(codigo.texto ?? null)?.asiento
      return { codigo, ...(asiento ? { asiento } : {}) }
    }
    if ('persona' in dequien) {
      const origen = dequien.persona
      const suyo = datosDe(origen).codigo
      if (suyo && destino !== origen) {
        poner(destino, conSuAsiento(suyo))
        if (delDestino) poner(origen, conSuAsiento(delDestino))
        else quitarYa(origen)
      }
    } else {
      const x = sueltos.lista.find((y) => y.id === dequien.suelto)
      if (x) {
        poner(destino, conSuAsiento(x.codigo))
        sueltos.quitar(x.id)
        if (delDestino) guardarSueltos([{ codigo: delDestino, nombre: null }])
      }
    }
    setDequien(null)
  }
  const enLaHoja = !dequien
    ? null
    : 'persona' in dequien
      ? { codigo: datosDe(dequien.persona).codigo, dueno: dequien.persona, nombre: null }
      : (() => { const x = sueltos.lista.find((y) => y.id === dequien.suelto); return x ? { codigo: x.codigo, dueno: null, nombre: x.nombre } : null })()

  const pedir = (id: string) => {
    desde.current = id
    archivo.current?.click()
  }
  /** (V124b §1) Un archivo con VARIOS códigos: cada uno a su persona (por el nombre si lo lleva; si no, en orden), sin preguntar. Devuelve false si no hay al menos dos que sirvan. */
  const repartirVarios = async (fila: string, codigos: CodigoBillete[], trozos: readonly string[] = []): Promise<boolean> => {
    const sirven: { nombre: string | null; codigo: CodigoBillete; trozo: string }[] = []
    let fuera = 0
    for (const [i, codigo] of codigos.entries()) {
      // (V133a §1) El nombre: en el código (avión) o en el texto del PDF que lo acompaña.
      const nombre = nombreDeBCBP(codigo.texto) as string | null
      const trozo = trozos[i] ?? ''
      const dueno = (nombre ? acertarPersona(nombre, gente, leerApodos(tripId)).persona : null) ?? personaDelTrozo(trozo, gente)
      // Es de alguien del viaje que no va marcado: no se le da a otra persona.
      if (dueno && !filas.includes(dueno.id)) {
        fuera++
        continue
      }
      sirven.push({ nombre: dueno ? null : nombre, codigo, trozo: dueno ? `${dueno.nombre ?? ''} ${trozo}` : trozo })
    }
    if (sirven.length < 2) return false
    const r = repartirPorElPapel(sirven.map((x) => x.trozo), filas.flatMap((id) => persona(id) ?? []), { primero: fila, yaTiene: (id) => Boolean(datosDe(id).codigo), nombres: sirven.map((x) => x.nombre) })
    const puestos: string[] = []
    for (const [id, i] of Object.entries(r.puestos)) {
      if (!puedeEditar(id)) continue
      const { codigo, trozo } = sirven[i]!
      const coche = /(?:coche|carrozza|coach)\s*:?\s*(\d{1,3})/i.exec(trozo)?.[1]
      const sitio = leerBCBP(codigo.texto ?? null)?.asiento ?? /(?:asiento|posto|seat)\s*:?\s*(\d{1,3}\s?[A-Z]?)\b/i.exec(trozo)?.[1]
      ponerDelArchivo(id, { codigo, ...(sitio ? { asiento: sitio } : {}), ...(coche ? { coche } : {}) })
      puestos.push(id)
    }
    if (r.sueltos.length > 0) guardarSueltos(r.sueltos.map((x) => ({ codigo: sirven[x.indice]!.codigo, nombre: x.nombre })))
    if (puestos.length > 1) avisarPuestas(puestos)
    // (V132e §3) Solo si el papel trae nombres que se han reconocido: si no, no se sabe quién falta.
    if (desmarcar && sirven.some((x) => personaDelTrozo(x.trozo, gente))) setNoSalen(filas.filter((id) => !(id in r.puestos) && !datosDe(id).codigo && puedeEditar(id) && id !== titularId))
    if (fuera > 0) setAviso(`Hay ${fuera} que no ${fuera === 1 ? 'es' : 'son'} de estas personas o de este viaje.`)
    return true
  }
  const avisarMovida = (a: string, previo: DatosDeTarjeta, de: string, cambios: Partial<DatosDeTarjeta>) =>
    useAddFlowStore.setState({
      toast: {
        message: TEXTO_TARJETA_MOVIDA(nombreDe(a)), previous: null, id: Date.now(), z: 200, conDeshacer: true, entero: true,
        alDeshacer: () => {
          poner(a, { codigo: previo.codigo, asiento: previo.asiento })
          poner(de, cambios)
        },
      },
    })
  const repartirTarjetas = async (fila: string, codigos: CodigoBillete[]) => {
    const route = useRouteStore.getState().route
    if (!route) return
    const vuelo = { kind: contexto.kind, fecha: contexto.fecha, numeros: contexto.numeros, destino: { ciudad: route.destination }, ciudadFuera: contexto.otroPunto?.trim() || ciudadDeSalida(route) || null, conEscalas: contexto.conEscalas }
    const revisadas = await Promise.all(codigos.map(async (c) => ({ c, mal: await revisarTarjetaDelVuelo(c.texto, vuelo) })))
    const buenas = revisadas.filter((x) => !x.mal || x.mal.soloNumero)
    if (buenas.length === 0) return setNoVale(revisadas[0].mal!.lineas)
    const otroNumero = buenas.find((x) => x.mal?.soloNumero)?.mal?.soloNumero
    if (otroNumero) contexto.ponerNumero?.(otroNumero)
    const r = asignarTarjetas(buenas.map((x) => x.c), { gente, van: marcados, pedido: fila, apodos: leerApodos(tripId), conTarjeta: (id) => Boolean(datosDe(id).codigo), tripId })
    let puestas = 0
    for (const p of r.puestas) {
      if (!puedeEditar(p.id)) continue
      const asiento = leerBCBP(p.codigo.texto ?? null)?.asiento
      poner(p.id, { codigo: p.codigo, ...(asiento ? { asiento } : {}) })
      alLeer(p.codigo)
      puestas++
    }
    // (V129y §3) Las que no son de nadie del viaje no se pierden: se pregunta por cada una.
    if (r.sueltas.length > 0) setSueltas({ cola: r.sueltas, total: codigos.length, fuera: r.sueltas.length, eligiendo: false })
    const sobran = codigos.length - puestas - r.sueltas.length
    if (sobran > 0) setAviso(puestas === 0 ? 'No hemos sabido colocar ninguna. Súbelas una a una.' : `Hay ${sobran} que no ${sobran === 1 ? 'es' : 'son'} de estas personas o de este viaje.`)
    if (puestas > 1) avisarPuestas(r.puestas.filter((p) => puedeEditar(p.id)).map((p) => p.id))
  }
  /** (V129a §3) Un solo aviso arriba con el resumen. Se guardan al pulsar [Guardar]. */
  const avisarPuestas = (ids: readonly string[]) => {
    const n = ids.map((id) => nombreDe(id))
    const lista = `${n.slice(0, -1).join(', ')} y ${n[n.length - 1]}`
    useAddFlowStore.setState({ toast: { message: `${ids.length} ${avion ? 'tarjetas puestas' : 'billetes puestos'}: ${lista}`, previous: null, id: Date.now(), arriba: true, z: 200 } })
  }
  // (V125e §5) Con pase, la tarjeta se lee ENTERA (como [Subir reserva]); sin pase, solo su código.
  const conPase = usePaseParaDocumentos() === 'con'
  const leerEntera = async (f: File) => {
    if (!avion || !conPase || !alLeerTodo) return null
    try {
      const { leerBillete } = await import('../../../lib/billeteLeer')
      const d = await leerBillete(f, { modo: 'avion', todo: true })
      if (d.aviso) void import('../../../lib/avisoDeFallo').then((m) => m.avisarFallo(d.aviso ?? undefined))
      return d
    } catch {
      return null
    }
  }
  const leer = async (f: File) => {
    const fila = desde.current
    setVariasALaVez(false)
    setLeyendo(fila)
    setAviso(null)
    setPendiente(null)
    const { leerTarjetaEnElMovil, leerCodigosEnElMovil } = await import('../../../lib/billeteLeer')
    // (V124b §1) El archivo se lee entero (todas sus páginas).
    const entero = avion || filas.length > 1 ? await leerCodigosEnElMovil(f) : null
    const deAvion = avion && entero ? entero.codigos.filter((c) => leerBCBP(c.texto)) : []
    if (avion && deAvion.length > 1) {
      await repartirTarjetas(fila, deAvion)
      return setLeyendo(null)
    }
    if (!avion && entero?.conCodigo && entero.codigos.length > 1 && (await repartirVarios(fila, entero.codigos, await (await import('../../../lib/billeteLeer')).trozosDeCodigos(f, entero.codigos)))) return setLeyendo(null)
    const r = await leerTarjetaEnElMovil(f)
    // (V126b §1) Sin código de tarjeta de embarque es la reserva: no se guarda como tarjeta (ni se gasta una lectura).
    if (avion && r && reserva.parar(r.conCodigo ? r.codigo.texto : null)) return setLeyendo(null)
    const todo = r ? await leerEntera(f) : null
    setLeyendo(null)
    // Lo del vuelo va a «Más datos»; el asiento y el equipaje, a la persona. Lo que el papel no trae, no se toca.
    const conLoDelPapel = (id: string, cambios: Partial<DatosDeTarjeta>): Partial<DatosDeTarjeta> => {
      if (!todo) return cambios
      alLeerTodo?.(todo, id)
      return { ...(todo.asiento ? { asiento: todo.asiento } : {}), ...(todo.equipaje ? { equipaje: todo.equipaje } : {}), ...cambios }
    }
    if (!r) return setAviso('No hemos podido abrir ese archivo. Prueba con una captura.')
    // (V123e §5) Lo leído del papel manda sobre lo escrito (lo que no trae, se queda).
    const cambios: Partial<DatosDeTarjeta> = { codigo: r.codigo, ...(r.asiento ? { asiento: r.asiento } : {}) }
    if (!avion) {
      if (!r.conCodigo) setAviso('No hemos encontrado el código: se guarda el billete entero.')
      aceptar(fila, cambios)
      if (entero?.codigos.length === 1 && unoParaTodosSegunElPapel(fila, r.codigo, (await (await import('../../../lib/billeteLeer')).trozosDeCodigos(f, entero.codigos))[0], poner)) return
      if (r.codigo.texto && filas.includes(fila) && filas.some((id) => id !== fila && puedeEditar(id)) && filas.every((id) => id === fila || !datosDe(id).codigo)) setDeTodos({ fila, codigo: r.codigo })
      return
    }
    const nombre = nombreDeBCBP(r.codigo.texto ?? null)
    const destino = duenoDeLaTarjeta(nombre, gente, leerApodos(tripId))?.id ?? fila
    // (V125c §3) La de otra persona que va en el vuelo va sola a su recuadro, con [Deshacer].
    const previo = datosDe(destino)
    const sola = destino !== fila && marcados.includes(destino) && puedeEditar(destino)
    await tarjeta.comprobar(r.codigo, () => {
      aceptar(destino, conLoDelPapel(destino, cambios))
      if (sola) avisarMovida(destino, previo, fila, cambios)
    }, () => pedir(fila), destino)
  }

  /** (V129a §3) Varios archivos de golpe: se juntan sus códigos y cada uno va a su persona. */
  const leerVarios = async (files: File[]) => {
    // (V133d §2) Si el papel es claramente de otra cosa, va a su sitio y aquí no se guarda.
    if (await desviarSiNoEsDeAqui(files[0], avion ? 'vuelo' : bloqueDeMedio(medio === 'autobús' ? 'bus' : medio))) return
    if (files.length === 1) return leer(files[0])
    const { conCapturas, leerCodigosEnElMovil: codigosDe } = await import('../../../lib/billeteLeer')
    /** (V133e §2) Varios archivos del billete de UNA persona (con un solo código o ninguno) son un solo billete: una miniatura y el ojo abre todos. */
    const juntos = conCapturas(files as unknown as FileList)!
    if (filas.length <= 1 && ((await codigosDe(juntos))?.codigos.length ?? 0) <= 1) return leer(juntos)
    const fila = desde.current
    setVariasALaVez(true)
    setLeyendo(fila)
    setAviso(null)
    setPendiente(null)
    const { leerCodigosEnElMovil, leerTarjetaEnElMovil } = await import('../../../lib/billeteLeer')
    const codigos: CodigoBillete[] = []
    const trozos: string[] = []
    const { trozosDeCodigos } = await import('../../../lib/billeteLeer')
    for (const f of files) {
      const entero = await leerCodigosEnElMovil(f)
      let suyos = (entero?.conCodigo ? entero.codigos : []).filter((c) => !avion || leerBCBP(c.texto))
      if (suyos.length === 0 && !avion) {
        const una = await leerTarjetaEnElMovil(f)
        if (una) suyos = [una.codigo]
      }
      codigos.push(...suyos)
      trozos.push(...(await trozosDeCodigos(f, suyos)))
      // Con pase, lo impreso en cada archivo (terminal, puerta, equipaje…).
      if (suyos.length === 1) {
        const todo = await leerEntera(f)
        const nombre = nombreDeBCBP(suyos[0].texto)
        const id = duenoDeLaTarjeta(nombre, gente, leerApodos(tripId))?.id ?? fila
        if (todo) alLeerTodo?.(todo, id)
      }
    }
    if (codigos.length === 0) setAviso('No hemos encontrado ningún código en esos archivos. Súbelas una a una.')
    else if (codigos.length === 1) {
      setLeyendo(null)
      return leer(juntos)
    } else if (avion) await repartirTarjetas(fila, codigos)
    else await repartirVarios(fila, codigos, trozos)
    setLeyendo(null)
  }

  /** (V132b §0 y §1) LA RESERVA DE TREN, AUTOBÚS O FERRY, subida arriba: sus códigos van cada uno a su persona, gratis y en el móvil. Un solo código y varias personas: se pregunta. */
  /** (V133c §2) Un solo QR y el papel dice para cuántas personas es: va a quien esté marcado; si no cuadra, se pregunta quién va. Sin decirlo, no hace nada. */
  const unoParaTodosSegunElPapel = (fila: string, codigo: CodigoBillete, texto: string | undefined, poner1: (id: string, cambios: Partial<DatosDeTarjeta>) => void): boolean => {
    const n = enBus && codigo.texto && fijarQuienVa ? personasDelPapel(texto) : null
    if (!n || n < 2 || filas.length < 2 || !filas.every((id) => id === fila || !datosDe(id).codigo)) return false
    const aplicar = (ids: string[]) => {
      fijarQuienVa!(ids)
      for (const id of ids) poner1(id, { codigo })
      for (const id of filas) if (!ids.includes(id)) quitarYa(id)
    }
    aplicar(filas)
    if (n !== filas.length) noCuadra.pedir({ personas: n, marcados: filas, cosa: 'billete', aplicar })
    return true
  }
  const repartirLaReserva = async (f: File) => {
    const { leerCodigosEnElMovil, textosDePaginas, trozosDeCodigos } = await import('../../../lib/billeteLeer')
    const leido = await leerCodigosEnElMovil(f).catch(() => null)
    if (!leido?.conCodigo || leido.codigos.length === 0) return
    deArchivo.current = f.name.slice(0, 80)
    try {
      const textos = await textosDePaginas(f)
      if (leido.codigos.length > 1 && (await repartirVarios(titularId, leido.codigos, await trozosDeCodigos(f, leido.codigos)))) return
      const codigo = leido.codigos[0]!
      // (V132f §1, B3) Autobús y ferry: un solo código es de todos, sin preguntar.
      if (unoParaTodosSegunElPapel(titularId, codigo, textos[0], ponerDelArchivo)) return
      if (enBus && filas.length > 1) {
        for (const id of filas) if (puedeEditar(id) && !datosDe(id).codigo) ponerDelArchivo(id, { codigo })
        return
      }
      const dueno = duenoDePagina(textos[0] ?? '', gente)?.id
      const id = dueno && filas.includes(dueno) ? dueno : (filas.find((x) => x === titularId && !datosDe(x).codigo) ?? filas.find((x) => !datosDe(x).codigo))
      if (!id || datosDe(id).codigo || !puedeEditar(id)) return
      ponerDelArchivo(id, { codigo })
      if (!dueno && filas.length > 1 && filas.every((x) => x === id || !datosDe(x).codigo)) setDeTodos({ fila: id, codigo })
    } finally {
      deArchivo.current = null
    }
  }
  useEffect(() => {
    if (!repartirRef) return
    repartirRef.current = avion ? null : (f) => void repartirLaReserva(f)
    return () => { repartirRef.current = null }
  })
  /** (V132b §1 y §2) Sin reserva ni ningún código: en tren, las filas sin [Subir] ni contador; en autobús y ferry, sin filas. */
  const hayAlgo = avion || hayReserva || sueltos.lista.length > 0 || marcados.some((id) => datosDe(id).codigo || datosDe(id).asiento.trim())

  const objeto = avion ? 'tarjeta de embarque' : 'billete'
  const Objeto = avion ? 'Tarjeta de embarque' : 'Billete'
  const sinNada = avion ? 'Aún sin tarjeta' : 'Aún sin billete'
  const miniatura = (c: CodigoDelBillete) => c.dibujo ?? c.imagen ?? c.tarjeta ?? null

  const qr = (id: string, c: CodigoDelBillete, lado: number) => {
    const src = miniatura(c)
    return (
      <button type="button" onClick={() => tocar(id)} data-tarjeta-ver aria-label={`Ampliar ${objeto}`} className="zona-toque flex flex-none items-center justify-center overflow-hidden rounded-[8px] border-none bg-white p-[2px]" style={{ width: lado, height: lado, color: '#1C2230', boxShadow: '0 3px 8px -4px rgba(28,34,48,.45)' }}>
        {src ? <img src={src} alt={Objeto} className="h-full w-full object-contain" /> : <IconoQr tam={lado - 8} />}
      </button>
    )
  }
  const papelera = (id: string) =>
    puedeQuitar(id) && (
      <span data-billete-quitar-codigo={id} className="flex-none">
        <PapeleraRoja onClick={() => quitarYa(id)} etiqueta={`Quitar ${objeto}`} pregunta={`${avion ? '¿Seguro que quieres quitar' : '¿Quitar'} ${id === yo?.id || !nombreDe(id) ? (avion ? 'tu tarjeta de embarque' : 'tu billete') : `${avion ? 'la tarjeta' : 'el billete'} de ${nombreDe(id)}`}?`} boton="Sí, quitar" datos="tarjeta-hoja" />
      </span>
    )
  /* (V129y §6) Dentro de la hoja, el mismo color de cada persona que fuera. */
  const cara = (id: string) => {
    const p = persona(id)
    const tono = tonoDePersona(p ?? { id, esAdmin: esTitular(id) })
    return <Avatar foto={p?.foto ?? null} inicial={inicialDe(p ?? { nombre: null, inicial: null }) || '·'} tam={34} encuadre={p?.encuadre ?? null} fondo={tono.fondo} color={tono.texto} />
  }
  const siguienteSuelta = () => setSueltas((s) => (s && s.cola.length > 1 ? { ...s, cola: s.cola.slice(1), eligiendo: false } : null))
  const sueltaPara = (id: string) => {
    const s = sueltas?.cola[0]
    if (!s || !puedeEditar(id)) return siguienteSuelta()
    if (!marcados.includes(id)) marcar?.(id)
    const asiento = leerBCBP(s.codigo.texto ?? null)?.asiento
    poner(id, { codigo: s.codigo, ...(asiento ? { asiento } : {}) })
    alLeer(s.codigo)
    siguienteSuelta()
  }
  const casillas = (id: string) => {
    const x = datosDe(id)
    const fija = !puedeEditar(id)
    const edad = persona(id)?.edad
    // (V132b) En avión, solo el bebé; en tren, autobús y ferry, también el niño. Nunca se enseña la edad.
    const bebe = edad != null && edad < (avion ? 2 : 18)
    return (
      <div className="flex flex-col gap-2.5">
      {bebe && (
        <button type="button" role="checkbox" aria-checked={Boolean(x.enBrazos)} disabled={fija} data-va-en-brazos={x.enBrazos ? '1' : '0'} onClick={() => poner(id, { enBrazos: !x.enBrazos, ...(x.enBrazos ? {} : { asiento: '' }) })} className="flex h-12 w-full items-center justify-between rounded-[18px] campo-marmol border-none px-3.5 text-left">
          <span style={{ font: "600 15px 'Geist'", color: '#1C2230' }}>Va en brazos</span>
          <span aria-hidden="true" className="flex h-[24px] w-[24px] flex-none items-center justify-center rounded-[7px]" style={x.enBrazos ? { background: '#1C2230', color: '#F3D88F' } : { border: '1.5px solid rgba(28,34,48,.3)', background: '#fff' }}>
            {x.enBrazos && <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>}
          </span>
        </button>
      )}
      <div className="flex gap-2.5">
        {conCoche && <Casilla mayusculas rotulo="Coche" valor={x.coche} fija={fija} onChange={(v) => { poner(id, { coche: v }); if (!x.enBrazos) for (const otro of filas) { const d = datosDe(otro); if (otro !== id && d.enBrazos && (!d.coche.trim() || d.coche === x.coche)) poner(otro, { coche: v }) } }} ejemplo="Ej. 003" max={20} dato={{ 'data-mas-datos-campo': 'coche' }} />}
        {!(bebe && x.enBrazos) && <Casilla mayusculas rotulo="Asiento" valor={x.asiento} fija={fija} onChange={(v) => poner(id, { asiento: v })} ejemplo={avion ? 'Ej. 14D' : 'Ej. 01D'} max={20} dato={{ 'data-mas-datos-campo': 'asiento' }} />}
        <Casilla rotulo="Equipaje" valor={x.equipaje} fija={fija} onChange={(v) => poner(id, { equipaje: v })} ejemplo="Ej. 1 maleta" max={40} dato={{ 'data-mas-datos-campo': 'equipaje' }} />
      </div>
      {medio === 'tren' && (
        <button type="button" role="switch" aria-checked={Boolean(x.pisoArriba)} disabled={fija} data-piso-de-arriba={x.pisoArriba ? '1' : '0'} onClick={() => poner(id, { pisoArriba: !x.pisoArriba })} className="flex h-10 w-full items-center justify-between border-none bg-transparent p-0 text-left">
          <span style={{ font: "600 15px 'Geist'", color: '#1C2230' }}>Piso de arriba</span>
          <span aria-hidden="true" className="relative inline-block h-[28px] w-[48px] flex-none rounded-full" style={{ background: x.pisoArriba ? '#1C2230' : 'rgba(28,34,48,.18)' }}>
            <span className="absolute top-[3px] h-[22px] w-[22px] rounded-full bg-white" style={{ left: x.pisoArriba ? 23 : 3 }} />
          </span>
        </button>
      )}
      </div>
    )
  }

  const fila = (id: string): ReactNode => {
    const x = datosDe(id)
    const c = x.codigo
    const abiertaYa = abierta === id
    const suyo = c ? localizadorDeLaTarjeta({ codigo: c }) : null
    const edad = persona(id)?.edad
    const enBrazosYa = edad != null && edad < 18 && Boolean(x.enBrazos)
    // (V129t §2; V129y §1) El asiento, en su pastilla junto al nombre; debajo, la ruta y su equipaje, haya tarjeta o no.
    // (V132e §2) En brazos, con su coche si se sabe: «Coche 7 · En brazos».
    const asiento = [conCoche && x.coche.trim() ? `Coche ${x.coche.trim()}` : '', enBrazosYa ? 'En brazos' : x.asiento.trim()].filter(Boolean).join(' · ')
    const leida = avion && c ? leerBCBP(c.texto ?? null) : null
    const ruta = leida ? `${leida.origen} → ${leida.destino}` : grande.titulo.includes('→') ? rutaCorta : ''
    const equipaje = x.equipaje.trim()
    // (V132f §1, B2) Autobús y ferry sin asiento en el papel: nada debajo del nombre.
    const resumen = equipaje ? [ruta, equipaje].filter(Boolean).join(' · ') : enBus && !asiento ? '' : c ? ruta || (avion ? 'Con tarjeta' : 'Con billete') : avion ? [ruta, sinNada].filter(Boolean).join(' · ') : asiento ? ruta : 'Sin asiento'
    // (V132b §1) Con su billete y sin asiento: «+ Añadir asiento», que despliega su parte.
    const anadirAsiento = !avion && !enBus && Boolean(c || hayReserva) && !asiento && puedeEditar(id) && !(enBrazosYa)
    const nombre = id === yo?.id || !nombreDe(id) ? 'TÚ' : nombreDe(id)
    const alternar = () => setAbierta(abiertaYa ? null : id)
    return (
      <FilaTicket
        key={id}
        forma="embarque"
        propia={esTitular(id)}
        abierta={abiertaYa}
        data-tarjeta-fila={id}
        data-tarjeta-abierta={abiertaYa ? '1' : '0'}
        {...(c ? { 'data-tarjeta-puesta': '' } : {})}
        fila={
          <>
            <div className="flex min-w-0 flex-1 items-center gap-2 py-1.5 pl-2.5 pr-1.5">
              {cara(id)}
              <span className="flex min-w-0 flex-1 flex-col items-start">
                <button type="button" onClick={alternar} data-tarjeta-abrir aria-expanded={abiertaYa} aria-label={`${Objeto} de ${nombreDe(id) || 'ti'}: ${[asiento, resumen].filter(Boolean).join(' · ')}`} className="flex w-full min-w-0 flex-col gap-0.5 border-none bg-transparent p-0 text-left">
                  <span className="flex w-full min-w-0 items-center gap-1.5">
                    <span className="truncate" data-tarjeta-nombre style={{ font: "700 13.5px 'Geist'", color: '#1C2230' }}>{nombre}</span>
                    {asiento && <span data-tarjeta-asiento className="max-w-full flex-none truncate rounded-full px-1.5 py-px" style={{ font: "700 10.5px 'Geist'", background: '#F6EEDD', color: '#8E6820' }}>{asiento}</span>}
                  </span>
                  {(anadirAsiento && !c) || !resumen ? null : <span className="block w-full break-words" data-tarjeta-resumen style={{ font: "500 11.5px/1.35 'Geist'", color: 'rgba(28,34,48,.55)' }}>{resumen}</span>}
                </button>
                {anadirAsiento && <button type="button" onClick={alternar} data-anadir-asiento className="zona-toque border-none bg-transparent p-0 text-left" style={{ font: "700 12px 'Geist'", color: '#8E6820' }}>+ Añadir asiento</button>}
                {suyo && localizadorReserva?.trim() && suyo !== localizadorReserva.trim().toUpperCase() && (
                  <button type="button" onClick={() => copiarLocalizador(suyo)} data-tarjeta-localizador={id} aria-label={`Copiar el localizador ${suyo}`} className="zona-toque max-w-full truncate border-none bg-transparent p-0" style={{ font: "600 11.5px 'Geist'", color: '#8E6820' }}>
                    Localizador {suyo}
                  </button>
                )}
              </span>
            </div>
            <div data-tarjeta-corte className="flex flex-none items-center justify-end gap-1 px-1.5" style={{ width: DERECHA_DEL_CORTE, borderLeft: '1px dashed rgba(181,138,46,.45)' }}>
              {c && qr(id, c, 36)}
              {c ? papelera(id) : puedeEditar(id) && (avion || hayReserva) && (
                <button type="button" onClick={() => pedir(id)} disabled={leyendo !== null} data-tarjeta-anadir className="zona-toque h-9 flex-none rounded-full px-3 text-[12.5px] font-bold" style={BOTON_CLARO}>
                  {leyendo === id ? 'Leyendo…' : '↥ Subir'}
                </button>
              )}
              <button type="button" onClick={alternar} aria-label={abiertaYa ? 'Plegar' : 'Desplegar'} data-tarjeta-flecha className="zona-toque flex h-7 w-7 flex-none items-center justify-center rounded-full border-none" style={{ background: '#F1E8D6', color: 'rgba(28,34,48,.6)' }}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ transform: abiertaYa ? 'rotate(180deg)' : undefined }}>
                  <path d="M6 9l6 6 6-6" />
                </svg>
              </button>
            </div>
          </>
        }
        debajo={abiertaYa && <div className="relative mx-2.5 pb-2.5 pt-2.5" style={{ borderTop: '1px dashed rgba(181,138,46,.45)' }}>{casillas(id)}</div>}
      />
    )
  }

  // (V127b §4) El bebé en brazos no cuenta en «N de M».
  const docsDelTramo = useDocumentosDeEntrada((s) => s.docs)
  const enBrazos = [...docsDelTramo.filter((d) => d.tipo === tipoFila && d.refId === refFila && d.datos?.enBrazos).map((d) => d.clave), ...filas.filter((id) => (persona(id)?.edad ?? 99) < 2 && datosDe(id).enBrazos)]
  const varios = filas.length > 1
  // La tarjeta en grande: las de todos los que la tienen (la mía primero), abierta en la que se ha tocado.
  const paginas = filas.map((id) => {
    const d = datosDe(id)
    const asiento = (d.asiento ?? '').trim() || null
    return { nombre: id === yo?.id || !nombreDe(id) ? 'TÚ' : nombreDe(id), codigo: d.codigo, pie: asiento ? `Asiento ${asiento}` : '', personaId: persona(id)?.id ?? null, asiento, fila: id }
  })
  const tocada = viendo ? filas.indexOf(viendo) : -1
  if (!hayAlgo && (medio === 'autobús' || medio === 'ferry')) return null
  // (V132f §1, B3) Un papel para todos sin asientos: una sola fila con las caras, sin papelera (se quita con la de «La reserva»).
  const c0 = filas.length > 0 ? datosDe(filas[0]!).codigo : null
  const unoParaTodos = enBus && filas.length > 1 && c0 && filas.every((id) => { const x = datosDe(id); return x.codigo && (x.codigo.texto ?? x.codigo.imagen) === (c0.texto ?? c0.imagen) && !x.asiento.trim() })
  return (
    <div className="mt-2 flex flex-col gap-2.5" data-tarjetas-de-embarque={filas.length}>
      {sueltas && <HojaTarjetaSuelta total={sueltas.total} fuera={sueltas.fuera} nombre={sueltas.cola[0].nombre} eligiendo={sueltas.eligiendo} gente={gente} onElegir={() => setSueltas({ ...sueltas, eligiendo: true })} onPersona={sueltaPara} onSubirOtra={() => { siguienteSuelta(); pedir(desde.current) }} onClose={siguienteSuelta} />}
      {/* (V132f §1, B3) Con un papel para todos, sin título encima. */}
      {!unoParaTodos && (
      <div className="mt-2 flex items-center gap-2.5" data-seccion="tarjetas">
        <span style={{ font: "600 10.5px 'Geist Mono',monospace", letterSpacing: '.2em', color: '#8E6820', textTransform: 'uppercase' }}>{varios ? (avion ? 'Tarjetas de embarque' : 'Billetes') : Objeto}</span>
        <span className="h-px flex-1" style={{ background: 'linear-gradient(90deg,rgba(181,138,46,.55),rgba(181,138,46,.1))' }} />
      </div>
      )}
      <input ref={archivo} type="file" accept="image/*,application/pdf" multiple className="hidden" data-tarjeta-archivo="" onChange={(e) => { const fs = Array.from(e.target.files ?? []); e.target.value = ''; if (fs.length) void leerVarios(fs) }} />
      {leyendo !== null && <LeyendoConQr que={avion ? 'tarjeta' : 'billete'} varias={variasALaVez} />}
      {varios && hayAlgo && !unoParaTodos && (
        <span data-tarjetas-contador style={{ font: "600 14px 'Geist'", color: '#1C2230' }}>
          {avion ? 'Tarjetas de embarque' : 'Billetes'} · {filas.filter((id) => datosDe(id).codigo).length} de {filas.filter((id) => !enBrazos.includes(id) || datosDe(id).codigo).length}
        </span>
      )}
      {/* (V129u §6) Viajando solo, la misma fila que en grupo. */}
      {unoParaTodos && c0 ? (
        <div data-billete-de-todos className="flex items-center gap-3 p-3" style={{ ...ESTILO_TARJETA, borderRadius: 16 }}>
          <span className="flex min-w-0 flex-1 flex-col gap-1.5">
            <span className="flex flex-wrap gap-1">{filas.map((id) => <span key={id} data-cara-de-todos={id}>{cara(id)}</span>)}</span>
            <span style={{ font: "700 13.5px 'Geist'", color: '#1C2230' }}>{filas.length} plazas</span>
          </span>
          {qr(filas[0]!, c0, 44)}
        </div>
      ) : filas.map(fila)}
      <FilasSinDueno sueltos={sueltos.lista} que="billete" forma="embarque" onAbrir={(id) => setDequien({ suelto: id })} />
      {/* (V129l §3) Dentro de la hoja, bajo la última persona. */}
      {avion && varios && filas.length > 1 && <p data-linea-de-golpe className="m-0 text-[12.5px] leading-[1.4] text-text/65">{avion ? 'Súbelas al hacer el check-in, unas 24 h antes. Si tienes un PDF con todas, súbelo desde cualquier fila.' : 'Si tienes un PDF con todos, súbelo desde cualquier fila.'}</p>}
      {pendiente && (
        <div data-tarjeta-de-otro={pendiente.id} role="status" className="flex flex-col gap-2.5 rounded-[18px] p-3" style={CAJA}>
          <span style={{ font: "600 14px/1.35 'Geist'", color: '#1C2230' }}>
            Esta {objeto === 'billete' ? 'reserva' : 'tarjeta'} es de {nombreDe(pendiente.id)}. ¿Va en este {medio}?
          </span>
          <div className="flex gap-2.5">
            <button type="button" data-tarjeta-de-otro-si onClick={() => { const p = pendiente; setPendiente(null); marcar?.(p.id); poner(p.id, p.cambios); if (p.cambios.codigo) alLeer(p.cambios.codigo) }} className="h-11 flex-1 rounded-full border-none text-[14px] font-bold" style={{ background: 'var(--azul-noche)', color: '#F3D88F' }}>
              Sí, añadirla
            </button>
            <button type="button" data-tarjeta-de-otro-no onClick={() => setPendiente(null)} className="h-11 flex-1 rounded-full text-[14px] font-bold" style={BOTON_CLARO}>
              No
            </button>
          </div>
        </div>
      )}
      {reserva.nodos}
      {enLaHoja?.codigo && (
        <HojaDeQuienEsEste
          codigo={enLaHoja.codigo}
          que="billete"
          gente={gente}
          duenoId={enLaHoja.dueno}
          nombreLeido={enLaHoja.nombre}
          tiene={(id) => Boolean(datosDe(id).codigo)}
          titulo={grande.titulo}
          cuando={grande.cuando}
          onGuardar={asignar}
          onVerGrande={dequien && 'persona' in dequien ? () => { setViendo(dequien.persona); setDequien(null) } : undefined}
          onClose={() => setDequien(null)}
        />
      )}
      {noSalen[0] && (
        <HojaNoSaleEnLaReserva
          persona={persona(noSalen[0])}
          nombre={nombreDe(noSalen[0])}
          pregunta={`¿Va en este ${medio}?`}
          sinCerrar
          onNo={() => { desmarcar?.(noSalen[0]!); setNoSalen((l) => l.slice(1)) }}
          onSi={() => setNoSalen((l) => l.slice(1))}
        />
      )}
      {noCuadra.nodo && createPortal(noCuadra.nodo, document.body)}
      {deTodos && (
        <HojaValeParaTodos
          soloDe={deTodos.fila === yo?.id ? null : nombreDe(deTodos.fila)}
          onClose={() => setDeTodos(null)}
          onNo={() => setDeTodos(null)}
          onSi={() => {
            for (const id of filas) if (id !== deTodos.fila && puedeEditar(id)) poner(id, { codigo: deTodos.codigo })
            setDeTodos(null)
          }}
        />
      )}
      {aviso && <p role="status" data-tarjetas-aviso className="m-0 text-[12.5px] leading-[1.4] text-text/65">{aviso}</p>}
      {tarjeta.nodos}
      {noVale && <HojaPapelNoCuadra datos="viaje" titulo={avion ? TITULO_TARJETA_NO_ES_DE_TU_VIAJE : TITULO_NO_ES_DE_TU_VIAJE} lineas={noVale} onClose={() => setNoVale(null)} />}
      {tocada >= 0 && paginas.length > 0 && (
        <CodigoPantallaCompleta
          codigo={paginas[0].codigo}
          otros={paginas.slice(1)}
          inicial={tocada}
          nombreDelPrimero={paginas[0].nombre}
          quienId={paginas[0].personaId}
          asiento={paginas[0].asiento}
          pie={paginas[0].pie}
          datos={grande.datos}
          rotulo={avion ? 'Tu tarjeta de embarque' : 'Tu billete'}
          titulo={grande.titulo}
          cuando={grande.cuando}
          embarque={{
            avion,
            puede: (i) => puedeEditar(paginas[i].fila),
            // El selector se abre dentro del mismo toque (si no, el iPhone lo bloquea) y la tarjeta grande se cierra para ver los avisos de la hoja.
            subir: (i) => {
              pedir(paginas[i].fila)
              setViendo(null)
            },
          }}
          onClose={() => setViendo(null)}
        />
      )}
    </div>
  )
}

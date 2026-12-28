import { copiarLocalizador, localizadorDeLaTarjeta } from '../../../lib/localizador'
import type { DatosBilleteLeido } from '../../../lib/billeteLeer'
import { usePaseParaDocumentos } from '../../../lib/pago'
import { useRef, useState, type ReactNode } from 'react'
import type { CodigoDelBillete } from '../../../store/useBilleteStore'
import { useDocumentosDeEntrada } from '../../../store/useDocumentosDeEntrada'
import { useSyncStore } from '../../../store/useSyncStore'
import { inicialDe, useViajeCompartido } from '../../../store/useViajeCompartido'
import { usePermisosDelViaje } from '../../../hooks/usePermisosDelViaje'
import { acertarPersona, leerApodos, nombreDeBCBP, nombreDePila } from '../../../lib/billetesDelGrupo'
import { leerBCBP, type CodigoBillete } from '../../../lib/billeteLeer'
import { repartirDesdeUna } from '../../../lib/entradasPorPersona'
import { duenoDeLaTarjeta, revisarTarjetaDelVuelo, TITULO_NO_ES_DE_TU_VIAJE, TITULO_TARJETA_NO_ES_DE_TU_VIAJE, type LineaDeNoCuadra } from '../../../lib/papelDelViaje'
import { HojaPapelNoCuadra } from './HojaPapelNoCuadra'
import { useRouteStore } from '../../../store/useRouteStore'
import { ciudadDeSalida } from '../../../lib/billete'
import { HojaValeParaTodos } from './LasEntradas'
import { tipoDelTramo } from '../../../lib/espejoDeBilletes'
import { nombreVisible } from '../../../lib/nombrePersona'
import { BOTON_CLARO } from '../../ui/botonesOro'
import { Asterisco } from '../../ui/MarcaDeCampo'
import { BloqueSubirPapel } from './BloqueSubirPapel'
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
export function Casilla({ rotulo, valor, onChange, ejemplo, max = 60, dato, obligatoria = false, fija = false }: { rotulo: string; valor: string; onChange: (v: string) => void; ejemplo: string; max?: number; dato?: Record<string, string>; /** (V111c) Con *: hace falta para guardar. */ obligatoria?: boolean; /** Solo se lee. */ fija?: boolean }) {
  return (
    <label className="flex h-[60px] min-w-0 flex-1 flex-col justify-center gap-0.5 rounded-[18px] campo-marmol px-3.5">
      <span className="whitespace-nowrap" style={ROTULO_CAMPO}>{rotulo}{obligatoria && <Asterisco />}</span>
      <input value={valor} readOnly={fija} onChange={(e) => onChange(e.target.value)} maxLength={max} autoComplete="off" aria-label={rotulo} placeholder={ejemplo} {...dato} className="w-full min-w-0 bg-transparent text-[15.5px] font-medium text-text outline-none placeholder:text-[13.5px] placeholder:font-normal placeholder:text-text/35" />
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
}

interface Props {
  /** (V129a §5) El equipaje de toda la reserva: en la fila, el de cada uno solo si es distinto. */
  equipajeReserva?: string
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
}

const ORO_SUAVE = 'rgba(181,138,46,.55)'
const CAJA = { background: '#FFFDF8', border: `1px solid ${ORO_SUAVE}` } as const
const GRIS = { font: "500 12.5px/1.4 'Geist'", color: 'rgba(28,34,48,.55)' } as const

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
export function TarjetasDeEmbarque({ equipajeReserva, localizadorReserva, avion, medio, conCoche, marcados, titularId, datosDe, poner, quitarYa, alLeer, alLeerTodo, contexto, marcar, ocupadas = [], grande }: Props) {
  const gente = useViajeCompartido((s) => s.gente)
  const tripId = useSyncStore((s) => s.activeTripId)
  const rol = usePermisosDelViaje().rol
  const docs = useDocumentosDeEntrada((s) => s.docs)
  const yo = gente.find((p) => p.esYo) ?? null
  const [abierta, setAbierta] = useState<string | null>(null)
  const [leyendo, setLeyendo] = useState<string | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)
  const [noVale, setNoVale] = useState<LineaDeNoCuadra[] | null>(null)
  const [viendo, setViendo] = useState<string | null>(null)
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
    const tipo = tipoDelTramo(contexto.kind)
    const fila = docs.find((d) => d.tipo === tipo && d.refId === contexto.kind && d.clave === id)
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

  const pedir = (id: string) => {
    desde.current = id
    archivo.current?.click()
  }
  /** (V124b §1) Un archivo con VARIOS códigos: cada uno a su persona (por el nombre si lo lleva; si no, en orden), sin preguntar. Devuelve false si no hay al menos dos que sirvan. */
  const repartirVarios = async (fila: string, codigos: CodigoBillete[]): Promise<boolean> => {
    const sirven: { nombre: string | null; codigo: CodigoDelBillete }[] = []
    let fuera = 0
    for (const codigo of codigos) {
      const nombre = null as string | null
      const dueno = nombre ? acertarPersona(nombre, gente, leerApodos(tripId)).persona : null
      // Es de alguien del viaje que no va marcado: no se le da a otra persona.
      if (dueno && !filas.includes(dueno.id)) {
        fuera++
        continue
      }
      sirven.push({ nombre: dueno?.nombre ?? nombre, codigo })
    }
    if (sirven.length < 2) return false
    const reparto = repartirDesdeUna(sirven, filas.map((id) => ({ id, nombre: persona(id)?.nombre ?? null })), fila, (id) => Boolean(datosDe(id).codigo))
    let puestas = 0
    for (const [id, x] of Object.entries(reparto)) {
      if (!puedeEditar(id)) continue
      const asiento = leerBCBP(x.codigo.texto ?? null)?.asiento
      poner(id, { codigo: x.codigo, ...(asiento ? { asiento } : {}) })
      puestas++
    }
    if (puestas > 1) avisarPuestas(Object.keys(reparto).filter(puedeEditar))
    if (fuera > 0 || puestas === 0) setAviso(puestas === 0 ? 'No hemos sabido colocar ninguna. Súbelas una a una.' : `Hay ${fuera} que no ${fuera === 1 ? 'es' : 'son'} de estas personas o de este viaje.`)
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
    const sobran = codigos.length - puestas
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
    if (!avion && entero?.conCodigo && entero.codigos.length > 1 && (await repartirVarios(fila, entero.codigos))) return setLeyendo(null)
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
    if (files.length === 1) return leer(files[0])
    const fila = desde.current
    setLeyendo(fila)
    setAviso(null)
    setPendiente(null)
    const { leerCodigosEnElMovil, leerTarjetaEnElMovil } = await import('../../../lib/billeteLeer')
    const codigos: CodigoBillete[] = []
    for (const f of files) {
      const entero = await leerCodigosEnElMovil(f)
      let suyos = (entero?.conCodigo ? entero.codigos : []).filter((c) => !avion || leerBCBP(c.texto))
      if (suyos.length === 0 && !avion) {
        const una = await leerTarjetaEnElMovil(f)
        if (una) suyos = [una.codigo]
      }
      codigos.push(...suyos)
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
      return leer(files[0])
    } else if (avion) await repartirTarjetas(fila, codigos)
    else await repartirVarios(fila, codigos)
    setLeyendo(null)
  }

  const objeto = avion ? 'tarjeta de embarque' : 'billete'
  const Objeto = avion ? 'Tarjeta de embarque' : 'Billete'
  const sinNada = avion ? 'Aún sin tarjeta' : 'Aún sin billete'
  const miniatura = (c: CodigoDelBillete) => c.dibujo ?? c.imagen ?? c.tarjeta ?? null

  const qr = (id: string, c: CodigoDelBillete, lado: number) => {
    const src = miniatura(c)
    return (
      <button type="button" onClick={() => setViendo(id)} data-tarjeta-ver aria-label={`Ampliar ${objeto}`} className="zona-toque flex flex-none items-center justify-center overflow-hidden rounded-[8px] border-none bg-white p-[2px]" style={{ width: lado, height: lado, color: '#1C2230', boxShadow: '0 3px 8px -4px rgba(28,34,48,.45)' }}>
        {src ? <img src={src} alt={Objeto} className="h-full w-full object-contain" /> : <IconoQr tam={lado - 8} />}
      </button>
    )
  }
  const papelera = (id: string) =>
    puedeQuitar(id) && (
      <span data-billete-quitar-codigo={id} className="flex-none">
        <PapeleraRoja onClick={() => quitarYa(id)} etiqueta={`Quitar ${objeto}`} pregunta={`¿Quitar ${id === yo?.id || !nombreDe(id) ? (avion ? 'tu tarjeta de embarque' : 'tu billete') : `${avion ? 'la tarjeta' : 'el billete'} de ${nombreDe(id)}`}?`} boton="Sí, quitar" datos="tarjeta-hoja" />
      </span>
    )
  const cara = (id: string) => (
    <span aria-hidden="true" className="flex h-[34px] w-[34px] flex-none items-center justify-center rounded-full" style={{ font: "400 16px/1 'Instrument Serif',serif", background: esTitular(id) ? '#1C2230' : '#F1E8D6', color: esTitular(id) ? '#F3D88F' : 'rgba(28,34,48,.7)' }}>
      {inicialDe(persona(id) ?? { nombre: null, inicial: null })}
    </span>
  )
  const casillas = (id: string) => {
    const x = datosDe(id)
    const fija = !puedeEditar(id)
    const edad = persona(id)?.edad
    const bebe = edad != null && edad < 2
    return (
      <div className="flex flex-col gap-2.5">
      {bebe && (
        <button type="button" role="switch" aria-checked={Boolean(x.enBrazos)} disabled={fija} data-va-en-brazos={x.enBrazos ? '1' : '0'} onClick={() => poner(id, { enBrazos: !x.enBrazos, ...(x.enBrazos ? {} : { asiento: '' }) })} className="flex h-12 w-full items-center justify-between rounded-[18px] campo-marmol border-none px-3.5 text-left">
          <span style={{ font: "600 15px 'Geist'", color: '#1C2230' }}>Va en brazos</span>
          <span aria-hidden="true" className="relative inline-block h-[28px] w-[48px] flex-none rounded-full" style={{ background: x.enBrazos ? '#1C2230' : 'rgba(28,34,48,.18)' }}>
            <span className="absolute top-[3px] h-[22px] w-[22px] rounded-full bg-white" style={{ left: x.enBrazos ? 23 : 3 }} />
          </span>
        </button>
      )}
      <div className="flex gap-2.5">
        {conCoche && <Casilla rotulo="Coche" valor={x.coche} fija={fija} onChange={(v) => poner(id, { coche: v })} ejemplo="Ej. 003" max={20} dato={{ 'data-mas-datos-campo': 'coche' }} />}
        {!(bebe && x.enBrazos) && <Casilla rotulo="Asiento" valor={x.asiento} fija={fija} onChange={(v) => poner(id, { asiento: v })} ejemplo={avion ? 'Ej. 14D' : 'Ej. 01D'} max={20} dato={{ 'data-mas-datos-campo': 'asiento' }} />}
        <Casilla rotulo="Equipaje" valor={x.equipaje} fija={fija} onChange={(v) => poner(id, { equipaje: v })} ejemplo="Ej. 1 maleta" max={40} dato={{ 'data-mas-datos-campo': 'equipaje' }} />
      </div>
      </div>
    )
  }

  const unaSola = (id: string): ReactNode => {
    const c = datosDe(id).codigo
    const titulo = nombreDe(id) ? `${Objeto} · ${nombreDe(id)}` : Objeto
    return (
      <div data-tarjeta-fila={id} data-tarjeta-abierta="1" className="flex flex-col gap-2.5 rounded-[22px] p-3" style={{ background: '#FFFDF8', border: '1.5px solid rgba(181,138,46,.6)' }}>
        {c ? (
          <div className="flex items-center gap-3" data-tarjeta-puesta>
            {qr(id, c, 52)}
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="truncate" style={{ font: "700 14.5px 'Geist'", color: '#1C2230' }}>{titulo}</span>
              <span style={GRIS}>Toca para ampliar</span>
            </span>
            {papelera(id)}
          </div>
        ) : !puedeEditar(id) ? (
          <span style={GRIS}>{sinNada}</span>
        ) : avion ? (
          <div className="flex flex-col gap-1.5">
            <span style={{ font: "700 14.5px 'Geist'", color: '#1C2230' }}>{titulo}</span>
            <button type="button" onClick={() => pedir(id)} disabled={leyendo !== null} data-tarjeta-anadir className="zona-toque flex h-[50px] w-full items-center justify-center gap-2 rounded-[15px] text-[15px] font-bold" style={BOTON_CLARO}>
              <IconoQr tam={19} />
              {leyendo ? 'Leyendo el código…' : 'Subir tarjeta de embarque'}
            </button>
            <span className="text-center" style={GRIS}>Para embarcar: tendrás el QR a mano, también sin internet.</span>
          </div>
        ) : (
          <BloqueSubirPapel titulo={`Tu billete de ${medio}`} datos="tu-billete" leyendo={leyendo !== null} textoLeyendo="Leyendo el código…" onPedir={() => { desde.current = id; return true }} onArchivo={(f) => void leer(f)} atributosArchivo={{ 'data-tarjeta-archivo': '' }} atributosAnadir={{ 'data-tarjeta-anadir': '' }} />
        )}
        {casillas(id)}
      </div>
    )
  }

  const fila = (id: string): ReactNode => {
    const x = datosDe(id)
    const c = x.codigo
    const abiertaYa = abierta === id
    const suyo = c ? localizadorDeLaTarjeta({ codigo: c }) : null
    const edad = persona(id)?.edad
    const enBrazosYa = edad != null && edad < 2 && Boolean(x.enBrazos)
    // (V129t §2) El asiento, en su pastilla junto al nombre; debajo, la ruta y el equipaje solo si es distinto del de la reserva.
    const asiento = enBrazosYa ? 'En brazos' : [conCoche && x.coche.trim() ? `Coche ${x.coche.trim()}` : '', x.asiento.trim()].filter(Boolean).join(' · ')
    const leida = avion && c ? leerBCBP(c.texto ?? null) : null
    const ruta = leida ? `${leida.origen} → ${leida.destino}` : grande.titulo.includes('→') ? grande.titulo : ''
    const equipaje = x.equipaje.trim().toLowerCase() === (equipajeReserva ?? '').trim().toLowerCase() ? '' : x.equipaje.trim()
    const resumen = c ? [ruta, equipaje].filter(Boolean).join(' · ') || (avion ? 'Con tarjeta' : 'Con billete') : sinNada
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
                  <span className="block w-full truncate" data-tarjeta-resumen style={{ font: "500 11.5px/1.35 'Geist'", color: 'rgba(28,34,48,.55)' }}>{resumen}</span>
                </button>
                {suyo && suyo !== (localizadorReserva ?? '').trim().toUpperCase() && (
                  <button type="button" onClick={() => copiarLocalizador(suyo)} data-tarjeta-localizador={id} aria-label={`Copiar el localizador ${suyo}`} className="zona-toque max-w-full truncate border-none bg-transparent p-0" style={{ font: "600 11.5px 'Geist'", color: '#8E6820' }}>
                    Localizador {suyo}
                  </button>
                )}
              </span>
            </div>
            <div data-tarjeta-corte className="flex flex-none items-center justify-end gap-1 px-1.5" style={{ width: DERECHA_DEL_CORTE, borderLeft: '1px dashed rgba(181,138,46,.45)' }}>
              {c && qr(id, c, 36)}
              {c ? papelera(id) : puedeEditar(id) && (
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
  const enBrazos = docsDelTramo.filter((d) => d.tipo === tipoDelTramo(contexto?.kind ?? 'arrival') && d.refId === contexto?.kind && d.datos?.enBrazos).map((d) => d.clave)
  const varios = filas.length > 1
  // La tarjeta en grande: las de todos los que la tienen (la mía primero), abierta en la que se ha tocado.
  const paginas = filas.map((id) => {
    const d = datosDe(id)
    const asiento = (d.asiento ?? '').trim() || null
    return { nombre: id === yo?.id || !nombreDe(id) ? 'TÚ' : nombreDe(id), codigo: d.codigo, pie: asiento ? `Asiento ${asiento}` : '', personaId: persona(id)?.id ?? null, asiento, fila: id }
  })
  const tocada = viendo ? filas.indexOf(viendo) : -1
  return (
    <div className="mt-2 flex flex-col gap-2.5" data-tarjetas-de-embarque={filas.length}>
      <div className="mt-2 flex items-center gap-2.5" data-seccion="tarjetas">
        <span style={{ font: "600 10.5px 'Geist Mono',monospace", letterSpacing: '.2em', color: '#8E6820', textTransform: 'uppercase' }}>{varios ? (avion ? 'Tarjetas de embarque' : 'Billetes') : Objeto}</span>
        <span className="h-px flex-1" style={{ background: 'linear-gradient(90deg,rgba(181,138,46,.55),rgba(181,138,46,.1))' }} />
      </div>
      <input ref={archivo} type="file" accept="image/*,application/pdf" multiple className="hidden" {...(varios || avion || datosDe(filas[0] ?? titularId).codigo ? { 'data-tarjeta-archivo': '' } : {})} onChange={(e) => { const fs = Array.from(e.target.files ?? []); e.target.value = ''; if (fs.length) void leerVarios(fs) }} />
      {varios && (
        <span data-tarjetas-contador style={{ font: "600 14px 'Geist'", color: '#1C2230' }}>
          {avion ? 'Tarjetas de embarque' : 'Billetes'} · {filas.filter((id) => !enBrazos.includes(id) && datosDe(id).codigo).length} de {filas.filter((id) => !enBrazos.includes(id)).length}
        </span>
      )}
      {varios ? filas.map(fila) : filas.map((id) => <div key={id}>{unaSola(id)}</div>)}
      {/* (V129l §3) Dentro de la hoja, bajo la última persona. */}
      {varios && filas.length > 1 && <p data-linea-de-golpe className="m-0 text-[12.5px] leading-[1.4] text-text/65">{avion ? 'Súbelas al hacer el check-in, unas 24 h antes. Si tienes un PDF con todas, súbelo desde cualquier fila.' : 'Si tienes un PDF con todos, súbelo desde cualquier fila.'}</p>}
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

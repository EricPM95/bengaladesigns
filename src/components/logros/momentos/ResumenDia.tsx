import { tienePelicula } from './peliculas/peliculas'
import { fechaLarga, cifrasDelDia, datosDeLaMedalla, fraseDeMananaDelResumen } from './datosDeResumen'
import { DibujoDeEmblema, DibujoDeMaravilla } from './DibujoDeEmblema'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { demoActivo, type Momento } from '../../../lib/logros'
import { urlParaMostrar } from '../../../lib/fotosViaje'
import { useFotosViaje } from '../../../lib/useFotosViaje'
import { fechaDelDia } from '../../../lib/tarjetasDePropuesta'
import { useRouteStore } from '../../../store/useRouteStore'
import { useSyncStore } from '../../../store/useSyncStore'
import { Chapa, Insignia, type GradoDeSello } from '../dibujos'
import { datosDePrueba, pedirEstado, pedirResumen, type EstadoLogros, type ResumenLogros } from './api'
import { anotarResumenVisto } from '../../../lib/resumenVisto'
import './momentos.css'
import { fila, lineaDeSecretos, ORDEN_FILAS, textoDeSello } from './textosResumen'
import { useMomentosUI } from './useMomentosUI'
import { dentroDelEstudio, movimientoReducido, sonarResumenUnaVez, useProgresoDeCifras } from './cifrasQueSuben'
import { CuerpoDeResumen, cuantasCaben, type FilaDeResumen, type MedallaDelResumen, type Miniatura } from './CuerpoDeResumen'

/**
 * EL RESUMEN DEL DÍA (Tanda 8B; V59, Design «Cierre del día» R1, R1b, R2; V84, R3 y la pieza única). El mismo al acabar la ruta, al cerrar la hoja de «Por hoy ya está» y a la mañana siguiente. Cuenta lo ganado ese día (del servidor, `GET /api/logros/resumen`;
 * si no contesta, de lo que se acaba de enseñar). Se pinta con `CuerpoDeResumen`, la MISMA pieza que el resumen del viaje (V84): arriba la tarjeta de la medalla del destino (la que tienes; «sube a oro» solo si ese día subió; en gris si aún no hay ninguna),
 * la tira de las fotos de ese día (si no hay, no sale), una tarjeta por cada cosa ganada (solo las que no son 0; país y destino nuevos, en la misma), «Roma aún esconde N secretos.» y, fijos abajo, [Compartir mi día] y «Ver todos mis logros».
 * Un día sin nada ganado (R3): la medalla, «Hoy no has ganado nada nuevo, pero mañana…», las fotos (si hay) y solo el enlace, SIN [Compartir mi día].
 * Por la noche: «TU DÍA EN ROMA · Resumen del día»; a la mañana siguiente: «TU DÍA DE AYER EN ROMA · Resumen de ayer» (`de.manana`). Una vez por día (`abrirElResumenDeUnDia`).
 * (El título lleva `data-resumen-titulo` y el ojo `data-resumen-ojo`; los pinta `CuerpoDeResumen`.)
 * Consultas a Supabase: ninguna propia. Lo ganado sale del servidor (una petición al abrir) y las fotos del día de `useFotosViaje` (la lista del viaje, una vez al abrir, <20 KB).
 */
/**
 * Pura (8B4): de los sellos que salieron ese día (`sello` e `id:grado`), cuántos son NUEVOS (nacen ese día: su primer grado, el bronce; el Vaticano no tiene bronce y nace en plata)
 * y cuántos solo SUBEN de grado. Un sello cuenta una vez aunque ese día haya ganado varios grados; si nació ese día, es nuevo.
 */
export function contarSellos(sellos: { sello: string; grado: string }[]): { nuevos: number; subidos: number } {
  const por = new Map<string, boolean>()
  for (const x of sellos) por.set(x.sello, (por.get(x.sello) ?? false) || x.grado === 'bronce' || (x.sello === 'vaticano' && x.grado === 'plata'))
  const nuevos = [...por.values()].filter(Boolean).length
  return { nuevos, subidos: por.size - nuevos }
}

const GRADOS = ['bronce', 'plata', 'oro', 'diamante']
/** Pura (8B5): de los sellos que salieron ese día, una entrada por sello con el grado MÁS ALTO y si nació ese día (si no, solo sube). Mismo criterio que `contarSellos`. */
export function detalleSellos(sellos: { sello: string; grado: string }[]): { sello: string; grado: string; nace: boolean }[] {
  const por = new Map<string, { sello: string; grado: string; nace: boolean }>()
  for (const x of sellos) {
    const nace = x.grado === 'bronce' || (x.sello === 'vaticano' && x.grado === 'plata')
    const antes = por.get(x.sello)
    if (!antes) por.set(x.sello, { sello: x.sello, grado: x.grado, nace })
    else por.set(x.sello, { sello: x.sello, grado: GRADOS.indexOf(x.grado) > GRADOS.indexOf(antes.grado) ? x.grado : antes.grado, nace: antes.nace || nace })
  }
  return [...por.values()]
}

/** Pura: de los momentos de una ronda, cuántas cosas de cada tipo (los pedazos se cuentan por sitio). */
export function contarMomentos(ganado: Momento[]): Record<string, number> {
  const c: Record<string, number> = {}
  for (const m of ganado) {
    if (m.tipo === 'suma') c.pedazo = (c.pedazo ?? 0) + (((m.sitios as string[] | undefined)?.length) ?? 1)
    else if (m.tipo === 'suma_sello') continue
    else if (m.tipo === 'sello') {
      const { nuevos } = contarSellos([{ sello: String(m.sello ?? ''), grado: String(m.grado ?? '') }])
      const k = nuevos ? 'sello_nuevo' : 'sello'
      c[k] = (c[k] ?? 0) + 1
    } else c[m.tipo] = (c[m.tipo] ?? 0) + 1
  }
  return c
}

/** (V84) Las filas que se enseñan, en orden: país y destino nuevos van JUNTOS en una sola fila (la medalla «la que toca» de cada uno); si solo hay uno de los dos, su fila de siempre. Pura, para probarla. */
export function filasQueSeEnsenan(cuentas: Record<string, number>): { clave: string; n: number; compuesta: boolean }[] {
  const salida: { clave: string; n: number; compuesta: boolean }[] = []
  const juntas = (cuentas.pais ?? 0) > 0 && (cuentas.destino_nuevo ?? 0) > 0
  for (const k of ORDEN_FILAS) {
    const n = cuentas[k] ?? 0
    if (n <= 0) continue
    if (k === 'destino_nuevo' && juntas) continue
    salida.push(k === 'pais' && juntas ? { clave: 'pais', n: n + (cuentas.destino_nuevo ?? 0), compuesta: true } : { clave: k, n, compuesta: false })
  }
  return salida
}

const humanizar = (id: string | null | undefined): string => {
  const t = String(id ?? '').replace(/_/g, ' ').trim()
  return t.charAt(0).toUpperCase() + t.slice(1)
}
/** (V84) La pieza del resumen es una sola (`CuerpoDeResumen`); se re-exporta para las pruebas que ya la pedían aquí. */
export { cuantasCaben }
const LADO = 96

/** `primeraVez`: el resumen sale por primera vez (al acabar el día; lo pide el anfitrión): solo entonces suben los números y suena. Sin él (abierto otra vez) o con «Reducir movimiento», en silencio y con los números puestos. El estudio de sonidos lo enseña siempre moviéndose. `de`: de qué día es y si sale a la mañana siguiente. */
export function ResumenDia({ ganado, estado: estadoInicial, alCerrar, primeraVez = false, de = null }: { ganado: Momento[]; estado: EstadoLogros | null; alCerrar: () => void; primeraVez?: boolean; de?: { iso: string; manana: boolean } | null }): ReactNode {
  const route = useRouteStore((s) => s.route)
  // (En el modo demo de desarrollo no hay Supabase: el viaje es el de la ruta abierta; igual que `LogrosPorVisto` y `MomentosHost`.)
  const tripId = useSyncStore((s) => s.activeTripId) ?? (demoActivo() ? (route?.id ?? null) : null)
  const [estado, setEstado] = useState<EstadoLogros | null>(estadoInicial)
  const [resumen, setResumen] = useState<ResumenLogros | null>(null)
  // Hasta que el servidor contesta (con datos o sin ellos) no se enseña nada.
  const [listo, setListo] = useState(false)
  useEffect(() => {
    let vivo = true
    void (async () => {
      const e = estadoInicial ?? (await pedirEstado(tripId))
      if (!vivo) return
      setEstado(e)
      const r = await pedirResumen(tripId, de?.iso ?? e?.viaje?.hoy ?? null)
      if (vivo) {
        setResumen(r)
        setListo(true)
      }
    })()
    return () => {
      vivo = false
    }
  }, [tripId, estadoInicial, de?.iso])

  // Las fotos de ESE día (las de las paradas y las sueltas). Una consulta al abrir el resumen (una vez por día): la lista de fotos del viaje, solo las miniaturas (unas decenas de filas, <20 KB); sin bucles.
  const { fotos } = useFotosViaje()
  const numeroDelDia = de && route ? (route.days.find((d) => fechaDelDia(route, d) === de.iso)?.dayNumber ?? null) : null
  const fotosDeEseDia = useMemo(() => {
    if (datosDePrueba.fotos) return datosDePrueba.fotos
    if (!route) return []
    const n = numeroDelDia ?? (route.days.find((d) => fechaDelDia(route, d) === estado?.viaje?.hoy)?.dayNumber ?? null)
    return n == null ? [] : fotos.filter((f) => f.dayNumber === n).map((f) => urlParaMostrar(f)).filter(Boolean)
  }, [fotos, route, numeroDelDia, estado?.viaje?.hoy])

  // Solo lo que ha salido ese día: lo que cuenta el servidor y, si aún no ha contestado, lo que se acaba de enseñar. Nunca se mezclan.
  const cuentas: Record<string, number> = resumen ? { ...resumen.por_categoria } : contarMomentos(ganado)
  if (resumen && (cuentas.sello ?? 0) > 0) {
    // El servidor cuenta «sello»; aquí se separa el que nace ese día del que solo sube de grado (8B4).
    const sellos = resumen.ganado.filter((g) => g.logro === 'sello').map((g) => ({ sello: String(g.escalon ?? '').split(':')[0], grado: String(g.escalon ?? '').split(':')[1] }))
    const { nuevos, subidos } = contarSellos(sellos)
    cuentas.sello_nuevo = nuevos
    cuentas.sello = subidos
  }
  const sellosDelDia = detalleSellos(resumen ? resumen.ganado.filter((g) => g.logro === 'sello').map((g) => ({ sello: String(g.escalon ?? '').split(':')[0], grado: String(g.escalon ?? '').split(':')[1] })) : ganado.filter((m) => m.tipo === 'sello').map((m) => ({ sello: String(m.sello ?? ''), grado: String(m.grado ?? '') })))
  const manana = Boolean(de?.manana)
  // Una fila por cada cosa ganada que no es 0 (los sellos no son fila: van arriba, en la tarjeta de la medalla). País y destino nuevos, juntos.
  // (V110c) Los logros de viajero (país, destino, continente…) NO salen aquí: van en su pantalla aparte, al final del viaje (V110a). La maravilla va con los emblemas.
  const lineas = filasQueSeEnsenan(cuentas).filter((l) => !['pais', 'destino_nuevo', 'continente', 'viajero'].includes(l.clave))
  const hayAlgo = lineas.length > 0 || sellosDelDia.length > 0
  const esperando = !listo && !hayAlgo
  // (V84, R3; V86c: ya no sale, ver abajo) Antes un día sin nada ganado salía con su medalla y el aviso. Solo el estudio de sonidos lo enseña así, para poder verlo y oírlo.
  const sinNada = listo && !hayAlgo
  // (V86c §3, Eric) Un día en el que no se ganó NADA nuevo no enseña el resumen (la pantalla con un hueco enorme parecía un error): se cierra sola y la fila sigue con lo siguiente. Solo el estudio de sonidos lo enseña vacío.
  const sinNadaQueEnseñar = sinNada && !dentroDelEstudio()
  useEffect(() => {
    if (sinNadaQueEnseñar) alCerrar()
  }, [sinNadaQueEnseñar]) // eslint-disable-line react-hooks/exhaustive-deps
  // (V94b) El resumen se ha visto: su notificación ya no sale.
  const fechaVista = de?.iso ?? estado?.viaje?.hoy ?? null
  useEffect(() => {
    if (listo && hayAlgo && !dentroDelEstudio()) anotarResumenVisto(tripId, 'dia', fechaVista)
  }, [listo, hayAlgo, tripId, fechaVista])
  // (V38C) Los números suben (y suena) solo la primera vez y solo si hay números que subir.
  const sube = (primeraVez || dentroDelEstudio()) && !movimientoReducido() && lineas.length > 0
  const progreso = useProgresoDeCifras(sube)
  useEffect(() => {
    if (sube) sonarResumenUnaVez(true)
  }, [sube])
  const ciudad = estado?.ciudad ?? ''
  const lanza = estado?.destino === 'lanzarote'
  const pendiente = (resumen?.pendiente ?? estado?.pendiente)?.texto ?? null
  const acabado = estado?.viaje?.hoy && estado.viaje.fin ? estado.viaje.hoy > estado.viaje.fin : false

  // Las miniaturas de cada fila, de lo que se ganó ese día (los datos de `resumen.ganado`: cada uno trae su escalón).
  const ganados = resumen?.ganado ?? []
  // (V79) La medalla «que toca»: por el TOTAL que llevaba de ese logro al ganarlo (`g.n`, que cuenta el servidor), nunca por el orden dentro del día. Sin `n` (un servidor viejo), el orden entre los del día, como antes.
  const totalDe = (g: { n?: number }, _logro: string, i: number): number => g.n ?? i + 1
  const miniaturas = (k: string): Miniatura[] => {
    if (k === 'pedazo') {
      const por = new Map<string, string[]>()
      for (const g of ganados.filter((x) => x.logro === 'pedazo')) por.set(String(g.escalon ?? '').split(':')[0]!, [...(por.get(String(g.escalon ?? '').split(':')[0]!) ?? []), String(g.escalon ?? '').split(':')[1]!])
      return [...por.entries()].map(([id, nuevos]) => {
        const c = estado?.colecciones.find((x) => x.id === id)
        const vistos = c ? c.sitios.filter((s) => s.visto).map((s) => s.sitio) : nuevos
        // (V110c) En la lista «Gemas»: su dibujo pequeño, el nombre de la colección, «+2 hoy» (o «+2 ayer») y «5 de 12» con su barra.
        return { clave: `p-${id}`, dibujo: <Insignia coleccion={id} ganados={vistos} nuevos={nuevos} completa={Boolean(c?.completa)} tam={LADO} />, chico: <Insignia coleccion={id} ganados={vistos} nuevos={nuevos} completa={Boolean(c?.completa)} tam={56} />, titulo: c?.nombre ?? humanizar(id), hoy: nuevos.length, hoyEn: manana ? 'ayer' : 'hoy', barra: c ? { n: c.n, total: c.total, completa: c.completa } : undefined, pie: c ? `${c.nombre} · ${c.n} de ${c.total}` : undefined, datos: { 'data-gema-de-coleccion': id } }
      })
    }
    if (k === 'coleccion')
      return ganados.filter((x) => x.logro === 'coleccion').map((g) => ({ clave: `c-${g.escalon}`, dibujo: <Insignia coleccion={g.escalon} completa tam={LADO} />, pie: estado?.colecciones.find((x) => x.id === g.escalon)?.nombre }))
    if (k === 'emblema')
      // (V110c) La maravilla también va con los emblemas, con su dibujo; los emblemas ocultos, sobre su tarjeta clara.
      return [
        ...ganados.filter((x) => x.logro === 'maravilla').map((g, i) => ({ clave: `em-${g.escalon}`, dibujo: <DibujoDeMaravilla id={g.escalon} n={totalDe(g, 'maravilla', i)} tam={LADO} />, pie: g.nombre ?? humanizar(g.escalon), datos: { 'data-maravilla-en-emblemas': g.escalon }, pelicula: tienePelicula(g.escalon) ? g.escalon : undefined })),
        ...ganados
          .filter((x) => x.logro === 'emblema')
          .map((g) => ({ clave: `e-${g.escalon}`, dibujo: <DibujoDeEmblema id={g.escalon} lanza={lanza} tam={LADO} />, pie: estado?.secretos.encontrados_lista.find((e) => e.id === g.escalon)?.nombre })),
      ]
    if (k === 'maravilla') return ganados.filter((x) => x.logro === 'maravilla').map((g, i) => ({ clave: `m-${g.escalon}`, dibujo: <DibujoDeMaravilla id={g.escalon} n={totalDe(g, 'maravilla', i)} tam={150} />, pie: g.nombre ?? humanizar(g.escalon), pelicula: tienePelicula(g.escalon) ? g.escalon : undefined }))
    // (V95a) Si se completó la colección oculta de los Dorados, su símbolo. (Los Dorados sueltos van en UNA tarjeta, «3 de 5 escudos»: `doradosDeLaFila`.)
    if (k === 'coleccion_dorados') return ganados.filter((x) => x.logro === 'coleccion_dorados').map((g) => ({ clave: `cd-${g.escalon}`, dibujo: <Insignia coleccion={`dorados_${g.escalon}`} completa tam={LADO} />, pie: g.nombre }))
    if (k === 'patrimonio') return ganados.filter((x) => x.logro === 'patrimonio').map((g) => ({ clave: `pt-${g.escalon}`, dibujo: <Chapa logro="patrimonios" escalon={totalDe(g, 'patrimonio', 0)} tam={LADO} igual />, pie: g.nombre ?? humanizar(g.escalon) }))
    return []
  }
  const secretos = estado ? lineaDeSecretos(ciudad, estado.secretos.total, estado.secretos.encontrados) : null
  // (V63 §5) Nunca el resumen de un viaje eliminado ni de un día sin paradas: sin viaje, o con un día que no existe o no tiene paradas, no se enseña nada (y se cierra solo, sin dejar una pantalla vacía).
  const diaDelResumen = route && de ? route.days.find((d) => fechaDelDia(route, d) === de.iso) : null
  const sinViajeOSinParadas = !dentroDelEstudio() && (!route || (de != null && (!diaDelResumen || diaDelResumen.stops.filter((s) => !s.isArrival && !s.isBreak).length === 0)))
  useEffect(() => {
    if (sinViajeOSinParadas) alCerrar()
  }, [sinViajeOSinParadas]) // eslint-disable-line react-hooks/exhaustive-deps
  if (esperando || sinNadaQueEnseñar || sinViajeOSinParadas) return null

  // La medalla del destino: la que tienes (en gris si aún no hay ninguna). «Sube a oro» solo si ese día subió; si nació ese día, «Tu medalla de Roma, en bronce». Otra medalla que se movió ese día (el Vaticano) va debajo, más pequeña.
  const nombreDe = (id: string): string | undefined => estado?.sellos.find((e) => e.id === id)?.nombre
  const principal = estado?.sellos[0] ?? null
  const etiquetaDe = (nombre: string | undefined) => `Tu medalla ${/^el\s/i.test(nombre ?? '') ? 'del' : 'de'} ${(nombre ?? ciudad ?? '').replace(/^el\s/i, '')}`.toUpperCase()
  const medallas: MedallaDelResumen[] = []
  const deLaMedalla = (id: string, grado: string | null, nace: boolean | null, nombre: string | undefined): MedallaDelResumen => {
    const e = estado?.sellos.find((x) => x.id === id)
    return { id, grado: grado as GradoDeSello | null, texto: grado ? textoDeSello(nace ?? true, id, grado, nombre, manana) : `Aún no tienes tu medalla de ${nombre || ciudad || 'este destino'}`, ...(e && grado ? datosDeLaMedalla({ grado, n: e.n, siguiente: e.siguiente }) : {}), etiqueta: etiquetaDe(nombre), movimiento: nace === null ? null : nace ? 'NUEVA' : 'HA SUBIDO' }
  }
  if (principal) {
    const hoyMovio = sellosDelDia.find((x) => x.sello === principal.id)
    medallas.push(hoyMovio ? deLaMedalla(principal.id, hoyMovio.grado, hoyMovio.nace, principal.nombre) : deLaMedalla(principal.id, principal.grado, null, principal.nombre))
  }
  for (const x of sellosDelDia) if (x.sello !== principal?.id) medallas.push(deLaMedalla(x.sello, x.grado, x.nace, nombreDe(x.sello)))

  // (V110c, Design A) De más a menos importante: Emblemas (la maravilla también va aquí), el bloque oscuro de la maravilla, los Dorados y las Gemas; después lo demás (colección completa, colección oculta, Patrimonio).
  const ORDEN_DIA = ['emblema', 'maravilla', 'dorado', 'pedazo', 'coleccion', 'coleccion_dorados', 'patrimonio']
  const cuenta = (k: string) => lineas.find((l) => l.clave === k)?.n ?? 0
  const claves = ORDEN_DIA.filter((k) => (k === 'emblema' ? cuenta('emblema') + cuenta('maravilla') > 0 : cuenta(k) > 0))
  const doradosDelDia = ganados.filter((x) => x.logro === 'dorado').length
  const bloqueDorados = estado?.dorados ?? null
  const hoyEn = manana ? 'ayer' : 'hoy'
  const filas: FilaDeResumen[] = claves.map((k) => {
    const n = k === 'emblema' ? cuenta('emblema') + cuenta('maravilla') : cuenta(k)
    const base: FilaDeResumen = { clave: k, n, etiqueta: k === 'emblema' ? 'Emblemas' : fila(k, n), items: miniaturas(k) }
    if (k !== 'dorado') return base
    const total = bloqueDorados?.total ?? 5
    const llevas = Math.max(bloqueDorados?.encontrados ?? 0, doradosDelDia)
    const faltan = total - llevas
    return { ...base, etiqueta: 'Dorados', dorados: { simbolo: bloqueDorados?.simbolo ?? (lanza ? 'volcan' : 'laurel'), ojo: `Dorados de ${ciudad || 'este destino'}`, n: llevas, total, hoy: doradosDelDia > 0 ? `+${doradosDelDia} ${hoyEn}` : null, falta: faltan <= 0 ? 'Colección completa' : faltan === 1 ? 'Te falta 1 para la colección' : `Te faltan ${faltan} para la colección` } }
  })
  const lineasCompartir = lineas.map((l) => `${l.n} ${l.compuesta ? 'país y destino nuevos' : fila(l.clave, l.n).toLowerCase()}`)
  // (V110c, Design A y B) El título («Tu día 2 en Roma»), la fecha, las cifras del día y, si el día es flojo (sin fotos y solo una gema de una colección), la gema grande y «Mañana».
  const iso = de?.iso ?? estado?.viaje?.hoy ?? null
  const dia = route && iso ? (route.days.find((d) => fechaDelDia(route, d) === iso) ?? null) : null
  const diaSiguiente = route && dia ? (route.days.find((d) => d.dayNumber === dia.dayNumber + 1) ?? null) : null
  const nombreDelDia = numeroDelDia ?? dia?.dayNumber ?? null
  const unaGema = claves.length === 1 && claves[0] === 'pedazo' && filas[0]!.items.length === 1 && sellosDelDia.length === 0
  const diaFlojo = fotosDeEseDia.length === 0 && unaGema
  const gemaDelDia = diaFlojo ? filas[0]!.items[0]! : null
  const flojo = gemaDelDia
    ? { dibujo: <Insignia coleccion={String(gemaDelDia.clave).slice(2)} ganados={estado?.colecciones.find((c) => c.id === String(gemaDelDia.clave).slice(2))?.sitios.filter((s) => s.visto).map((s) => s.sitio) ?? []} nuevos={ganados.filter((x) => x.logro === 'pedazo').map((g) => String(g.escalon).split(':')[1]!)} completa={Boolean(estado?.colecciones.find((c) => c.id === String(gemaDelDia.clave).slice(2))?.completa)} tam={190} />, texto: `+${gemaDelDia.hoy ?? 1} ${(gemaDelDia.hoy ?? 1) === 1 ? 'GEMA' : 'GEMAS'} · ${(gemaDelDia.titulo ?? '').toUpperCase()}`, manana: fraseDeMananaDelResumen(diaSiguiente) }
    : null
  const verLogros = () => {
    alCerrar()
    useMomentosUI.getState().abrirHojaLogros()
  }
  return (
    <CuerpoDeResumen
      tipo="dia"
      ojo={fechaLarga(iso)}
      titulo={nombreDelDia != null ? `Tu día ${nombreDelDia} en ${ciudad || 'el viaje'}` : ciudad ? `Tu día en ${ciudad}` : 'Tu día'}
      cifras={cifrasDelDia(dia)}
      tituloDeFilas={manana ? 'LO QUE GANASTE AYER' : 'LO QUE HAS GANADO HOY'}
      flojo={flojo}
      etiquetaDelDialogo="Resumen del día"
      datosRaiz={{ 'data-resumen-del-dia': manana ? 'manana' : 'noche' }}
      medallas={medallas}
      fotos={fotosDeEseDia}
      filas={filas}
      sinNada={sinNada && lineas.length === 0 ? (manana ? 'Ayer no ganaste nada nuevo, pero hoy…' : 'Hoy no has ganado nada nuevo, pero mañana…') : null}
      pendiente={pendiente}
      secretos={secretos}
      compartir={
        sinNada
          ? null
          : {
              texto: 'Compartir mi día',
              datos: { 'data-resumen-compartir': '' },
              alTocar: () => useMomentosUI.getState().abrirCompartir({ tipo: 'dia', ciudad, manana, medalla: medallas[0] && medallas[0].grado ? { id: medallas[0].id, grado: medallas[0].grado } : null, lineas: lineasCompartir, fotos: fotosDeEseDia.slice(0, 3), iso: de?.iso ?? estado?.viaje?.hoy ?? null }),
            }
      }
      granate={null}
      enlaces={[
        // (V86d) Con el nombre de lo que abre: «Tus logros en Lanzarote» (la hoja de logros del destino).
        { texto: ciudad ? `Tus logros en ${ciudad}` : 'Tus logros', alTocar: verLogros, datos: { 'data-resumen-ver-logros': '' } },
        ...(acabado ? [{ texto: 'Ver el resumen del viaje', alTocar: () => { alCerrar(); useMomentosUI.getState().abrirResumenViaje() } }] : []),
      ]}
      alCerrar={alCerrar}
      progreso={progreso}
    />
  )
}

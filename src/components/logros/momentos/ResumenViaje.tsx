import { tienePelicula } from './peliculas/peliculas'
import { datosDeLaMedalla, kmAPieDelViaje, tituloDelViaje } from './datosDeResumen'
import { DibujoDeEmblema, DibujoDeMaravilla } from './DibujoDeEmblema'
import { FONDO_DE_HOJA } from '../../ui/fondoDeHoja'
import { useEffect, useState, type ReactNode } from 'react'
import { useSyncStore } from '../../../store/useSyncStore'
import { useRouteStore } from '../../../store/useRouteStore'
import { useFotosViaje } from '../../../lib/useFotosViaje'
import { useNumeroFotos } from '../../../lib/useNumeroFotos'
import { urlParaMostrar } from '../../../lib/fotosViaje'
import { resumenDeViaje } from '../../../lib/viajesPerfil'
import { AlbumDeViaje } from '../../perfil/AlbumDeViaje'
import { fetchPlacePhoto } from '../../../lib/placePhoto'
import { fraseDelPlazo } from '../../../lib/reclamar'
import { subirMiFoto } from '../../../lib/companero'
import { useLogrosPantallas } from '../pantallas/useLogrosPantallas'
import { Chapa, Insignia, Sello, type GradoDeSello } from '../dibujos'
import { BOTON_ORO } from '../../ui/botonesOro'
import { abrirGaleriaDeReclamo } from '../reclamar/Reclamar'
import { BTN_CAM_ORO } from '../visto/Hojas'
import { conDe } from '../pantallas/destino/formato'
import { datosDelResumenViaje, fotosSinRepetir, fotosSinRepetirPorUrl, viajeSinNadaGanado } from './datosDelResumenViaje'
import { PantallaDeCarga, useEsperaLarga } from '../../ui/PantallaDeCarga'
import { useFotoDeDestino } from '../pantallas/destino/useFotoDeDestino'
import { CuerpoDeResumen, type FilaDeResumen, type MedallaDelResumen } from './CuerpoDeResumen'
import { fila } from './textosResumen'
import { datosDePrueba, estadoGuardado, motivoDelEstado, olvidarPeticionDelEstado, pedirEstado, pedirResumen, resumenGuardado, type EstadoLogros, type LogrosViajero, type ResumenLogros } from './api'
import { anotarResumenVisto } from '../../../lib/resumenVisto'
import './momentos.css'
import { useMomentosUI } from './useMomentosUI'
import { usePasePintable } from '../../../lib/pago'
import { BloqueMapa } from '../../viaje/BloqueMapa'
import { ESTILO_TARJETA } from '../../ui/marmol'
import { CruzDeHoja } from '../../ui/CruzDeHoja'
import { cifraQueSube, claveResumenViaje, dentroDelEstudio, marcarVisto, movimientoReducido, sonarResumenUnaVez, useProgresoDeCifras, yaSeVio } from './cifrasQueSuben'
import { useGanados, useHojasDeLogros } from '../pantallas/todos/api'
import { HojasDeLogros } from '../pantallas/todos/HojasDeLogros'
import '../pantallas/todos/todos.css'

/**
 * «RESUMEN DE TU VIAJE A ROMA» (V79, apartado 2; Design «La vuelta en HOY», VL7a y VL7b; sustituye a «Lo que te llevas de…» de la V9). Pantalla completa con la MISMA forma que la página de logros del destino (P1, V72: `PaginaDeDestino`),
 * pero SOLO con lo ganado EN ESTE VIAJE (las cuentas, en `datosDelResumenViaje.ts`, puras):
 *   · arriba la foto real del destino, «TU VIAJE A ROMA · 6 DÍAS», «Resumen de tu viaje a Roma» y la tarjeta de la medalla con su grado y su frase;
 *   · «Más medallas» (solo si el destino tiene más de una y en este viaje se ganó la otra), «Colecciones que han avanzado» («4 de 8» y su barrita), «Emblemas ocultos descubiertos», «Logros de viajero» (sin círculo de vitrina:
 *     aquí no hay vitrina) y «Tus fotos del viaje» (+N; al tocar, el álbum). Lo que no tiene nada, no sale (VL7b);
 *   · «Roma aún esconde 9 secretos: vuelve cuando quieras» y [Ver mi pasaporte], en GRANATE (regla V79: el pasaporte va siempre en granate).
 * Al tocar una medalla o una colección sube su ficha en grande (V72, `FichaGrande`); un logro de viajero, su ficha (`FichaHoja`).
 * (Se mantienen, aunque el dibujo no los enseñe —regla V46—: las cifras del viaje, «Te quedan N sorpresas por reclamar», [Compartir mi viaje] y [Ver mi viaje]; ver DECISIONES_V79.)
 * [Ver mi pasaporte] (8C3): cierra este aviso y abre el pasaporte en la página del viaje, con el sello estampándose la primera vez (P2e) y sin estampar las siguientes (antes: [Estampar mi sello] / [Ver mi sello]).
 * Consultas a Supabase: la lista de fotos del viaje (`useFotosViaje`: unas 47 filas ≈ 15 KB), UNA vez al abrir; lo ganado sale del servidor (GET /api/logros/estado y /resumen, una vez al abrir). Nada en bucle.
 */
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
export function rangoDeFechas(inicio: string, fin: string): string {
  const a = new Date(`${inicio}T12:00:00`)
  const b = new Date(`${fin}T12:00:00`)
  return `${a.getDate()} – ${b.getDate()} ${MESES[b.getMonth()]}`
}

/** La clave con que se pide una ficha en grande (): «coleccion:roma:imprescindibles» o la de una medalla de ciudad (su clave interna es «sello»: ver CLAUDE.md, V37). */
const claveDeFicha = (que: 'coleccion' | 'medalla', destino: string, id: string): string => [que === 'medalla' ? 'sel' + 'lo' : que, destino, id].join(':')
const LADO = 96
/** (V99b) Lo que se dice cuando el servidor contesta que no, según su motivo (título y línea). */
const SIN_RESUMEN: Record<string, [string, string]> = {
  viaje_sin_fechas: ['Este viaje no tiene fechas', 'Los logros se ganan en las fechas del viaje.'],
  viaje_no_encontrado: ['No encontramos este viaje en tu cuenta', 'Ábrelo una vez desde «Mis viajes» para que se guarde y vuelve a mirarlo.'],
  destino_sin_logros: ['Este destino aún no tiene logros', 'Tu viaje y tus fotos siguen guardados.'],
  otro: ['No podemos enseñar este resumen', 'Tu viaje y tus fotos siguen guardados.'],
}

/** «{ciudad} {anio}» → «Lanzarote 2026»: los nombres de los logros llevan huecos que se rellenan con el destino y el año del escalón. Nunca sale una llave suelta. */
export function rellenarNombre(nombre: string | null | undefined, ciudad: string, anio: string | number | null | undefined): string | null {
  if (!nombre) return null
  return nombre.replace(/\{ciudad\}/g, ciudad || 'tu destino').replace(/\{anio\}/g, anio != null && anio !== '' ? String(anio) : String(new Date().getFullYear())).replace(/\{[a-z_]+\}/gi, '').replace(/\s{2,}/g, ' ').trim()
}

/** Los kilómetros del viaje: lo que suman las rectas entre paradas seguidas de cada día (una cifra para el recuerdo, no para navegar). */
export function kmDelViaje(days: { stops?: { coordinates?: { lat?: number; lng?: number }; isZoneWalk?: boolean }[] }[] | undefined): number {
  const rad = (g: number) => (g * Math.PI) / 180
  let total = 0
  for (const d of days ?? []) {
    const ps = (d.stops ?? []).filter((s) => !s.isZoneWalk && typeof s.coordinates?.lat === 'number' && typeof s.coordinates?.lng === 'number')
    for (let i = 1; i < ps.length; i++) {
      const a = ps[i - 1]!.coordinates as { lat: number; lng: number }
      const b = ps[i]!.coordinates as { lat: number; lng: number }
      const h = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2
      total += 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h)))
    }
  }
  return Math.round(total)
}

interface SitioPorReclamar {
  sitio: string
  nombre: string | null
  fecha: string
  dia: number | null
  colecciones: string[]
  falta: string[]
}

/** (V35B) Un viaje de EJEMPLO para el estudio de sonidos (/admin/sonidos): el resumen sale lleno, no con lo que tenga la cuenta de quien mira. El viajero real nunca pasa este dato. */
export interface DatosDeEjemploDelResumen {
  estado: EstadoLogros
  resumen: ResumenLogros
  viajero: LogrosViajero
  dias: number
  paradas: number
  km: number
  fotos: number
}

export default function ResumenViaje({ ejemplo }: { ejemplo?: DatosDeEjemploDelResumen } = {}): ReactNode {
  // (V86 §6) Desde «Los recuerdos de un viaje» del Perfil se abre el resumen de ESE viaje (`resumenViajeDe`), aunque no sea el abierto en la app.
  const deOtroViaje = useMomentosUI((x) => x.resumenViajeDe)
  const rutaAbierta = useRouteStore((s) => s.route)
  const route = deOtroViaje?.route ?? rutaAbierta
  const activo = useSyncStore((s) => s.activeTripId)
  const tripIdReal = deOtroViaje?.tripId ?? activo ?? route?.id ?? null
  const tripId = ejemplo ? null : tripIdReal
  // (V15) Abre AL INSTANTE con lo último que se vio de este viaje (lo guardado en el móvil); solo la primera vez sale «Preparando tu resumen…». Lo nuevo llega por detrás.
  const [estado, setEstado] = useState<EstadoLogros | null>(() => ejemplo?.estado ?? estadoGuardado(tripId))
  const [resumen, setResumen] = useState<ResumenLogros | null>(() => ejemplo?.resumen ?? resumenGuardado(tripId))
  // (V97d §6) «cargando» (esperando, también los reintentos), «listo» o «fallo» (tres intentos sin respuesta: [Reintentar]). Nunca «no hay nada» por datos que no han llegado.
  const [fase, setFase] = useState<'cargando' | 'listo' | 'fallo'>(ejemplo ? 'listo' : 'cargando')
  const [intento, setIntento] = useState(0)
  const [sinResumen, setSinResumen] = useState<string | null>(null)
  const [hojaSorpresas, setHojaSorpresas] = useState(false)
  const [album, setAlbum] = useState(false)
  // (V38, V79) Tocar un logro de viajero, una medalla o una colección abre SU ficha: la misma pieza de la pestaña Logros (`FichaHoja` / `FichaGrande`, dentro de HojasDeLogros), no una copia. Lo ganado (`useGanados`) es lo mismo que enseña esa pestaña.
  // Consulta: GET /api/logros/ganados, UNA vez al abrir una ficha (y solo si aún no se había pedido); baja unos 20-40 KB (lo ganado de la cuenta), nunca en bucle ni en segundo plano.
  const ganados = useGanados((x) => x.datos)
  const fichaAbierta = useHojasDeLogros((x) => x.ficha)
  const abrirFicha = (clave: string) => {
    void useGanados.getState().cargar()
    useHojasDeLogros.getState().abrirFicha(clave)
  }
  useEffect(() => () => useHojasDeLogros.getState().limpiar(), [])
  // (V38C) Suena SOLO la primera vez que se ve este resumen (el del viaje acabado) y SOLO cuando los números suben de verdad en pantalla; abierto otra vez (desde el viaje, LOGROS o el Perfil), en silencio y con los números ya puestos.
  // En el estudio de sonidos (con datos de ejemplo) suben siempre y suena al pulsar ▶ (lo hace sonar él).
  const [primera] = useState(() => (ejemplo ? true : tripId ? !yaSeVio(claveResumenViaje(tripId)) && !movimientoReducido() : false))
  useEffect(() => {
    if (ejemplo) return undefined
    let vivo = true
    let reloj: number | undefined
    // Sin viaje elegido todavía (la cuenta aún carga el viaje): se espera, no se dice «no hay nada». Si no aparece en 8 s, [Reintentar].
    if (!tripId) {
      setFase((f) => (f === 'listo' ? f : 'cargando'))
      reloj = window.setTimeout(() => vivo && setFase('fallo'), 8000)
      return () => {
        vivo = false
        window.clearTimeout(reloj)
      }
    }
    // Consulta: el estado, el resumen y el viajero (≈30-60 KB en total) al abrir; si el estado no llega, se repite hasta 3 veces (a 1,5 s y a 3 s) y luego sale [Reintentar]: nunca en bucle.
    const pedir = (n: number): void => {
      void Promise.all([pedirEstado(tripId), pedirResumen(tripId, null)]).then(([e, r]) => {
        if (!vivo) return
        setResumen((p) => r ?? p)
        const motivo = e ? null : motivoDelEstado(tripId)
        if (e) {
          setEstado((p) => e ?? p)
          setFase('listo')
        } else if (motivo) {
          // (V99b) El servidor ha contestado que no, con su motivo: repetir no cambia nada; se dice qué pasa.
          setSinResumen(motivo)
          setFase((f) => (estadoGuardado(tripId) ? 'listo' : f === 'listo' ? f : 'fallo'))
        } else if (n < 3) {
          olvidarPeticionDelEstado(tripId)
          reloj = window.setTimeout(() => vivo && pedir(n + 1), n * 1500)
        } else {
          setFase((f) => (estadoGuardado(tripId) ? 'listo' : f === 'listo' ? f : 'fallo'))
        }
      })
    }
    setFase((f) => (f === 'fallo' ? 'cargando' : f))
    setSinResumen(null)
    pedir(1)
    return () => {
      vivo = false
      window.clearTimeout(reloj)
    }
  }, [tripId, intento])
  // (V94b) El resumen del viaje se ha visto: su notificación ya no sale (el del estudio, no).
  useEffect(() => {
    if (!ejemplo) anotarResumenVisto(tripId, 'viaje')
  }, [tripId, ejemplo])
  // (V14) Las fotos del viaje se cuentan y se buscan con el id de la RUTA (`route.id`), que es con el que se guardan (y con el que las cuenta el Perfil). (V79) Además se baja la lista (solo para las miniaturas de «Tus fotos del viaje»).
  const idDeFotos = ejemplo ? '' : (route?.id ?? tripId ?? '')
  const { fotos: listaDeFotos } = useFotosViaje(idDeFotos || null)
  const cuentaDeFotos = useNumeroFotos(idDeFotos ? [idDeFotos] : []) // la misma cuenta que el Perfil (≈0,1 KB, una vez al abrir)
  const fotos = ejemplo ? ejemplo.fotos : (cuentaDeFotos?.get(idDeFotos) ?? listaDeFotos.length)
  // (V97e) Un viaje abierto desde «Mis viajes» sin el nombre del servidor todavía: el destino de su propia ruta, no «tu destino».
  // (V110c) Nunca «tu destino»: sin el nombre del servidor, el de la propia ruta del viaje.
  const ciudad = estado?.ciudad || String(route?.destination ?? '').split(',')[0].trim() || (estado?.destino ? estado.destino.charAt(0).toUpperCase() + estado.destino.slice(1) : '')
  const cerrar = () => useMomentosUI.getState().cerrarResumenViaje()
  // (V117b §2) En la secuencia del final del viaje: [Seguir].
  const enSecuencia = useMomentosUI((x) => x.secuencia !== null) && !ejemplo && !deOtroViaje
  const sinPase = usePasePintable() === 'sin' && !ejemplo && !deOtroViaje
  const verPasaporte = () => {
    cerrar()
    useLogrosPantallas.getState().abrir({ t: 'pasaporte', pagina: `ver-sello:${tripId}` })
  }

  // Lo ganado EN ESTE VIAJE, ya ordenado en secciones (puro: `datosDelResumenViaje`).
  const d = estado ? datosDelResumenViaje(estado, resumen, null) : null
  const lanza = estado?.destino === 'lanzarote'
  const secretos = estado?.secretos
  const dias = ejemplo ? ejemplo.dias : estado?.viaje ? Math.round((Date.parse(`${estado.viaje.fin}T12:00:00Z`) - Date.parse(`${estado.viaje.inicio}T12:00:00Z`)) / 86400000) + 1 : null
  const paradas = ejemplo ? ejemplo.paradas : (route?.days ?? []).reduce((n, x) => n + (x.stops ?? []).filter((s) => !s.isZoneWalk).length, 0)
  const km = ejemplo ? ejemplo.km : kmAPieDelViaje(route?.days)
  // (V110c, Design C) Días, paradas, km a pie y fotos.
  const cifras = [
    ...(dias ? [{ n: String(dias), l: dias === 1 ? 'DÍA' : 'DÍAS' }] : []),
    ...(paradas > 0 ? [{ n: String(paradas), l: paradas === 1 ? 'PARADA' : 'PARADAS' }] : []),
    ...(km > 0 ? [{ n: String(km), l: 'KM A PIE' }] : []),
    { n: String(fotos), l: fotos === 1 ? 'FOTO' : 'FOTOS' },
  ]
  const hayCifras = cifras.some((c) => Number(c.n) > 0)
  const sube = primera && estado !== null && hayCifras
  const progreso = useProgresoDeCifras(sube)
  useEffect(() => {
    if (!sube || ejemplo || dentroDelEstudio() || !tripId) return
    if (yaSeVio(claveResumenViaje(tripId))) return // (en desarrollo React lo monta dos veces: la 2.ª ya lo encuentra marcado)
    marcarVisto(claveResumenViaje(tripId))
    sonarResumenUnaVez(true, 'resumen_viaje')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sube])
  // «Te quedan N sorpresas por reclamar»: N es EXACTAMENTE la lista de la hoja (sitios de la ruta que dan algún pedazo y aún no se tiene; un emblema oculto nunca cuenta ni se nombra).
  const pend = (resumen?.pendiente ?? estado?.pendiente) as ((ResumenLogros['pendiente']) & { pendientes?: SitioPorReclamar[] }) | undefined
  const lista = (pend?.pendientes ?? []).filter((x) => x.falta.includes('pedazo'))
  const hayPlazo = Boolean(pend && !pend.plazo_pasado)
  const hastaCuando = fraseDelPlazo(route)?.replace('Puedes reclamar hasta', 'Hasta')
  // (V86d) Nunca la misma foto dos veces en la tira (la misma foto guardada dos veces, o con dos direcciones firmadas distintas).
  const miniaturas = fotosSinRepetir(listaDeFotos).filter((f) => urlParaMostrar(f)).slice(0, 4)
  const medalla = d?.medalla ?? null
  // (V117b) Sin pase, el resumen SIN lo ganado es el de siempre «Resumen de tu viaje a …» (VL7c): su título y su aspecto no cambian.
  const sinNada = !ejemplo && Boolean(d) && (sinPase || viajeSinNadaGanado(d))
  const esperando = (!estado || !d) && fase !== 'fallo'
  const esperaLarga = useEsperaLarga(esperando)
  const fotoDelDestino = useFotoDeDestino(estado?.destino ?? '', ciudad)
  const abrirDeLogro = (clave: string) => !ejemplo && abrirFicha(clave)
  // (V84) LA MISMA PIEZA que el resumen del día (`CuerpoDeResumen`): lo de todo el viaje, ordenado en filas.
  const pedazosTotal = d ? d.colecciones.reduce((n, c) => n + c.mas, 0) : 0
  const filas: FilaDeResumen[] = []
  if (d && estado) {
    // (V110c, Design C) Todo lo que te llevas: Gemas (cada colección con TODAS sus gemas del viaje, «Imprescindibles · 9 de 12»), Emblemas (la maravilla también), el bloque oscuro de la maravilla, los Dorados y lo demás.
    // Los logros de viajero (país, destino, continente, capitales, km) NO salen aquí: van en su pantalla aparte, después del resumen (V110a).
    if (d.colecciones.length > 0)
      filas.push({
        clave: 'pedazo',
        n: Math.max(pedazosTotal, d.colecciones.length),
        etiqueta: fila('pedazo', Math.max(pedazosTotal, d.colecciones.length)),
        items: d.colecciones.map((c) => {
          const est = estado.colecciones.find((x) => x.id === c.id)
          const vistos = (est?.sitios ?? []).filter((s) => s.visto).map((s) => s.sitio)
          return {
            clave: `c-${c.id}`,
            dibujo: <Insignia coleccion={c.id} ganados={vistos} completa={c.completa} tam={LADO} />,
            chico: <Insignia coleccion={c.id} ganados={vistos} completa={c.completa} tam={56} />,
            titulo: c.nombre,
            pie: c.completa ? `${c.nombre} · completa` : `${c.nombre} · ${c.n} de ${c.total}`,
            barra: { n: c.n, total: c.total, completa: c.completa },
            alTocar: ejemplo ? undefined : () => abrirDeLogro(claveDeFicha('coleccion', estado.destino, c.id)),
            datos: { 'data-coleccion-del-resumen': c.id },
          }
        }),
      })
    const maravillas = d.logros.filter((n) => n.tipo === 'maravilla')
    if (d.emblemas.length > 0 || maravillas.length > 0)
      filas.push({
        clave: 'emblema',
        n: d.emblemas.length + maravillas.length,
        etiqueta: 'Emblemas',
        items: [
          ...maravillas.map((m, i) => ({ clave: `em-${m.clave}`, dibujo: <DibujoDeMaravilla id={m.ref ?? 'coliseo'} n={Number(m.escalon ?? i + 1)} tam={LADO} />, pie: m.nombre, datos: { 'data-maravilla-en-emblemas': m.clave }, pelicula: tienePelicula(m.ref ?? 'coliseo') ? (m.ref ?? 'coliseo') : undefined })),
          ...d.emblemas.map((e) => ({ clave: `e-${e.id}`, dibujo: <DibujoDeEmblema id={e.id} lanza={lanza} tam={LADO} />, pie: e.nombre, datos: { 'data-emblema-del-resumen': e.id } })),
        ],
      })
    if (maravillas.length > 0)
      filas.push({ clave: 'maravilla', n: maravillas.length, etiqueta: fila('maravilla', maravillas.length), items: maravillas.map((m, i) => ({ clave: `m-${m.clave}`, dibujo: <DibujoDeMaravilla id={m.ref ?? 'coliseo'} n={Number(m.escalon ?? i + 1)} tam={150} />, pie: m.nombre, datos: { 'data-logro-del-viaje': 'maravilla' }, pelicula: tienePelicula(m.ref ?? 'coliseo') ? (m.ref ?? 'coliseo') : undefined })) })
    // (V95a, V110c) Los Dorados de este viaje: UNA tarjeta («4 de 5 escudos») y, si se completó, la colección oculta.
    if ((d.dorados ?? []).length > 0) {
      const total = estado.dorados?.total ?? 5
      const llevas = Math.max(estado.dorados?.encontrados ?? 0, d.dorados.length)
      const faltan = total - llevas
      filas.push({ clave: 'dorado', n: d.dorados.length, etiqueta: 'Dorados', items: [], dorados: { simbolo: estado.dorados?.simbolo ?? (lanza ? 'volcan' : 'laurel'), ojo: `Dorados de ${ciudad || 'este destino'}`, n: llevas, total, hoy: null, falta: faltan <= 0 ? 'Colección completa' : faltan === 1 ? 'Te falta 1 para la colección completa' : `Te faltan ${faltan} para la colección completa` } })
    }
    if (d.coleccionDeDorados) {
      const c = d.coleccionDeDorados
      filas.push({
        clave: 'coleccion_dorados',
        n: 1,
        etiqueta: fila('coleccion_dorados', 1),
        items: [{ clave: c.clave, dibujo: <Insignia coleccion={`dorados_${c.destino}`} completa tam={LADO} />, pie: c.nombre, alTocar: ejemplo ? undefined : () => abrirDeLogro(c.clave), datos: { 'data-coleccion-dorada-del-resumen': c.destino } }],
      })
    }
    if (d.masMedallas.length > 0)
      filas.push({
        clave: 'mas_medallas',
        n: d.masMedallas.length,
        etiqueta: 'Más medallas',
        items: d.masMedallas.map((m) => ({ clave: `mm-${m.id}`, dibujo: <Sello id={m.id} grado={m.grado as GradoDeSello} tam={LADO} animado={false} />, pie: `Medalla ${conDe(m.nombre)} · ${m.grado}`, alTocar: ejemplo ? undefined : () => abrirDeLogro(claveDeFicha('medalla', estado.destino, m.id)), datos: { 'data-resumen-mas-medalla': m.id } })),
      })
    // (V90) Los sitios únicos de este viaje (Pompeya), en su propia fila: son emblemas del SITIO, no del destino.
    if ((d.unicos ?? []).length > 0)
      filas.push({
        clave: 'sitio_unico',
        n: d.unicos.length,
        etiqueta: d.unicos.length === 1 ? 'Sitio único' : 'Sitios únicos',
        items: d.unicos.map((u) => ({ clave: `u-${u.id}`, dibujo: <DibujoDeEmblema id={u.emblema} lanza={false} tam={LADO} />, pie: u.nombre, alTocar: ejemplo ? undefined : () => abrirDeLogro(u.clave), datos: { 'data-sitio-unico-del-resumen': u.id } })),
      })
    const patrimonios = d.logros.filter((n) => n.tipo === 'patrimonio')
    if (patrimonios.length > 0)
      filas.push({ clave: 'patrimonio', n: patrimonios.length, etiqueta: fila('patrimonio', patrimonios.length), items: patrimonios.map((n, i) => ({ clave: `patrimonio-${i}`, dibujo: <Chapa logro={n.logro} escalon={n.escalon} destino={n.destino} tam={LADO} igual />, pie: n.nombre, datos: { 'data-logro-del-viaje': 'patrimonio' } })) })
  }
  const principal = estado?.sellos[0] ?? null
  const nombreDeLaMedalla = principal?.nombre || ciudad
  const medallaDelCuerpo: MedallaDelResumen[] = medalla
    ? [
        {
          id: medalla.id,
          grado: (medalla.grado ?? null) as GradoDeSello | null,
          texto: medalla.frase || (medalla.grado ? `Tu medalla de ${ciudad}, en ${medalla.grado}` : `Aún no tienes tu medalla de ${ciudad || 'este destino'}`),
          texto2: medalla.frase2,
          // (V110c, Design C) «MEDALLA DE ROMA», «Plata», su barra y «A 8 gemas del oro».
          etiqueta: `MEDALLA ${/^el\s/i.test(nombreDeLaMedalla) ? 'DEL' : 'DE'} ${nombreDeLaMedalla.replace(/^el\s/i, '').toUpperCase()}`,
          ...(principal && medalla.grado ? datosDeLaMedalla({ grado: medalla.grado, n: principal.n, siguiente: principal.siguiente }) : {}),
          alTocar: ejemplo ? undefined : () => abrirDeLogro(claveDeFicha('medalla', estado?.destino ?? '', medalla.id)),
        },
      ]
    : []
  const extra = (
    <>
      {hayPlazo && lista.length > 0 && (
        <button type="button" data-sorpresas-por-reclamar onClick={() => setHojaSorpresas(true)} style={{ flex: 'none', display: 'flex', alignItems: 'center', gap: 12, padding: '14px 16px', borderRadius: 20, background: '#FFFDF8', border: '1.5px solid oklch(0.55 0.17 5 / .45)', boxShadow: '0 10px 20px -14px oklch(0.5 0.17 5 / .5)', textAlign: 'left', cursor: 'pointer', color: 'inherit' }}>
          <span style={{ flex: 'none', width: 38, height: 38, borderRadius: '50%', background: 'oklch(0.55 0.17 5 / .12)', color: 'oklch(0.48 0.17 5)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="3.5" y="4.5" width="17" height="15" rx="3" /><circle cx="9" cy="10" r="1.6" /><path d="M4 17l5-4.5 3.5 3 3-2.5 4.5 4" /></svg>
          </span>
          <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
            <span style={{ font: "600 14.5px/1.2 'Geist'" }}>{`${lista.length === 1 ? 'Te queda 1 sorpresa' : `Te quedan ${lista.length} sorpresas`} por reclamar`}</span>
            {hastaCuando && <span style={{ font: "400 12.5px 'Geist'", color: 'rgba(28,34,48,.6)' }}>{hastaCuando}</span>}
          </span>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="oklch(0.48 0.17 5)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 6l6 6-6 6" /></svg>
        </button>
      )}
    </>
  )
  return (
    <>
      {!estado || !d ? (
        // (V97d §6) Sin datos: nada los primeros ~0,5 s y luego la pantalla de carga (la misma de toda la app); solo con tres intentos fallidos sale el aviso con [Reintentar]. Nunca «Todavía no hay nada que enseñar».
        fase === 'fallo' ? (
          <div className="mo bg-marmol" role="dialog" aria-modal="true" aria-label="Resumen del viaje" data-resumen-del-viaje data-resumen-sin-conexion style={{ position: 'fixed', inset: 0, zIndex: 9000, color: '#1C2230', fontFamily: "'Geist',system-ui,sans-serif", display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 16, padding: 24, textAlign: 'center' }}>
            <CruzDeHoja onCerrar={cerrar} estilo={{ top: 'calc(env(safe-area-inset-top,0px) + 6px)' }} />
            <span data-motivo-del-resumen={sinResumen ?? undefined} style={{ font: "400 26px/1.1 'Instrument Serif',serif", textWrap: 'balance' as never }}>{sinResumen ? (SIN_RESUMEN[sinResumen] ?? SIN_RESUMEN.otro)[0] : 'No se ha podido cargar tu resumen'}</span>
            <span style={{ font: "400 14px 'Geist'", color: 'rgba(28,34,48,.6)', textWrap: 'balance' as never }}>{sinResumen ? (SIN_RESUMEN[sinResumen] ?? SIN_RESUMEN.otro)[1] : 'Comprueba la conexión e inténtalo de nuevo.'}</span>
            {!sinResumen && <button type="button" data-reintentar-resumen onClick={() => setIntento((n) => n + 1)} style={{ ...BOTON_ORO, height: 52, padding: '0 28px', border: 'none', borderRadius: 16, font: "700 15px 'Geist'", cursor: 'pointer' }}>Reintentar</button>}
          </div>
        ) : esperaLarga ? (
          <div className="mo bg-marmol" role="dialog" aria-modal="true" aria-label="Resumen del viaje" data-resumen-del-viaje data-resumen-cargando style={{ position: 'fixed', inset: 0, zIndex: 9000 }}>
            <PantallaDeCarga tono="crema" />
            <CruzDeHoja onCerrar={cerrar} estilo={{ top: 'calc(env(safe-area-inset-top,0px) + 6px)', zIndex: 6 }} />
          </div>
        ) : null
      ) : (
        <CuerpoDeResumen
          tipo="viaje"
          ojo={`Tu viaje a ${ciudad}${dias ? ` · ${dias} ${dias === 1 ? 'día' : 'días'}` : ''}`}
          // (V110c) «Roma, ya es tuya» con lo ganado (Design C); el viaje en el que no se ganó nada (VL7c) conserva su título de siempre.
          titulo={sinNada ? `Resumen de tu viaje a ${ciudad}` : tituloDelViaje(ciudad)}
          portada={{ foto: fotoDelDestino, cifras: hayCifras ? cifras.map((c) => ({ n: String(cifraQueSube(Number(c.n), progreso)), l: c.l })) : [] }}
          tituloDeFilas="TODO LO QUE TE LLEVAS"
          etiquetaDelDialogo="Resumen del viaje"
          datosRaiz={{ 'data-resumen-del-viaje': '' }}
          medallas={medallaDelCuerpo}
          fotos={ejemplo ? [] : fotosSinRepetirPorUrl(datosDePrueba.fotos ?? miniaturas.map((f) => urlParaMostrar(f)))}
          fotosTotal={ejemplo ? 0 : datosDePrueba.fotos ? (datosDePrueba.fotosTotal ?? datosDePrueba.fotos.length) : fotos}
          alTocarFotos={ejemplo ? undefined : () => setAlbum(true)}
          filas={filas}
          extra={extra}
          secretos={d.secretos && secretos ? d.secretos : null}
          trasLasFotos={
            !ejemplo && route ? (
              <div style={{ flex: 'none', borderRadius: 22, padding: '12px 14px', ...ESTILO_TARJETA }}>
                <BloqueMapa route={route} siempre encima />
              </div>
            ) : null
          }
          seguir={enSecuencia ? { texto: 'Seguir', alTocar: cerrar, datos: { 'data-resumen-seguir': '' } } : null}
          compartir={{ texto: 'Compartir mi viaje', alTocar: () => useMomentosUI.getState().abrirCompartir({ tipo: 'viaje' }), datos: { 'data-resumen-compartir': '' } }}
          vacio={sinNada ? { foto: fotoDelDestino, ciudad, medalla: medalla?.id ?? estado.sellos[0]?.id ?? estado.destino, grado: (medalla?.grado ?? null) as GradoDeSello | null, cifras: (hayCifras ? cifras : []).map((c) => ({ n: String(cifraQueSube(Number(c.n), progreso)), l: c.l })), sorpresas: hayPlazo && lista.length > 0 ? { titulo: `${lista.length === 1 ? 'Te queda 1 sorpresa' : `Te quedan ${lista.length} sorpresas`} por reclamar`, detalle: hastaCuando ?? null, alTocar: () => setHojaSorpresas(true) } : null } : null}
          granate={tripId && !enSecuencia ? { texto: 'Ver mi pasaporte', alTocar: verPasaporte, datos: { 'data-ver-pasaporte': 'ver' } } : null}
          // (V86d) Fuera «Ver todos mis logros» del pie del viaje (abría «Tus logros en…» y ya no hace falta): el pie queda con [Compartir mi viaje] y [Ver mi pasaporte].
          enlaces={[]}
          alCerrar={cerrar}
          progreso={progreso}
        />
      )}
      {fichaAbierta && !ejemplo && ganados && (/^(coleccion|sello):/.test(fichaAbierta) || ganados.items.some((i) => i.clave === fichaAbierta)) && (
        <div className="vt" data-ficha-del-resumen style={{ position: 'fixed', inset: 0, zIndex: 9100 }}>
          <HojasDeLogros g={ganados} />
        </div>
      )}
      {album && route && (
        <div role="dialog" aria-modal="true" aria-label="Álbum del viaje" data-album-del-resumen className="fixed inset-0 flex flex-col bg-bg text-text" style={{ zIndex: 9100 }}>
          <header className="flex h-14 shrink-0 items-center px-2 pt-[env(safe-area-inset-top)]">
            <button type="button" onClick={() => setAlbum(false)} aria-label="Volver al resumen" className="flex h-11 items-center gap-1.5 rounded-full px-3 text-[14px] font-semibold text-text">
              <span aria-hidden="true" className="text-[20px] leading-none">‹</span>
              Volver
            </button>
          </header>
          <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-[calc(2rem+env(safe-area-inset-bottom))]">
            <h2 className="font-display text-[34px] leading-none text-text">{route.destination}</h2>
            <div className="mt-5">
              <AlbumDeViaje viaje={resumenDeViaje(route, null)} />
            </div>
          </div>
        </div>
      )}
      {hojaSorpresas && tripId && <HojaDeSorpresas lista={lista} ciudad={ciudad} tripId={tripId} inicio={estado?.viaje?.inicio ?? route?.answers?.dateRange?.start ?? null} quedanSecretos={Boolean(secretos && secretos.total - secretos.encontrados > 0 && (pend?.pendientes ?? []).some((x) => x.falta.includes('emblema')))} onCerrar={() => setHojaSorpresas(false)} onCerrarResumen={cerrar} />}
    </>
  )
}

/**
 * La hoja «Te quedan N sorpresas por reclamar» (V9, Design): la lista de los sitios de la ruta que se quedaron sin su pedazo, cada uno con su foto, su nombre, su día («Día 3 · mié 11») y lo que da
 * («Tierra de fuego · Los imprescindibles»), con [Subir foto] en cada uno; abajo, [Reclamar con tus fotos] para subir varias a la vez. Los emblemas ocultos nunca se nombran: como mucho, una línea al final.
 */
const DIAS_CORTOS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb']
/** (V38) El número del día sale de las FECHAS del viaje de ahora (la fecha del sitio menos el primer día), no del «número» que guardó el servidor: con un viaje cuyas fechas se cambiaron salía «Día 8» el cuarto día. Fuera del viaje, sin número. */
function numeroDelDia(fecha: string, inicio: string | null | undefined): number | null {
  if (!inicio) return null
  const n = Math.round((Date.parse(`${fecha}T12:00:00Z`) - Date.parse(`${inicio}T12:00:00Z`)) / 86400000) + 1
  return n >= 1 ? n : null
}
function diaEnPalabras(dia: number | null, fecha: string): string {
  const f = new Date(`${fecha}T12:00:00Z`)
  return `${dia != null ? `Día ${dia} · ` : ''}${DIAS_CORTOS[f.getUTCDay()]} ${f.getUTCDate()}`
}
function FotoDe({ nombre, ciudad }: { nombre: string; ciudad: string }): ReactNode {
  const [u, setU] = useState<string | null>(null)
  useEffect(() => {
    let vivo = true
    void fetchPlacePhoto(nombre, ciudad, null, 'thumb').then((x) => vivo && setU(x))
    return () => {
      vivo = false
    }
  }, [nombre, ciudad])
  return <span style={{ flex: 'none', width: 48, height: 48, borderRadius: 14, background: u ? `center/cover url(${u})` : 'linear-gradient(160deg,#E7B98A,#9A6A48)' }} />
}
function HojaDeSorpresas({ lista, ciudad, tripId, inicio, quedanSecretos, onCerrar, onCerrarResumen }: { lista: SitioPorReclamar[]; inicio?: string | null; ciudad: string; tripId: string; quedanSecretos: boolean; onCerrar: () => void; onCerrarResumen: () => void }): ReactNode {
  const [elegido, setElegido] = useState<string | null>(null)
  const plazo = fraseDelPlazo(useRouteStore.getState().route)?.replace('Puedes reclamar hasta', 'Hasta')
  return (
    <div role="dialog" aria-modal="true" aria-label="Sorpresas por reclamar" data-hoja-sorpresas style={{ position: 'fixed', inset: 0, zIndex: 9100 }}>
      <div onClick={onCerrar} style={{ position: 'absolute', inset: 0, background: FONDO_DE_HOJA }} />
      <div className="hoja-marmol" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, maxHeight: 'min(88%, calc(100% - env(safe-area-inset-top,0px) - 28px))', borderRadius: '32px 32px 0 0', background: '#FFFDF8', padding: '12px 0 calc(env(safe-area-inset-bottom,0px) + 28px)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, color: '#1C2230' }}>
        <CruzDeHoja onCerrar={onCerrar} fuerte />
        <span style={{ flex: 'none', width: 40, height: 5, borderRadius: 3, background: 'rgba(28,34,48,.2)' }} />
        <span style={{ font: "400 26px/1.1 'Instrument Serif',serif", textAlign: 'center', padding: '0 56px', textWrap: 'balance' as never }}>{`${lista.length === 1 ? 'Te queda 1 sorpresa' : `Te quedan ${lista.length} sorpresas`} por reclamar`}</span>
        <span style={{ font: "400 13px 'Geist'", color: 'rgba(28,34,48,.6)', textAlign: 'center', padding: '0 24px' }}>{`Sitios de tu ruta${ciudad ? ` en ${ciudad}` : ''} que se quedaron sin su gema.${plazo ? ` ${plazo}.` : ''}`}</span>
        <input type="file" accept="image/*" className="hidden" data-sorpresa-entrada onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; const sitio = elegido; setElegido(null); if (f && sitio) { onCerrar(); onCerrarResumen(); void subirMiFoto(tripId, sitio, f) } }} />
        <div style={{ alignSelf: 'stretch', flex: '0 1 auto', overflowY: 'auto', scrollbarWidth: 'none', padding: '4px 20px', display: 'flex', flexDirection: 'column', gap: 8 }}>
          {lista.map((s) => (
            <div key={s.sitio} data-sorpresa={s.sitio} style={{ flex: 'none', display: 'flex', alignItems: 'center', gap: 12, padding: '8px 10px 8px 8px', borderRadius: 18, background: '#F5EFE4', border: '1px solid rgba(28,34,48,.06)' }}>
              <FotoDe nombre={s.nombre ?? s.sitio} ciudad={ciudad} />
              <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
                <span style={{ font: "600 14.5px/1.2 'Geist'" }}>{s.nombre ?? s.sitio}</span>
                <span style={{ font: "400 12px/1.3 'Geist'", color: 'rgba(28,34,48,.6)' }}>{[diaEnPalabras(inicio !== undefined ? numeroDelDia(s.fecha, inicio) : s.dia, s.fecha), ...(s.colecciones.length > 0 ? [s.colecciones.join(' · ')] : [])].join(' — ')}</span>
              </span>
              <button type="button" data-subir-foto-de-sorpresa onClick={() => { setElegido(s.sitio); setTimeout(() => document.querySelector<HTMLInputElement>('[data-sorpresa-entrada]')?.click(), 0) }} style={{ flex: 'none', minHeight: 44, height: 44, padding: 0, border: 'none', background: 'transparent', cursor: 'pointer' }}>
                <span style={{ height: 32, padding: '0 12px', borderRadius: 999, background: '#FFFDF8', border: '1px solid rgba(28,34,48,.18)', display: 'flex', alignItems: 'center', font: "600 12.5px 'Geist'" }}>Subir foto</span>
              </button>
            </div>
          ))}
          {quedanSecretos && <span style={{ flex: 'none', textAlign: 'center', padding: '6px 0 2px', font: "italic 400 16px 'Instrument Serif',serif", color: 'rgba(28,34,48,.55)' }}>Y quizá algún secreto…</span>}
        </div>
        <button type="button" data-reclamar-desde-sorpresas onClick={() => { onCerrar(); abrirGaleriaDeReclamo() }} style={{ ...BTN_CAM_ORO, alignSelf: 'stretch', margin: '0 20px', height: 54, border: 'none', borderRadius: 999, font: "700 15px 'Geist'", cursor: 'pointer' }}>Reclamar con tus fotos</button>
      </div>
    </div>
  )
}

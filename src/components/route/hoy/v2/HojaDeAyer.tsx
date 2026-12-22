import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useReclamarStore } from '../../../../lib/reclamar'
import { logrosActivos, enviarFotoDelAlbum } from '../../../../lib/logros'
import { displayStopName } from '../../../../lib/format'
import { alAnadirFoto, datosDeFotosDelAlbum, urlParaMostrar, type FotoViaje } from '../../../../lib/fotosViaje'
import { delDia } from '../../../../lib/hoyCambiarPlan'
import { fotoDelSitioEnElAlbum, mismoNombre, nombresParaLaHoja } from '../../../../lib/hojaDeAyer'
import { useFotosViaje } from '../../../../lib/useFotosViaje'
import { useLogrosStore } from '../../../../store/useLogrosStore'
import { useRouteStore } from '../../../../store/useRouteStore'
import { useSyncStore } from '../../../../store/useSyncStore'
import type { DayPlan, Route, Stop } from '../../../../lib/types'
import { useCuenta } from '../../../cuenta/useCuenta'
import { abrirGaleriaDeReclamo } from '../../../logros/reclamar/Reclamar'
import { useVistoStore, type ParadaVista } from '../../../logros/visto/vistoStore'
import { comoTitulo } from '../../../../lib/nombresCortos'
import { queSeGana, type RecompensaDeAyer } from '../../../../lib/recompensasDeAyer'
import { BOTON_CLARO, BOTON_ORO } from '../../../ui/botonesOro'
import { EnlaceDejarlo } from '../piezas'
import { Titulo } from './CambiarPlan'
import { HojaDeCierre } from './HojaDelDia'
import { HojaV2 } from './HojasV2'
import { ParadaFoto } from './ParadaFoto'
import { useFotoDeParada } from './useFotoDeParada'

/**
 * (V84; Design «Cierre del día», H6 y H6b) LA HOJA DE LA MAÑANA: «Ayer tenías 5 sitios sin marcar». SUSTITUYE a H3 («Ayer te quedaron 3 sitios sin ver», que suponía que no se había ido) y a V8 («Lo de ayer también cuenta», que suponía que sí):
 * por la mañana sale SOLO esta, una vez por viaje y día (nunca el día de vuelta; nunca con V8 el mismo día).
 *   · Arriba, el título y los nombres cortos (V77): «La Geria, Salinas de Janubio, Playa de Montaña Bermeja y 2 más».
 *   · La tira con la foto de cada sitio: la del viajero si tiene una de ese sitio en el álbum del viaje (con «Tu foto»); si no, la de la app.
 *   · Si ya hay una foto del viajero hecha AYER en ese sitio, se da por visto y se gana lo que toca, sin preguntar (se manda al servidor con su fecha y su lugar y el servidor aplica la regla de la V78): sale con su ✓ «Visto: lo has ganado» (H6b) y la hoja
 *     solo pregunta por los demás. Si no queda ninguno por preguntar, la hoja no sale.
 *   · [Los vi: subir mis fotos] (dorado): el flujo de reclamar de V8. [No me dio tiempo] (claro): la lista sitio a sitio —con la cámara para los que sí vio— y, con los que no, [Pasarlos a otros días] o [Guardarlos en pendientes] (las piezas de H3).
 *     «Dejarlo como está» al final. Después sale el resumen de ayer (R2), si toca.
 * Consultas a Supabase: la lista de fotos del viaje (`useFotosViaje`, una vez al abrir, unas 47 filas ≈ 15 KB) y, solo si hay fotos de ayer en sitios sin marcar, sus datos (`datosDeFotosDelAlbum`, ~0,1 KB por foto). Una vez al día; nada en bucle.
 * Vale igual en todos los destinos (Roma a pie, Lanzarote en coche).
 */
const MARFIL = '#FBF3E2'
/** (Ver arriba) Lo que la hoja ya sabe de ese día: los sitios sin marcar de la primera vez y los que se dieron por vistos con su foto. */
const SNAPSHOTS = new Map<string, { sinVer: Stop[]; ganados: string[] }>()
// (V86 §7b) Las ✓ no se pierden si HOY se desmonta mientras se marcan (la hoja de reclamar o la galería lo hacen): la escucha de las fotos nuevas vive FUERA del componente y apunta en el recuerdo de cada día; la hoja, al volver, lo encuentra.
let escuchando = false
function escucharFotosSueltas(): void {
  if (escuchando) return
  escuchando = true
  alAnadirFoto((e) => {
    const n = e.foto.stopName
    if (!n) return
    for (const g of SNAPSHOTS.values()) {
      const x = g.sinVer.find((y) => mismoNombre(y.name, n))
      if (x && !g.ganados.includes(x.id)) g.ganados = [...g.ganados, x.id]
    }
  })
}
/** El recuerdo de ese día solo vale si sigue siendo verdad: los sitios de entonces siguen sin marcar (o se dieron por vistos con su foto) y no hay otros sin marcar. */
function snapshotVigente(route: Route, day: DayPlan): { sinVer: Stop[]; ganados: string[] } | null {
  const g = SNAPSHOTS.get(`${route.id}|${day.id}`)
  if (!g) return null
  const ahora = delDia(day).filter((s) => !s.checkedInAt)
  const igual = g.sinVer.every((s) => { const a = day.stops.find((x) => x.id === s.id); return Boolean(a) && (!a?.checkedInAt || g.ganados.includes(s.id)) }) && ahora.every((s) => g.sinVer.some((x) => x.id === s.id))
  if (!igual) SNAPSHOTS.delete(`${route.id}|${day.id}`)
  return igual ? g : null
}

/** Un sitio de la tira: su foto (la del viajero o la de la app), su nombre y, si ya se ha ganado, «Visto: lo has ganado». */
export function SitioDeLaTira({ parada, ciudad, suya, visto, nombre, recompensa = false }: { parada: Stop; ciudad: string; suya: string | null; visto: boolean; nombre: string; /** (V113s) Marcado, pero le falta la foto: lleva la gema azul noche y «Te falta la foto». */ recompensa?: boolean }): ReactNode {
  // (V86c §2) Si la foto no carga (la del viajero, o la guardada en el viaje), se prueba con la de la app (o la del servidor) y, si tampoco, el degradado de color: nunca un cuadro en blanco.
  const [suyaFalla, setSuyaFalla] = useState(false)
  const [appFalla, setAppFalla] = useState(false)
  const usaSuya = Boolean(suya) && !suyaFalla
  const deLaApp = useFotoDeParada(usaSuya ? null : parada, ciudad, null, appFalla)
  const foto = usaSuya ? suya : deLaApp
  return (
    <span data-sitio-sin-marcar={recompensa ? undefined : parada.id} data-sitio-recompensa={recompensa ? parada.id : undefined} data-sitio-visto={visto ? '1' : undefined} className="flex flex-none flex-col gap-[5px]" style={{ width: 92 }}>
      <span className="relative block" style={{ width: 92, height: 92 }}>
        <span className="block overflow-hidden" style={{ width: 92, height: 92, borderRadius: 18, border: usaSuya ? '2px solid #D2B67A' : '2px solid #FFFDF8', boxShadow: '0 8px 14px -8px rgba(28,34,48,.55)', boxSizing: 'border-box' }}>
          <ParadaFoto nombre={nombre} photoUrl={foto} vista size={88} marca={false} carga="eager" alFallar={() => (usaSuya ? setSuyaFalla(true) : setAppFalla(true))} />
        </span>
        {recompensa && (
          <span aria-hidden="true" className="absolute flex items-center justify-center" style={{ right: 6, top: 6, width: 26, height: 26, borderRadius: '50%', background: '#1C2230', border: '2px solid #FFFDF8' }}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#F3D88F" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M6 4h12l3 5-9 11L3 9z" /><path d="M3 9h18M9 4l-2 5 5 11 5-11-2-5" /></svg>
          </span>
        )}
        {usaSuya && <span data-tu-foto className="absolute flex items-center" style={{ left: 6, top: 6, height: 18, padding: '0 7px', borderRadius: 999, background: 'rgba(28,34,48,.7)', color: '#F3D88F', font: "700 9.5px 'Geist'" }}>Tu foto</span>}
        {visto && (
          <span className="absolute flex items-center justify-center" style={{ right: 6, bottom: 6, width: 24, height: 24, borderRadius: '50%', background: '#2B7F45', border: '2px solid #FFFDF8' }}>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
          </span>
        )}
      </span>
      <span style={{ font: "600 11px/1.2 'Geist'", color: '#1C2230' }}>{nombre}</span>
      {visto && <span style={{ font: "600 9.5px/1.2 'Geist'", color: '#2B7F45' }}>Visto: lo has ganado</span>}
      {recompensa && <span data-te-falta-la-foto style={{ font: "600 9.5px/1.2 'Geist'", color: '#9A7228' }}>Te falta la foto</span>}
    </span>
  )
}

/** Una fila de «cuáles viste»: la foto, el nombre y la cámara para subir la foto de ese sitio. */
function FilaDeSitio({ parada, ciudad, nombre, suya, alSubir }: { parada: Stop; ciudad: string; nombre: string; suya: string | null; alSubir: () => void }): ReactNode {
  const [suyaFalla, setSuyaFalla] = useState(false)
  const [appFalla, setAppFalla] = useState(false)
  const usaSuya = Boolean(suya) && !suyaFalla
  const deLaApp = useFotoDeParada(usaSuya ? null : parada, ciudad, null, appFalla)
  return (
    <div data-sitio-por-elegir={parada.id} className="flex items-center gap-3 rounded-[20px] bg-[#FFFDF8] p-2.5" style={{ border: '1px solid rgba(181,138,46,.35)' }}>
      <ParadaFoto nombre={nombre} photoUrl={usaSuya ? suya : deLaApp} vista size={44} marca={false} carga="eager" alFallar={() => (usaSuya ? setSuyaFalla(true) : setAppFalla(true))} />
      <span className="min-w-0 flex-1" style={{ font: "400 19px/1.1 'Instrument Serif',serif" }}>{nombre}</span>
      <button type="button" data-subir-foto-de-sitio onClick={alSubir} aria-label={`Lo vi: subir mi foto ${nombre}`} className="zona-toque flex h-11 flex-none items-center justify-center gap-1.5 rounded-full px-3.5" style={{ ...BOTON_CLARO, font: "700 12.5px 'Geist'" }}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3.5" y="4.5" width="17" height="15" rx="3" /><circle cx="9" cy="10" r="1.6" /><path d="M4 17l5-4.5 3.5 3 3-2.5 4.5 4" /></svg>
        Lo vi
      </button>
    </div>
  )
}

export function HojaDeAyer({ route, day, dateIso, enCoche, ahoraMin, nombreCorto, recompensas = [], onCerrar }: { route: Route; day: DayPlan; dateIso: string; enCoche: boolean; ahoraMin: number; /** (V113s §3) Los sitios de ayer que SÍ marcó y a los que les falta la foto de la gema o el emblema (de `/api/logros/lo-de-ayer`). */ recompensas?: RecompensaDeAyer[]; /** (V77) El nombre corto del sitio (dato `nombre_corto`); null = va el entero. */ nombreCorto?: (nombre: string) => string | null; onCerrar: (aplicado: boolean) => void }): ReactNode {
  const cuenta = useCuenta()
  const tripId = useSyncStore((s) => s.activeTripId) ?? route.id
  const { fotos: fotosReales, cargando } = useFotosViaje()
  // Solo en desarrollo: las pruebas ponen fotos y datos de foto de mentira (sin Supabase). En producción esta línea no existe.
  const deMentira = import.meta.env.DEV ? (window as unknown as { __hojaDeAyerDePrueba?: { fotos?: FotoViaje[]; meta?: Record<string, { tomadaEn: string | null; lat: number; lng: number }> } }).__hojaDeAyerDePrueba : undefined
  const fotos = deMentira?.fotos ?? fotosReales
  // Los sitios sin marcar AL ABRIR la hoja: se quedan fijos (al darse por visto uno con su foto, la ruta lo marca y seguiría saliendo en la tira, con su ✓). Se guardan por viaje y día mientras la app esté abierta: si la hoja se desmonta un momento (otra pantalla pasa por delante) y vuelve, sigue igual.
  const [sinVer] = useState(() => {
    escucharFotosSueltas()
    const clave = `${route.id}|${day.id}`
    const guardado = snapshotVigente(route, day)
    if (guardado) return guardado.sinVer
    const nuevo = delDia(day).filter((s) => !s.checkedInAt)
    SNAPSHOTS.set(clave, { sinVer: nuevo, ganados: [] })
    return nuevo
  })
  const [ganados, setGanadosEstado] = useState<string[]>(() => snapshotVigente(route, day)?.ganados ?? [])
  const setGanados = (f: string[] | ((g: string[]) => string[])) =>
    setGanadosEstado((g) => {
      const n = typeof f === 'function' ? f(g) : f
      const s = SNAPSHOTS.get(`${route.id}|${day.id}`)
      if (s) s.ganados = n
      return n
    })
  // (V113s §3) Las recompensas de ayer al abrir la hoja (fijas) y las que ya se ganaron con una foto subida mientras está abierta.
  const [recompensasDeAyer] = useState<RecompensaDeAyer[]>(() => recompensas)
  const [yaConFoto, setYaConFoto] = useState<string[]>([])
  const pendientesR = recompensasDeAyer.filter((r) => !yaConFoto.includes(r.stopId))
  const [listo, setListo] = useState(() => (snapshotVigente(route, day)?.ganados.length ?? 0) > 0)
  const [vista, setVista] = useState<'inicio' | 'lista'>('inicio')
  const galeria = useVistoStore((s) => s.galeria)
  const [escondida, setEscondida] = useState(false)
  // (V86 §7b) [Los vi: subir mis fotos]: UNO DETRÁS DE OTRO. Primero las fotos (el selector y el flujo de reclamar); el Resumen de ayer solo sale cuando ese flujo acaba (esta hoja se esconde y espera).
  const [esperandoFotos, setEsperandoFotos] = useState(false)
  const faseDeReclamar = useReclamarStore((x) => x.fase)
  const empezoElFlujo = useRef(false)
  useEffect(() => {
    if (!esperandoFotos) return
    if (faseDeReclamar !== 'cerrado') empezoElFlujo.current = true
    else if (empezoElFlujo.current) onCerrar(false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [esperandoFotos, faseDeReclamar])
  useEffect(() => {
    if (!esperandoFotos) return undefined
    // Si cierra el selector sin elegir nada, el flujo no empieza: al volver a la app se enseña otra vez esta hoja.
    const alVolver = () => window.setTimeout(() => { if (!empezoElFlujo.current && useReclamarStore.getState().fase === 'cerrado') { setEsperandoFotos(false); setEscondida(false) } }, 1500)
    window.addEventListener('focus', alVolver, { once: true })
    return () => window.removeEventListener('focus', alVolver)
  }, [esperandoFotos])

  // (H6b) Las fotos de AYER en un sitio sin marcar se dan por vistas: se manda cada una al servidor (con su fecha y su lugar) y, si cuenta, ese sitio sale con su ✓.
  useEffect(() => {
    if (listo || cargando) return undefined
    let vivo = true
    void (async () => {
      const conLogros = logrosActivos() && cuenta.tipo === 'cuenta' && Boolean(tripId)
      const candidatas = conLogros ? sinVer.map((s) => ({ s, f: fotos.find((x) => x.dayNumber === day.dayNumber && x.stopName && mismoNombre(x.stopName, s.name)) ?? null })).filter((x) => x.f) : []
      if (candidatas.length > 0 && tripId) {
        const meta = deMentira?.meta ? new Map(Object.entries(deMentira.meta)) : await datosDeFotosDelAlbum(candidatas.map((x) => (x.f as FotoViaje).id))
        const nuevos: string[] = []
        for (const { s, f } of candidatas) {
          const m = meta.get((f as FotoViaje).id)
          if (!m || !m.tomadaEn) continue
          const r = await enviarFotoDelAlbum({ tripId, stopId: s.id, nombre: s.name, fotoId: (f as FotoViaje).id, tomadaEn: m.tomadaEn, ubicacion: { lat: m.lat, lng: m.lng } })
          if (r && r.valida !== false && r.cuenta !== false && r.motivo !== 'sin_ubicacion') {
            nuevos.push(s.id)
            // Se apunta ANTES de marcarlo en la ruta: al cambiar la ruta, HOY puede desmontar y volver a montar la hoja, y tiene que saber que este sitio se dio por visto.
            const recuerdo = SNAPSHOTS.get(`${route.id}|${day.id}`)
            if (recuerdo && !recuerdo.ganados.includes(s.id)) recuerdo.ganados.push(s.id)
            useLogrosStore.getState().recibir(r)
            useRouteStore.getState().checkInStop(day.id, s.id)
          }
        }
        if (vivo && nuevos.length > 0) setGanados(nuevos)
      }
      if (vivo) setListo(true)
    })()
    return () => {
      vivo = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cargando, listo])

  // Una foto subida desde la lista («Lo vi») de un sitio sin marcar: ese sitio ya está.
  useEffect(
    () =>
      alAnadirFoto((e) => {
        const n = e.foto.stopName
        if (!n) return
        const s = sinVer.find((x) => mismoNombre(x.name, n))
        if (s) setGanados((g) => (g.includes(s.id) ? g : [...g, s.id]))
      }),
    [sinVer],
  )
  // (V113s §3) Una foto subida para un sitio de las recompensas: esa recompensa ya está.
  useEffect(
    () =>
      alAnadirFoto((e) => {
        const n = e.foto.stopName
        if (!n) return
        const r = recompensasDeAyer.find((x) => mismoNombre(x.nombre, n) || (day.stops.find((y) => y.id === x.stopId) && mismoNombre(day.stops.find((y) => y.id === x.stopId)!.name, n)))
        if (r) setYaConFoto((g) => (g.includes(r.stopId) ? g : [...g, r.stopId]))
      }),
    [recompensasDeAyer, day],
  )
  // La cámara de la lista abre la galería de logros (que va por debajo de las hojas de HOY): mientras está abierta, esta hoja se esconde y vuelve al cerrarse.
  useEffect(() => {
    if (escondida && !galeria && !esperandoFotos) setEscondida(false)
  }, [escondida, galeria, esperandoFotos])

  const faltan = sinVer.filter((s) => !ganados.includes(s.id))
  // Sin nada que preguntar (todo ganado con las fotos de ayer): no sale la hoja; lo ganado ya salió por la cola de los momentos y sigue el resumen de ayer.
  useEffect(() => {
    if (listo && ((sinVer.length > 0 && faltan.length === 0) || (sinVer.length === 0 && recompensasDeAyer.length > 0)) && pendientesR.length === 0 && vista === 'inicio') onCerrar(false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listo, faltan.length, pendientesR.length])
  if (!listo || escondida || (faltan.length === 0 && pendientesR.length === 0)) return null

  const ciudad = route.destination
  const nombreDe = (s: Stop) => nombreCorto?.(s.name) ?? displayStopName(s.name).replace(/\s*\([^)]*\)/g, '').trim()
  const fotoSuya = (s: Stop): string | null => {
    const f = fotoDelSitioEnElAlbum(fotos, s, day.dayNumber)
    return f ? urlParaMostrar(f) || null : null
  }
  const n = faltan.length
  const nr = pendientesR.length
  const sitiosR = pendientesR.map((r) => day.stops.find((x) => x.id === r.stopId)).filter((x): x is Stop => Boolean(x))
  const ganaR = queSeGana(pendientesR)
  // (V113s §3) Tres formas, como Design «Lo que te dejaste ayer»: solo sin marcar (la de siempre), solo recompensas y las dos.
  const titulo = n > 0 && nr > 0 ? 'Lo que te dejaste ayer' : nr > 0 ? `Ayer te dejaste ${nr} ${nr === 1 ? 'recompensa' : 'recompensas'}` : `Ayer tenías ${n} ${n === 1 ? 'sitio' : 'sitios'} sin marcar`
  const parada = (s: Stop): ParadaVista | null => (tripId ? { tripId, dayId: day.id, dayNumber: day.dayNumber, stopId: s.id, nombre: s.name } : null)

  if (vista === 'lista') {
    const filas = (
      <div data-hoja-ayer-lista className="flex flex-col gap-2">
        <span className="text-[13px] leading-[1.4] text-[#1C2230]/60">Toca la cámara en los que sí viste. Con los demás, tú decides.</span>
        {faltan.map((s) => (
          <FilaDeSitio
            key={s.id}
            parada={s}
            ciudad={ciudad}
            nombre={nombreDe(s)}
            suya={fotoSuya(s)}
            alSubir={() => {
              const p = parada(s)
              if (!p) return
              setEscondida(true)
              useVistoStore.getState().poner({ galeria: { parada: p, nombreSitio: displayStopName(s.name), oculto: false, fotoDentro: null, error: null, subiendo: false } })
            }}
          />
        ))}
      </div>
    )
    return <HojaDeCierre variante="h3" route={route} day={day} dateIso={dateIso} enCoche={enCoche} ahoraMin={ahoraMin} onCerrar={(aplicado) => onCerrar(aplicado)} excluir={ganados} arriba={filas} tituloPropio="¿Cuáles viste?" introPropia={null} />
  }

  const rotulo = (t: string): ReactNode => (
    <span className="flex items-center gap-2" style={{ font: "700 9.5px 'Geist Mono',monospace", letterSpacing: '.16em', color: '#9A7228' }}>
      {t}
      <span className="h-px flex-1" style={{ background: 'rgba(154,114,40,.3)' }} />
    </span>
  )
  const tiraDeR = (
    <div data-tira-de-recompensas className="-mr-[18px] flex gap-2 overflow-x-auto py-1 pr-[18px]" style={{ scrollbarWidth: 'none' }}>
      {sitiosR.map((s) => (
        <SitioDeLaTira key={s.id} parada={s} ciudad={ciudad} suya={fotoSuya(s)} visto={false} nombre={comoTitulo(nombreDe(s))} recompensa />
      ))}
    </div>
  )
  const tiraDeA = (
    <div data-tira-de-sitios className="-mr-[18px] flex gap-2 overflow-x-auto py-1 pr-[18px]" style={{ scrollbarWidth: 'none' }}>
      {sinVer.map((s) => (
        <SitioDeLaTira key={s.id} parada={s} ciudad={ciudad} suya={fotoSuya(s)} visto={ganados.includes(s.id)} nombre={nombreDe(s)} />
      ))}
    </div>
  )
  const subirFotos = () => {
    empezoElFlujo.current = false
    setEscondida(true)
    setEsperandoFotos(true)
    abrirGaleriaDeReclamo()
  }
  // Una sola recompensa y nada sin marcar: [Subir mi foto] abre la galería de ESE sitio; en los demás casos, el flujo de reclamar de siempre.
  const subirLaDeUna = () => {
    const sitio = sitiosR[0]
    const p = sitio ? parada(sitio) : null
    if (!sitio || !p) return subirFotos()
    setEscondida(true)
    useVistoStore.getState().poner({ galeria: { parada: p, nombreSitio: displayStopName(sitio.name), oculto: false, fotoDentro: pendientesR[0]?.fotoDentro ?? null, error: null, subiendo: false } })
  }
  const soloRecompensas = n === 0 && nr > 0
  return (
    <HojaV2 onCerrar={() => onCerrar(false)} etiqueta={titulo} fondo={MARFIL}>
      <div data-hoja-cierre="h6" data-h6-forma={n > 0 && nr > 0 ? 'las_dos' : soloRecompensas ? 'recompensas' : 'sin_marcar'} className="flex flex-col gap-3">
        <Titulo texto={titulo} onCerrar={() => onCerrar(false)} />
        {n > 0 && nr > 0 ? (
          <>
            <span data-cierre-intro className="text-[14.5px] leading-[1.4] text-[#1C2230]/70">{`${n} ${n === 1 ? 'sitio sin marcar' : 'sitios sin marcar'} y ${nr} ${nr === 1 ? 'recompensa por ganar' : 'recompensas por ganar'}.`}</span>
            {rotulo(`SIN MARCAR · ${n}`)}
            {tiraDeA}
            {rotulo(`TE FALTA LA FOTO · ${nr}`)}
            {tiraDeR}
          </>
        ) : soloRecompensas ? (
          <>
            <span data-cierre-intro className="text-[14.5px] leading-[1.4] text-[#1C2230]/70">
              <b style={{ color: '#1C2230', fontWeight: 700 }}>{nombresParaLaHoja(sitiosR.map((x) => comoTitulo(nombreDe(x))))}</b>
              {nr === 1 ? `: sube tu foto y gana ${ganaR.una}.` : `: sube tus fotos y gana ${ganaR.varias}.`}
            </span>
            {tiraDeR}
          </>
        ) : (
          <>
            <span data-cierre-intro className="text-[14.5px] leading-[1.4] text-[#1C2230]/70">{nombresParaLaHoja(faltan.map(nombreDe))}</span>
            {tiraDeA}
          </>
        )}
        <button type="button" data-cierre-subir onClick={soloRecompensas && nr === 1 ? subirLaDeUna : subirFotos} className="mt-1 flex min-h-[52px] items-center justify-center rounded-2xl px-3 text-center text-[15px] font-bold" style={BOTON_ORO}>
          {soloRecompensas ? (nr === 1 ? 'Subir mi foto' : 'Subir mis fotos') : n > 0 && nr > 0 ? 'Subir mis fotos' : 'Los vi: subir mis fotos'}
        </button>
        {n > 0 && (
          <button type="button" data-cierre-no-me-dio-tiempo onClick={() => setVista('lista')} className="flex min-h-12 items-center justify-center rounded-2xl px-3 text-center text-[14.5px] font-bold" style={BOTON_CLARO}>
            No me dio tiempo
          </button>
        )}
        {soloRecompensas ? (
          <button type="button" data-cierre-dejar="1" onClick={() => onCerrar(false)} className="min-h-11 self-center px-4 text-[13px] font-semibold text-[#1C2230]/55">Ahora no</button>
        ) : (
          <EnlaceDejarlo onClick={() => onCerrar(false)} datos={{ 'data-cierre-dejar': '1' }} />
        )}
      </div>
    </HojaV2>
  )
}

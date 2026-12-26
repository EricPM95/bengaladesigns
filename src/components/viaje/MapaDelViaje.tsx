import { viajeTerminado } from '../../lib/finDelViaje'
import VentanaDelLibro from '../libro/VentanaDelLibro'
import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { Map as MapaGl, Marker } from 'mapbox-gl'
import { apuntarAnimados, cifrasDelMapa, diasDelMapa, diasYaAnimados, fechasCortasDelViaje, juntarPines, type DiaDelMapa, type ParadaDelMapa } from '../../lib/mapaDelViaje'
import { usePagoActivo } from '../../lib/pago'
import { useFotosViaje } from '../../lib/useFotosViaje'
import { usePerfilUi } from '../../store/usePerfilUi'
import { useRouteStore } from '../../store/useRouteStore'
import { APP_LANGUAGE } from '../../lib/appLanguage'
import { displayStopName } from '../../lib/format'
import { urlParaMostrar } from '../../lib/fotosViaje'
import { getPoolPhoto, prefetchPoolPhotos } from '../../lib/placePhoto'
import type { Route } from '../../lib/types'
import { CruzDeHoja } from '../ui/CruzDeHoja'
import { ESTILO_FLECHA_NOCHE, ESTILO_TARJETA } from '../ui/marmol'
import { BOTON_CLARO, BOTON_ORO, DORADO } from '../ui/botonesOro'
import { BotonFoto } from '../route/fotos/BotonFoto'
import { MiniMapa } from './MiniMapa'
import { Confeti } from './Confeti'

const TOKEN = import.meta.env.VITE_MAPBOX_TOKEN as string | undefined
/** (V124e §2) Toda la animación, entre 3 y 4 segundos. */
const DURACION_MS = 3500
const ARRANQUE_MS = 300
const FINAL_MS = 400
/** Lo que miden dos pins (44 px): más juntos que esto, se tocan. */
const CERCA_PX = 44
/** A partir de aquí ya no se junta: lo que sigue encima es el mismo punto y se abre en abanico. */
const ZOOM_SIN_JUNTAR = 16.5
const ENCUADRE = { padding: { top: 52, bottom: 40, left: 42, right: 42 }, maxZoom: 14.5 }

/** (V124e §2) Varias paradas que se tocan: un círculo DORADO con cuántas son, sin foto. */
function elementoDeGrupo(cuantas: number): HTMLElement {
  const el = document.createElement('button')
  el.type = 'button'
  el.dataset.grupoDePines = String(cuantas)
  el.setAttribute('aria-label', `${cuantas} paradas juntas: acercar`)
  el.textContent = String(cuantas)
  el.style.cssText = `width:42px;height:42px;padding:0;border:3px solid #FFFDF8;border-radius:50%;background:${DORADO};color:#3A2A08;font:700 16px/36px Geist,sans-serif;box-shadow:0 4px 10px rgba(0,0,0,.3);cursor:pointer;z-index:2`
  return el
}

/** El dibujo de un pin redondo: la foto del viajero; sin ella, la del sitio (V120a: en color normal, todas igual de vivas). */
function elementoDePin(p: ParadaDelMapa, color: string, numero: number | null, mas: number, cae: boolean, grande: boolean): HTMLElement {
  const el = document.createElement('button')
  el.type = 'button'
  el.dataset.pinDelViaje = p.nombre
  el.setAttribute('aria-label', p.nombre)
  const lado = grande ? 62 : 44
  el.style.cssText = `width:${lado}px;height:${lado}px;padding:0;border:0;background:transparent;cursor:pointer;z-index:${grande ? 3 : 1}`
  const circulo = document.createElement('span')
  const url = p.foto ?? p.fotoDelSitio
  circulo.style.cssText = `display:block;width:100%;height:100%;border-radius:50%;border:3px solid ${color};box-shadow:0 4px 10px rgba(0,0,0,.3);background:#E8D8B8;${cae ? 'animation:pinCae .45s cubic-bezier(.3,1.4,.5,1) both;' : ''}`
  const foto = document.createElement('span')
  foto.style.cssText = `display:block;width:100%;height:100%;border-radius:50%;background-size:cover;background-position:center;`
  if (url) foto.style.backgroundImage = `url("${url.replace(/"/g, '%22')}")`
  circulo.appendChild(foto)
  el.appendChild(circulo)
  const chapa = (texto: string, lugar: string) => {
    const s = document.createElement('span')
    s.textContent = texto
    s.style.cssText = `position:absolute;${lugar};min-width:19px;height:19px;padding:0 4px;border-radius:10px;background:#1C2230;color:#F3D59A;font:700 11px/19px Geist,sans-serif;text-align:center`
    el.appendChild(s)
  }
  if (numero !== null) chapa(String(numero), 'left:-4px;top:-4px')
  if (mas > 0) chapa(`+${mas}`, 'right:-6px;top:-4px')
  return el
}

/** (V115b §4) «Tu viaje en el mapa», a pantalla completa. La primera vez caen los pins día a día (con [Saltar]); después sale ya hecho. */
export function MapaDelViaje({ route, onCerrar, encima = false }: { route: Route; onCerrar: () => void; /** (V117b) Por encima del resumen del viaje (9000). */ encima?: boolean }) {
  // (V117b §2b) El botón del libro (con el viaje terminado) abre la misma ventana que sale sola.
  const [libro, setLibro] = useState(false)
  const simuladaDelViaje = useRouteStore((s) => s.dev_simulated_today_iso)
  const { fotos, cargando } = useFotosViaje(route.id)
  const conPase = usePagoActivo()
  const hoy = useRouteStore((s) => s.dev_simulated_today_iso)
  // (V120a) Las paradas que no traen su foto la piden por su nombre (a nuestro servidor, `/api/pool-photos`, una vez al abrir el mapa; no es Supabase).
  const [fotosDelSitio, setFotosDelSitio] = useState(0)
  const dias = useMemo(() => diasDelMapa(route, fotos, conPase, hoy ?? undefined), [route, fotos, conPase, hoy, fotosDelSitio]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const faltan = dias.flatMap((d) => d.paradas).filter((p) => !p.foto && !p.fotoDelSitio).map((p) => p.nombre)
    if (faltan.length === 0) return
    void prefetchPoolPhotos(route.destination, faltan)
      .then(() => setFotosDelSitio(faltan.filter((n) => getPoolPhoto(route.destination, n)).length))
      .catch(() => undefined)
  }, [route.destination, dias])
  const conParadas = useMemo(() => dias.filter((d) => d.paradas.length > 0), [dias])
  const [elegido, setElegido] = useState<number | null>(null)
  const [abierta, setAbierta] = useState<string | null>(null)
  /** Los días que se están animando; null: aún no se sabe; []: ya está hecho. */
  const [animando, setAnimando] = useState<number[] | null>(null)
  const [puestas, setPuestas] = useState(0)
  const [listo, setListo] = useState(false)
  const contenedor = useRef<HTMLDivElement>(null)
  const mapa = useRef<{ m: MapaGl; Marker: typeof Marker } | null>(null)
  const marcas = useRef<Marker[]>([])
  const caidas = useRef(new Set<string>())
  const [zoom, setZoom] = useState(0)
  /** La animación acaba de terminar sola: confeti, y lo de arriba y lo de abajo entran. */
  const [fiesta, setFiesta] = useState<'no' | 'confeti' | 'puesta'>('no')
  const base = useRef<{ lng: number; lat: number; zoom: number } | null>(null)
  const movido = useRef(false)

  useEffect(() => {
    if (cargando || animando !== null || conParadas.length === 0) return
    const ya = diasYaAnimados(route.id)
    const quieto = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    setAnimando(quieto ? [] : conParadas.map((d) => d.dia).filter((d) => !ya.includes(d)))
    setPuestas(0)
  }, [cargando, animando, conParadas, route.id])

  const porAnimar = useMemo(() => conParadas.filter((d) => animando?.includes(d.dia)).flatMap((d) => d.paradas), [conParadas, animando])
  const enMarcha = (animando?.length ?? 0) > 0

  const terminar = () => {
    apuntarAnimados(route.id, conParadas.map((d) => d.dia))
    setAnimando([])
    setPuestas(0)
  }
  const acabarSola = () => {
    terminar()
    setFiesta('confeti')
  }
  useEffect(() => {
    if (fiesta !== 'confeti') return undefined
    const t = window.setTimeout(() => setFiesta('puesta'), 1900)
    return () => window.clearTimeout(t)
  }, [fiesta])

  // El mapa, una vez.
  useEffect(() => {
    if (!TOKEN || conParadas.length === 0 || mapa.current) return undefined
    let vivo = true
    void Promise.all([import('mapbox-gl'), import('mapbox-gl/dist/mapbox-gl.css')])
      .then(([{ default: mapboxgl }]) => {
        if (!vivo || !contenedor.current) return
        mapboxgl.accessToken = TOKEN
        const limites = new mapboxgl.LngLatBounds()
        conParadas.flatMap((d) => d.paradas).forEach((p) => limites.extend([p.lng, p.lat]))
        const m = new mapboxgl.Map({ container: contenedor.current, style: 'mapbox://styles/mapbox/streets-v12', language: APP_LANGUAGE, bounds: limites, fitBoundsOptions: ENCUADRE, projection: 'mercator' as never, attributionControl: false, pitchWithRotate: false, dragRotate: false })
        m.addControl(new mapboxgl.AttributionControl({ compact: true }), 'bottom-left')
        m.touchZoomRotate.disableRotation()
        m.on('load', () => {
          if (!vivo) return
          mapa.current = { m, Marker: mapboxgl.Marker }
          if (import.meta.env.DEV) (window as unknown as { __mapaDelViaje?: MapaGl }).__mapaDelViaje = m
          setListo(true)
          m.on('zoomend', () => setZoom(m.getZoom()))
          m.on('dragstart', () => (movido.current = true))
          m.on('zoomstart', (e) => {
            if ((e as { originalEvent?: unknown }).originalEvent) movido.current = true
          })
        })
      })
      .catch(() => undefined)
    return () => {
      vivo = false
      mapa.current?.m.remove()
      mapa.current = null
      marcas.current = []
      setListo(false)
    }
  }, [conParadas.length > 0]) // eslint-disable-line react-hooks/exhaustive-deps

  // Los pins, de uno en uno.
  useEffect(() => {
    if (!enMarcha || (TOKEN && !listo)) return undefined
    if (puestas >= porAnimar.length) {
      const fin = window.setTimeout(acabarSola, FINAL_MS)
      return () => window.clearTimeout(fin)
    }
    const paso = Math.min(450, (DURACION_MS - ARRANQUE_MS - FINAL_MS) / Math.max(porAnimar.length, 1))
    const t = window.setTimeout(() => {
      const p = porAnimar[puestas]
      const m = mapa.current?.m
      if (m && p) {
        // La cámara casi quieta: desde el encuadre de todo, se acerca un poco a cada pin que cae.
        if (!base.current) base.current = { ...m.getCenter(), zoom: m.getZoom() }
        const b = base.current
        m.easeTo({ center: [b.lng + (p.lng - b.lng) * 0.16, b.lat + (p.lat - b.lat) * 0.16], zoom: b.zoom + 0.28, duration: Math.max(paso, 240) })
      }
      setPuestas((n) => n + 1)
    }, puestas === 0 ? ARRANQUE_MS : paso)
    return () => window.clearTimeout(t)
  }, [enMarcha, listo, puestas, porAnimar]) // eslint-disable-line react-hooks/exhaustive-deps

  const elDia = (d: DiaDelMapa) => elegido === null || d.dia === elegido
  const visibles = conParadas.filter(elDia)
  const vistas = (d: DiaDelMapa): ParadaDelMapa[] => (enMarcha && animando?.includes(d.dia) ? d.paradas.filter((p) => porAnimar.indexOf(p) < puestas) : d.paradas)

  const encuadrar = (ms: number) => {
    const m = mapa.current?.m
    const puntos = visibles.flatMap((d) => d.paradas)
    if (!m || puntos.length === 0) return
    const lngs = puntos.map((p) => p.lng)
    const lats = puntos.map((p) => p.lat)
    m.fitBounds([[Math.min(...lngs), Math.min(...lats)], [Math.max(...lngs), Math.max(...lats)]], { ...ENCUADRE, duration: ms })
    movido.current = false
  }
  const reencuadrar = useRef(encuadrar)
  reencuadrar.current = encuadrar

  // Encuadre al cambiar de día o al terminar la animación (todas las paradas a la vista).
  useEffect(() => {
    const m = mapa.current?.m
    if (!m || !listo) return
    m.resize()
    if (!enMarcha) encuadrar(500)
  }, [listo, elegido, enMarcha]) // eslint-disable-line react-hooks/exhaustive-deps

  // El mapa ocupa lo que quede en medio: si cambia el hueco, se ajusta (y se vuelve a encuadrar si no se ha movido a mano).
  useEffect(() => {
    const caja = contenedor.current
    if (!listo || !caja || typeof ResizeObserver === 'undefined') return undefined
    const vigia = new ResizeObserver(() => {
      mapa.current?.m.resize()
      if (!movido.current && !document.querySelector('[data-mapa-del-viaje][data-animando="1"]')) reencuadrar.current(0)
    })
    vigia.observe(caja)
    return () => vigia.disconnect()
  }, [listo])

  // Líneas rectas y pins (agrupados si están muy juntos).
  useEffect(() => {
    const x = mapa.current
    if (!x || !listo) return
    const { m } = x
    for (const d of conParadas) {
      const id = `dia-${d.dia}`
      const datos = { type: 'Feature' as const, properties: {}, geometry: { type: 'LineString' as const, coordinates: elDia(d) ? vistas(d).map((p) => [p.lng, p.lat]) : [] } }
      const fuente = m.getSource(id) as { setData?: (v: unknown) => void } | undefined
      if (fuente?.setData) fuente.setData(datos)
      else {
        m.addSource(id, { type: 'geojson', data: datos })
        m.addLayer({ id, type: 'line', source: id, paint: { 'line-color': d.color, 'line-width': 3 }, layout: { 'line-cap': 'round', 'line-join': 'round' } })
      }
    }
    marcas.current.forEach((k) => k.remove())
    marcas.current = []
    const pines = visibles.flatMap((d) => vistas(d).map((p) => ({ p, d, numero: d.paradas.indexOf(p) + 1 })))
    const enPantalla = pines.map(({ p }) => m.project([p.lng, p.lat]))
    // La parada abierta no se junta. Muy de cerca ya no se junta ninguna: las del mismo punto se abren en abanico.
    const deCerca = m.getZoom() >= ZOOM_SIN_JUNTAR
    const sueltas = pines.map((_, i) => i).filter((i) => pines[i].p.id !== abierta)
    const grupos = deCerca ? sueltas.map((i) => ({ indices: [i] })) : juntarPines(sueltas.map((i) => enPantalla[i]), CERCA_PX).map((g) => ({ indices: g.indices.map((k) => sueltas[k]) }))
    const abiertaEn = pines.findIndex((x) => x.p.id === abierta)
    if (abiertaEn >= 0) grupos.push({ indices: [abiertaEn] })
    for (const g of grupos) {
      const primero = pines[g.indices[0]]
      const todos = g.indices.map((i) => pines[i].p)
      const nuevo = enMarcha && todos.some((p) => !caidas.current.has(p.id))
      todos.forEach((p) => caidas.current.add(p.id))
      let el: HTMLElement
      let donde: [number, number] = [primero.p.lng, primero.p.lat]
      let desvio: [number, number] = [0, 0]
      if (todos.length > 1) {
        el = elementoDeGrupo(todos.length)
        donde = [todos.reduce((n, p) => n + p.lng, 0) / todos.length, todos.reduce((n, p) => n + p.lat, 0) / todos.length]
        el.addEventListener('click', (e) => {
          e.stopPropagation()
          const lngs = todos.map((p) => p.lng)
          const lats = todos.map((p) => p.lat)
          movido.current = true
          m.fitBounds([[Math.min(...lngs), Math.min(...lats)], [Math.max(...lngs), Math.max(...lats)]], { padding: 70, maxZoom: 17.5, duration: 500 })
        })
      } else {
        const i = g.indices[0]
        if (deCerca) {
          const encima = enPantalla.map((q, k) => (Math.hypot(q.x - enPantalla[i].x, q.y - enPantalla[i].y) < 24 ? k : -1)).filter((k) => k >= 0)
          if (encima.length > 1) {
            const giro = (2 * Math.PI * encima.indexOf(i)) / encima.length
            desvio = [Math.round(Math.cos(giro) * 30), Math.round(Math.sin(giro) * 30)]
          }
        }
        // El «+1» oscuro de la esquina: fotos de más en esa parada.
        el = elementoDePin(primero.p, primero.d.color, elegido === null ? null : primero.numero, Math.max(0, primero.p.fotos.length - 1), nuevo, abierta === primero.p.id)
        el.addEventListener('click', (e) => {
          e.stopPropagation()
          setAbierta(primero.p.id)
        })
      }
      marcas.current.push(new x.Marker({ element: el, offset: desvio }).setLngLat(donde).addTo(m))
    }
  }, [listo, elegido, abierta, zoom, puestas, enMarcha, conParadas, fotosDelSitio]) // eslint-disable-line react-hooks/exhaustive-deps

  const fechas = fechasCortasDelViaje(route.answers.dateRange?.start, route.answers.dateRange?.end)
  const entraArriba = fiesta === 'no' ? undefined : { animation: 'entraDeArriba .45s ease-out both' }
  const entraAbajo = fiesta === 'no' ? undefined : { animation: 'entraDeAbajo .45s ease-out both' }
  const cifras = cifrasDelMapa(dias, elegido)
  const parada = conParadas.flatMap((d) => d.paradas).find((p) => p.id === abierta) ?? null
  const delDia = elegido === null ? null : (conParadas.find((d) => d.dia === elegido) ?? null)
  const enCurso = dias.find((d) => !d.acabado)

  return createPortal(
    <div role="dialog" aria-modal="true" aria-label="Tu viaje en el mapa" data-mapa-del-viaje data-animando={enMarcha ? '1' : '0'} className={`bg-marmol fixed inset-0 ${encima ? 'z-[9200]' : 'z-[85]'} flex flex-col text-text`}>
      <style>{'@keyframes pinCae{from{transform:translateY(-26px) scale(.6);opacity:0}to{transform:none;opacity:1}}@keyframes entraDeArriba{from{transform:translateY(-24px);opacity:0}to{transform:none;opacity:1}}@keyframes entraDeAbajo{from{transform:translateY(40px);opacity:0}to{transform:none;opacity:1}}'}</style>
      {fiesta === 'confeti' && <Confeti />}
      {!enMarcha && (
        <header className="flex flex-none items-center gap-3 px-4 pb-2 pt-[calc(env(safe-area-inset-top)+8px)]" style={entraArriba}>
          <button type="button" onClick={onCerrar} aria-label="Volver" className="flex h-10 w-10 flex-none items-center justify-center rounded-full text-[22px]" style={ESTILO_FLECHA_NOCHE}>
            ‹
          </button>
          <span className="flex min-w-0 flex-col">
            <h1 className="m-0 font-serif text-[26px] font-normal leading-tight">Tu viaje en el mapa</h1>
            <span data-subtitulo-del-mapa className="text-[13px] text-text-soft">{[route.destination, fechas].filter(Boolean).join(' · ')}</span>
          </span>
        </header>
      )}
      {!enMarcha && (
        <div data-pastillas-del-mapa className="flex flex-none gap-2 overflow-x-auto px-4 pb-2" style={{ scrollbarWidth: 'none', ...entraArriba }}>
          {[{ dia: null as number | null, etiqueta: 'Todo', color: null as string | null, acabado: true }, ...dias.map((d) => ({ dia: d.dia as number | null, etiqueta: d.etiqueta, color: d.color as string | null, acabado: d.acabado && d.paradas.length > 0 }))].map((o) => {
            const marcada = elegido === o.dia
            return (
              <button key={o.etiqueta} type="button" data-dia-del-mapa={o.etiqueta} disabled={!o.acabado} aria-pressed={marcada} onClick={() => { setElegido(o.dia); setAbierta(null) }} className="flex h-9 flex-none items-center gap-1.5 rounded-full px-3.5 text-[13.5px] font-semibold disabled:opacity-40" style={marcada ? { background: 'var(--azul-noche)', color: '#F3D59A' } : ESTILO_TARJETA}>
                {o.color && <span aria-hidden="true" className="h-2 w-2 rounded-full" style={{ background: o.color }} />}
                {o.etiqueta}
              </button>
            )
          })}
        </div>
      )}
      <div data-hueco-del-mapa className="relative min-h-0 flex-1" style={{ margin: enMarcha ? 0 : '0 10px', borderRadius: enMarcha ? 0 : 22, overflow: 'hidden' }}>
        {TOKEN ? <div ref={contenedor} className="h-full w-full" /> : <div className="flex h-full w-full items-center justify-center"><MiniMapa dias={visibles.map((d) => ({ ...d, paradas: vistas(d) }))} ancho={340} alto={300} /></div>}
        {parada && (
          <div data-tarjeta-del-pin className="absolute inset-x-3 bottom-3 flex flex-col gap-2 p-3.5" style={{ ...ESTILO_TARJETA, borderRadius: 22 }}>
            <div className="flex items-start gap-2">
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="font-serif text-[22px] leading-tight">{displayStopName(parada.nombre)}</span>
                <span className="text-[12.5px] text-text-soft">
                  {dias.find((d) => d.dia === parada.dia)?.etiqueta} · parada {(conParadas.find((d) => d.dia === parada.dia)?.paradas.indexOf(parada) ?? 0) + 1}
                </span>
              </span>
              <CruzDeHoja onCerrar={() => setAbierta(null)} enLinea />
            </div>
            {parada.fotos.length > 0 ? (
              <>
                <div className="flex gap-2 overflow-x-auto">
                  {parada.fotos.map((f) => (
                    <img key={f.id} src={urlParaMostrar(f)} alt="" className="h-16 w-16 flex-none rounded-xl object-cover" />
                  ))}
                </div>
                <button type="button" data-ver-en-el-album onClick={() => { onCerrar(); usePerfilUi.getState().abrirAlbum(route.id, 'album') }} className="self-start border-0 bg-transparent p-0 text-[14px] font-semibold" style={{ color: '#9A7228' }}>
                  Ver en el álbum ›
                </button>
              </>
            ) : (
              <>
                <span className="text-[13.5px] text-text-soft">Aún no tienes fotos aquí.</span>
                <BotonFoto tripId={route.id} ruta={route} dayId={parada.dayId} dayNumber={parada.dia} stopName={parada.nombre} etiqueta="Añadir fotos" multiple claseContenedor="flex w-full flex-col" className="flex h-11 w-full items-center justify-center rounded-[14px] text-[14.5px] font-bold" style={BOTON_CLARO}>
                  + Añadir fotos
                </BotonFoto>
              </>
            )}
          </div>
        )}
      </div>
      {!enMarcha && (
        <div data-abajo-del-mapa className="flex-none px-4 pb-[calc(env(safe-area-inset-bottom)+10px)] pt-2.5" style={entraAbajo}>
          <div data-cifras-del-mapa className="cabecera-noche grid grid-cols-3 rounded-[20px] px-2 py-3 text-center" style={{ background: 'var(--azul-noche-degradado)' }}>
            {cifras.map((c) => (
              <span key={c.unidad} className="flex flex-col">
                <span className="font-serif text-[26px] leading-none" style={{ color: '#F3D59A' }}>{c.valor}</span>
                <span className="mt-1 text-[10.5px] font-semibold uppercase tracking-[0.12em]" style={{ color: '#FBF3E2' }}>{c.unidad}</span>
              </span>
            ))}
          </div>
          {delDia && (
            <ol data-lista-del-dia className="m-0 mt-2.5 flex max-h-[26vh] list-none flex-col overflow-y-auto p-3" style={{ ...ESTILO_TARJETA, borderRadius: 20 }}>
              {delDia.paradas.map((p, i) => (
                <li key={p.id}>
                  <button type="button" onClick={() => setAbierta(p.id)} className="flex w-full items-center gap-3 border-0 bg-transparent px-0 py-1.5 text-left">
                    <span className="flex h-6 w-6 flex-none items-center justify-center rounded-full text-[12px] font-bold text-white" style={{ background: delDia.color }}>{i + 1}</span>
                    <span className="min-w-0 flex-1 text-[14.5px] font-semibold">{displayStopName(p.nombre)}</span>
                    {(p.foto ?? p.fotoDelSitio) && <img src={(p.foto ?? p.fotoDelSitio) as string} alt="" loading="lazy" className="h-11 w-11 flex-none rounded-xl object-cover" />}
                  </button>
                </li>
              ))}
            </ol>
          )}
          {elegido === null && enCurso && conParadas.length > 0 && <p className="mt-2 text-center text-[12.5px] text-text-soft">El {enCurso.etiqueta.toLowerCase()} se suma al acabar el día.</p>}
          {!cargando && conParadas.length === 0 && <p className="mt-3 text-center text-[14px] text-text-soft">Cada día se suma al acabar.</p>}
          {viajeTerminado(route, simuladaDelViaje) && conParadas.length > 0 && (
            <button type="button" data-crear-libro onClick={() => setLibro(true)} className="mt-2.5 flex h-12 w-full items-center justify-center rounded-2xl border-0 text-[15px] font-bold" style={BOTON_ORO}>
              Crea tu libro de viaje
            </button>
          )}
          {libro && <VentanaDelLibro viaje={route.id} destino={route.destination} onCerrar={() => setLibro(false)} />}
        </div>
      )}
      {enMarcha && (
        <button type="button" data-saltar-mapa onClick={() => { terminar(); window.setTimeout(() => reencuadrar.current(300), 60) }} className="absolute right-4 top-[calc(env(safe-area-inset-top)+14px)] h-10 rounded-full px-4 text-[14px] font-semibold" style={BOTON_CLARO}>
          Saltar
        </button>
      )}
    </div>,
    document.body,
  )
}

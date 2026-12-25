import { viajeTerminado } from '../../lib/finDelViaje'
import VentanaDelLibro from '../libro/VentanaDelLibro'
import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { Map as MapaGl, Marker } from 'mapbox-gl'
import { apuntarAnimados, cifrasDelMapa, diasDelMapa, diasYaAnimados, type DiaDelMapa, type ParadaDelMapa } from '../../lib/mapaDelViaje'
import { usePagoActivo } from '../../lib/pago'
import { useFotosViaje } from '../../lib/useFotosViaje'
import { usePerfilUi } from '../../store/usePerfilUi'
import { useRouteStore } from '../../store/useRouteStore'
import { APP_LANGUAGE } from '../../lib/appLanguage'
import { displayStopName } from '../../lib/format'
import { urlParaMostrar } from '../../lib/fotosViaje'
import { getPoolPhoto, prefetchPoolPhotos } from '../../lib/placePhoto'
import { celdaDeFechas } from '../route/TarjetaDeDestino'
import type { Route } from '../../lib/types'
import { CruzDeHoja } from '../ui/CruzDeHoja'
import { ESTILO_FLECHA_NOCHE, ESTILO_TARJETA } from '../ui/marmol'
import { BOTON_CLARO, BOTON_ORO } from '../ui/botonesOro'
import { BotonFoto } from '../route/fotos/BotonFoto'
import { MiniMapa } from './MiniMapa'

const TOKEN = import.meta.env.VITE_MAPBOX_TOKEN as string | undefined
const DURACION_MS = 8000
const CERCA_PX = 40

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
        const m = new mapboxgl.Map({ container: contenedor.current, style: 'mapbox://styles/mapbox/streets-v12', language: APP_LANGUAGE, bounds: limites, fitBoundsOptions: { padding: 56, maxZoom: 14.5 }, attributionControl: false, pitchWithRotate: false, dragRotate: false })
        m.addControl(new mapboxgl.AttributionControl({ compact: true }), 'bottom-left')
        m.touchZoomRotate.disableRotation()
        m.on('load', () => {
          if (!vivo) return
          mapa.current = { m, Marker: mapboxgl.Marker }
          setListo(true)
          m.on('zoomend', () => setZoom(m.getZoom()))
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
      const fin = window.setTimeout(terminar, 700)
      return () => window.clearTimeout(fin)
    }
    const paso = Math.min(700, (DURACION_MS - 700) / Math.max(porAnimar.length, 1))
    const t = window.setTimeout(() => {
      const p = porAnimar[puestas]
      const m = mapa.current?.m
      if (m && p) {
        // La cámara casi quieta: un acercamiento suave (~12 %) y un desplazamiento mínimo hacia el pin.
        const c = m.getCenter()
        m.easeTo({ center: [c.lng + (p.lng - c.lng) * 0.08, c.lat + (p.lat - c.lat) * 0.08], zoom: m.getZoom() + 0.17 / porAnimar.length, duration: paso })
      }
      setPuestas((n) => n + 1)
    }, puestas === 0 ? 350 : paso)
    return () => window.clearTimeout(t)
  }, [enMarcha, listo, puestas, porAnimar]) // eslint-disable-line react-hooks/exhaustive-deps

  const elDia = (d: DiaDelMapa) => elegido === null || d.dia === elegido
  const visibles = conParadas.filter(elDia)
  const vistas = (d: DiaDelMapa): ParadaDelMapa[] => (enMarcha && animando?.includes(d.dia) ? d.paradas.filter((p) => porAnimar.indexOf(p) < puestas) : d.paradas)

  // Encuadre al cambiar de día o al terminar la animación (el mapa sube a la mitad de arriba).
  useEffect(() => {
    const m = mapa.current?.m
    if (!m || !listo) return
    m.resize()
    const puntos = visibles.flatMap((d) => d.paradas)
    if (enMarcha || puntos.length === 0) return
    const lngs = puntos.map((p) => p.lng)
    const lats = puntos.map((p) => p.lat)
    m.fitBounds([[Math.min(...lngs), Math.min(...lats)], [Math.max(...lngs), Math.max(...lats)]], { padding: 46, maxZoom: 14.5, duration: 500 })
  }, [listo, elegido, enMarcha]) // eslint-disable-line react-hooks/exhaustive-deps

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
    const grupos: { p: ParadaDelMapa; d: DiaDelMapa; numero: number; otros: ParadaDelMapa[]; en: { x: number; y: number } }[] = []
    for (const d of visibles) {
      vistas(d).forEach((p) => {
        const en = m.project([p.lng, p.lat])
        const junto = p.nombre === abierta ? undefined : grupos.find((g) => g.p.nombre !== abierta && Math.hypot(g.en.x - en.x, g.en.y - en.y) < CERCA_PX)
        if (junto) junto.otros.push(p)
        else grupos.push({ p, d, numero: d.paradas.indexOf(p) + 1, otros: [], en })
      })
    }
    for (const g of grupos) {
      const nuevo = enMarcha && !caidas.current.has(g.p.id)
      caidas.current.add(g.p.id)
      const el = elementoDePin(g.p, g.d.color, elegido === null ? null : g.numero, g.otros.length, nuevo, abierta === g.p.id)
      el.addEventListener('click', (e) => {
        e.stopPropagation()
        if (g.otros.length === 0) return setAbierta(g.p.id)
        const todos = [g.p, ...g.otros]
        const lngs = todos.map((p) => p.lng)
        const lats = todos.map((p) => p.lat)
        m.fitBounds([[Math.min(...lngs), Math.min(...lats)], [Math.max(...lngs), Math.max(...lats)]], { padding: 90, maxZoom: Math.min(m.getZoom() + 2.5, 18), duration: 500 })
      })
      marcas.current.push(new x.Marker({ element: el }).setLngLat([g.p.lng, g.p.lat]).addTo(m))
    }
  }, [listo, elegido, abierta, zoom, puestas, enMarcha, conParadas, fotosDelSitio]) // eslint-disable-line react-hooks/exhaustive-deps

  const fechas = celdaDeFechas(route.answers.dateRange?.start ?? null, route.answers.dateRange?.end ?? null)
  const cifras = cifrasDelMapa(dias, elegido)
  const parada = conParadas.flatMap((d) => d.paradas).find((p) => p.id === abierta) ?? null
  const delDia = elegido === null ? null : (conParadas.find((d) => d.dia === elegido) ?? null)
  const enCurso = dias.find((d) => !d.acabado)

  return createPortal(
    <div role="dialog" aria-modal="true" aria-label="Tu viaje en el mapa" data-mapa-del-viaje data-animando={enMarcha ? '1' : '0'} className={`bg-marmol fixed inset-0 ${encima ? 'z-[9200]' : 'z-[85]'} flex flex-col text-text`}>
      <style>{'@keyframes pinCae{from{transform:translateY(-26px) scale(.6);opacity:0}to{transform:none;opacity:1}}'}</style>
      {!enMarcha && (
        <header className="flex flex-none items-center gap-3 px-4 pb-3 pt-[calc(env(safe-area-inset-top)+12px)]">
          <button type="button" onClick={onCerrar} aria-label="Volver" className="flex h-10 w-10 flex-none items-center justify-center rounded-full text-[22px]" style={ESTILO_FLECHA_NOCHE}>
            ‹
          </button>
          <span className="flex min-w-0 flex-col">
            <h1 className="m-0 font-serif text-[26px] font-normal leading-tight">Tu viaje en el mapa</h1>
            <span className="text-[13px] text-text-soft">{[route.destination, fechas ? `${fechas.valor} ${fechas.etiqueta === 'FECHAS' ? '' : fechas.etiqueta.toLowerCase()}`.trim() : null].filter(Boolean).join(' · ')}</span>
          </span>
        </header>
      )}
      {!enMarcha && (
        <div className="flex flex-none gap-2 overflow-x-auto px-4 pb-3" style={{ scrollbarWidth: 'none' }}>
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
      <div className="relative min-h-0" style={{ flex: enMarcha ? '1 1 auto' : '0 0 46%', margin: enMarcha ? 0 : '0 16px', borderRadius: enMarcha ? 0 : 22, overflow: 'hidden' }}>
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
        <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-[calc(env(safe-area-inset-bottom)+20px)] pt-3">
          <div data-cifras-del-mapa className="cabecera-noche grid grid-cols-3 rounded-[20px] px-2 py-3 text-center" style={{ background: 'var(--azul-noche-degradado)' }}>
            {cifras.map((c) => (
              <span key={c.unidad} className="flex flex-col">
                <span className="font-serif text-[26px] leading-none" style={{ color: '#F3D59A' }}>{c.valor}</span>
                <span className="mt-1 text-[10.5px] font-semibold uppercase tracking-[0.12em]" style={{ color: '#FBF3E2' }}>{c.unidad}</span>
              </span>
            ))}
          </div>
          {delDia && (
            <ol data-lista-del-dia className="m-0 mt-3 flex list-none flex-col p-3" style={{ ...ESTILO_TARJETA, borderRadius: 20 }}>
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
          {elegido === null && enCurso && conParadas.length > 0 && <p className="mt-3 text-center text-[12.5px] text-text-soft">El {enCurso.etiqueta.toLowerCase()} se suma al acabar el día.</p>}
          {!cargando && conParadas.length === 0 && <p className="mt-3 text-center text-[14px] text-text-soft">Cada día se suma al acabar.</p>}
          {conParadas.length > 0 && (
            <button type="button" data-ver-otra-vez onClick={() => { caidas.current.clear(); setElegido(null); setAbierta(null); setPuestas(0); setAnimando(conParadas.map((d) => d.dia)) }} className="mx-auto mt-3 flex h-9 items-center gap-1.5 rounded-full px-4 text-[13px] font-semibold" style={BOTON_CLARO}>
              <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4.5v15l13-7.5z" /></svg>
              Ver otra vez
            </button>
          )}
          {viajeTerminado(route, simuladaDelViaje) && conParadas.length > 0 && (
            <button type="button" data-crear-libro onClick={() => setLibro(true)} className="mt-3 flex h-12 w-full items-center justify-center rounded-2xl border-0 text-[15px] font-bold" style={BOTON_ORO}>
              Crea tu libro de viaje
            </button>
          )}
          {libro && <VentanaDelLibro viaje={route.id} destino={route.destination} onCerrar={() => setLibro(false)} />}
        </div>
      )}
      {enMarcha && (
        <button type="button" data-saltar-mapa onClick={terminar} className="absolute right-4 top-[calc(env(safe-area-inset-top)+14px)] h-10 rounded-full px-4 text-[14px] font-semibold" style={BOTON_CLARO}>
          Saltar
        </button>
      )}
    </div>,
    document.body,
  )
}

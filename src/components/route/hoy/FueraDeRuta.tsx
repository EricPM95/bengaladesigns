import { useEffect, useState } from 'react'
import type { DayPlan, Route } from '../../../lib/types'
import { catalogoEnMemoria, fetchDestinationPlaces } from '../../../lib/destinationPlacesApi'
import { fetchPlacePhoto } from '../../../lib/placePhoto'
import { useCamaraViajeStore } from '../../../lib/camaraViaje'
import { useRouteStore } from '../../../store/useRouteStore'
import { contraer } from '../../../lib/articulos'
import { conSuEntradaReservada } from '../../../lib/bookings'
import { huecoDeAhora, planearEnHueco } from '../../../lib/descanso'
import { useDestinationExcursions } from '../../../lib/destinationExcursions'
import { displayStopName } from '../../../lib/format'
import { stopDeCandidato, type Propuesta } from '../../../lib/hoyCambiarPlan'
import { aplicarPropuesta } from '../../../lib/hoyCambiarPlanAplicar'
import { urlComoLlegar } from '../../../lib/hoyParada'
import { ICONOS } from '../../../lib/iconos'
import { abrirMapaEnOtraPestana } from '../../../lib/mapsLinks'
import { apuntarGanchos, CERCA, ganchoLibre, nombrar } from '../../../lib/textosCompanero'
import { useVoz } from '../../../lib/useVoz'
import { HojaPropuesta, useContexto } from './v2/CambiarPlan'
import type { SitioCerca } from './useCercaDeAqui'
import { BOTON_CLARO, BOTON_ORO } from '../../ui/botonesOro'

/**
 * «CERCA DE TI» FUERA DE RUTA (Tanda HOY1, H8 y H8b; Design «Hoy Estados»).
 *   - H8: estás DENTRO del radio de un sitio con algo por ganar que no está en tu ruta de hoy (La Graciosa, por ejemplo): «Estás en La Graciosa · Haz tu foto para ganar "La octava isla"» + [Hacer la foto].
 *   - H8b: pasas AL LADO de un sitio con una gema por ganar que no está en tu ruta: la frase del compañero (guía §3.6) con [Añadir a hoy] (claro) y la cruz.
 * Nada se mueve solo: [Añadir a hoy] es lo único que toca el día, lo pone como lo siguiente y abre cómo llegar; lleva su [Deshacer]. Las reservas no se tocan. Se apaga con «Sugerencias del compañero».
 */
const CLAVE_AHORA_NO = (tripId: string, fecha: string, sitio: string) => `trazo:hoy1:junto-ahora-no:${tripId}:${fecha}:${sitio}`

export const yaDijoAhoraNo = (tripId: string, fecha: string, sitio: string): boolean => {
  try {
    return window.localStorage.getItem(CLAVE_AHORA_NO(tripId, fecha, sitio)) === '1'
  } catch {
    return false
  }
}
const anotarAhoraNo = (tripId: string, fecha: string, sitio: string) => {
  try {
    window.localStorage.setItem(CLAVE_AHORA_NO(tripId, fecha, sitio), '1')
  } catch {
    /* sin almacenamiento: volverá a salir */
  }
}

const GRADIENTE = (nombre: string) => {
  let h = 0
  for (const c of nombre) h = (h * 31 + c.charCodeAt(0)) % 997
  const hu = ['30', '60', '150', '200', '220', '320'][h % 6]
  return `linear-gradient(150deg,oklch(0.72 0.07 ${hu}),oklch(0.46 0.06 ${Number(hu) + 25}))`
}

/** A partir de este radio, el sitio es un lugar entero (una isla, un parque, un pueblo): se está «en» él, no «junto a» él. */
const RADIO_DE_LUGAR_M = 500
/** Andando, en línea casi recta. */
const METROS_POR_MINUTO = 70

export function FueraDeRuta({ sitio, tipo, route, day, tripId, fecha, onCerrar, ahoraMin, llegadoA = null, enCoche = false }: { sitio: SitioCerca; tipo: 'fuera' | 'junto'; route: Route; day: DayPlan; tripId: string; fecha: string; onCerrar: () => void; ahoraMin: number; llegadoA?: string | null; enCoche?: boolean }) {
  const [foto, setFoto] = useState<string | null>(null)
  const [propuesta, setPropuesta] = useState<Propuesta | null>(null)
  const voz = useVoz()
  const ctx = useContexto(route, enCoche)
  const ganchos = useDestinationExcursions(route.destination).ganchos
  const [catalogo, setCatalogo] = useState(() => catalogoEnMemoria(route.destination))
  useEffect(() => {
    let vivo = true
    void fetchDestinationPlaces(route.destination).then((c) => vivo && setCatalogo(c))
    return () => {
      vivo = false
    }
  }, [route.destination])
  useEffect(() => {
    let vivo = true
    void fetchPlacePhoto(sitio.nombre, route.destination, null).then((u) => vivo && u && setFoto(u))
    return () => {
      vivo = false
    }
  }, [sitio.nombre, route.destination])
  const esJunto = tipo === 'junto'
  // (V94a, guía §3.6) La frase del compañero; el juego del emblema oculto conserva lo suyo.
  const esEmblema = !esJunto && sitio.hay_emblema && Boolean(sitio.emblema_nombre)
  const lugar = catalogo?.places.find((p) => p.kind === 'place' && p.name === sitio.nombre) ?? null
  const conArticulo = sitio.en_sitio.replace(/^en /, '')
  const momento = `cerca:${fecha}`
  const gancho = esJunto ? ganchoLibre(route.id, momento, sitio.nombre, ganchos[sitio.nombre]) : null
  useEffect(() => {
    if (gancho) apuntarGanchos(route.id, momento, [sitio.nombre])
  }, [route.id, momento, gancho, sitio.nombre])
  const coleccion = sitio.coleccion_nombre
  const frase = esEmblema
    ? null
    : contraer(
        esJunto
          ? CERCA.aMinutos(voz, nombrar(conArticulo, gancho), Math.max(1, Math.round(sitio.metros / METROS_POR_MINUTO)), lugar?.duration_min ?? null, coleccion)
          : sitio.radio_m >= RADIO_DE_LUGAR_M
            ? CERCA.lugar(voz, conArticulo, coleccion ?? sitio.nombre)
            : CERCA.conGema(voz, conArticulo),
      )
  const titulo = `Estás ${sitio.en_sitio}`
  const texto = `Haz tu foto para ganar «${sitio.emblema_nombre}».`
  const irAlli = () => {
    if (lugar) abrirMapaEnOtraPestana(urlComoLlegar(lugar.coordinates, null, enCoche))
  }
  const aplicar = (p: Propuesta) => {
    aplicarPropuesta(route.id, fecha, p)
    irAlli()
    onCerrar()
  }
  /** Lo pone como lo siguiente y abre cómo llegar; si mueve el resto del día más de 15 min, antes la propuesta. Nada se mueve sin tocar. */
  const anadir = () => {
    if (!lugar) return
    const stop = stopDeCandidato({ nombre: lugar.name, coordinates: lugar.coordinates, duracionMin: lugar.duration_min ?? 45, metros: 0, logro: true, lugar: { ...(lugar as { category_label?: string }), photoUrl: foto ?? undefined } })
    const plan = planearEnHueco({ route, day, indice: huecoDeAhora(day, llegadoA), stop: conSuEntradaReservada(route, useRouteStore.getState().reservations, { ...stop, addedByUser: true }), ctx, ahoraMin })
    const p = { ...plan.propuesta, avisoTexto: `${displayStopName(lugar.name)}, en tu día` }
    if (plan.preguntar) setPropuesta(p)
    else aplicar(p)
  }
  const boton = 'flex h-[52px] min-h-[52px] flex-none items-center justify-center gap-1.5 whitespace-nowrap rounded-2xl px-2.5 text-[13.5px] font-bold'
  const oro = BOTON_ORO
  return (
    <>
      <div data-fuera-de-ruta={tipo} data-sitio={sitio.sitio} className="flex-none overflow-hidden" style={{ borderRadius: 26, background: '#1C2230', color: '#FBF3E2' }}>
        <span className="relative block w-full overflow-hidden" style={{ height: 170, background: GRADIENTE(sitio.nombre) }}>
          <button type="button" aria-label="Cerrar este aviso" data-hoy-aviso-x onClick={() => { if (esJunto) anotarAhoraNo(tripId, fecha, sitio.sitio); onCerrar() }} className="absolute right-2 top-2 z-[2] flex h-11 w-11 items-center justify-center rounded-full" style={{ background: 'rgba(28,34,48,.55)', color: '#FBF3E2' }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
          {foto ? <img src={foto} alt="" className="h-full w-full object-cover" onError={(e) => ((e.currentTarget as HTMLImageElement).style.display = 'none')} /> : <span className="absolute inset-0" style={{ background: 'repeating-linear-gradient(135deg,rgba(255,255,255,.1) 0 2px,transparent 2px 12px)' }} />}
        </span>
        <div className="flex flex-col gap-3 p-4">
          <span style={{ font: "600 10.5px 'Geist Mono',monospace", letterSpacing: '.16em', color: '#F3D88F' }}>CERCA DE TI</span>
          {frase ? (
            <span data-fuera-de-ruta-frase style={{ font: "400 15.5px/1.45 'Geist'" }}>{frase}</span>
          ) : (
            <>
              <span style={{ font: "400 28px/1.1 'Instrument Serif',serif" }}>{titulo}</span>
              <span style={{ font: "400 14px/1.4 'Geist'", color: 'rgba(251,243,226,.8)' }}>{texto}</span>
            </>
          )}
          {esJunto ? (
            <button type="button" disabled={!lugar} data-fuera-de-ruta-boton="anadir" onClick={anadir} className={boton} style={BOTON_CLARO}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d={ICONOS.comoIr} />
              </svg>
              {CERCA.anadir}
            </button>
          ) : (
            <button type="button" data-fuera-de-ruta-boton="foto" onClick={() => useCamaraViajeStore.getState().abrir({ sitio: sitio.sitio, nombre: sitio.nombre, oculto: sitio.hay_emblema })} className={boton} style={oro}>
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#4A3510" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M4 8h3l2-3h6l2 3h3v11H4zM12 11a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z" />
              </svg>
              Hacer la foto
            </button>
          )}
        </div>
      </div>
      <div className="flex flex-none items-center gap-2.5" style={{ padding: '10px 14px', borderRadius: 16, background: '#FFFDF8', border: '1px solid rgba(28,34,48,.1)', font: "500 13px 'Geist'" }}>
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#1C2230" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: 'none' }}>
          <path d="M4 8h3l2-3h6l2 3h3v11H4zM12 11a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z" />
        </svg>
        <span className="flex-1">También puedes hacerla desde el botón de la cámara.</span>
      </div>
      {propuesta && <HojaPropuesta titulo={ahoraMin >= 14 * 60 ? 'Así queda tu tarde' : 'Así queda tu día'} propuestas={[propuesta]} indice={0} onOtra={() => undefined} onAplicar={(p) => { setPropuesta(null); aplicar(p) }} onCerrar={() => setPropuesta(null)} />}
    </>
  )
}

import { useEffect, useSyncExternalStore } from 'react'
import { actualizarAhora, avisarVersionNueva, suscribirVersionNueva, versionNuevaAvisada } from '../lib/cargaSegura'
import { BOTON_ORO } from './ui/botonesOro'

/**
 * «HAY UNA VERSIÓN NUEVA · [ACTUALIZAR]» (19-nov, decisión de Eric): cuando se publica una versión con la app abierta, una franja pequeña abajo avisa; la app solo se recarga al tocar [Actualizar] (o la próxima vez que se abra).
 * Nadie pierde lo que estaba haciendo. Se detecta de dos maneras: una parte de la app que ya no existe (`vite:preloadError`, ver main.tsx y PiezaSegura) y, al volver a la app, comparando el archivo principal del
 * servidor con el que se cargó (como mucho una vez cada 10 minutos). En desarrollo (sin archivos con huella) no se comprueba.
 */
const CADA_COMPROBACION_MS = 10 * 60 * 1000
/**
 * (V104b, P6) AL ABRIR LA APP SE PONE AL DÍA. En el móvil la app se queda «dormida» en memoria y al abrirla de nuevo NO se recarga: seguía horas con el código viejo y solo salía la franja. Ahora, al volver tras estar
 * escondida `ESCONDIDA_MIN_MS` o más (se abrió de verdad, no fue un vistazo) se pregunta SIEMPRE (sin el límite de 10 minutos) y, si hay versión nueva Y la persona no está haciendo nada (ni una hoja o pantalla abierta, ni un campo
 * con el teclado), la app se recarga sola una vez; si está haciendo algo, la franja de siempre. Nunca más de una recarga automática cada 5 minutos (sin bucles). Cada comprobación es UNA descarga de la página (~14 KB, de nuestra
 * web, no de Supabase), solo al volver con la pantalla visible; nunca en segundo plano ni en bucle (V36).
 */
const ESCONDIDA_MIN_MS = 30 * 1000
const MARCA_DE_RECARGA = 'jutrip.recargaPorVersion'
let ultimaComprobacion = 0
let escondidaDesde = 0

const hayAlgoEnMarcha = (): boolean => {
  const activo = document.activeElement
  const escribiendo = activo instanceof HTMLElement && (activo.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(activo.tagName))
  return escribiendo || document.querySelector('[role="dialog"][aria-modal="true"]') !== null
}
const recargadaHaceUnRato = (): boolean => {
  try {
    return Date.now() - Number(sessionStorage.getItem(MARCA_DE_RECARGA) ?? 0) < 5 * 60 * 1000
  } catch {
    return true
  }
}

const archivoPrincipalCargado = (): string | null => {
  const s = Array.from(document.querySelectorAll<HTMLScriptElement>('script[src]')).map((x) => x.getAttribute('src') ?? '').find((x) => /\/assets\/index-[\w-]+\.js/.test(x))
  return s ? (s.match(/\/assets\/index-[\w-]+\.js/)?.[0] ?? null) : null
}

async function comprobarVersion(alAbrir = false): Promise<void> {
  if (import.meta.env.DEV || versionNuevaAvisada()) return
  const cargado = archivoPrincipalCargado()
  if (!cargado || (!alAbrir && Date.now() - ultimaComprobacion < CADA_COMPROBACION_MS)) return
  ultimaComprobacion = Date.now()
  try {
    const r = await fetch('/', { cache: 'no-store', headers: { Accept: 'text/html' } })
    if (!r.ok) return
    const html = await r.text()
    const servidor = html.match(/\/assets\/index-[\w-]+\.js/)?.[0]
    if (servidor && servidor !== cargado) {
      // Al abrir la app y sin nada en marcha: se recarga sola (una vez); si no, la franja.
      if (alAbrir && !hayAlgoEnMarcha() && !recargadaHaceUnRato()) {
        try {
          sessionStorage.setItem(MARCA_DE_RECARGA, String(Date.now()))
        } catch {
          /* sin almacenamiento: la franja */
          avisarVersionNueva()
          return
        }
        actualizarAhora()
        return
      }
      avisarVersionNueva()
    }
  } catch {
    /* sin red: no se sabe */
  }
}

export function AvisoDeVersionNueva() {
  const hay = useSyncExternalStore(suscribirVersionNueva, versionNuevaAvisada, versionNuevaAvisada)
  useEffect(() => {
    const alVolver = () => {
      if (document.visibilityState === 'hidden') {
        escondidaDesde = Date.now()
        return
      }
      if (document.visibilityState !== 'visible') return
      const alAbrir = escondidaDesde > 0 && Date.now() - escondidaDesde >= ESCONDIDA_MIN_MS
      escondidaDesde = 0
      void comprobarVersion(alAbrir)
    }
    document.addEventListener('visibilitychange', alVolver)
    const t = window.setTimeout(() => void comprobarVersion(), 60_000)
    return () => {
      document.removeEventListener('visibilitychange', alVolver)
      window.clearTimeout(t)
    }
  }, [])
  if (!hay) return null
  return (
    <div role="status" data-version-nueva style={{ position: 'fixed', left: 16, right: 16, bottom: 'calc(env(safe-area-inset-bottom,0px) + 84px)', zIndex: 9700, display: 'flex', alignItems: 'center', gap: 12, padding: '10px 12px 10px 16px', borderRadius: 999, background: '#1C2230', color: '#FFFDF8', boxShadow: '0 14px 30px -12px rgba(0,0,0,.5)', font: "500 13.5px/1.2 'Geist',system-ui,sans-serif" }}>
      <span style={{ flex: 1 }}>Hay una versión nueva</span>
      <button type="button" data-actualizar-version onClick={actualizarAhora} style={{ flex: 'none', height: 40, padding: '0 18px', borderRadius: 999, border: 0, cursor: 'pointer', ...BOTON_ORO, font: "700 13.5px 'Geist',system-ui,sans-serif" }}>
        Actualizar
      </button>
    </div>
  )
}

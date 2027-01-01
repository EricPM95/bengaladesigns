import { esVarias, paginasDeVarias } from '../../../lib/variosArchivos'
import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { CruzDeHoja } from '../../ui/CruzDeHoja'
import { BOTON_CLARO } from '../../ui/botonesOro'
import { PapeleraRoja } from './BotonesDeReserva'

/**
 * (V129o §1) EL DOCUMENTO DE UNA RESERVA, UNA sola pieza en toda la app: su miniatura (al tocarla, a pantalla completa), un ojito que hace lo mismo y la papelera.
 * El documento está en el móvil (una `data:`), así que se ve SIN internet. El PDF se dibuja con `pdfjs-dist`: la miniatura lo carga, y con eso el service worker ya lo guarda para el modo avión.
 * CONSULTAS A SUPABASE: ninguna.
 */

const esPdf = (url: string) => url.startsWith('data:application/pdf')

/** UN solo trabajador del PDF para toda la app: se crea con la primera miniatura y, ya creado, el documento se abre también sin internet. */
let lector: Promise<{ pdfjs: typeof import('pdfjs-dist'); worker: InstanceType<typeof import('pdfjs-dist').PDFWorker> }> | null = null
function lectorDePdf() {
  lector ??= Promise.all([import('pdfjs-dist'), import('pdfjs-dist/build/pdf.worker.min.mjs?url')])
    .then(([pdfjs, url]) => {
      pdfjs.GlobalWorkerOptions.workerSrc = url.default
      return { pdfjs, worker: new pdfjs.PDFWorker() }
    })
    .catch((e) => {
      lector = null
      throw e
    })
  return lector
}

/** Las páginas del documento como imágenes. Una foto es su propia página. `null`: aún cargando; `[]`: no se ha podido abrir. */
function usePaginas(url: string, ancho: number, hasta: number): string[] | null {
  const [hechas, setHechas] = useState<{ url: string; paginas: string[] } | null>(null)
  const pdf = esPdf(url)
  // (V131b §1) Varios archivos guardados juntos: sus páginas, una debajo de otra (la miniatura, la primera).
  const juntas = useMemo(() => (esVarias(url) ? paginasDeVarias(url).slice(0, hasta) : null), [url, hasta])
  useEffect(() => {
    if (!pdf) return
    let vivo = true
    void (async () => {
      let paginas: string[] = []
      try {
        const { pdfjs, worker } = await lectorDePdf()
        const binario = atob(url.split(',')[1] ?? '')
        const datos = new Uint8Array(binario.length)
        for (let i = 0; i < binario.length; i++) datos[i] = binario.charCodeAt(i)
        const tarea = pdfjs.getDocument({ data: datos, worker })
        const documento = await tarea.promise
        for (let n = 1; n <= Math.min(documento.numPages, hasta); n++) {
          const pagina = await documento.getPage(n)
          const escala = ancho / pagina.getViewport({ scale: 1 }).width
          const vista = pagina.getViewport({ scale: escala })
          const lienzo = document.createElement('canvas')
          lienzo.width = Math.round(vista.width)
          lienzo.height = Math.round(vista.height)
          await pagina.render({ canvas: lienzo, canvasContext: lienzo.getContext('2d')!, viewport: vista }).promise
          paginas.push(lienzo.toDataURL('image/jpeg', 0.85))
        }
        void tarea.destroy()
      } catch (e) {
        console.warn('[documento] no se ha podido dibujar el PDF', e instanceof Error ? e.message : e)
        paginas = []
      }
      if (vivo) setHechas({ url, paginas })
    })()
    return () => {
      vivo = false
    }
  }, [url, pdf, ancho, hasta])
  if (juntas) return juntas
  if (!pdf) return [url]
  return hechas?.url === url ? hechas.paginas : null
}

/** A pantalla completa, con sus páginas y zoom (dos dedos o doble toque). Se cierra con la X. */
export function VisorDeDocumento({ url, titulo, onClose }: { url: string; titulo: string; onClose: () => void }) {
  const paginas = usePaginas(url, 1200, 20)
  const [zoom, setZoom] = useState(1)
  const [en, setEn] = useState(0)
  const caja = useRef<HTMLDivElement>(null)
  const zoomRef = useRef(1)
  zoomRef.current = zoom
  useEffect(() => {
    const el = caja.current
    if (!el) return
    let desde: { distancia: number; zoom: number } | null = null
    const distancia = (t: TouchList) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY)
    const empieza = (e: TouchEvent) => {
      if (e.touches.length === 2) desde = { distancia: distancia(e.touches) || 1, zoom: zoomRef.current }
    }
    const mueve = (e: TouchEvent) => {
      if (!desde || e.touches.length !== 2) return
      e.preventDefault()
      setZoom(Math.min(4, Math.max(1, (desde.zoom * distancia(e.touches)) / desde.distancia)))
    }
    const acaba = () => {
      desde = null
    }
    el.addEventListener('touchstart', empieza, { passive: true })
    el.addEventListener('touchmove', mueve, { passive: false })
    el.addEventListener('touchend', acaba, { passive: true })
    const tecla = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', tecla)
    return () => {
      el.removeEventListener('touchstart', empieza)
      el.removeEventListener('touchmove', mueve)
      el.removeEventListener('touchend', acaba)
      window.removeEventListener('keydown', tecla)
    }
  }, [onClose])
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={titulo} data-visor-de-documento className="fixed inset-0 flex flex-col" style={{ zIndex: 320, background: 'var(--azul-noche-degradado)', paddingTop: 'calc(max(10px, env(safe-area-inset-top)) + 52px)', paddingBottom: 'max(14px, env(safe-area-inset-bottom))' }}>
      <CruzDeHoja onCerrar={onClose} oscura datos={{ 'data-visor-cerrar': '' }} estilo={{ top: 'max(10px, env(safe-area-inset-top))', right: 14 }} />
      {esVarias(url) && paginas && paginas.length > 1 && (
        <p data-visor-cual className="m-0 pb-2 text-center text-[13px]" style={{ color: 'rgba(255,253,248,.75)' }}>
          {Math.min(en + 1, paginas.length)} de {paginas.length} · desliza
        </p>
      )}
      <div ref={caja} data-visor-zoom={zoom.toFixed(2)} className="min-h-0 flex-1 overflow-auto px-3" style={{ touchAction: 'pan-x pan-y' }} onDoubleClick={() => setZoom((z) => (z > 1 ? 1 : 2.5))}>
        {paginas === null && <p className="m-0 pt-10 text-center text-[14px]" style={{ color: 'rgba(255,253,248,.75)' }}>Abriendo…</p>}
        {paginas?.length === 0 && <p className="m-0 pt-10 text-center text-[14px]" style={{ color: 'rgba(255,253,248,.75)' }}>No hemos podido abrir ese archivo.</p>}
        {esVarias(url) && zoom <= 1 ? (
          /* (V133e §2) Varios archivos: se pasan de lado, uno por pantalla. */
          <div data-visor-de-lado className="mx-auto flex h-full snap-x snap-mandatory items-start gap-3 overflow-x-auto" style={{ maxWidth: 640, scrollbarWidth: 'none' }} onScroll={(e) => setEn(Math.round(e.currentTarget.scrollLeft / Math.max(1, e.currentTarget.clientWidth + 12)))}>
            {paginas?.map((p, i) => (
              <div key={i} className="h-full w-full flex-none snap-center overflow-y-auto">
                <img src={p} alt={`${titulo}, página ${i + 1}`} data-visor-pagina={i} className="block w-full rounded-[10px] bg-white" />
              </div>
            ))}
          </div>
        ) : (
          <div className="mx-auto flex flex-col gap-3" style={{ width: `${zoom * 100}%`, maxWidth: zoom > 1 ? 'none' : 640 }}>
            {paginas?.map((p, i) => (
              <img key={i} src={p} alt={`${titulo}, página ${i + 1}`} data-visor-pagina={i} className="block w-full rounded-[10px] bg-white" />
            ))}
          </div>
        )}
      </div>
    </div>,
    document.body,
  )
}

export function MiniaturaDeDocumento({ url, titulo, onVer }: { url: string; titulo: string; onVer: () => void }) {
  const paginas = usePaginas(url, 120, 1)
  return (
    <button type="button" onClick={onVer} data-documento-miniatura aria-label={`Ver ${titulo}`} className="flex h-[52px] w-[52px] flex-none items-center justify-center overflow-hidden rounded-[10px] border-none bg-white p-0" style={{ boxShadow: '0 3px 8px -4px rgba(28,34,48,.45)' }}>
      {paginas?.[0] ? <img src={paginas[0]} alt="" className="h-full w-full object-cover object-top" /> : <span style={{ font: "700 11px 'Geist'", color: '#8E6820' }}>{esPdf(url) ? 'PDF' : ''}</span>}
    </button>
  )
}

export function OjoDeDocumento({ onVer }: { onVer: () => void }) {
  return (
    <button type="button" onClick={onVer} data-documento-ojo aria-label="Ver el documento" className="zona-toque flex h-10 w-10 flex-none items-center justify-center rounded-full p-0" style={BOTON_CLARO}>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
        <circle cx="12" cy="12" r="3" />
      </svg>
    </button>
  )
}

export interface QuitarDocumento {
  onQuitar: () => void
  /** Qué se quita, para el aviso de abajo («el papel de la reserva», «la póliza»…). */
  que: string
  datos: string
  atributos?: Record<string, string>
}

/** El ojito y la papelera, los dos botones de siempre de un documento. */
export function BotonesDeDocumento({ onVer, quitar }: { onVer: () => void; quitar?: QuitarDocumento | null }) {
  return (
    <span className="flex flex-none items-center gap-2">
      <OjoDeDocumento onVer={onVer} />
      {quitar && <PapeleraRoja onClick={quitar.onQuitar} etiqueta={`Quitar ${quitar.que}`} que={quitar.que} datos={quitar.datos} atributos={quitar.atributos} />}
    </span>
  )
}

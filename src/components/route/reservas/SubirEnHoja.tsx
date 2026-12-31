import { useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { usePaseParaDocumentos } from '../../../lib/pago'
import { BotonDeSubir } from './HojaAnadirDocumento'
import { BotonReenviarElCorreo } from './HojaReenviarCorreo'
import { HojaAbajo } from './HojaAbajo'
import { HojaPapelNoCuadra } from './HojaPapelNoCuadra'
import type { LineaDeNoCuadra } from '../../../lib/papelDelViaje'
import { LeyendoTuReserva } from './PuertaSubirReserva'
import type { ClaveDocumento } from './BotonesDeReserva'
import { desviarSiNoEsDeAqui } from '../../../lib/queEsElPapel'
import type { BloqueDeSubida } from '../../../lib/subirReserva'

/** Lo que hay escrito en la hoja, para saber qué ha cambiado el papel. */
function fotoDeLaHoja(hoja: Element): Map<string, { el: Element; v: string; rotulo: string }> {
  const campos = new Map<string, { el: Element; v: string; rotulo: string }>()
  const veces: Record<string, number> = {}
  hoja.querySelectorAll('input:not([type=file]):not([type=hidden]):not([type=checkbox]):not([type=radio]), textarea, [data-campo-de-hora]').forEach((el) => {
    const hora = el.matches('[data-campo-de-hora]')
    const rotulo = ((hora ? el.getAttribute('aria-label') : el.closest('label')?.querySelector('span')?.textContent || el.getAttribute('aria-label') || el.getAttribute('placeholder')) ?? '').replace('*', '').trim()
    veces[rotulo] = (veces[rotulo] ?? 0) + 1
    const corto = rotulo.replace(/^o escribe la /i, '')
    const v = hora ? (el.querySelector('[data-campo-de-hora-texto]')?.textContent ?? '') : (el as HTMLInputElement).value
    campos.set(`${rotulo}#${veces[rotulo]}`, { el, v: /^-/.test(v) ? '' : v, rotulo: corto })
  })
  return campos
}

/**
 * (V126a §2) SUBIR LA RESERVA DESDE UNA HOJA YA ABIERTA, SOLO CON PASE: el botón redondo a la izquierda de la X. Al tocarlo sale abajo una ventanita con un solo botón. La hoja NO se cierra: lo leído la rellena, lo que cambia
 * queda con borde dorado y arriba de la hoja sale «Actualizado con el papel: …». `leer` rellena la hoja y devuelve un texto solo si no se ha podido usar el papel. CONSULTAS A SUPABASE: ninguna propia.
 */
/** (V127a §3) El papel no vale: sale su ventana (no una línea gris) y no se rellena nada. */
export interface HojaDelPapel {
  titulo: string
  gris?: string
  lineas?: LineaDeNoCuadra[]
}

export function SubirEnHoja({ clave, bloque, leer, alProcesar }: { /** (V133d §2) De qué es esta hoja: un papel de otra cosa se manda a la suya antes de leer nada. */ bloque: BloqueDeSubida | 'seguro'; /** (V129o ampliación) El bloque «La reserva» de la misma hoja usa el mismo camino que este botón. */ alProcesar?: { current: ((archivo: File) => void) | null }; clave: ClaveDocumento; leer: (archivo: File) => Promise<string | HojaDelPapel | null | void> }) {
  const [noVale, setNoVale] = useState<HojaDelPapel | null>(null)
  const conPase = usePaseParaDocumentos() === 'con'
  const [ventana, setVentana] = useState(false)
  const [leyendo, setLeyendo] = useState(false)
  const [linea, setLinea] = useState<string | null>(null)
  const [sitio, setSitio] = useState<Element | null>(null)
  /** La línea va debajo de la cabecera de la hoja; sin cabecera, arriba del todo. */
  const decir = (texto: string) => {
    const d = boton.current?.closest('[role=dialog]')
    const cabecera = d?.querySelector('[data-cabecera-de-formulario]')
    let hueco = d?.querySelector('[data-linea-bajo-cabecera]') ?? null
    if (!hueco && cabecera) {
      hueco = document.createElement('div')
      hueco.setAttribute('data-linea-bajo-cabecera', '')
      cabecera.after(hueco)
    }
    setSitio(hueco ?? d?.querySelector('[data-linea-del-papel]') ?? null)
    setLinea(texto)
  }
  const boton = useRef<HTMLButtonElement>(null)
  const archivo = useRef<HTMLInputElement>(null)
  if (!conPase) return null
  const hoja = () => boton.current?.closest('[role=dialog]') ?? null
  const procesar = async (f: File) => {
    setLinea(null)
    if (await desviarSiNoEsDeAqui(f, bloque)) return
    const d = hoja()
    d?.querySelectorAll<HTMLButtonElement>('[data-mas-datos-boton][aria-expanded=false]').forEach((b) => b.click())
    await new Promise((ok) => setTimeout(ok, 60))
    const antes = d ? fotoDeLaHoja(d) : null
    setLeyendo(true)
    let aviso: string | HojaDelPapel | null | void = null
    try {
      aviso = await leer(f)
    } catch {
      aviso = 'No hemos podido leer ese archivo. Prueba con una captura.'
    } finally {
      setLeyendo(false)
    }
    if (aviso && typeof aviso !== 'string') return setNoVale(aviso)
    if (typeof aviso === 'string') return decir(aviso)
    await new Promise((ok) => setTimeout(ok, 250))
    const ahora = hoja()
    if (!ahora || !antes) return
    const cambios: string[] = []
    fotoDeLaHoja(ahora).forEach((c, k) => {
      const previo = antes.get(k)
      if (!c.v || (previo && previo.v === c.v)) return
      ;(c.el.closest('.campo-marmol') ?? c.el).classList.add('campo-del-papel')
      cambios.push(`${c.rotulo.toLocaleLowerCase('es')} ${c.v}`.trim())
    })
    decir(cambios.length ? `Actualizado con la reserva: ${cambios.join(', ')}` : 'La reserva no cambia nada de lo que había.')
  }
  if (alProcesar) alProcesar.current = (f: File) => void procesar(f)
  return (
    <>
      <button ref={boton} type="button" onClick={() => setVentana(true)} data-subir-en-hoja={clave} aria-label={clave === 'documento_entrada' ? 'Subir entradas' : 'Subir reserva'} className="zona-toque flex h-[36px] w-[36px] items-center justify-center rounded-full" style={{ background: '#FFFDF8', border: '1.5px solid #B58A2E', color: '#8E6820', boxShadow: '0 2px 8px rgba(28,34,48,.14)' }}>
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5M12 18v-6M9.500 14l2.5-2.500 2.500 2.500" />
        </svg>
      </button>
      <input ref={archivo} type="file" accept="application/pdf,image/*" multiple hidden data-subir-en-hoja-archivo={clave} onChange={(e) => { const elegidos = Array.from(e.target.files ?? []); e.target.value = ''; if (elegidos.length) void import('../../../lib/billeteLeer').then((m) => procesar(m.conCapturas(elegidos as unknown as FileList)!)) }} />
      {leyendo && <LeyendoTuReserva />}
      {linea && sitio && createPortal(
        <p role="status" data-actualizado-en-hoja className="m-0 my-2 text-[13px] leading-snug text-text/60">{linea}</p>,
        sitio,
      )}
      {noVale && <HojaPapelNoCuadra datos="subir-en-hoja" titulo={noVale.titulo} gris={noVale.gris} lineas={noVale.lineas} onClose={() => setNoVale(null)} />}
      {ventana && (
        <HojaAbajo titleId="hoja-subir-en-hoja" onClose={() => setVentana(false)} capa={126}>
          <div data-ventana-subir className="flex flex-col gap-3">
            <h2 data-titulo-de-hoja="1" id="hoja-subir-en-hoja" className="max-w-[calc(100%-3rem)] titulo-de-hoja text-[25px] leading-[1.05] text-text">
              {clave === 'documento_entrada' ? 'Tus entradas' : 'Tu reserva'}
            </h2>
            <BotonDeSubir clave={clave} datos={{ 'data-ventana-subir-boton': '' }} onSubir={() => { archivo.current?.click(); setVentana(false) }} />
            <BotonReenviarElCorreo />
          </div>
        </HojaAbajo>
      )}
    </>
  )
}

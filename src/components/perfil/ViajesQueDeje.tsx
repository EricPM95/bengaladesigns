import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { supabase } from '../../lib/supabaseClient'
import { formatearCentimosBase, useMonedaViajero } from '../../lib/moneda'
import { BOTON_ORO } from '../ui/botonesOro'
import { CruzDeHoja } from '../ui/CruzDeHoja'
import { ESTILO_TARJETA } from '../ui/marmol'

/**
 * (V121b §1) «Ya no estás en el viaje a Roma · Debes 70 € a ERIC»: quien salió de un viaje debiendo dinero ve SOLO esto, y lo marca pagado. En paz, desaparece.
 * Supabase: 1 llamada `mis_viajes_con_deudas` al abrir el Perfil (≈ 0,3 KB; 0 filas para casi todos) y 1 por cada [Ya está pagado]. Sin la migración 0106 da error y no sale nada.
 */
interface Deuda {
  trip_id: string
  destino: string | null
  acreedor_id: string
  nombre: string | null
  centimos: number
}

export function ViajesQueDeje() {
  const vista = useMonedaViajero()
  const [deudas, setDeudas] = useState<Deuda[]>([])
  const [abierto, setAbierto] = useState<string | null>(null)
  const [enPaz, setEnPaz] = useState(false)
  const cargar = async () => {
    if (!supabase) return
    try {
      const { data, error } = await supabase.rpc('mis_viajes_con_deudas')
      if (!error && Array.isArray(data)) setDeudas(data as Deuda[])
    } catch {
      // sin conexión: no se enseña nada
    }
  }
  useEffect(() => {
    void cargar()
  }, [])
  const texto = (c: number) => formatearCentimosBase(c, { codigo: vista.moneda, cambio: vista.cambio })
  const viajes = [...new Map(deudas.map((d) => [d.trip_id, d])).values()]
  const suyas = deudas.filter((d) => d.trip_id === abierto)
  const pagar = async (d: Deuda) => {
    if (!supabase) return
    setDeudas((l) => l.filter((x) => x !== d))
    const { data, error } = await supabase.rpc('pagar_deuda_de_viaje_que_deje', { p_trip: d.trip_id, p_acreedor: d.acreedor_id })
    if (error || data === false) void cargar()
    else if (deudas.filter((x) => x.trip_id === d.trip_id).length === 1) setEnPaz(true)
  }
  const cerrar = () => {
    setAbierto(null)
    setEnPaz(false)
  }
  if (viajes.length === 0 && !abierto) return null
  return (
    <>
      {viajes.map((v) => (
        <button key={v.trip_id} type="button" onClick={() => setAbierto(v.trip_id)} data-viaje-que-deje={v.trip_id} className="flex w-full items-center gap-3 px-4 py-3 text-left" style={{ ...ESTILO_TARJETA, borderRadius: 22 }}>
          <span className="flex min-w-0 flex-1 flex-col gap-1">
            <span style={{ font: "700 14.5px 'Geist'", color: '#1C2230' }}>Ya no estás en el viaje{v.destino ? ` a ${v.destino}` : ''}</span>
            <span className="flex flex-wrap gap-1.5">
              {deudas.filter((d) => d.trip_id === v.trip_id).map((d) => (
                <span key={d.acreedor_id} className="rounded-full px-2.5 py-1" style={{ background: '#FBEBD3', color: '#8A4B0F', font: "700 12px 'Geist'" }}>
                  Debes {texto(d.centimos)} a {(d.nombre || 'alguien').toUpperCase()}
                </span>
              ))}
            </span>
          </span>
          <span aria-hidden="true" style={{ color: '#8E6820' }}>›</span>
        </button>
      ))}
      {abierto &&
        createPortal(
          <div role="dialog" aria-modal="true" aria-label="¿Quién debe a quién?" data-deudas-de-un-viaje className="fixed inset-0 flex flex-col gap-4 overflow-y-auto bg-marmol px-5 pb-8 pt-16" style={{ zIndex: 200 }}>
            <CruzDeHoja onCerrar={cerrar} estilo={{ top: 'max(12px, env(safe-area-inset-top))', right: 14 }} />
            {viajes.find((v) => v.trip_id === abierto)?.destino && <span style={{ font: "700 10.5px 'Geist Mono',monospace", letterSpacing: '.16em', color: '#8E6820' }}>VIAJE A {viajes.find((v) => v.trip_id === abierto)!.destino!.toUpperCase()}</span>}
            <h2 className="titulo-de-hoja text-[30px] leading-[1.05] text-text">¿Quién debe a quién?</h2>
            {enPaz || suyas.length === 0 ? (
              <p data-en-paz className="m-0 rounded-[18px] px-4 py-4 text-center text-[15px] font-semibold" style={{ background: '#E4F1E6', color: '#1F6B38' }}>Estáis en paz</p>
            ) : (
              <>
                <p className="m-0 text-[14px] text-text/65">Ya no estás en el viaje. Solo te queda esto por pagar.</p>
                {suyas.map((d, i) => (
                  <div key={d.acreedor_id} className="flex flex-col gap-3 p-4" style={{ ...ESTILO_TARJETA, borderRadius: 22 }}>
                    <span style={{ font: "700 16px 'Geist'", color: '#1C2230' }}>Debes {texto(d.centimos)} a {(d.nombre || 'alguien').toUpperCase()}</span>
                    <button type="button" data-ya-esta-pagado onClick={() => void pagar(d)} className="h-12 w-full" style={{ ...(i === 0 ? BOTON_ORO : { background: '#FFFDF8', border: '1px solid rgba(181,138,46,.6)' }), borderRadius: 999, font: "700 15px 'Geist'", ...(i === 0 ? { border: 'none' } : {}) }}>
                      Ya está pagado
                    </button>
                  </div>
                ))}
              </>
            )}
          </div>,
          document.body,
        )}
    </>
  )
}

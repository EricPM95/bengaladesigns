import '../../../shared/textos/idiomas/es/comun.js'
import '../../../shared/textos/idiomas/es/perfil.viajes_que_deje.js'
import { t } from '../../../shared/textos/index.js'
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { supabase } from '../../lib/supabaseClient'
import { formatearCentimosBase, useMonedaViajero } from '../../lib/moneda'
import { BOTON_ORO } from '../ui/botonesOro'
import { CruzDeHoja } from '../ui/CruzDeHoja'
import { ESTILO_TARJETA } from '../ui/marmol'

/**
 * (V121b §1) «Ya no estás en el viaje a Roma · Debes 70 € a ERIC»: quien salió de un viaje debiendo dinero ve SOLO esto, y lo marca pagado. En paz, desaparece.
 * (V122 §5) Y al revés: a quien salió y LE deben, «ERIC te debe 70 €», que marca quien cobra.
 * Supabase: 2 llamadas (`mis_viajes_con_deudas` y `mis_viajes_donde_me_deben`) al abrir el Perfil (≈ 0,3 KB cada una; 0 filas para casi todos) y 1 por cada botón de pagado. Sin las migraciones 0106 / 0107 dan error y no sale nada.
 */
interface Deuda {
  trip_id: string
  destino: string | null
  /** La otra persona: a quien le debo o quien me debe. */
  otro: string
  nombre: string | null
  centimos: number
  /** true: me lo deben a mí. */
  meDeben: boolean
}

const fraseDe = (d: Deuda, importe: string): string => (d.meDeben ? t('perfil.viajes_que_deje.te_debe', { nombre: (d.nombre || t('comun.alguien')).toUpperCase(), importe }) : t('perfil.viajes_que_deje.debes_a', { importe, nombre: (d.nombre || t('comun.alguien')).toUpperCase() }))

export function ViajesQueDeje() {
  const vista = useMonedaViajero()
  const [deudas, setDeudas] = useState<Deuda[]>([])
  const [abierto, setAbierto] = useState<string | null>(null)
  const [enPaz, setEnPaz] = useState(false)
  const cargar = async () => {
    const cliente = supabase
    if (!cliente) return
    const pedir = async (rpc: string, campo: 'acreedor_id' | 'deudor_id'): Promise<Deuda[]> => {
      try {
        const { data, error } = await cliente.rpc(rpc)
        if (error || !Array.isArray(data)) return []
        return (data as Record<string, unknown>[])
          .map((f) => ({ trip_id: String(f.trip_id), destino: (f.destino as string | null) ?? null, otro: String(f[campo]), nombre: (f.nombre as string | null) ?? null, centimos: Number(f.centimos), meDeben: campo === 'deudor_id' }))
          .filter((x) => x.centimos > 0)
      } catch {
        return [] // sin conexión: no se enseña nada
      }
    }
    const [debo, deben] = await Promise.all([pedir('mis_viajes_con_deudas', 'acreedor_id'), pedir('mis_viajes_donde_me_deben', 'deudor_id')])
    setDeudas([...debo, ...deben])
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
    const { data, error } = d.meDeben
      ? await supabase.rpc('marcar_cobro_de_viaje_que_deje', { p_trip: d.trip_id, p_deudor: d.otro })
      : await supabase.rpc('pagar_deuda_de_viaje_que_deje', { p_trip: d.trip_id, p_acreedor: d.otro })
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
            <span style={{ font: "700 14.5px 'Geist'", color: '#1C2230' }}>{t('perfil.viajes_que_deje.ya_no_estas_en_el')}{v.destino ? t('perfil.viajes_que_deje.a', { destino: v.destino }) : ''}</span>
            <span className="flex flex-wrap gap-1.5">
              {deudas.filter((d) => d.trip_id === v.trip_id).map((d) => (
                <span key={`${d.meDeben}-${d.otro}`} className="rounded-full px-2.5 py-1" style={{ background: d.meDeben ? '#E4F1E6' : '#FBEBD3', color: d.meDeben ? '#1F6B38' : '#8A4B0F', font: "700 12px 'Geist'" }}>
                  {fraseDe(d, texto(d.centimos))}
                </span>
              ))}
            </span>
          </span>
          <span aria-hidden="true" style={{ color: '#8E6820' }}>›</span>
        </button>
      ))}
      {abierto &&
        createPortal(
          <div role="dialog" aria-modal="true" aria-label={t('perfil.viajes_que_deje.quien_debe_a_quien')} data-deudas-de-un-viaje className="fixed inset-0 flex flex-col gap-4 overflow-y-auto bg-marmol px-5 pb-8 pt-16" style={{ zIndex: 200 }}>
            <CruzDeHoja onCerrar={cerrar} estilo={{ top: 'max(12px, env(safe-area-inset-top))', right: 14 }} />
            {viajes.find((v) => v.trip_id === abierto)?.destino && <span style={{ font: "700 10.5px 'Geist Mono',monospace", letterSpacing: '.16em', color: '#8E6820' }}>{t('perfil.viajes_que_deje.viaje_a', { destino: viajes.find((v) => v.trip_id === abierto)!.destino!.toUpperCase() })}</span>}
            <h2 className="titulo-de-hoja text-[30px] leading-[1.05] text-text">{t('perfil.viajes_que_deje.quien_debe_a_quien')}</h2>
            {enPaz || suyas.length === 0 ? (
              <p data-en-paz className="m-0 rounded-[18px] px-4 py-4 text-center text-[15px] font-semibold" style={{ background: '#E4F1E6', color: '#1F6B38' }}>{t('perfil.viajes_que_deje.estais_en_paz')}</p>
            ) : (
              <>
                <p className="m-0 text-[14px] text-text/65">{t('perfil.viajes_que_deje.ya_no_estas_en_el_2')}{' '}{suyas.some((d) => !d.meDeben) ? t('perfil.viajes_que_deje.solo_te_queda_esto_por') : t('perfil.viajes_que_deje.solo_te_queda_esto_por_2')}</p>
                {suyas.map((d, i) => (
                  <div key={`${d.meDeben}-${d.otro}`} className="flex flex-col gap-3 p-4" style={{ ...ESTILO_TARJETA, borderRadius: 22 }}>
                    <span style={{ font: "700 16px 'Geist'", color: '#1C2230' }}>{fraseDe(d, texto(d.centimos))}</span>
                    <button type="button" data-ya-esta-pagado onClick={() => void pagar(d)} className="h-12 w-full" style={{ ...(i === 0 ? BOTON_ORO : { background: '#FFFDF8', border: '1px solid rgba(181,138,46,.6)' }), borderRadius: 999, font: "700 15px 'Geist'", ...(i === 0 ? { border: 'none' } : {}) }}>
                      {d.meDeben ? t('perfil.viajes_que_deje.ya_me_lo_han_pagado') : t('perfil.viajes_que_deje.ya_esta_pagado')}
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

/**
 * (V128b §2; Design «Reenviar correo» 5) Ajustes › «Mis correos»: desde cuáles se pueden reenviar reservas.
 * Supabase: al abrir y tras cada cambio, hasta 5 filas de 4 columnas (< 1 KB). Sin sondeo.
 */
import '../../../shared/textos/idiomas/es/perfil.mis_correos.js'
import { t } from '../../../shared/textos/index.js'
import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../../lib/supabaseClient'
import { HojaAbajo } from '../route/reservas/HojaAbajo'
import { BOTON_CLARO, BOTON_ORO } from '../ui/botonesOro'
import { Icono } from '../ui/Icono'

interface Correo {
  id: string
  correo: string
  confirmado_en: string | null
  enviado_en: string
}
const DIA = 24 * 3_600_000
export const estadoDelCorreo = (c: Pick<Correo, 'confirmado_en' | 'enviado_en'>, ahora = Date.now()): 'confirmado' | 'pendiente' | 'caducado' => (c.confirmado_en ? 'confirmado' : ahora - Date.parse(c.enviado_en) > DIA ? 'caducado' : 'pendiente')

export function MisCorreos({ cuenta, onClose }: { cuenta: string; onClose: () => void }) {
  const [lista, setLista] = useState<Correo[]>([])
  const [anadiendo, setAnadiendo] = useState(false)
  const [nuevo, setNuevo] = useState('')
  const [aviso, setAviso] = useState('')
  const cargar = useCallback(async () => {
    if (!supabase) return
    const { data, error } = await supabase.from('mis_correos').select('id, correo, confirmado_en, enviado_en').order('creado_en')
    if (!error) setLista((data ?? []) as Correo[])
  }, [])
  useEffect(() => {
    void cargar()
  }, [cargar])

  const pedir = async (correo: string) => {
    setAviso('')
    const sesion = await supabase?.auth.getSession()
    const r = await fetch('/api/mis-correos', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${sesion?.data.session?.access_token ?? ''}` }, body: JSON.stringify({ correo }) }).catch(() => null)
    const cuerpo = r ? ((await r.json().catch(() => null)) as { error?: string } | null) : null
    if (!r?.ok) return setAviso(cuerpo?.error ?? t('perfil.mis_correos.ahora_mismo_no_se_puede'))
    setAnadiendo(false)
    setNuevo('')
    void cargar()
  }
  const quitar = async (id: string) => {
    const antes = lista
    setLista((l) => l.filter((c) => c.id !== id))
    const r = await supabase?.from('mis_correos').delete().eq('id', id)
    if (r?.error) setLista(antes)
  }

  return (
    <HojaAbajo titleId="hoja-mis-correos" onClose={onClose} capa={100}>
      <div data-hoja-mis-correos className="flex flex-col gap-3">
        <h2 data-titulo-de-hoja="1" id="hoja-mis-correos" className="max-w-[calc(100%-3rem)] titulo-de-hoja text-[25px] leading-[1.05] text-text">
          {t('perfil.mis_correos.mis_correos')}
        </h2>
        <div className="rounded-[16px] bg-white px-4 py-3" style={{ border: '1px solid #EADBB4' }} data-correo-de-la-cuenta>
          <span className="block break-all text-[15px] font-bold text-text">{cuenta}</span>
          <span className="block text-[13px] text-text/55">{t('perfil.mis_correos.con_el_que_entras_en')}</span>
        </div>
        <span className="text-[13px] font-bold text-text/55">{t('perfil.mis_correos.otros_correos')}</span>
        {lista.map((c) => {
          const estado = estadoDelCorreo(c)
          return (
            <div key={c.id} data-otro-correo={estado} className="flex items-center gap-2 rounded-[16px] bg-white py-2 pl-4 pr-2" style={{ border: '1px solid #EADBB4' }}>
              <span className="min-w-0 flex-1">
                <span className="block break-all text-[15px] text-text">{c.correo}</span>
                {estado === 'pendiente' && <span className="block text-[13px] text-text/55">{t('perfil.mis_correos.pendiente_te_hemos_enviado_un')}</span>}
                {estado === 'caducado' && (
                  <span className="block text-[13px] text-text/55">
                    {t('perfil.mis_correos.caducado')}{' '}
                    <button type="button" data-reenviar-enlace onClick={() => void pedir(c.correo)} className="border-none bg-transparent p-0 font-bold underline" style={{ color: '#8E6820' }}>
                      {t('perfil.mis_correos.reenviar_enlace')}
                    </button>
                  </span>
                )}
              </span>
              <button type="button" aria-label={t('perfil.mis_correos.quitar', { correo: c.correo })} data-quitar-correo onClick={() => void quitar(c.id)} className="flex h-11 w-11 flex-none items-center justify-center border-none bg-transparent" style={{ color: '#B4472B' }}>
                <Icono nombre="papelera" size={18} />
              </button>
            </div>
          )
        })}
        {aviso && <p className="m-0 text-[13px]" style={{ color: '#B4472B' }} data-aviso-correo>{aviso}</p>}
        {anadiendo ? (
          <>
            <input type="email" inputMode="email" autoCapitalize="none" autoComplete="email" value={nuevo} onChange={(e) => setNuevo(e.target.value)} placeholder={t('perfil.mis_correos.nombre_correo_com')} aria-label={t('perfil.mis_correos.otro_correo')} data-nuevo-correo className="campo-marmol h-[52px] w-full rounded-[16px] bg-white px-4 text-[16px] outline-none" />
            <button type="button" data-enviar-enlace disabled={!nuevo.includes('@')} onClick={() => void pedir(nuevo)} className="h-[54px] w-full rounded-[16px] text-[16px] font-bold disabled:opacity-50" style={BOTON_ORO}>
              {t('perfil.mis_correos.anadir')}
            </button>
          </>
        ) : (
          <button type="button" data-anadir-correo onClick={() => setAnadiendo(true)} className="h-[52px] w-full" style={{ ...BOTON_CLARO, borderRadius: 16, font: "700 15px 'Geist'" }}>
            {t('perfil.mis_correos.anadir_otro_correo')}
          </button>
        )}
      </div>
    </HojaAbajo>
  )
}

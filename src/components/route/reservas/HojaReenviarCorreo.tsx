import { useEffect, useState } from 'react'
import { BOTON_CLARO, BOTON_ORO } from '../../ui/botonesOro'
import { HojaAbajo } from './HojaAbajo'
import { supabase } from '../../../lib/supabaseClient'

export const DIRECCION_DE_RESERVAS = 'reservas@jutrip.app'

/** (V128b §1; Design «Reenviar correo» 1B) Los tres pasos para reenviar una reserva. Supabase: ninguno (el correo de la cuenta sale de la sesión guardada en el móvil). */
export function HojaReenviarCorreo({ onClose }: { onClose: () => void }) {
  const [correo, setCorreo] = useState('')
  const [copiada, setCopiada] = useState(false)
  useEffect(() => {
    void supabase?.auth.getSession().then((r) => setCorreo(r.data.session?.user.email ?? ''))
  }, [])
  const paso = (n: number, texto: string) => (
    <div className="flex items-start gap-3">
      <span aria-hidden="true" className="flex h-7 w-7 flex-none items-center justify-center rounded-full text-[13px] font-bold" style={{ background: 'var(--azul-noche)', color: '#F3D59A' }}>{n}</span>
      <span className="pt-1 text-[15px] text-text">{texto}</span>
    </div>
  )
  return (
    <HojaAbajo titleId="hoja-reenviar-correo" onClose={onClose} capa={130}>
      <div data-hoja-reenviar-correo className="flex flex-col gap-3">
        <h2 data-titulo-de-hoja="1" id="hoja-reenviar-correo" className="max-w-[calc(100%-3rem)] titulo-de-hoja text-[25px] leading-[1.05] text-text">
          Reenvía el correo
        </h2>
        {paso(1, 'Abre el correo de tu reserva')}
        {paso(2, 'Reenvíalo a esta dirección')}
        <div className="flex items-center gap-2 rounded-[16px] bg-white py-2 pl-4 pr-2" style={{ border: '1px solid #EADBB4' }}>
          <span className="min-w-0 flex-1 break-all text-[15px] font-bold text-text" data-direccion-de-reservas>{DIRECCION_DE_RESERVAS}</span>
          <button type="button" data-copiar-direccion onClick={() => void navigator.clipboard?.writeText(DIRECCION_DE_RESERVAS).then(() => setCopiada(true))} className="h-10 flex-none px-4" style={{ ...BOTON_CLARO, borderRadius: 12, font: "700 14px 'Geist'" }}>
            {copiada ? 'Copiada ✓' : 'Copiar'}
          </button>
        </div>
        {paso(3, 'En unos minutos lo verás aquí')}
        {correo && <p className="m-0 text-[13px] text-text/55" data-envialo-desde>Envíalo desde {correo}, el correo de tu cuenta.</p>}
        <button type="button" onClick={onClose} data-reenviar-entendido className="mt-1 h-[54px] w-full rounded-[16px] text-[16px] font-bold" style={BOTON_ORO}>
          Entendido
        </button>
      </div>
    </HojaAbajo>
  )
}

/** El botón [Reenviar el correo] de las ventanitas de añadir (solo con pase), con su hoja. */
export function BotonReenviarElCorreo() {
  const [abierta, setAbierta] = useState(false)
  return (
    <>
      <button type="button" onClick={() => setAbierta(true)} data-reenviar-el-correo className="mt-1 flex w-full items-center gap-3 text-left" style={{ ...BOTON_CLARO, minHeight: 60, borderRadius: 20, padding: '10px 16px' }}>
        <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="#6E5018" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="flex-none">
          <path d="M4 6h16v12H4zM4 7l8 6 8-6" />
        </svg>
        <span className="flex min-w-0 flex-1 flex-col">
          <span style={{ font: "700 16px 'Geist'" }}>Reenviar el correo</span>
          <span style={{ font: "400 13px 'Geist'", opacity: 0.72 }}>Reenvíanos tu reserva y te rellenamos los datos.</span>
        </span>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#6E5018" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="flex-none">
          <path d="M9 6l6 6-6 6" />
        </svg>
      </button>
      {abierta && <HojaReenviarCorreo onClose={() => setAbierta(false)} />}
    </>
  )
}

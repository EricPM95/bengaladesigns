import '../../../shared/textos/idiomas/es/perfil.hoja_como_te_llamas.js'
import { t } from '../../../shared/textos/index.js'
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useMiPerfil } from '../../store/useMiPerfil'
import { usePedirNombre } from '../../store/usePedirNombre'
import { BOTON_ORO } from '../ui/botonesOro'
import { avisarFallo } from '../../lib/avisoDeFallo'
import { guardarMiNombreCompleto, leerMiNombreCompleto, primerNombre } from '../../lib/nombresCompletos'
import { CruzDeHoja } from '../ui/CruzDeHoja'

/**
 * TU NOMBRE (V115b §1; V128b §4, Design «Reenviar correo» 4). A pantalla completa sobre el mármol: nombre y apellidos como en el DNI (privado: solo para reconocer billetes y entradas), cómo quieres que te llamemos (lo que se ve) y [Continuar].
 * Lo obligatorio es cómo te llamamos; con un nombre ya puesto (desde Ajustes) se puede cerrar.
 * Supabase: 1 fila al abrir y 1 escritura al continuar (< 1 KB).
 */
export function HojaComoTeLlamas() {
  const cerrar = usePedirNombre((s) => s.cerrar)
  const cambiarNombre = useMiPerfil((s) => s.cambiarNombre)
  const guardado = useMiPerfil((s) => s.nombre)
  const [escrito, setEscrito] = useState<string | null>(null)
  const uid = useMiPerfil((s) => s.uid)
  const [completo, setCompleto] = useState<string | null>(null)
  const [antes, setAntes] = useState('')
  useEffect(() => {
    if (uid) void leerMiNombreCompleto(uid).then(setAntes)
  }, [uid])
  const real = completo ?? antes
  const texto = escrito ?? guardado ?? primerNombre(real)
  const listo = Boolean(texto.trim())
  // (V99) Se cierra en el toque; el nombre se guarda por detrás.
  const seguir = () => {
    if (!listo) return
    cerrar()
    if (uid && real.trim() !== antes) void guardarMiNombreCompleto(uid, real).then((ok) => ok || avisarFallo('No se ha podido guardar tu nombre y apellidos.'))
    if (texto.trim() !== guardado) void cambiarNombre(texto).then((e) => e && avisarFallo(e))
  }
  useEffect(() => {
    document.documentElement.setAttribute('data-pidiendo-nombre', '')
    return () => document.documentElement.removeAttribute('data-pidiendo-nombre')
  }, [])

  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={t('perfil.hoja_como_te_llamas.como_te_llamas')} data-como-te-llamas className="bg-marmol fixed inset-0 z-[97] flex flex-col items-center overflow-y-auto px-6 text-center" style={{ paddingTop: 'max(96px, 14vh)', paddingBottom: 'calc(20px + env(safe-area-inset-bottom))', color: '#2A2318' }}>
      {guardado && <CruzDeHoja onCerrar={cerrar} estilo={{ right: 16, top: 'calc(14px + env(safe-area-inset-top))' }} />}
      <span aria-hidden="true" className="flex h-[84px] w-[84px] flex-none items-center justify-center rounded-full font-serif text-[40px]" style={{ background: 'var(--azul-noche)', color: '#F3D59A' }}>
        {(texto.trim()[0] ?? '?').toUpperCase()}
      </span>
      <h1 className="m-0 mt-5 max-w-[420px] font-serif text-[30px] font-normal leading-tight">{t('perfil.hoja_como_te_llamas.tu_nombre_y_apellidos_como')}</h1>
      <p className="m-0 mt-2 text-[14px] text-text/65">{t('perfil.hoja_como_te_llamas.asi_reconocemos_tus_billetes_tarjetas')}</p>
      <input
        value={real}
        onChange={(e) => setCompleto(e.target.value)}
        placeholder={t('perfil.hoja_como_te_llamas.nombre_y_apellidos')}
        maxLength={90}
        autoComplete="name"
        aria-label={t('perfil.hoja_como_te_llamas.nombre_y_apellidos')}
        data-nombre-completo
        className="campo-marmol mt-5 h-[56px] w-full max-w-[420px] flex-none rounded-[16px] border-[1.5px] bg-white px-4 text-center text-[17px] outline-none"
        style={{ borderColor: '#C9A24B' }}
      />
      <label className="mt-4 text-[14px] text-text/65">{t('perfil.hoja_como_te_llamas.como_quieres_que_te_llamemos')}</label>
      <input
        value={texto}
        onChange={(e) => setEscrito(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') seguir()
        }}
        placeholder={t('perfil.hoja_como_te_llamas.tu_nombre')}
        maxLength={40}
        autoComplete="given-name"
        aria-label={t('perfil.hoja_como_te_llamas.tu_nombre')}
        data-nombre-campo
        className="campo-marmol mt-2 h-[56px] w-full max-w-[420px] flex-none rounded-[16px] border-[1.5px] bg-white px-4 text-center text-[17px] outline-none"
        style={{ borderColor: '#C9A24B' }}
      />
      <span className="min-h-[24px] flex-1" />
      <button type="button" disabled={!listo} onClick={seguir} data-nombre-seguir className="h-[54px] w-full max-w-[420px] flex-none rounded-[16px] text-[16px] font-bold disabled:opacity-50" style={BOTON_ORO}>
        {t('perfil.hoja_como_te_llamas.continuar')}
      </button>
    </div>,
    document.body,
  )
}

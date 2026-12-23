import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useMiPerfil } from '../../store/useMiPerfil'
import { usePedirNombre } from '../../store/usePedirNombre'
import { BOTON_ORO } from '../ui/botonesOro'
import { avisarFallo } from '../../lib/avisoDeFallo'

/**
 * «¿CÓMO TE LLAMAS?» (V115b §1; Design «Entrar con tu cuenta», A2). A pantalla completa sobre el mármol: la inicial, el campo (con el nombre del perfil si ya hay uno) y UN solo botón, [Seguir].
 * El nombre es obligatorio: no se puede cerrar sin ponerlo.
 */
export function HojaComoTeLlamas() {
  const cerrar = usePedirNombre((s) => s.cerrar)
  const cambiarNombre = useMiPerfil((s) => s.cambiarNombre)
  const guardado = useMiPerfil((s) => s.nombre)
  const [escrito, setEscrito] = useState<string | null>(null)
  const texto = escrito ?? guardado ?? ''
  const listo = Boolean(texto.trim())
  // (V99) Se cierra en el toque; el nombre se guarda por detrás.
  const seguir = () => {
    if (!listo) return
    cerrar()
    if (texto.trim() !== guardado) void cambiarNombre(texto).then((e) => e && avisarFallo(e))
  }
  useEffect(() => {
    document.documentElement.setAttribute('data-pidiendo-nombre', '')
    return () => document.documentElement.removeAttribute('data-pidiendo-nombre')
  }, [])

  return createPortal(
    <div role="dialog" aria-modal="true" aria-label="¿Cómo te llamas?" data-como-te-llamas className="bg-marmol fixed inset-0 z-[97] flex flex-col items-center overflow-y-auto px-6 text-center" style={{ paddingTop: 'max(96px, 14vh)', paddingBottom: 'calc(20px + env(safe-area-inset-bottom))', color: '#2A2318' }}>
      <span aria-hidden="true" className="flex h-[84px] w-[84px] flex-none items-center justify-center rounded-full font-serif text-[40px]" style={{ background: 'var(--azul-noche)', color: '#F3D59A' }}>
        {(texto.trim()[0] ?? '?').toUpperCase()}
      </span>
      <h1 className="m-0 mt-5 font-serif text-[34px] font-normal leading-tight">¿Cómo te llamas?</h1>
      <p className="m-0 mt-2 text-[14px] text-text/65">Así te verán en el viaje.</p>
      <input
        value={texto}
        onChange={(e) => setEscrito(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') seguir()
        }}
        placeholder="Tu nombre"
        maxLength={40}
        autoComplete="given-name"
        aria-label="Tu nombre"
        data-nombre-campo
        className="campo-marmol mt-6 h-[56px] w-full max-w-[420px] flex-none rounded-[16px] border-[1.5px] bg-white px-4 text-center text-[17px] outline-none"
        style={{ borderColor: '#C9A24B' }}
      />
      <span className="min-h-[24px] flex-1" />
      <button type="button" disabled={!listo} onClick={seguir} data-nombre-seguir className="h-[54px] w-full max-w-[420px] flex-none rounded-[16px] text-[16px] font-bold disabled:opacity-50" style={BOTON_ORO}>
        Seguir
      </button>
    </div>,
    document.body,
  )
}

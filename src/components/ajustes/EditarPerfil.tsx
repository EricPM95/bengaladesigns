import '../../../shared/textos/idiomas/es/perfil.editar_perfil.js'
import { t } from '../../../shared/textos/index.js'
import { useRef, useState } from 'react'
import { inicialDeNombre } from '../../lib/miPerfil'
import { useMiNombreYFoto, useMiPerfil } from '../../store/useMiPerfil'
import { BotonHoja, Hoja } from '../ui/Hoja'
import { Avatar } from './Avatar'
import { AjustarFoto } from './AjustarFoto'
import { mismoEncuadre, type Encuadre } from '../../lib/encuadreFoto'
import { avisarFallo } from '../../lib/avisoDeFallo'

/**
 * EDITAR MI PERFIL (cuentas parte 3, punto 6; sin pantalla de Design, hecho con las piezas que ya hay): al tocar el círculo del Perfil, la hoja con la foto (hacer una foto o elegirla de la
 * galería; pequeña, sin datos escondidos, en la nube y se borra con la cuenta) y el nombre. Si entra con Google, su foto y su nombre de Google hasta que ponga otros. Sin foto, la inicial.
 */
export function EditarPerfil({ onCerrar }: { onCerrar: () => void }) {
  const { nombre, tieneNombre, foto, encuadre: encuadreGuardado } = useMiNombreYFoto()
  const cambiarEncuadre = useMiPerfil((s) => s.cambiarEncuadre)
  // (Tanda 10N3) El encuadre que se está ajustando; se guarda con [Guardar].
  const [encuadre, setEncuadre] = useState<Encuadre | null>(encuadreGuardado)
  const fotoPropia = useMiPerfil((s) => s.fotoPath)
  const cambiarNombre = useMiPerfil((s) => s.cambiarNombre)
  const cambiarFoto = useMiPerfil((s) => s.cambiarFoto)
  const borrarFoto = useMiPerfil((s) => s.borrarFoto)
  const [texto, setTexto] = useState(tieneNombre ? nombre : '')
  const [ocupado, setOcupado] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const camara = useRef<HTMLInputElement>(null)
  const galeria = useRef<HTMLInputElement>(null)

  const alElegir = async (archivo: File | undefined) => {
    if (!archivo) return
    setOcupado(true)
    setError(null)
    const fallo = await cambiarFoto(archivo)
    setError(fallo)
    // Una foto nueva empieza centrada.
    if (!fallo) setEncuadre(null)
    setOcupado(false)
  }
  // (V99) La hoja se cierra en el toque; el nombre y el ajuste de la foto se ven ya y se guardan por detrás. Si no se puede, el aviso de arriba.
  const guardar = () => {
    // (10N3) El nombre solo se guarda si ha cambiado: ajustar la foto no tiene por qué tocarlo.
    const nombreNuevo = Boolean(texto.trim()) && texto.trim() !== (tieneNombre ? nombre : '')
    // La foto ajustada se guarda en la cuenta (y en este móvil); si la nube no la admite (aún sin la migración 0044), queda en este móvil.
    const encuadreNuevo = Boolean(foto) && !mismoEncuadre(encuadre, encuadreGuardado)
    onCerrar()
    if (nombreNuevo) void cambiarNombre(texto).then((e) => e && avisarFallo(e))
    if (encuadreNuevo)
      void cambiarEncuadre(encuadre).then((r) => {
        if (r !== 'error') return
        useMiPerfil.getState().poner({ fotoEncuadre: encuadreGuardado })
        avisarFallo(t('perfil.editar_perfil.no_se_ha_podido_guardar'))
      })
  }

  return (
    <Hoja onCerrar={onCerrar} titulo={t('perfil.editar_perfil.tu_perfil')} datos="editar-perfil" z={92}>
      {foto && (
        <>
          <AjustarFoto src={foto} encuadre={encuadre} onCambio={setEncuadre} />
          <p className="m-0 text-center text-[12.5px] text-text/60">{t('perfil.editar_perfil.mueve_la_foto_con_el')}</p>
        </>
      )}
      <div className="flex items-center gap-4">
        {!foto && <Avatar foto={foto} inicial={inicialDeNombre(tieneNombre ? nombre : null)} tam={84} />}
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <button type="button" disabled={ocupado} onClick={() => camara.current?.click()} data-hacer-foto className="h-11 rounded-full border border-text/20 text-[13.5px] font-semibold">
            {t('perfil.editar_perfil.hacer_una_foto')}
          </button>
          <button type="button" disabled={ocupado} onClick={() => galeria.current?.click()} data-elegir-foto className="h-11 rounded-full border border-text/20 text-[13.5px] font-semibold">
            {t('perfil.editar_perfil.elegir_de_la_galeria')}
          </button>
        </div>
      </div>
      <input ref={camara} type="file" accept="image/*" capture="user" hidden onChange={(e) => void alElegir(e.target.files?.[0])} />
      <input ref={galeria} type="file" accept="image/*" hidden onChange={(e) => void alElegir(e.target.files?.[0])} />
      {fotoPropia && (
        <button type="button" disabled={ocupado} onClick={() => void borrarFoto()} className="self-start p-1 text-[12.5px] text-text/70 underline underline-offset-[3px]" style={{ minHeight: 44 }}>
          {t('perfil.editar_perfil.quitar_la_foto')}
        </button>
      )}
      <label className="flex flex-col gap-1.5">
        <span style={{ font: "600 10px 'Geist Mono',monospace", letterSpacing: '.14em', textTransform: 'uppercase', color: 'rgba(28,34,48,.55)' }}>{t('perfil.editar_perfil.tu_nombre')}</span>
        <input value={texto} onChange={(e) => setTexto(e.target.value)} placeholder={t('perfil.editar_perfil.tu_nombre')} maxLength={40} className="h-[52px] rounded-[14px] border-[1.5px] border-text/20 bg-white px-3.5 text-[16px] outline-none" />
      </label>
      {error && (
        <p role="alert" className="m-0 text-[13px]" style={{ color: 'rgb(var(--accent-red))' }}>
          {error}
        </p>
      )}
      <BotonHoja tipo="oscuro" disabled={ocupado} onClick={guardar} datos="guardar-perfil">
        {t('perfil.editar_perfil.guardar')}
      </BotonHoja>
    </Hoja>
  )
}

import '../../../shared/textos/idiomas/es/perfil.eliminar_viaje_host.js'
import { locale, t as tx } from '../../../shared/textos/index.js'
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { guardarTodasMisFotos, useEliminarViaje, type DatosDeLaHoja } from '../../lib/eliminarViaje'
import { accesoLibreSabido } from '../../lib/paseEstado'
import { textoDeFotos } from '../../lib/viajesPerfil'
import { Hoja, BotonHoja } from '../ui/Hoja'
import { AvisoArriba } from '../ui/AvisoArriba'

/** «Ana», «Ana y Luis», «Ana, Luis y Marta». */
export function listaDeNombres(nombres: string[]): string {
  return new Intl.ListFormat(locale(), { type: 'conjunction' }).format(nombres)
}

/**
 * LA HOJA DE ELIMINAR UN VIAJE (Tanda 10F), de las que suben desde abajo como las demás de la app (no una ventana del navegador): «¿Eliminar tu viaje a Roma?» con sus fechas, lo que se BORRA (la ruta, los días,
 * las reservas apuntadas y las fotos del viaje; con fotos, «Tienes 155 fotos en este viaje» y [Guardar en mi galería]), lo que se QUEDA (los logros, sellos y EXP, y el Pase de ese destino), los avisos que
 * hagan falta (es el viaje abierto, estás de viaje ahora mismo, también desaparece para los invitados) y [Eliminar viaje] en el rojo de los avisos importantes. Quien está invitada no lo borra para los demás:
 * su botón es [Salir de este viaje].
 */
function ContenidoDeLaHoja({ datos }: { datos: DatosDeLaHoja }) {
  const confirmar = useEliminarViaje((s) => s.confirmar)
  const cerrar = useEliminarViaje((s) => s.cerrarHoja)
  const [bajando, setBajando] = useState<{ hechas: number; total: number } | null>(null)
  const [guardadas, setGuardadas] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const { viaje, fotos, invitados, esInvitado } = datos
  const fechas = [viaje.cuando, viaje.duracion].filter(Boolean).join(' · ')

  const guardarFotos = async () => {
    setError(null)
    setBajando({ hechas: 0, total: fotos ?? 0 })
    const fallo = await guardarTodasMisFotos(viaje.id, (hechas, total) => setBajando({ hechas, total }))
    setBajando(null)
    if (fallo) setError(fallo)
    else setGuardadas(true)
  }

  // (V104f, Design «Eliminar viaje» A) Dos cajas que se leen de un vistazo: en rojo lo que se pierde (cada cosa con su ✕) y en verde lo que se queda (con su ✓). Lo que de verdad se borra no ha cambiado: solo cómo se explica.
  const aviso = (texto: string, dato: string) => (
    <p data-aviso-eliminar={dato} style={{ margin: 0, padding: '9px 12px', borderRadius: 12, background: 'rgb(var(--accent-red) / .08)', font: "600 13px/1.35 'Geist'", color: 'rgb(var(--accent-red))' }}>
      {texto}
    </p>
  )
  // La pastilla naranja de arriba («Es el viaje que tienes abierto ahora», «Estás de viaje ahora mismo»).
  const pastilla = (texto: string, dato: string) => (
    <span data-aviso-eliminar={dato} style={{ alignSelf: 'flex-start', minHeight: 28, padding: '5px 11px', borderRadius: 999, background: '#FDEBD8', display: 'flex', alignItems: 'center', gap: 6, font: "600 12.5px 'Geist'", color: '#B4570F' }}>
      <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#B4570F" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ flex: 'none' }}>
        <circle cx="12" cy="12" r="8.5" />
        <path d="M12 8v4M12 16h.01" />
      </svg>
      {texto}
    </span>
  )
  const fila = (texto: string, bueno: boolean, subtexto?: string, datos?: string) => (
    <div data-fila-eliminar={datos} style={{ display: 'flex', alignItems: 'flex-start', gap: 11 }}>
      <span aria-hidden="true" style={{ flex: 'none', width: 24, height: 24, borderRadius: '50%', background: bueno ? '#1F6B3A' : '#B3263E', display: 'flex', alignItems: 'center', justifyContent: 'center', marginTop: 1 }}>
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" style={{ flex: 'none' }}>
          <path d={bueno ? 'M5 12.5l4.5 4.5L19 7.5' : 'M6 6l12 12M18 6L6 18'} />
        </svg>
      </span>
      <span style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        <span style={{ font: "600 15px/1.35 'Geist'", color: '#1C2230' }}>{texto}</span>
        {subtexto && <span style={{ font: "400 13px/1.4 'Geist'", color: '#6B6F78' }}>{subtexto}</span>}
      </span>
    </div>
  )
  const hayFotos = fotos !== null && fotos > 0

  return (
    <Hoja onCerrar={cerrar} etiqueta={esInvitado ? tx('perfil.eliminar_viaje_host.salir_del_viaje') : tx('perfil.eliminar_viaje_host.eliminar_viaje')} titulo={esInvitado ? tx('perfil.eliminar_viaje_host.salir_de_tu_viaje_a', { destino: viaje.destino }) : tx('perfil.eliminar_viaje_host.eliminar_tu_viaje_a', { destino: viaje.destino })} datos="eliminar-viaje">
      {fechas && (
        <span data-fechas-del-viaje style={{ font: "500 13px 'Geist Mono',monospace", color: '#6B6F78', marginTop: -4 }}>
          {fechas}
        </span>
      )}
      {datos.esElAbierto && pastilla(tx('perfil.eliminar_viaje_host.es_el_viaje_que_tienes'), 'abierto')}
      {datos.esAhora && pastilla(tx('perfil.eliminar_viaje_host.estas_de_viaje_ahora_mismo'), 'ahora')}
      {!esInvitado && invitados.length > 0 && aviso(tx('perfil.eliminar_viaje_host.tambien_desaparece_para', { invitados: listaDeNombres(invitados) }), 'compartido')}

      <div data-se-borra style={{ display: 'flex', flexDirection: 'column', gap: 12, padding: 16, borderRadius: 20, background: '#FDF1F2', border: '1px solid #F2C9CF' }}>
        <span style={{ font: "600 10.5px 'Geist Mono',monospace", letterSpacing: '.16em', textTransform: 'uppercase', color: '#B3263E' }}>{tx('perfil.eliminar_viaje_host.se_borra_para_siempre')}</span>
        {esInvitado ? fila(tx('perfil.eliminar_viaje_host.este_viaje_solo_de_tu'), false, tx('perfil.eliminar_viaje_host.para_los_demas_el_viaje')) : (
          <>
            {fila(tx('perfil.eliminar_viaje_host.tu_ruta_y_tus_dias'), false)}
            {fila(tx('perfil.eliminar_viaje_host.las_reservas_que_has_apuntado'), false)}
          </>
        )}
        {hayFotos && (
          <div data-fotos-del-viaje style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {fila(fotos === 1 ? tx('perfil.eliminar_viaje_host.tu_foto_de_este_viaje') : tx('perfil.eliminar_viaje_host.tus_de_este_viaje', { fotos: textoDeFotos(fotos) }), false)}
            {guardadas ? (
              <span data-fotos-guardadas style={{ marginLeft: 35, font: "600 13px 'Geist'", color: '#1F6B3A' }}>{tx('perfil.eliminar_viaje_host.guardadas_en_tu_galeria')}</span>
            ) : (
              <button
                className="btn-claro"
                type="button"
                data-boton-hoja="guardar-fotos"
                onClick={() => void guardarFotos()}
                disabled={bajando !== null}
                style={{ marginLeft: 35, alignSelf: 'flex-start', minHeight: 40, padding: '0 14px', borderRadius: 999, display: 'flex', alignItems: 'center', gap: 8, font: "600 14px 'Geist'", cursor: bajando ? 'default' : 'pointer', opacity: bajando ? 0.75 : 1 }}
              >
                <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#6E5018" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ flex: 'none' }}>
                  <path d="M12 4v11M7 10l5 5 5-5M5 20h14" />
                </svg>
                {bajando ? tx('perfil.eliminar_viaje_host.bajando_de', { hechas: bajando.hechas, total: bajando.total }) : tx('perfil.eliminar_viaje_host.guardalas_antes_en_tu_galeria')}
              </button>
            )}
            {error && <span style={{ marginLeft: 35, font: "500 12.5px 'Geist'", color: 'rgb(var(--accent-red))' }}>{error}</span>}
          </div>
        )}
      </div>

      <div data-se-queda style={{ display: 'flex', flexDirection: 'column', gap: 12, padding: 16, borderRadius: 20, background: '#EEF6F0', border: '1px solid #BFDDC7' }}>
        <span style={{ font: "600 10.5px 'Geist Mono',monospace", letterSpacing: '.16em', textTransform: 'uppercase', color: '#1F6B3A' }}>{tx('perfil.eliminar_viaje_host.no_se_borra')}</span>
        {fila(tx('perfil.eliminar_viaje_host.tus_logros_medallas_y_exp'), true)}
        {!accesoLibreSabido() && fila(tx('perfil.eliminar_viaje_host.tu_pase_si_lo_tienes', { destino: viaje.destino }), true, tx('perfil.eliminar_viaje_host.es_de_no_de_este', { destino: viaje.destino }), 'pase')}
      </div>

      <button
        type="button"
        onClick={() => void confirmar()}
        data-confirmar-eliminar
        style={{ height: 56, border: 'none', borderRadius: 999, background: 'rgb(var(--accent-red))', color: '#FFFFFF', font: "700 16.5px 'Geist'", cursor: 'pointer', marginTop: 4, boxShadow: '0 10px 20px -12px rgba(180,30,40,.7)' }}
      >
        {esInvitado ? tx('perfil.eliminar_viaje_host.salir_de_este_viaje') : tx('perfil.eliminar_viaje_host.eliminar_viaje')}
      </button>
      <BotonHoja tipo="secundario" onClick={cerrar} datos="cancelar-eliminar">
        {tx('perfil.eliminar_viaje_host.cancelar')}
      </BotonHoja>
    </Hoja>
  )
}

/** (V112a §6) El aviso de ARRIBA: «Viaje eliminado» solo informa (la hoja «¿Eliminar tu viaje?» ya era la confirmación: nunca confirmación y [Deshacer] a la vez), o el error. */
function AvisoViajeEliminado() {
  const aviso = useEliminarViaje((s) => s.aviso)
  const cerrarAviso = useEliminarViaje((s) => s.cerrarAviso)
  // Un error se va solo a los pocos segundos; el de «Viaje eliminado» lo quita el propio plazo de la tienda.
  useEffect(() => {
    if (!aviso) return undefined
    const t = window.setTimeout(cerrarAviso, 5000)
    return () => window.clearTimeout(t)
  }, [aviso, cerrarAviso])
  if (!aviso) return null
  return createPortal(
    <AvisoArriba z={96} datos={{ 'data-aviso-viaje-eliminado': '' }} onIrse={cerrarAviso}>
      <p className="min-w-0 flex-1 text-[14px] font-medium">{aviso.texto}</p>
    </AvisoArriba>,
    document.body,
  )
}

/** Montado una vez en App.tsx: la hoja y el aviso de eliminar un viaje, desde el Perfil o desde la pantalla antigua «Mis viajes». */
export function EliminarViajeHost() {
  const hoja = useEliminarViaje((s) => s.hoja)
  return (
    <>
      {hoja && <ContenidoDeLaHoja key={hoja.viaje.id} datos={hoja} />}
      <AvisoViajeEliminado />
    </>
  )
}
